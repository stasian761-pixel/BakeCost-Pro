import { type AppDatabase, db } from '@/core/database/client';
import {
  type CatalogSubRecipeItem,
  type DessertRecord,
  getCatalogDesserts,
  getCatalogSubRecipes,
} from '@/core/repositories/desserts-repository';
import {
  type PantryIngredientItem,
  getPantryIngredients,
} from '@/core/repositories/ingredients-repository';
import {
  type OrderRecord,
  type OrderWithInflationView,
  getOrdersWithInflation,
  updateOrder,
} from '@/core/repositories/orders-repository';
import { getChronologicalOrders } from '@/core/services/orders-calendar-service';
import { bumpVoiceCacheEpoch, getVoiceCacheEpoch } from '@/core/services/voice-cache-bus';
import {
  InMemoryVectorIndex,
  cleanSpeechNoise,
  levenshteinDistance,
  stemRussianWord,
} from '@/core/services/voice-vector-engine';
import { sql } from 'drizzle-orm';
import { Platform } from 'react-native';

export interface VoiceIngredientMatch {
  ingredient: PantryIngredientItem;
  score: number;
  ttsAnswer: string;
}

export interface VoiceDessertMatch {
  dessert: DessertRecord;
  score: number;
  ttsAnswer: string;
}

export interface VoiceFtsHit {
  entityType: 'ingredient' | 'dessert' | 'order' | 'sub_recipe';
  entityId: string;
  title: string;
  body: string;
}

interface VoiceCacheEntry {
  epoch: number;
  pantry: PantryIngredientItem[];
  desserts: DessertRecord[];
  subRecipes: CatalogSubRecipeItem[];
  orders: OrderWithInflationView[];
  clientNames: string[];
  vectorIndex: InMemoryVectorIndex<VoiceFtsHit>;
  ftsSynced: boolean;
}

const voiceCacheByDb = new WeakMap<object, VoiceCacheEntry>();
const pendingLoadByDb = new WeakMap<object, Promise<VoiceCacheEntry>>();

const BRAND_PHONETIC_ALIASES: Record<string, string> = {
  cremette: 'креметте кремет криметте кремаетте',
  callebaut: 'каллебаут калебаут калебо калибаут',
  bonfesto: 'бонфесто бонфеста',
  barry: 'барри какао',
  sicao: 'сикао',
  philadelphia: 'филадельфия',
  valrhona: 'вальрона',
};

function expandWithPhoneticAliases(text: string): string {
  const lower = text.toLowerCase();
  const extras: string[] = [];
  for (const [latin, cyr] of Object.entries(BRAND_PHONETIC_ALIASES)) {
    if (lower.includes(latin)) {
      extras.push(cyr);
    }
    for (const aliasWord of cyr.split(' ')) {
      if (lower.includes(aliasWord)) {
        extras.push(latin);
        break;
      }
    }
  }
  return extras.length > 0 ? `${text} ${extras.join(' ')}` : text;
}

