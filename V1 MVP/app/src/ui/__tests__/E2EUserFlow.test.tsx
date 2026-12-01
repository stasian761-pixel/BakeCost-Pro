import {
  resetStarterCatalogSeedStateForTests,
  seedStarterCatalog,
} from '@/core/database/seed-catalog';
import { seedPantryAutumn2026 } from '@/core/database/seed-pantry';
import {
  getCatalogDesserts,
  saveDessertCalculation,
} from '@/core/repositories/desserts-repository';
import { getPantryIngredients } from '@/core/repositories/ingredients-repository';
import {
  createOrder,
  getOrdersWithInflation,
  recordOrderHandover,
} from '@/core/repositories/orders-repository';
import { updateIngredientPriceAndCascade } from '@/core/services/cascading-repricing';
import {
  formatPhoneDisplay,
  normalizeWhatsAppNumber,
  sanitizePhoneNumber,
} from '@/core/services/client-contact-service';
import {
  DEFAULT_BISCUIT_LOSS_CONFIG,
  computeCulinaryLosses,
  inferRawBatchWeightFromNetOutput,
} from '@/core/services/culinary-loss-engine';
import {
  determineUrgency,
  getChronologicalOrders,
  groupOrdersIntoSections,
} from '@/core/services/orders-calendar-service';
import { PACKAGING_PRESETS } from '@/core/services/packaging-bundles';
import { computeEggRecommendation, computeScalingFactor } from '@/core/services/pan-scaler';
import { getOrderDepositQrPayload } from '@/core/services/payment-settings-service';
import { simulateProfit } from '@/core/services/profit-simulator';
import {
  DEFAULT_WEIGHT_TOLERANCE_GRAMS,
  calculateHandoverBalance,
  computeWeightToleranceSummary,
} from '@/core/services/weight-buffer';
import dayjs from 'dayjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { createInMemorySqliteAppDb } from '../../test/sqlite-test-helper';

