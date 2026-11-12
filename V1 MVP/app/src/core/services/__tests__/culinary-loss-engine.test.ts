import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BISCUIT_LOSS_CONFIG,
  SUB_RECIPE_CATEGORY_LOSS_PRESETS,
  type SubRecipeCategory,
  ZERO_LOSS_CONFIG,
  calculateRawBatchWeight,
  computeCulinaryLosses,
  getDefaultLossConfigForCategory,
  inferRawBatchWeightFromNetOutput,
} from '../culinary-loss-engine';

describe('CulinaryLossEngine (VF-004: Упёк и срезка бисквита)', () => {
  it('корректно рассчитывает эталонные кулинарные потери бисквита (упёк 10%, срезка 12%)', () => {
    // 700 г сырого замеса себестоимостью 220 ₽
    const result = computeCulinaryLosses(220, 700, DEFAULT_BISCUIT_LOSS_CONFIG);

    // Выход полезного бисквита: 700 * 0.90 * 0.88 = 554.4 г -> 554 г
    expect(result.rawBatchWeightGrams).toBe(700);
    expect(result.netOutputWeightGrams).toBe(554);

    // Стоимость сырья не меняется, но удорожание K_loss = 1 / (0.9 * 0.88) = 1.2626 (+26.3%)
    expect(result.rawCostRub).toBe(220);
    expect(result.netCostRub).toBe(220);
    expect(result.lossMultiplier).toBe(1.2626);
    expect(result.totalLossPercentage).toBe(20.8);

    // Себестоимость за 100 г готового бисквита: (220 / 554) * 100 = 39.71 ₽
    expect(result.costPer100gRub).toBe(39.71);
    // Дельта скрытых потерь: 220 * 0.2626 = 57.77 ₽
    expect(result.deltaRub).toBe(57.77);
  });

  it('для кремов и конфи с нулевыми потерями выход равен сырому весу', () => {
    const result = computeCulinaryLosses(500, 1000, ZERO_LOSS_CONFIG);

    expect(result.rawBatchWeightGrams).toBe(1000);
    expect(result.netOutputWeightGrams).toBe(1000);
    expect(result.lossMultiplier).toBe(1);
    expect(result.totalLossPercentage).toBe(0);
    expect(result.costPer100gRub).toBe(50.0);
    expect(result.deltaRub).toBe(0);
  });

  it('ограничивает коэффициенты потерь диапазоном 0% .. 30% (clamping)', () => {
    // Отрицательные значения -> 0%
    const underflow = computeCulinaryLosses(100, 500, { bakeLossPct: -10, trimLossPct: -5 });
    expect(underflow.lossMultiplier).toBe(1);
    expect(underflow.totalLossPercentage).toBe(0);

    // Значения выше 30% -> 30%
    const overflow = computeCulinaryLosses(100, 1000, { bakeLossPct: 45, trimLossPct: 50 });
    // Y = 0.70 * 0.70 = 0.49
    expect(overflow.netOutputWeightGrams).toBe(490);
    expect(overflow.totalLossPercentage).toBe(51.0);
  });

  it('calculateRawBatchWeight точно пересчитывает яйца в штуках (по 55 г) и миллилитры', () => {
    const total = calculateRawBatchWeight([
      { quantity: 200, unitType: 'g' }, // 200 г муки
      { quantity: 150, unitType: 'g' }, // 150 г сахара
      { quantity: 4, unitType: 'pcs', pieceWeightG: 55 }, // 4 яйца С1 = 220 г
      { quantity: 100, unitType: 'ml' }, // 100 мл молока = 100 г
    ]);

    expect(total).toBe(670);
  });

  it('calculateRawBatchWeight использует дефолтные 55 г для яиц без явного pieceWeightG', () => {
    const total = calculateRawBatchWeight([
      { quantity: 3, unitType: 'pcs' }, // 3 * 55 = 165 г
    ]);

    expect(total).toBe(165);
  });

  it('возвращает пресеты потерь по категории полуфабриката: бисквит 10/12, кремы и начинки 0/0', () => {
    expect(getDefaultLossConfigForCategory('sponge')).toEqual({
      bakeLossPct: 10,
      trimLossPct: 12,
    });

    const zeroCategories: SubRecipeCategory[] = [
      'cream',
      'confit',
      'caramel',
      'crunch',
      'syrup',
      'other',
    ];
    for (const cat of zeroCategories) {
      expect(getDefaultLossConfigForCategory(cat)).toEqual({
        bakeLossPct: 0,
        trimLossPct: 0,
      });
      expect(SUB_RECIPE_CATEGORY_LOSS_PRESETS[cat]).toEqual(ZERO_LOSS_CONFIG);
    }

    // Возвращает свежий объект, не мутирующий константы
    const mutable = getDefaultLossConfigForCategory('sponge');
    mutable.bakeLossPct = 25;
    expect(DEFAULT_BISCUIT_LOSS_CONFIG.bakeLossPct).toBe(10);
  });

  it('inferRawBatchWeightFromNetOutput идемпотентно восстанавливает исходный сырой замес', () => {
    const rawWeight = inferRawBatchWeightFromNetOutput(800, 10, 12);
    const recomputed = computeCulinaryLosses(300, rawWeight, { bakeLossPct: 10, trimLossPct: 12 });
    expect(recomputed.netOutputWeightGrams).toBe(800);

    const zeroLossRecalc = computeCulinaryLosses(300, rawWeight, {
      bakeLossPct: 0,
      trimLossPct: 0,
    });
    expect(zeroLossRecalc.netOutputWeightGrams).toBe(1010);
  });
});