function escapeFtsToken(token: string): string {
  return token.replace(/["'()*:-]/g, '').trim();
}

function scoreNameSimilarity(query: string, candidateName: string): number {
  const qNorm = cleanSpeechNoise(expandWithPhoneticAliases(query));
  const cNorm = expandWithPhoneticAliases(candidateName).toLowerCase().replace(/ё/g, 'е').trim();
  if (!qNorm || !cNorm) return 0;

  if (cNorm === qNorm) return 100;
  if (cNorm.includes(qNorm)) return 90;

  const qTokens = qNorm.split(/\s+/).filter((w) => w.length >= 2);
  const cTokens = cNorm.split(/\s+/).filter((w) => w.length >= 2);

  let matchedTokens = 0;
  for (const qt of qTokens) {
    const qStem = stemRussianWord(qt);
    const hit = cTokens.some((ct) => {
      const cStem = stemRussianWord(ct);
      return (
        ct.includes(qt) ||
        qt.includes(ct) ||
        (qStem.length >= 3 && (ct.startsWith(qStem) || cStem === qStem)) ||
        levenshteinDistance(qt, ct) <= 2
      );
    });
    if (hit) matchedTokens += 1;
  }

  if (qTokens.length === 0) return 0;
  return Math.round((matchedTokens / qTokens.length) * 85);
}

function formatIngredientUnitDescription(item: PantryIngredientItem): string {
  if (item.unitType === 'pcs') {
    return `${item.packageWeightOrQuantity} штук`;
  }
  if (item.unitType === 'ml') {
    return `${item.packageWeightOrQuantity} миллилитров`;
  }
  if (item.unitType === 'm') {
    return `${item.packageWeightOrQuantity} метров`;
  }
  return `${item.packageWeightOrQuantity} грамм`;
}

/**
 * Сбрасывает голосовой кэш в ОЗУ и флаг актуальности FTS5.
 * Вызывается автоматически после записи в БД — не блокирует UI во время речи.
 */
export function invalidateVoiceSearchCache(database: AppDatabase = db): void {
  const key = database as unknown as object;
  bumpVoiceCacheEpoch(database);
  voiceCacheByDb.delete(key);
  pendingLoadByDb.delete(key);
}

async function buildVoiceCacheEntry(database: AppDatabase): Promise<VoiceCacheEntry> {
  const epoch = getVoiceCacheEpoch(database);
  const [pantry, desserts, subRecipes, orders] = await Promise.all([
    getPantryIngredients({}, database).catch(() => [] as PantryIngredientItem[]),
    getCatalogDesserts({}, database).catch(() => [] as DessertRecord[]),
    getCatalogSubRecipes(undefined, database).catch(() => [] as CatalogSubRecipeItem[]),
    getOrdersWithInflation(database).catch(() => [] as OrderWithInflationView[]),
  ]);

  const clientSet = new Set<string>();
  const indexDocs: { id: string; item: VoiceFtsHit; searchText: string }[] = [];

  for (const ing of pantry) {
    const body = `${ing.category} ${ing.packagePriceRub} ${expandWithPhoneticAliases(ing.name)}`;
    const hit: VoiceFtsHit = {
      entityType: 'ingredient',
      entityId: ing.id,
      title: ing.name,
      body,
    };
    indexDocs.push({
      id: `ing:${ing.id}`,
      item: hit,
      searchText: `${ing.name} ${body}`,
    });
  }

  for (const des of desserts) {
    const body = des.flavorDescription ?? '';
    const hit: VoiceFtsHit = {
      entityType: 'dessert',
      entityId: des.id,
      title: des.name,
      body,
    };
    indexDocs.push({
      id: `des:${des.id}`,
      item: hit,
      searchText: `${des.name} ${body} ${des.category}`,
    });
  }

  for (const sub of subRecipes) {
    const body = `${sub.category} потери ${sub.bakeLossPct}% ${sub.trimLossPct}%`;
    const hit: VoiceFtsHit = {
      entityType: 'sub_recipe',
      entityId: sub.id,
      title: sub.name,
      body,
    };
    indexDocs.push({
      id: `sub:${sub.id}`,
      item: hit,
      searchText: `${sub.name} ${body}`,
    });
  }

  for (const ordView of orders) {
    const o = ordView.order;
    const trimmedName = o.clientName.trim();
    if (trimmedName) {
      clientSet.add(trimmedName);
    }
    const body = `${ordView.dessertName} ${o.decorNotes ?? ''}`;
    const hit: VoiceFtsHit = {
      entityType: 'order',
      entityId: o.id,
      title: o.clientName,
      body,
    };
    indexDocs.push({
      id: `ord:${o.id}`,
      item: hit,
      searchText: `${o.clientName} ${body}`,
    });
  }

  return {
    epoch,
    pantry,
    desserts,
    subRecipes,
    orders,
    clientNames: Array.from(clientSet),
    vectorIndex: new InMemoryVectorIndex(indexDocs),
    ftsSynced: false,
  };
}

/**
 * Возвращает прогретый снимок каталога, заготовок, заказов и векторный индекс из ОЗУ (< 1 мс).
 */
export async function getVoiceSearchSnapshot(database: AppDatabase = db): Promise<VoiceCacheEntry> {
  const key = database as unknown as object;
  const currentEpoch = getVoiceCacheEpoch(database);
  const cached = voiceCacheByDb.get(key);
  if (cached && cached.epoch === currentEpoch) {
    return cached;
  }

  const inflight = pendingLoadByDb.get(key);
  if (inflight) {
    return inflight;
  }

  const promise = buildVoiceCacheEntry(database)
    .then((entry) => {
      voiceCacheByDb.set(key, entry);
      pendingLoadByDb.delete(key);
      return entry;
    })
    .catch((err) => {
      pendingLoadByDb.delete(key);
      throw err;
    });

  pendingLoadByDb.set(key, promise);
  return promise;
}

/**
 * Безблокировочный доступ к кэшированному снимку (если уже прогрет в фоне).
 */
export function getCachedVoiceClientNames(database: AppDatabase = db): string[] {
  const cached = voiceCacheByDb.get(database as unknown as object);
  return cached ? cached.clientNames : [];
}

/**
 * Создаёт и синхронизирует локальный полнотекстовый индекс SQLite FTS5 только когда кэш устарел
 * (без пересборки на каждый голосовой запрос, чтобы не нагружать слабые телефоны).
 */
export async function ensureVoiceFtsIndex(database: AppDatabase = db): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  try {
    const snapshot = await getVoiceSearchSnapshot(database);
    if (snapshot.ftsSynced) {
      return true;
    }

    database.run(sql`
      CREATE VIRTUAL TABLE IF NOT EXISTS kitchen_voice_search_fts USING fts5(
        entity_type UNINDEXED,
        entity_id UNINDEXED,
        title,
        body,
        tokenize='unicode61'
      );
    `);

    database.run(sql`DELETE FROM kitchen_voice_search_fts;`);

    for (const ing of snapshot.pantry) {
      const ftsBody = `${ing.category} ${ing.packagePriceRub} ${expandWithPhoneticAliases(ing.name)}`;
      database.run(sql`
        INSERT INTO kitchen_voice_search_fts (entity_type, entity_id, title, body)
        VALUES ('ingredient', ${ing.id}, ${ing.name}, ${ftsBody});
      `);
    }

    for (const des of snapshot.desserts) {
      database.run(sql`
        INSERT INTO kitchen_voice_search_fts (entity_type, entity_id, title, body)
        VALUES ('dessert', ${des.id}, ${des.name}, ${des.flavorDescription ?? ''});
      `);
    }

    for (const ordView of snapshot.orders) {
      const o = ordView.order;
      database.run(sql`
        INSERT INTO kitchen_voice_search_fts (entity_type, entity_id, title, body)
        VALUES ('order', ${o.id}, ${o.clientName}, ${`${ordView.dessertName} ${o.decorNotes ?? ''}`});
      `);
    }

    snapshot.ftsSynced = true;
    return true;
  } catch {
    return false;
  }
}

/**
 * Выполняет быстрый векторный поиск по кэшу в ОЗУ (< 2 мс), с мягким fallback на SQLite FTS5.
 */
export async function queryVoiceFtsHits(
  rawQuery: string,
  database: AppDatabase = db,
): Promise<VoiceFtsHit[]> {
  const cleaned = cleanSpeechNoise(expandWithPhoneticAliases(rawQuery));
  if (!cleaned) return [];

  const snapshot = await getVoiceSearchSnapshot(database);
  const vectorHits = snapshot.vectorIndex.search(cleaned, 8, 0.14);
  if (vectorHits.length > 0) {
    return vectorHits.map((h) => h.item);
  }

  if (Platform.OS === 'web') return [];

  const tokens = cleaned
    .split(/\s+/)
    .map(escapeFtsToken)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];

  const ftsQuery = tokens.map((t) => `${t}*`).join(' OR ');

  try {
    await ensureVoiceFtsIndex(database);
    const rows = database.all<{
      entity_type: 'ingredient' | 'dessert' | 'order';
      entity_id: string;
      title: string;
      body: string;
    }>(sql`
      SELECT entity_type, entity_id, title, body
      FROM kitchen_voice_search_fts
      WHERE kitchen_voice_search_fts MATCH ${ftsQuery}
      ORDER BY bm25(kitchen_voice_search_fts)
      LIMIT 8;
    `);

    return rows.map((r) => ({
      entityType: r.entity_type,
      entityId: r.entity_id,
      title: r.title,
      body: r.body,
    }));
  } catch {
    return [];
  }
}

