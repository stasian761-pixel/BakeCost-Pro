import {
  resetStarterCatalogSeedStateForTests,
  seedStarterCatalog,
} from '@/core/database/seed-catalog';
import { seedPantryAutumn2026 } from '@/core/database/seed-pantry';
import { createOrder } from '@/core/repositories/orders-repository';
import { updateIngredientPriceAndCascade } from '@/core/services/cascading-repricing';
import dayjs from 'dayjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { createInMemorySqliteAppDb } from '../../../test/sqlite-test-helper';
import {
  appendVoiceNoteToOrder,
  ensureVoiceFtsIndex,
  findDessertForVoice,
  findIngredientPriceForVoice,
  findOrderByClientVoiceQuery,
  findSubRecipeForVoice,
  getClientNamesForVoiceContext,
  getInflationSummaryForVoice,
  getTodayOrdersSummaryForVoice,
  getVoiceSearchSnapshot,
  queryVoiceFtsHits,
} from '../voice-semantic-search';

describe('VoiceSemanticSearch (VF-013: SQLite FTS5 + Левенштейн + Заметки к заказам)', () => {
  beforeEach(() => {
    resetStarterCatalogSeedStateForTests();
  });

  it('индексирует БД в SQLite FTS5 и находит ингредиенты даже с опечатками речи (STT)', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedPantryAutumn2026(db);
    await seedStarterCatalog(db);

    const ftsOk = await ensureVoiceFtsIndex(db);
    expect(ftsOk).toBe(true);

    const hits = await queryVoiceFtsHits('кремет', db);
    expect(hits.some((h) => h.title.toLowerCase().includes('cremette'))).toBe(true);

    const butterMatch = await findIngredientPriceForVoice('сливочного масла', db);
    expect(butterMatch).not.toBeNull();
    expect(butterMatch?.ingredient.name).toContain('Масло сливочное');
    expect(butterMatch?.ttsAnswer).toContain('245 рублей');

    // Опечатка распознавания речи: "кремаетте" -> Cremette
    const cremetteTypo = await findIngredientPriceForVoice('сыра кремаетте', db);
    expect(cremetteTypo).not.toBeNull();
    expect(cremetteTypo?.ingredient.name).toContain('Cremette');
  });

  it('находит десерт в каталоге по нечёткому названию', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedPantryAutumn2026(db);
    await seedStarterCatalog(db);

    const match = await findDessertForVoice('шоколадного шифона', db);
    expect(match).not.toBeNull();
    expect(match?.dessert.name).toContain('Шоколадный шифон');
    expect(match?.ttsAnswer).toContain('себестоимость');
  });

  it('получает список клиентов для контекста и сохраняет голосовую заметку к заказу в SQLite', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedPantryAutumn2026(db);
    await seedStarterCatalog(db);

    const clientNames = await getClientNamesForVoiceContext(db);
    expect(clientNames.length).toBeGreaterThanOrEqual(3);

    const foundOrder = await findOrderByClientVoiceQuery('Марии Кравцовой', db);
    expect(foundOrder).not.toBeNull();
    expect(foundOrder?.order.clientName).toBe('Мария Кравцова');

    const { updatedOrder } = await appendVoiceNoteToOrder(
      'Марии',
      'побольше вишни и без грецкого ореха',
      db,
    );

    expect(updatedOrder.decorNotes).toContain('[Голос] побольше вишни и без грецкого ореха');

    // Проверка повторного добавления заметки без затирания предыдущей
    const second = await appendVoiceNoteToOrder('Марии', 'надпись Золотыми буквами', db);
    expect(second.updatedOrder.decorNotes).toContain('[Голос] побольше вишни');
    expect(second.updatedOrder.decorNotes).toContain('[Голос] надпись Золотыми буквами');
  });

  it('формирует голосовой отчёт по инфляции и заказам на сегодня', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedPantryAutumn2026(db);
    await seedStarterCatalog(db);

    // Создаем горящий заказ на сегодня (< 2 часов)
    await createOrder(
      {
        clientName: 'Ольга Новикова',
        clientPhone: '+79995554433',
        dessertTitleSnapshot: 'Торт Прага',
        cakeWeightKg: 2.0,
        agreedPriceRub: 4600,
        dueDate: dayjs().add(1, 'hour').toISOString(),
        isDepositPaid: true,
      },
      db,
    );

    const todaySummary = await getTodayOrdersSummaryForVoice(db);
    expect(todaySummary.todayCount).toBeGreaterThanOrEqual(1);
    expect(todaySummary.urgentCount).toBeGreaterThanOrEqual(1);
    expect(todaySummary.summaryText).toContain('срочных до двух часов');

    // Повышаем цену сыра Cremette с 480 до 620 ₽
    await updateIngredientPriceAndCascade(db, 'ing_cremette_800', 620);
    const inflationSummary = await getInflationSummaryForVoice(db);
    expect(inflationSummary.affectedCount).toBeGreaterThan(0);
    expect(inflationSummary.summaryText).toContain('Подорожание сырья затронуло');
  });

  it('кэширует каталог в ОЗУ без пересборки FTS5 и обновляет кэш после изменений БД', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedPantryAutumn2026(db);
    await seedStarterCatalog(db);

    const snap1 = await getVoiceSearchSnapshot(db);
    const snap2 = await getVoiceSearchSnapshot(db);
    // Повторный вызов возвращает ту же ссылку из ОЗУ без обращений к БД
    expect(snap2).toBe(snap1);
    expect(snap1.subRecipes.length).toBeGreaterThan(0);

    const subMatch = await findSubRecipeForVoice('бисквит', db);
    expect(subMatch).not.toBeNull();

    // После создания заказа ревизия кэша повышается, и снимок пересобирается автоматически
    await createOrder(
      {
        clientName: 'Ирина Кэш',
        dessertTitleSnapshot: 'Торт Прага',
        cakeWeightKg: 2.0,
        agreedPriceRub: 4200,
        dueDate: dayjs().add(1, 'day').toISOString(),
      },
      db,
    );
    const snap3 = await getVoiceSearchSnapshot(db);
    expect(snap3).not.toBe(snap1);
    expect(snap3.clientNames).toContain('Ирина Кэш');
  });
});