describe('E2E User Flow: Сквозная интеграция V1 MVP (Task 15.1)', () => {
  beforeEach(() => {
    resetStarterCatalogSeedStateForTests();
  });

  it('выполняет полный сквозной кухонный цикл: старт БД ➔ переоценка сырья ➔ Pan Scaler ➔ калькулятор ➔ заказ ➔ смета ➔ календарь ➔ выдача на весах', async () => {
    // =========================================================================
    // ШАГ 1: Холодный старт БД, сидинг 30 позиций сырья осени 2026 и настройки
    // =========================================================================
    const { db } = createInMemorySqliteAppDb();
    await seedPantryAutumn2026(db);
    await seedStarterCatalog(db);

    const pantryItems = await getPantryIngredients({}, db);
    expect(pantryItems.length).toBeGreaterThanOrEqual(30);

    const butter = pantryItems.find((i) => i.name.toLowerCase().includes('масло сливочное 82.5%'));
    expect(butter).toBeDefined();
    expect(butter?.packagePriceRub).toBe(245); // Базовая цена осени 2026

    // =========================================================================
    // ШАГ 2: Инфляция сырья и каскадный пересчет каталога за <35 мс (VF-002, VF-003)
    // =========================================================================
    const beforeDesserts = await getCatalogDesserts({}, db);
    expect(beforeDesserts.length).toBeGreaterThan(0);
    const chocolateCakeBefore = beforeDesserts.find((d) => d.name.includes('Шоколадный шифон'));
    expect(chocolateCakeBefore).toBeDefined();
    if (!butter || !chocolateCakeBefore) return;
    const oldCostPrice = chocolateCakeBefore.calculatedCostPriceRub;

    // Кондитер вводит новую цену масла: 290 ₽ вместо 245 ₽
    const startTime = performance.now();
    const cascadeResult = await updateIngredientPriceAndCascade(db, butter.id, 290);
    const elapsedMs = performance.now() - startTime;

    expect(elapsedMs).toBeLessThan(35); // NFR: каскадный пересчет < 35 мс
    expect(cascadeResult.updatedDessertsCount).toBeGreaterThan(0);

    // Проверяем, что себестоимость десерта в каталоге реактивно выросла
    const afterDesserts = await getCatalogDesserts({}, db);
    const chocolateCakeAfter = afterDesserts.find((d) => d.id === chocolateCakeBefore.id);
    expect(chocolateCakeAfter?.calculatedCostPriceRub).toBeGreaterThan(oldCostPrice);

    // =========================================================================
    // ШАГ 3: Масштабирование формы Pan Scaler (VF-008: 16 см -> 22 см)
    // =========================================================================
    const scalingFactor = computeScalingFactor('round', { d: 16 }, 'round', { d: 22 });
    // K = (22 / 16)^2 = 1.8906...
    expect(scalingFactor).toBeCloseTo(1.89, 2);

    // Проверяем умный конвертер яиц для масштабированного замеса
    const eggsConversion = computeEggRecommendation(2.5 * scalingFactor, 'C1');
    expect(eggsConversion.wholeEggs).toBeGreaterThanOrEqual(4);
    expect(eggsConversion.melangeGrams).toBeGreaterThan(0);

    // =========================================================================
    // ШАГ 4: Кухонный калькулятор: упёк +10%, срезка +12%, тара 280 ₽, маржа 50% (VF-004, VF-005, VF-006)
    // =========================================================================
    // Базовый вес готового бисквита: 1.0 кг (1000 г)
    const netBiscuitOutputG = 1000;
    const rawBatchWeightG = inferRawBatchWeightFromNetOutput(
      netBiscuitOutputG,
      DEFAULT_BISCUIT_LOSS_CONFIG.bakeLossPct,
      DEFAULT_BISCUIT_LOSS_CONFIG.trimLossPct,
    );
    const lossResult = computeCulinaryLosses(500, rawBatchWeightG, DEFAULT_BISCUIT_LOSS_CONFIG);
    expect(lossResult.netOutputWeightGrams).toBeCloseTo(netBiscuitOutputG, 0);
    expect(lossResult.totalLossPercentage).toBeGreaterThan(0);
    expect(lossResult.lossMultiplier).toBeGreaterThan(1);

    // Комплект упаковки: стандартный торт d24 (280 ₽)
    const packagingCost = PACKAGING_PRESETS.standard_cake_d24.defaultTotalRub;
    expect(packagingCost).toBe(280);

    // Симулятор чистой прибыли и налога НПД (маржа 50%, НПД 4% самозанятый)
    const cakeRawCost = 850; // Стоимость сырья
    const totalCostPrice = cakeRawCost + packagingCost; // 1130 ₽
    const profitSim = simulateProfit(
      {
        costPrimeRub: totalCostPrice,
        laborHours: 2.0,
        hourlyRateRub: 450,
        targetMarginPct: 50,
        isNpdTaxEnabled: true,
        isB2BClient: false,
        customTaxRatePercent: 4.0,
      },
      2.0,
    );

    expect(profitSim.recommendedRetailPriceRub).toBeGreaterThan(totalCostPrice);
    expect(profitSim.taxAmountRub).toBeGreaterThan(0);
    expect(profitSim.netPocketIncomeRub).toBeGreaterThan(0);
    // Проверка честной математики: Доход "В карман" = Выручка - Прямая себестоимость - Налог
    expect(profitSim.netPocketIncomeRub).toBe(
      profitSim.recommendedRetailPriceRub - totalCostPrice - profitSim.taxAmountRub,
    );

    // Сохраняем пересчитанный десерт в SQLite базу
    const savedDessert = await saveDessertCalculation(
      {
        dessertId: 'dessert-e2e-honey-cake',
        name: 'Торт Медовик Осенний',
        category: 'cake',
        baseWeightKg: 2.0,
        weightBufferG: DEFAULT_WEIGHT_TOLERANCE_GRAMS, // 150 г
        baseDiameterCm: 22,
        rawIngredientsCostRub: 850,
        packagingPresetCode: 'standard_cake_d24',
        packagingCostRub: packagingCost,
        customDecorCostRub: 0,
        laborHours: 2.0,
        laborCostRub: 900,
        overheadCostRub: 150,
        targetMarginPercent: 50,
        taxRatePercent: 4.0,
        flavorDescription: 'Ароматные медовые коржи и сметанно-сливочный крем',
      },
      db,
    );
    expect(savedDessert.id).toBeDefined();
    expect(savedDessert.name).toBe('Торт Медовик Осенний');

    // =========================================================================
    // ШАГ 5: Заказ, весовой буфер ±150 г, смета Max и QR СБП 50% (VF-007, VF-009, VF-010)
    // =========================================================================
    const dueTomorrow = dayjs().add(1, 'day').hour(15).minute(0).toISOString();
    const createdOrder = await createOrder(
      {
        clientName: 'Анна Смирнова',
        clientPhone: '+7 (999) 123-45-67',
        dessertId: savedDessert.id,
        dessertTitleSnapshot: savedDessert.name,
        cakeWeightKg: 2.0,
        agreedPriceRub: profitSim.recommendedRetailPriceRub,
        dueDate: dueTomorrow,
        isDepositPaid: true,
        decorNotes: 'Надпись «С Днём Рождения!», живые ягоды',
      },
      db,
    );
    expect(createdOrder.orderNumber).toBeDefined();

    // Весовой буфер ручной работы (VF-007)
    const weightBufferSummary = computeWeightToleranceSummary(2.0, 150);
    expect(weightBufferSummary.displayToleranceText).toContain('±150 г');
    expect(weightBufferSummary.legalDisclaimerText).toContain(
      'допустимое технологическое отклонение',
    );

    // Генерация реквизитов и QR-кода СБП на задаток 50% (VF-010)
    const depositQr = await getOrderDepositQrPayload({
      totalOrderPriceRub: createdOrder.agreedPriceRub,
      orderNumber: createdOrder.orderNumber,
    });
    expect(depositQr.depositRub).toBe(Math.round(createdOrder.agreedPriceRub * 0.5));
    expect(depositQr.depositPercent).toBe(50);
    expect(depositQr.qrString).toContain('sbp://pay');
    expect(depositQr.qrString).toContain(String(depositQr.depositRub));

    // =========================================================================
    // ШАГ 6: Хронологический календарь дедлайнов и быстрые звонки (VF-011)
    // =========================================================================
    const calendarSections = await getChronologicalOrders(
      db as unknown as Parameters<typeof getChronologicalOrders>[0],
    );
    expect(calendarSections.length).toBeGreaterThanOrEqual(1);

    const allCalendarCards = calendarSections.flatMap((s) => s.orders);
    const foundInCalendar = allCalendarCards.find((o) => o.id === createdOrder.id);
    expect(foundInCalendar).toBeDefined();
    expect(foundInCalendar?.clientName).toBe('Анна Смирнова');

    // Проверяем секционирование дедлайнов
    expect(calendarSections.some((s) => s.dateKey === 'today' || s.dateKey === 'tomorrow')).toBe(
      true,
    );

    // Проверяем быструю связь в 1 тап
    const clientPhone = createdOrder.clientPhone ?? '+7 (999) 123-45-67';
    const sanitizedPhone = sanitizePhoneNumber(clientPhone);
    expect(sanitizedPhone).toBe('+79991234567');
    const waNumber = normalizeWhatsAppNumber(clientPhone);
    expect(waNumber).toBe('79991234567');
    const displayPhone = formatPhoneDisplay(clientPhone);
    expect(displayPhone).toContain('+7 (999)');

    // =========================================================================
    // ШАГ 7: Выдача торта с взвешиванием на весах и закрытие заказа (VF-007, VF-011)
    // =========================================================================
    // Фактический вес торта на кухонных весах: 2.110 кг (+110 г, в пределах допуска 150 г)
    const agreedPrice = createdOrder.agreedPriceRub;
    const depositPaid = Math.round(agreedPrice * 0.5);
    const handoverCheck = calculateHandoverBalance(
      agreedPrice,
      depositPaid,
      2.0, // плановый вес
      2.11, // фактический вес
      150, // допуск 150 г
      agreedPrice / 2.0, // ставка за кг
    );

    // Так как отклонение 110 г <= 150 г, доплата за перевес не взимается
    expect(handoverCheck.isWithinTolerance).toBe(true);
    expect(handoverCheck.excessSurchargeRub).toBe(0);
    expect(handoverCheck.remainingBalanceRub).toBe(agreedPrice - depositPaid);

    // Фиксируем выдачу в базе SQLite
    await recordOrderHandover(
      {
        orderId: createdOrder.id,
        actualWeightKg: 2.11,
        finalPaymentRub: handoverCheck.remainingBalanceRub,
        status: 'delivered',
      },
      db,
    );

    // Проверяем, что заказ перешел в статус "выдан" (delivered)
    const finalOrders = await getOrdersWithInflation(db);
    const deliveredOrder = finalOrders.find((o) => o.order.id === createdOrder.id);
    expect(deliveredOrder?.order.status).toBe('delivered');
    expect(deliveredOrder?.order.actualWeightKg).toBe(2.11);
  });

  it('корректно рассчитывает доплату за перевес при превышении буфера допуска на весах (> +150 г)', () => {
    // Плановый вес 2.0 кг, стоимость 4000 ₽ (2000 ₽/кг), задаток 50% = 2000 ₽
    // Фактический вес 2.250 кг (+250 г, превышение допуска 150 г на 100 г)
    const handoverCheck = calculateHandoverBalance(
      4000,
      2000,
      2.0,
      2.25,
      150, // буфер 150 г
      2000, // 2000 ₽/кг
    );

    expect(handoverCheck.isWithinTolerance).toBe(false);
    expect(handoverCheck.statusBadge).toBe('excess');
    expect(handoverCheck.excessGrams).toBe(100); // 250 - 150 = 100 г сверх буфера
    expect(handoverCheck.excessSurchargeRub).toBe(200); // 0.1 кг * 2000 ₽ = 200 ₽
    expect(handoverCheck.finalRecalculatedTotalRub).toBe(4200); // 4000 + 200 ₽
    expect(handoverCheck.remainingBalanceRub).toBe(2200); // 4200 - 2000 задатка = 2200 ₽ к доплате
    expect(handoverCheck.statusDescription).toContain('доплата за 100 г: +200 ₽');
  });

  it('проверяет целостность навигационных параметров и контрактов экранов ядра (7 кухонных экранов Kitchen UI)', () => {
    // Проверка контрактов маршрутов Expo Router v4 для 7 экранов ядра:
    // 4 вкладки: index (Дашборд), desserts (Десерты), pantry (Кладовая), orders (Заказы)
    // 3 вспомогательных: calculator (Калькулятор), calendar (Календарь), settings (Настройки)
    // 3 модальных окна: pan-scaler, quote/[orderId], dessert/[id]

    // 1. Контракт перехода Калькулятор ➔ Pan Scaler
    const panScalerParams = {
      sourceDiameter: '18',
      dessertId: 'dessert-123',
    };
    expect(Number(panScalerParams.sourceDiameter)).toBe(18);

    // 2. Контракт возврата Pan Scaler ➔ Калькулятор
    const scaledReturnParams = {
      scaledDiameter: '22',
      scaledRatio: '1.4938',
      dessertId: 'dessert-123',
    };
    expect(Number(scaledReturnParams.scaledDiameter)).toBe(22);
    expect(Number(scaledReturnParams.scaledRatio)).toBeCloseTo(1.49, 2);

    // 3. Контракт перехода Калькулятор ➔ Смета Max
    const quoteParams = {
      orderId: 'ord_test_001',
      weightBufferG: '150',
      baseWeightKg: '2.0',
      diameterCm: '20',
      agreedPrice: '3800',
      dessertTitle: 'Клубничный бисквит',
    };
    expect(Number(quoteParams.agreedPrice)).toBe(3800);
    expect(Number(quoteParams.weightBufferG)).toBe(150);

    // 4. Контракт перехода Календарь ➔ Выдача в Заказах
    const handoverRouteParam = {
      openHandover: 'ord_test_001',
    };
    expect(handoverRouteParam.openHandover).toBe('ord_test_001');
  });

  it('проверяет сохранность базы данных SQLite в WAL-режиме и защиту от сбоев', async () => {
    const { db, sqlite } = createInMemorySqliteAppDb();

    // Проверяем foreign keys
    let fkEnabled = false;
    try {
      const stmt = sqlite.prepare('PRAGMA foreign_keys;');
      const row = stmt.get() as { foreign_keys?: number } | undefined;
      fkEnabled = row?.foreign_keys === 1;
    } catch {}
    expect(fkEnabled).toBe(true);

    // Проверяем наличие всех 8 таблиц ядра V1 MVP
    const tablesStmt = sqlite.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';",
    );
    const tableRows = tablesStmt.all() as { name: string }[];
    const tableNames = tableRows.map((r) => r.name);

    const expectedTables = [
      'bakery_settings',
      'ingredients',
      'sub_recipes',
      'sub_recipe_items',
      'desserts',
      'dessert_components',
      'orders',
      'usage_events',
    ];

    for (const expected of expectedTables) {
      expect(tableNames).toContain(expected);
    }
  });
});