/**
 * Нечёткий векторно-фонетический поиск закупочной цены ингредиента в Кладовой (< 2 мс).
 */
export async function findIngredientPriceForVoice(
  query: string,
  database: AppDatabase = db,
): Promise<VoiceIngredientMatch | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const snapshot = await getVoiceSearchSnapshot(database);
  if (snapshot.pantry.length === 0) return null;

  const expanded = expandWithPhoneticAliases(trimmed);
  const vectorHits = snapshot.vectorIndex.search(expanded, 6, 0.12);
  const vectorBoost = new Map<string, number>();
  for (const hit of vectorHits) {
    if (hit.item.entityType === 'ingredient') {
      vectorBoost.set(hit.item.entityId, Math.round(hit.score * 25));
    }
  }

  let best: PantryIngredientItem | null = null;
  let bestScore = 0;

  for (const item of snapshot.pantry) {
    const score = scoreNameSimilarity(trimmed, item.name) + (vectorBoost.get(item.id) ?? 0);
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  if (!best || bestScore < 38) {
    return null;
  }

  const priceRub = Math.round(best.packagePriceRub);
  const packDesc = formatIngredientUnitDescription(best);
  return {
    ingredient: best,
    score: bestScore,
    ttsAnswer: `${best.name}: ${priceRub} рублей за ${packDesc}`,
  };
}

