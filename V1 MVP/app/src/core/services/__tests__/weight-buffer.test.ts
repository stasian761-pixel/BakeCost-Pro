import { describe, expect, it } from 'vitest';
import {
  BENTO_WEIGHT_TOLERANCE_GRAMS,
  DEFAULT_WEIGHT_TOLERANCE_GRAMS,
  PASTRY_WEIGHT_TOLERANCE_GRAMS,
  TIERED_CAKE_WEIGHT_TOLERANCE_GRAMS,
  WEIGHT_TOLERANCE_PRESETS,
  calculateHandoverBalance,
  computeWeightToleranceSummary,
  getDefaultToleranceForCategory,
} from '../weight-buffer';

describe('weight-buffer service (VF-007)', () => {
  describe('константы и пресеты', () => {
    it('содержит стандартные значения допуска для кухни (включая 10 г для пирожных/капкейков)', () => {
      expect(PASTRY_WEIGHT_TOLERANCE_GRAMS).toBe(10);
      expect(DEFAULT_WEIGHT_TOLERANCE_GRAMS).toBe(150);
      expect(BENTO_WEIGHT_TOLERANCE_GRAMS).toBe(50);
      expect(TIERED_CAKE_WEIGHT_TOLERANCE_GRAMS).toBe(200);
      expect(WEIGHT_TOLERANCE_PRESETS).toEqual([10, 50, 100, 150, 200]);
    });

    it('возвращает корректный допуск для разных категорий десертов', () => {
      expect(getDefaultToleranceForCategory('bento')).toBe(50);
      expect(getDefaultToleranceForCategory('cupcakes')).toBe(10);
      expect(getDefaultToleranceForCategory('cake')).toBe(150);
      expect(getDefaultToleranceForCategory('cheesecake')).toBe(150);
      expect(getDefaultToleranceForCategory('tart')).toBe(150);
      expect(getDefaultToleranceForCategory('other')).toBe(150);
    });
  });

  describe('computeWeightToleranceSummary', () => {
    it('рассчитывает диапазон допуска и +5% страховой запас сырья для стандартного торта 2.0 кг', () => {
      const summary = computeWeightToleranceSummary(2.0, 150, 5.0);

      expect(summary.targetWeightKg).toBe(2.0);
      expect(summary.toleranceGrams).toBe(150);
      expect(summary.minWeightKg).toBe(1.85); // 2.0 - 0.150
      expect(summary.maxWeightKg).toBe(2.15); // 2.0 + 0.150
      expect(summary.costEvaluationWeightKg).toBe(2.1); // 2.0 * 1.05
      expect(summary.displayToleranceText).toBe('Вес: 2.0 кг (±150 г без доплаты)');
      expect(summary.legalDisclaimerText).toContain('±150 г без изменения согласованной стоимости');
    });

    it('рассчитывает диапазон для бенто-торта 0.5 кг с допуском 50 г', () => {
      const summary = computeWeightToleranceSummary(0.5, 50, 5.0);

      expect(summary.minWeightKg).toBe(0.45);
      expect(summary.maxWeightKg).toBe(0.55);
      expect(summary.costEvaluationWeightKg).toBe(0.525);
      expect(summary.displayToleranceText).toBe('Вес: 0.5 кг (±50 г без доплаты)');
    });

    it('не искажает округлением дробный вес 0.45 кг с допуском 100 г', () => {
      const summary = computeWeightToleranceSummary(0.45, 100, 5.0);
      expect(summary.minWeightKg).toBe(0.35);
      expect(summary.maxWeightKg).toBe(0.55);
      expect(summary.costEvaluationWeightKg).toBe(0.473);
      expect(summary.displayToleranceText).toBe('Вес: 0.45 кг (±100 г без доплаты)');
    });

    it('рассчитывает диапазон для пирожных и капкейков с допуском 10 г и ярусного торта с 200 г', () => {
      const pastrySummary = computeWeightToleranceSummary(0.6, 10, 5.0);
      expect(pastrySummary.minWeightKg).toBe(0.59);
      expect(pastrySummary.maxWeightKg).toBe(0.61);
      expect(pastrySummary.displayToleranceText).toBe('Вес: 0.6 кг (±10 г без доплаты)');

      const tieredSummary = computeWeightToleranceSummary(4.0, 200, 5.0);
      expect(tieredSummary.minWeightKg).toBe(3.8);
      expect(tieredSummary.maxWeightKg).toBe(4.2);
      expect(tieredSummary.displayToleranceText).toBe('Вес: 4.0 кг (±200 г без доплаты)');
    });

    it('корректно обрабатывает штучные изделия с допуском 0 г', () => {
      const summary = computeWeightToleranceSummary(0.6, 0, 0);

      expect(summary.minWeightKg).toBe(0.6);
      expect(summary.maxWeightKg).toBe(0.6);
      expect(summary.displayToleranceText).toBe('Вес: 0.6 кг (поштучно)');
      expect(summary.legalDisclaimerText).toBe('Ручная работа: штучный кондитерский расчет.');
    });

    it('защищает от отрицательных и нулевых значений веса', () => {
      const summary = computeWeightToleranceSummary(0, -50, -10);

      expect(summary.targetWeightKg).toBeGreaterThanOrEqual(0.01);
      expect(summary.minWeightKg).toBeGreaterThanOrEqual(0.01);
      expect(summary.toleranceGrams).toBe(0);
    });
  });

  describe('calculateHandoverBalance', () => {
    const agreedPrice = 4000;
    const depositPaid = 2000;
    const targetWeight = 2.0;
    const pricePerKg = 2000;

    it('фактический вес точно совпадает с целевым (2.0 кг): доплата = согласованный остаток', () => {
      const result = calculateHandoverBalance(
        agreedPrice,
        depositPaid,
        targetWeight,
        2.0,
        150,
        pricePerKg,
      );

      expect(result.weightDeltaGrams).toBe(0);
      expect(result.isWithinTolerance).toBe(true);
      expect(result.excessGrams).toBe(0);
      expect(result.excessSurchargeRub).toBe(0);
      expect(result.finalRecalculatedTotalRub).toBe(agreedPrice);
      expect(result.remainingBalanceRub).toBe(2000);
      expect(result.statusBadge).toBe('within_tolerance');
    });

    it('фактический вес с легким перевесом (+80 г, в пределах ±150 г): цена не меняется', () => {
      const result = calculateHandoverBalance(
        agreedPrice,
        depositPaid,
        targetWeight,
        2.08,
        150,
        pricePerKg,
      );

      expect(result.weightDeltaGrams).toBe(80);
      expect(result.isWithinTolerance).toBe(true);
      expect(result.excessSurchargeRub).toBe(0);
      expect(result.finalRecalculatedTotalRub).toBe(agreedPrice);
      expect(result.remainingBalanceRub).toBe(2000);
      expect(result.statusBadge).toBe('within_tolerance');
    });

    it('фактический вес на грани допуска (+150 г): цена не меняется', () => {
      const result = calculateHandoverBalance(
        agreedPrice,
        depositPaid,
        targetWeight,
        2.15,
        150,
        pricePerKg,
      );

      expect(result.weightDeltaGrams).toBe(150);
      expect(result.isWithinTolerance).toBe(true);
      expect(result.finalRecalculatedTotalRub).toBe(agreedPrice);
      expect(result.remainingBalanceRub).toBe(2000);
    });

    it('фактический вес с перевесом свыше допуска (+250 г при допуске 150 г): доплата за 100 г по цене 2000 ₽/кг (+200 ₽)', () => {
      const result = calculateHandoverBalance(
        agreedPrice,
        depositPaid,
        targetWeight,
        2.25,
        150,
        pricePerKg,
      );

      expect(result.weightDeltaGrams).toBe(250);
      expect(result.isWithinTolerance).toBe(false);
      expect(result.excessGrams).toBe(100);
      expect(result.excessSurchargeRub).toBe(200); // 0.1 кг * 2000 ₽
      expect(result.finalRecalculatedTotalRub).toBe(4200);
      expect(result.remainingBalanceRub).toBe(2200); // 4200 - 2000
      expect(result.statusBadge).toBe('excess');
      expect(result.statusDescription).toContain('Перевес +250 г (доплата за 100 г: +200 ₽)');
    });

    it('перевес свыше допуска без указания цены за кг не добавляет автоматическую доплату', () => {
      const result = calculateHandoverBalance(agreedPrice, depositPaid, targetWeight, 2.3, 150);

      expect(result.weightDeltaGrams).toBe(300);
      expect(result.isWithinTolerance).toBe(false);
      expect(result.excessGrams).toBe(150);
      expect(result.excessSurchargeRub).toBe(0);
      expect(result.finalRecalculatedTotalRub).toBe(agreedPrice);
      expect(result.remainingBalanceRub).toBe(2000);
      expect(result.statusDescription).toContain('Перевес +300 г (свыше нормы на 150 г)');
    });

    it('недовес в пределах нормы (-100 г при норме ±150 г): в пределах нормы, стоимость не меняется', () => {
      const result = calculateHandoverBalance(
        agreedPrice,
        depositPaid,
        targetWeight,
        1.9,
        150,
        pricePerKg,
      );

      expect(result.weightDeltaGrams).toBe(-100);
      expect(result.isWithinTolerance).toBe(true);
      expect(result.finalRecalculatedTotalRub).toBe(agreedPrice);
      expect(result.remainingBalanceRub).toBe(2000);
      expect(result.statusBadge).toBe('within_tolerance');
    });

    it('недовес свыше допуска (-250 г при норме ±150 г): статус deficit', () => {
      const result = calculateHandoverBalance(
        agreedPrice,
        depositPaid,
        targetWeight,
        1.75,
        150,
        pricePerKg,
      );

      expect(result.weightDeltaGrams).toBe(-250);
      expect(result.isWithinTolerance).toBe(false);
      expect(result.deficitGrams).toBe(100);
      expect(result.statusBadge).toBe('deficit');
      expect(result.statusDescription).toContain('Недовес -250 г (ниже нормы на 100 г)');
    });

    it('если задаток уже 100%, остаток к доплате равен 0 при нормальном весе', () => {
      const result = calculateHandoverBalance(agreedPrice, agreedPrice, targetWeight, 2.05, 150);

      expect(result.remainingBalanceRub).toBe(0);
    });

    it('корректно применяет допуск 10 г для пирожных/капкейков при выдаче заказа', () => {
      const within = calculateHandoverBalance(2550, 1275, 0.6, 0.608, 10, 4250);
      expect(within.isWithinTolerance).toBe(true);
      expect(within.excessSurchargeRub).toBe(0);

      const excess = calculateHandoverBalance(2550, 1275, 0.6, 0.625, 10, 4000);
      expect(excess.isWithinTolerance).toBe(false);
      expect(excess.excessGrams).toBe(15); // 25 г - 10 г
      expect(excess.excessSurchargeRub).toBe(60); // 0.015 * 4000
    });
  });
});
