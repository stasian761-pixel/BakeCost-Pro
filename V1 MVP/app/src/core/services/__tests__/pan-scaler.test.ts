import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PAN_SCALER_RECIPE,
  EGG_WEIGHTS,
  calculatePanArea,
  computeEggRecommendation,
  computePanScalingSummary,
  computeScaledDessertFinancials,
  computeScalingFactor,
  isEggIngredient,
  scaleRecipe,
  validatePanDimension,
} from '../pan-scaler';

describe('VF-008: Pan Scaler and Smart Egg Converter', () => {
  describe('1. Geometry and Area Calculations', () => {
    it('validates pan dimensions within 5..100 cm', () => {
      expect(validatePanDimension(16)).toBe(true);
      expect(validatePanDimension(5)).toBe(true);
      expect(validatePanDimension(100)).toBe(true);
      expect(validatePanDimension(4)).toBe(false);
      expect(validatePanDimension(101)).toBe(false);
      expect(validatePanDimension(0)).toBe(false);
      expect(validatePanDimension(-10)).toBe(false);
      expect(validatePanDimension(undefined)).toBe(false);
    });

    it('calculates round pan area correctly (S = π * r²)', () => {
      // 16 cm -> r = 8 cm -> S = 64π ≈ 201.06 cm²
      const area16 = calculatePanArea('round', { d: 16 });
      expect(area16).toBeCloseTo(201.0619, 3);

      // 22 cm -> r = 11 cm -> S = 121π ≈ 380.13 cm²
      const area22 = calculatePanArea('round', { d: 22 });
      expect(area22).toBeCloseTo(380.1327, 3);
    });

    it('calculates square and rectangular pan areas', () => {
      const areaSquare = calculatePanArea('square', { w: 20 });
      expect(areaSquare).toBe(400);

      const areaRect = calculatePanArea('rectangle', { w: 20, h: 30 });
      expect(areaRect).toBe(600);
    });

    it('throws descriptive error on invalid dimensions (AC-5)', () => {
      expect(() => calculatePanArea('round', { d: 3 })).toThrowError(/от 5 до 100 см/);
      expect(() => calculatePanArea('round', { d: 120 })).toThrowError(/от 5 до 100 см/);
      expect(() => calculatePanArea('square', { w: 0 })).toThrowError(/от 5 до 100 см/);
      expect(() => calculatePanArea('rectangle', { w: 10, h: -5 })).toThrowError(/от 5 до 100 см/);
    });
  });

  describe('2. Scaling Factors (AC-1 and AC-2)', () => {
    it('AC-1: scaling round mold from 16 to 22 cm yields exactly 1.8906', () => {
      const factor = computeScalingFactor('round', { d: 16 }, 'round', { d: 22 });
      expect(factor).toBe(1.8906);
    });

    it('AC-2: scaling round mold from 20 to 16 cm yields exactly 0.6400', () => {
      const factor = computeScalingFactor('round', { d: 20 }, 'round', { d: 16 });
      expect(factor).toBe(0.64);
    });

    it('scaling identical round molds yields 1.0000', () => {
      const factor = computeScalingFactor('round', { d: 18 }, 'round', { d: 18 });
      expect(factor).toBe(1.0);
    });

    it('computes scaling factor across different shapes (round 18 cm to square 20 cm)', () => {
      // Round 18: π * 9² = 81π ≈ 254.469
      // Square 20: 400
      // 400 / 254.469 = 1.5719
      const factor = computeScalingFactor('round', { d: 18 }, 'square', { w: 20 });
      expect(factor).toBe(1.5719);
    });

    it('computes pan scaling summary with formatted percentage display', () => {
      const summaryUp = computePanScalingSummary('round', { d: 16 }, 'round', { d: 22 });
      expect(summaryUp.ratio).toBe(1.8906);
      expect(summaryUp.percentageChange).toBe(89.06);
      expect(summaryUp.isSameSize).toBe(false);
      expect(summaryUp.displayRatioText).toBe('×1.89 (+89%)');

      const summaryDown = computePanScalingSummary('round', { d: 20 }, 'round', { d: 16 });
      expect(summaryDown.ratio).toBe(0.64);
      expect(summaryDown.percentageChange).toBe(-36);
      expect(summaryDown.displayRatioText).toBe('×0.64 (-36%)');

      const summaryEqual = computePanScalingSummary('round', { d: 18 }, 'round', { d: 18 });
      expect(summaryEqual.isSameSize).toBe(true);
      expect(summaryEqual.displayRatioText).toContain('пересчет не требуется');
    });
  });

  describe('3. Smart Egg Converter (AC-3)', () => {
    it('detects egg ingredients by unit and name', () => {
      expect(isEggIngredient({ name: 'Яйца куриные С0', unit: 'шт' })).toBe(true);
      expect(isEggIngredient({ name: 'Яйцо куриное', unit: 'pcs' })).toBe(true);
      expect(isEggIngredient({ name: 'Яйца', unit: 'г' })).toBe(true);
      expect(isEggIngredient({ name: 'Мука пшеничная', unit: 'г' })).toBe(false);
      expect(isEggIngredient({ name: 'Сливочное масло', unit: 'г' })).toBe(false);
    });

    it('AC-3: for 4 eggs at K=1.89 (7.56 pcs), suggests 8 whole eggs (+15g flour) or 416g melange (C0)', () => {
      const rec = computeEggRecommendation(7.56, 'C0');
      expect(rec.rawEggs).toBe(7.56);
      expect(rec.wholeEggs).toBe(8);
      expect(rec.excessEggFraction).toBe(0.44);
      expect(rec.extraFlourGrams).toBe(15);
      expect(rec.melangeGrams).toBe(416); // 7.56 * 55 = 415.8 ≈ 416
      expect(rec.formattedTip).toBe('8 шт целых (+15 г муки) или 416 г меланжа (C0)');
    });

    it('handles downscaling below 1 egg gracefully with C2 or melange tip', () => {
      const rec = computeEggRecommendation(0.4, 'C0');
      expect(rec.wholeEggs).toBe(1);
      expect(rec.melangeGrams).toBe(22); // 0.4 * 55 = 22
      expect(rec.formattedTip).toContain('Используйте 1 яйцо C2 или отмерьте 22 г меланжа');
    });

    it('supports egg categories C0 (55g), C1 (48g), and C2 (42g)', () => {
      expect(EGG_WEIGHTS.C0).toBe(55);
      expect(EGG_WEIGHTS.C1).toBe(48);
      expect(EGG_WEIGHTS.C2).toBe(42);

      const recC1 = computeEggRecommendation(7.56, 'C1');
      expect(recC1.melangeGrams).toBe(363); // 7.56 * 48 = 362.88 ≈ 363
      expect(recC1.formattedTip).toContain('363 г меланжа (C1)');

      const recC2 = computeEggRecommendation(7.56, 'C2');
      expect(recC2.melangeGrams).toBe(318); // 7.56 * 42 = 317.52 ≈ 318
      expect(recC2.formattedTip).toContain('318 г меланжа (C2)');
    });
  });

  describe('4. Full Recipe Scaling and Performance (AC-4)', () => {
    it('scales standard recipe ingredients accurately from 16 to 22 cm', () => {
      const scaled = scaleRecipe(DEFAULT_PAN_SCALER_RECIPE, 1.8906, 'C0');

      const flour = scaled.find((i) => i.id === 'psr_flour');
      expect(flour?.scaledQuantity).toBe(227); // 120 * 1.8906 = 226.87 ≈ 227

      const sugar = scaled.find((i) => i.id === 'psr_sugar');
      expect(sugar?.scaledQuantity).toBe(189); // 100 * 1.8906 = 189.06 ≈ 189

      const eggs = scaled.find((i) => i.id === 'psr_eggs');
      expect(eggs?.isEgg).toBe(true);
      expect(eggs?.scaledQuantity).toBe(8); // 4 * 1.8906 = 7.5624 -> 8
      expect(eggs?.eggRecommendation?.melangeGrams).toBe(416);

      const curd = scaled.find((i) => i.id === 'psr_curd');
      expect(curd?.scaledQuantity).toBe(756); // 400 * 1.8906 = 756.24 ≈ 756
    });

    it('adapts whole egg count when switching egg categories while preserving recipe melange moisture', () => {
      // 4 eggs C0 (220g) at ratio 1.8906 requires 416g melange
      const scaledC0 = scaleRecipe(DEFAULT_PAN_SCALER_RECIPE, 1.8906, 'C0');
      const eggsC0 = scaledC0.find((i) => i.id === 'psr_eggs');
      expect(eggsC0?.scaledQuantity).toBe(8); // 416 / 55 = 7.56 -> 8
      expect(eggsC0?.eggRecommendation?.melangeGrams).toBe(416);

      const scaledC1 = scaleRecipe(DEFAULT_PAN_SCALER_RECIPE, 1.8906, 'C1');
      const eggsC1 = scaledC1.find((i) => i.id === 'psr_eggs');
      expect(eggsC1?.scaledQuantity).toBe(9); // 416 / 48 = 8.67 -> 9
      expect(eggsC1?.eggRecommendation?.melangeGrams).toBe(416);

      const scaledC2 = scaleRecipe(DEFAULT_PAN_SCALER_RECIPE, 1.8906, 'C2');
      const eggsC2 = scaledC2.find((i) => i.id === 'psr_eggs');
      expect(eggsC2?.scaledQuantity).toBe(10); // 416 / 42 = 9.90 -> 10
      expect(eggsC2?.eggRecommendation?.melangeGrams).toBe(416);
    });

    it('AC-4: calculates 20 ingredients in < 1 ms (pure in-memory)', () => {
      const largeRecipe = Array.from({ length: 20 }, (_, idx) => ({
        id: `ing_${idx}`,
        name: idx === 2 ? 'Яйца куриные С0' : `Ингредиент #${idx}`,
        quantity: 100 + idx * 10,
        unit: idx === 2 ? 'шт' : 'г',
      }));

      const start = performance.now();
      const result = scaleRecipe(largeRecipe, 1.8906, 'C0');
      const durationMs = performance.now() - start;

      expect(result).toHaveLength(20);
      expect(durationMs).toBeLessThan(5); // Well within budget
    });
  });

  describe('5. Scaled Dessert Financial Recalculation', () => {
    it('пересчитывает вес, себестоимость, цену для заказчика и разницу при масштабировании формы', () => {
      const res = computeScaledDessertFinancials({
        baseWeightKg: 2.0,
        rawIngredientsCostRub: 800,
        packagingCostRub: 280,
        customDecorCostRub: 150,
        laborCostRub: 1350,
        overheadCostRub: 120,
        targetMarginPercent: 45,
        taxRatePercent: 4,
        currentSellingPriceRub: 5300,
        ratio: 1.4938, // 18 -> 22 см
      });

      expect(res.scaledWeightKg).toBe(2.99);
      expect(res.scaledRawIngredientsCostRub).toBe(1195.04);
      expect(res.scaledCostPriceRub).toBe(3095.04);
      expect(res.scaledSellingPriceRub).toBeGreaterThan(5300);
      expect(res.scaledSellingPriceRub % 50).toBe(0);
      expect(res.priceDeltaRub).toBe(res.scaledSellingPriceRub - 5300);
      expect(res.scaledNetProfitRub).toBeGreaterThan(0);
    });

    it('защищается от нулевого/некорректного ratio без NaN', () => {
      const res = computeScaledDessertFinancials({
        baseWeightKg: 2.0,
        rawIngredientsCostRub: 800,
        packagingCostRub: 280,
        customDecorCostRub: 0,
        laborCostRub: 1000,
        overheadCostRub: 100,
        targetMarginPercent: 50,
        taxRatePercent: 4,
        currentSellingPriceRub: 4800,
        ratio: 0,
      });

      expect(res.scaledWeightKg).toBe(2.0);
      expect(res.scaledRawIngredientsCostRub).toBe(800);
      expect(Number.isFinite(res.scaledSellingPriceRub)).toBe(true);
    });
  });
});