/**
 * Поиск десерта из каталога по голосовой фразе (с использованием векторного кэша).
 */
export async function findDessertForVoice(
  query: string,
  database: AppDatabase = db,
): Promise<VoiceDessertMatch | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const snapshot = await getVoiceSearchSnapshot(database);
  let best: DessertRecord | null = null;
  let bestScore = 0;

  const vectorHits = snapshot.vectorIndex.search(trimmed, 4, 0.12);
  const boostIds = new Set(
    vectorHits.filter((h) => h.item.entityType === 'dessert').map((h) => h.item.entityId),
  );

  for (const d of snapshot.desserts) {
    const score = scoreNameSimilarity(trimmed, d.name) + (boostIds.has(d.id) ? 10 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }

  if (!best || bestScore < 40) return null;

  return {
    dessert: best,
    score: bestScore,
    ttsAnswer: `${best.name}: себестоимость ${Math.round(best.calculatedCostPriceRub)} рублей, цена для клиента ${Math.round(best.recommendedSellingPriceRub)} рублей`,
  };
}

/**
 * Поиск заготовки (полуфабриката) в каталоге по голосовой фразе.
 */
export async function findSubRecipeForVoice(
  query: string,
  database: AppDatabase = db,
): Promise<CatalogSubRecipeItem | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const snapshot = await getVoiceSearchSnapshot(database);
  let best: CatalogSubRecipeItem | null = null;
  let bestScore = 0;

  for (const sub of snapshot.subRecipes) {
    const score = scoreNameSimilarity(trimmed, sub.name);
    if (score > bestScore) {
      bestScore = score;
      best = sub;
    }
  }

  return bestScore >= 40 ? best : null;
}

/**
 * Возвращает список имён клиентов из базы заказов для контекстной подсказки парсеру речи.
 */
export async function getClientNamesForVoiceContext(database: AppDatabase = db): Promise<string[]> {
  try {
    const snapshot = await getVoiceSearchSnapshot(database);
    return snapshot.clientNames;
  } catch {
    return [];
  }
}

/**
 * Находит ближайший актуальный заказ клиента по нечёткому имени из голосовой команды.
 */
export async function findOrderByClientVoiceQuery(
  clientNameQuery: string,
  database: AppDatabase = db,
): Promise<OrderWithInflationView | null> {
  const trimmed = clientNameQuery.trim();
  if (!trimmed) return null;

  const snapshot = await getVoiceSearchSnapshot(database);
  const activeFirst = [...snapshot.orders].sort((a, b) => {
    const aDone = a.order.status === 'delivered' || a.order.status === 'cancelled' ? 1 : 0;
    const bDone = b.order.status === 'delivered' || b.order.status === 'cancelled' ? 1 : 0;
    return aDone - bDone;
  });

  let best: OrderWithInflationView | null = null;
  let bestScore = 0;

  for (const view of activeFirst) {
    const score = scoreNameSimilarity(trimmed, view.order.clientName);
    if (score > bestScore) {
      bestScore = score;
      best = view;
    }
  }

  return bestScore >= 45 ? best : null;
}

