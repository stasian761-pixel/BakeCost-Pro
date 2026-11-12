import { describe, expect, it } from 'vitest';
import {
  calculateRecommendedSellingPrice,
  computeDessertFinancials,
  computeOrderInflationImpactFromValues,
  roundCurrency,
  roundUnitCost,
} from '../pricing-math';

describe('pricing-math (VF-003 & VF-006 детерминированная математика)', () => {
  describe('roundCurrency', () => {
    it('устраняет погрешности IEEE 754 при операциях с дробями', () => {
      expect(roundCurrency(0.1 + 0.2)).toBe(0.3);
      expect(roundCurrency(19.99 + 0.01)).toBe(20);
      expect(roundCurrency(1240.504)).toBe(1240.5);
      expect(roundCurrency(1240.506)).toBe(1240.51);
      expect(roundCurrency(-75.126)).toBe(-75.13);
    });

    it('возвращает 0 для нечисловых значений (NaN, Infinity, -Infinity)', () => {
      expect(roundCurrency(Number.NaN)).toBe(0);
      expect(roundCurrency(Number.POSITIVE_INFINITY)).toBe(0);
      expect(roundCurrency(Number.NEGATIVE_INFINITY)).toBe(0);
    });
  });

  describe('roundUnitCost', () => {
    it('округляет удельную стоимость сырья до 4 знаков после запятой', () => {
      expect(roundUnitCost(245 / 180)).toBe(1.3611);
      expect(roundUnitCost(480 / 800)).toBe(0.6);
      expect(roundUnitCost(0)).toBe(0);
    });

    it('возвращает 0 для NaN и Infinity', () => {
      expect(roundUnitCost(Number.NaN)).toBe(0);
      expect(roundUnitCost(Number.POSITIVE_INFINITY)).toBe(0);
      expect(roundUnitCost(Number.NEGATIVE_INFINITY)).toBe(0);
    });
  });

  describe('calculateRecommendedSellingPrice', () => {
    it('округляет розничную цену вверх с шагом 50 ₽', () => {
      // 1000 / (1 - 0.50 - 0.04) = 1000 / 0.46 = 2173.91 -> 2200
      expect(calculateRecommendedSellingPrice(1000, 50, 4)).toBe(2200);
      // 460 / 0.46 = 1000 ровно (без лишних +50 ₽)
      expect(calculateRecommendedSellingPrice(460, 50, 4)).toBe(1000);
    });

    it('возвращает 0 при нулевой или отрицательной полной себестоимости', () => {
      expect(calculateRecommendedSellingPrice(0, 50, 4)).toBe(0);
      expect(calculateRecommendedSellingPrice(-250, 50, 4)).toBe(0);
    });

    it('защищает от деления на 0 и отрицательного делителя (минимальный делитель 0.05)', () => {
      // 1 - 0.96 - 0.06 = -0.02 -> clamp до 0.05 -> 100 / 0.05 = 2000
      expect(calculateRecommendedSellingPrice(100, 96, 6)).toBe(2000);
      expect(calculateRecommendedSellingPrice(100, 100, 0)).toBe(2000);
    });

    it('ограничивает отрицательные проценты маржи и налога до 0', () => {
      // divisor = 1 - 0 - 0 = 1 -> ceil(120 / 50) * 50 = 150
      expect(calculateRecommendedSellingPrice(120, -10, -4)).toBe(150);
    });
  });

  describe('computeDessertFinancials', () => {
    it('рассчитывает себестоимость, розницу, цену за кг, чистую прибыль и доход «в карман» при НПД 4%', () => {
      const result = computeDessertFinancials({
        rawIngredientsCostRub: 600.1,
        packagingCostRub: 280,
        customDecorCostRub: 120.2,
        laborCostRub: 1350, // 3 часа * 450 ₽
        overheadCostRub: 149.7,
        targetMarginPercent: 50,
        taxRatePercent: 4,
        baseWeightKg: 2.0,
      });

      // Себестоимость: 600.1 + 280 + 120.2 + 1350 + 149.7 = 2500.00
      expect(result.calculatedCostPriceRub).toBe(2500);
      // 2500 / 0.46 = 5434.78 -> вверх до 50 -> 5450
      expect(result.recommendedSellingPriceRub).toBe(5450);
      expect(result.sellingPricePerKgRub).toBe(2725);
      // Налог 4% от 5450 = 218.00; чистая прибыль = 5450 - 2500 - 218 = 2732
      expect(result.netProfitRub).toBe(2732);
      // В карман: труд 1350 + чистая прибыль 2732 = 4082
      expect(result.pocketIncomeRub).toBe(4082);
    });

    it('поддерживает НПД 0% и 6% (B2B) и использует fallback веса 1.0 кг при baseWeightKg <= 0', () => {
      const zeroTax = computeDessertFinancials({
        rawIngredientsCostRub: 500,
        packagingCostRub: 280,
        customDecorCostRub: 0,
        laborCostRub: 450,
        overheadCostRub: 70,
        targetMarginPercent: 50,
        taxRatePercent: 0,
        baseWeightKg: 0,
      });

      // Себестоимость = 1300; при 50% маржи и 0% налога: 1300 / 0.5 = 2600
      expect(zeroTax.calculatedCostPriceRub).toBe(1300);
      expect(zeroTax.recommendedSellingPriceRub).toBe(2600);
      // Fallback baseWeight = 1.0
      expect(zeroTax.sellingPricePerKgRub).toBe(2600);
      expect(zeroTax.netProfitRub).toBe(1300);
      expect(zeroTax.pocketIncomeRub).toBe(1750);

      const b2bTax = computeDessertFinancials({
        rawIngredientsCostRub: 500,
        packagingCostRub: 280,
        customDecorCostRub: 0,
        laborCostRub: 450,
        overheadCostRub: 70,
        targetMarginPercent: 50,
        taxRatePercent: 6,
        baseWeightKg: -2,
      });

      // 1300 / 0.44 = 2954.55 -> 3000; налог 6% = 180; прибыль = 3000 - 1300 - 180 = 1520
      expect(b2bTax.recommendedSellingPriceRub).toBe(3000);
      expect(b2bTax.sellingPricePerKgRub).toBe(3000);
      expect(b2bTax.netProfitRub).toBe(1520);
      expect(b2bTax.pocketIncomeRub).toBe(1970);
    });
  });

  describe('computeOrderInflationImpactFromValues', () => {
    it('вычисляет положительную дельту инфляции без изменения согласованной цены', () => {
      const impact = computeOrderInflationImpactFromValues({
        orderId: 'ord_1',
        orderNumber: '#1041',
        clientName: 'Анна',
        dessertId: 'des_1',
        agreedPriceRub: 5000,
        costPriceSnapshotRub: 2200.1,
        currentCalculatedCostRub: 2350.3,
      });

      expect(impact.agreedPriceRub).toBe(5000);
      expect(impact.costPriceSnapshotRub).toBe(2200.1);
      expect(impact.inflationDeltaRub).toBe(150.2);
      expect(impact.originalNetProfitRub).toBe(2799.9);
      expect(impact.adjustedNetProfitRub).toBe(2649.7);
    });

    it('вычисляет отрицательную дельту (выгоду) при удешевлении сырья и поддерживает dessertId = null', () => {
      const impact = computeOrderInflationImpactFromValues({
        orderId: 'ord_2',
        orderNumber: '#1042',
        clientName: 'Иван',
        dessertId: null,
        agreedPriceRub: 3500,
        costPriceSnapshotRub: 1800,
        currentCalculatedCostRub: 1650.25,
      });

      expect(impact.dessertId).toBeNull();
      expect(impact.inflationDeltaRub).toBe(-149.75);
      expect(impact.originalNetProfitRub).toBe(1700);
      expect(impact.adjustedNetProfitRub).toBe(1849.75);
    });
  });
});