/**
 * Сохраняет надиктованную голосом заметку в `decorNotes` заказа клиента в SQLite.
 */
export async function appendVoiceNoteToOrder(
  clientNameQuery: string,
  noteText: string,
  database: AppDatabase = db,
): Promise<{ updatedOrder: OrderRecord; previousNotes: string | null }> {
  const cleanNote = noteText.trim();
  if (!cleanNote) {
    throw new Error('Текст голосовой заметки пуст');
  }

  const targetView = await findOrderByClientVoiceQuery(clientNameQuery, database);
  if (!targetView) {
    throw new Error(`Заказ для клиента «${clientNameQuery}» не найден`);
  }

  const previousNotes = targetView.order.decorNotes ?? null;
  const formattedTag = `[Голос] ${cleanNote}`;
  const combinedNotes = previousNotes?.trim()
    ? `${previousNotes.trim()}\n${formattedTag}`
    : formattedTag;

  const updatedOrder = await updateOrder(
    targetView.order.id,
    { decorNotes: combinedNotes },
    database,
  );
  invalidateVoiceSearchCache(database);

  return { updatedOrder, previousNotes };
}

/**
 * Формирует голосовой отчёт об инфляции сырья и затронутых активных заказах.
 */
export async function getInflationSummaryForVoice(
  database: AppDatabase = db,
): Promise<{ summaryText: string; affectedCount: number }> {
  const snapshot = await getVoiceSearchSnapshot(database);
  const affected = snapshot.orders.filter(
    (o) =>
      o.order.status !== 'delivered' &&
      o.order.status !== 'cancelled' &&
      o.inflationImpact.inflationDeltaRub > 0,
  );

  if (affected.length === 0) {
    return {
      summaryText:
        'Все активные заказы защищены от инфляции. Рекомендую проверить актуальные цены масла и сливок в кладовой.',
      affectedCount: 0,
    };
  }

  const maxOrder = [...affected].sort(
    (a, b) => b.inflationImpact.inflationDeltaRub - a.inflationImpact.inflationDeltaRub,
  )[0];
  const delta = Math.round(maxOrder.inflationImpact.inflationDeltaRub);

  return {
    summaryText: `Подорожание сырья затронуло ${affected.length} активных заказа. Наибольший рост в заказе для ${maxOrder.order.clientName}: плюс ${delta} рублей к себестоимости.`,
    affectedCount: affected.length,
  };
}

/**
 * Формирует голосовой отчёт по заказам на сегодня и горящим дедлайнам (<2 ч).
 */
export async function getTodayOrdersSummaryForVoice(
  database?: AppDatabase,
): Promise<{ summaryText: string; todayCount: number; urgentCount: number }> {
  const sections = await getChronologicalOrders(
    database as unknown as Parameters<typeof getChronologicalOrders>[0],
  );
  const todaySection = sections.find((s) => s.dateKey === 'today');
  const overdueSection = sections.find((s) => s.dateKey === 'overdue');

  const todayOrders = todaySection?.orders ?? [];
  const overdueOrders = overdueSection?.orders ?? [];
  const urgentCount = todayOrders.filter((o) => o.urgencyLevel === 'urgent').length;

  if (todayOrders.length === 0 && overdueOrders.length === 0) {
    return {
      summaryText: 'На сегодня выдач нет. Все ближайшие заказы идут по графику.',
      todayCount: 0,
      urgentCount: 0,
    };
  }

  const nextOrder = overdueOrders[0] ?? todayOrders[0];
  const urgentHint = urgentCount > 0 ? ` Из них срочных до двух часов: ${urgentCount}.` : '';
  return {
    summaryText: `На сегодня ${todayOrders.length} заказов.${urgentHint} Ближайший: ${nextOrder.dessertTitle} для ${nextOrder.clientName} к ${nextOrder.dueTimeFormatted}.`,
    todayCount: todayOrders.length,
    urgentCount,
  };
}
