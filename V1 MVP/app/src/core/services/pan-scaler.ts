import { computeDessertFinancials, roundCurrency } from '@/core/services/pricing-math';

/**
 * Движок масштабирования кондитерских форм Pan Scaler и конвертер яиц (VF-008).
 *
 * Реализует квадратичное масштабирование площадей форм (K = S₂ / S₁),
 * конвертацию дробных яиц в целые штуки с рекомендациями по муке и меланжу,
 * а также валидацию кухонной геометрии форм (5–100 см).
 */

export type PanShape = 'round' | 'square' | 'rectangle';

export interface PanDimensions {
  shape?: PanShape;
  d?: number; // диаметр круглой формы (см)
  w?: number; // ширина прямоугольной или сторона квадратной формы (см)
  h?: number; // длина/высота прямоугольной формы (см)
}

export type EggCategory = 'C0' | 'C1' | 'C2';

export const EGG_WEIGHTS: Record<EggCategory, number> = {
  C0: 55, // граммов меланжа без скорлупы
  C1: 48,
  C2: 42,
};

export const MIN_PAN_DIMENSION_CM = 5;
export const MAX_PAN_DIMENSION_CM = 100;

export const STANDARD_DIAMETER_PRESETS = [14, 16, 18, 20, 22, 24, 26, 28] as const;

export interface EggRecommendation {
  rawEggs: number;
  wholeEggs: number;
  excessEggFraction: number;
  extraFlourGrams: number;
  melangeGrams: number;
  formattedTip: string;
}

export interface ScaledIngredient {
  id: string;
  name: string;
  originalQuantity: number;
  scaledQuantity: number;
  unit: string;
  isEgg: boolean;
  eggRecommendation?: EggRecommendation;
}

export interface PanScalingSummary {
  ratio: number;
  percentageChange: number; // например +89.06 или -36.00
  sourceAreaCm2: number;
  targetAreaCm2: number;
  isSameSize: boolean;
  displayRatioText: string;
}

export const DEFAULT_PAN_SCALER_RECIPE: {
  id: string;
  name: string;
  quantity: number;
  unit: string;
}[] = [
  { id: 'psr_flour', name: 'Мука пшеничная в/с', quantity: 120, unit: 'г' },
  { id: 'psr_sugar', name: 'Сахар белый', quantity: 100, unit: 'г' },
  { id: 'psr_eggs', name: 'Яйца куриные С0', quantity: 4, unit: 'шт' },
  { id: 'psr_butter', name: 'Сливочное масло 82.5%', quantity: 80, unit: 'г' },
  { id: 'psr_curd', name: 'Творожный сыр Cremette', quantity: 400, unit: 'г' },
  { id: 'psr_cream', name: 'Сливки животные 33%', quantity: 200, unit: 'мл' },
];

/**
 * Валидация кухонных размеров формы (от 5 до 100 см).
 */
export function validatePanDimension(val?: number): boolean {
  return (
    typeof val === 'number' &&
    !Number.isNaN(val) &&
    val >= MIN_PAN_DIMENSION_CM &&
    val <= MAX_PAN_DIMENSION_CM
  );
}

/**
 * Вычисляет площадь формы в квадратных сантиметрах.
 */
export function calculatePanArea(
  shape: PanShape,
  dim: { d?: number; w?: number; h?: number },
): number {
  if (shape === 'round') {
    const d = dim.d;
    if (typeof d !== 'number' || !validatePanDimension(d)) {
      throw new Error(
        `Некорректный диаметр круглой формы: ${d} см (допустимый диапазон: от ${MIN_PAN_DIMENSION_CM} до ${MAX_PAN_DIMENSION_CM} см)`,
      );
    }
    const radius = d / 2;
    return Math.PI * radius * radius;
  }

  if (shape === 'square') {
    const w = dim.w;
    if (typeof w !== 'number' || !validatePanDimension(w)) {
      throw new Error(
        `Некорректная сторона квадратной формы: ${w} см (допустимый диапазон: от ${MIN_PAN_DIMENSION_CM} до ${MAX_PAN_DIMENSION_CM} см)`,
      );
    }
    return w * w;
  }

  if (shape === 'rectangle') {
    const w = dim.w;
    const h = dim.h;
    if (
      typeof w !== 'number' ||
      typeof h !== 'number' ||
      !validatePanDimension(w) ||
      !validatePanDimension(h)
    ) {
      throw new Error(
        `Некорректные стороны прямоугольной формы: ${w}x${h} см (допустимый диапазон: от ${MIN_PAN_DIMENSION_CM} до ${MAX_PAN_DIMENSION_CM} см)`,
      );
    }
    return w * h;
  }

  throw new Error(`Неподдерживаемая геометрия формы: ${String(shape)}`);
}

/**
 * Вычисляет коэффициент масштабирования K = S₂ / S₁ с точностью до 4 знаков.
 */
export function computeScalingFactor(
  sourceShape: PanShape,
  sourceDim: { d?: number; w?: number; h?: number },
  targetShape: PanShape,
  targetDim: { d?: number; w?: number; h?: number },
): number {
  const s1 = calculatePanArea(sourceShape, sourceDim);
  const s2 = calculatePanArea(targetShape, targetDim);
  return Number((s2 / s1).toFixed(4));
}

/**
 * Возвращает расширенную кулинарную сводку масштабирования форм.
 */
export function computePanScalingSummary(
  sourceShape: PanShape,
  sourceDim: { d?: number; w?: number; h?: number },
  targetShape: PanShape,
  targetDim: { d?: number; w?: number; h?: number },
): PanScalingSummary {
  const s1 = calculatePanArea(sourceShape, sourceDim);
  const s2 = calculatePanArea(targetShape, targetDim);
  const ratio = Number((s2 / s1).toFixed(4));
  const percentageChange = Number((((s2 - s1) / s1) * 100).toFixed(2));
  const isSameSize = Math.abs(ratio - 1.0) < 0.0001;

  let displayRatioText: string;
  if (isSameSize) {
    displayRatioText = '×1.00 (Формы одинакового размера, пересчет не требуется)';
  } else {
    const sign = percentageChange > 0 ? '+' : '';
    displayRatioText = `×${ratio.toFixed(2)} (${sign}${Math.round(percentageChange)}%)`;
  }

  return {
    ratio,
    percentageChange,
    sourceAreaCm2: Number(s1.toFixed(2)),
    targetAreaCm2: Number(s2.toFixed(2)),
    isSameSize,
    displayRatioText,
  };
}

/**
 * Проверяет, является ли ингредиент яйцами (по единице измерения 'pcs'/'шт' или названию).
 */
export function isEggIngredient(item: { name: string; unit: string }): boolean {
  const unitLower = item.unit.toLowerCase().trim();
  const nameLower = item.name.toLowerCase();
  return (
    unitLower === 'pcs' ||
    unitLower === 'шт' ||
    unitLower === 'штука' ||
    unitLower === 'штук' ||
    nameLower.includes('яйц') ||
    nameLower.includes('яйцо')
  );
}

/**
 * Вычисляет умную рекомендацию по округлению яиц (VF-008 Smart Egg Converter).
 * Если передан targetMelangeGrams — сохраняет неизменную массу яйца рецепта,
 * пересчитывая целые штуки под выбранную категорию (C0, C1 или C2).
 */
export function computeEggRecommendation(
  rawScaledEggs: number,
  eggCategory: EggCategory = 'C0',
  targetMelangeGrams?: number,
): EggRecommendation {
  const eggGramsPerUnit = EGG_WEIGHTS[eggCategory];
  const melangeGrams = targetMelangeGrams ?? Math.round(rawScaledEggs * eggGramsPerUnit);
  const wholeEggs = Math.round(rawScaledEggs);
  const excessEggFraction = Number((wholeEggs - rawScaledEggs).toFixed(2));

  // Граничные случаи: если получилось меньше 1 яйца (например, 0.4 шт)
  if (rawScaledEggs < 1.0) {
    return {
      rawEggs: Number(rawScaledEggs.toFixed(2)),
      wholeEggs: Math.max(1, wholeEggs),
      excessEggFraction,
      extraFlourGrams: 0,
      melangeGrams,
      formattedTip: `Используйте 1 яйцо C2 или отмерьте ${melangeGrams} г меланжа`,
    };
  }

  // Если округлили вверх более чем на +0.25 яйца:
  // добавляем рекомендацию +15 г муки на каждые 0.3 яйца
  let extraFlourGrams = 0;
  if (excessEggFraction > 0.25) {
    extraFlourGrams = Math.max(15, Math.round(excessEggFraction / 0.3) * 15);
  }

  const flourTip = extraFlourGrams > 0 ? ` (+${extraFlourGrams} г муки)` : '';
  const formattedTip = `${wholeEggs} шт целых${flourTip} или ${melangeGrams} г меланжа (${eggCategory})`;

  return {
    rawEggs: Number(rawScaledEggs.toFixed(2)),
    wholeEggs,
    excessEggFraction,
    extraFlourGrams,
    melangeGrams,
    formattedTip,
  };
}

/**
 * Масштабирует список ингредиентов по коэффициенту ratio с кулинарным
 * сохранением влажности/меланжа и пересчетом количества яиц под категорию C0/C1/C2.
 */
export function scaleRecipe(
  items: { id: string; name: string; quantity: number; unit: string }[],
  ratio: number,
  eggCategory: EggCategory = 'C0',
): ScaledIngredient[] {
  return items.map((item) => {
    const isEgg = isEggIngredient(item);
    const rawScaled = item.quantity * ratio;

    if (isEgg) {
      // 1. Базовая категория яиц из названия рецепта (по умолчанию C0: 55 г или C1: 48 г)
      const baseCategory: EggCategory =
        item.name.includes('С1') || item.name.includes('C1')
          ? 'C1'
          : item.name.includes('С2') || item.name.includes('C2')
            ? 'C2'
            : 'C0';
      const baseEggWeight = EGG_WEIGHTS[baseCategory];

      // 2. Требуемая масса яиц (меланж) для смасштабированного десерта (инвариант рецепта)
      const targetMelangeGrams = Math.round(item.quantity * ratio * baseEggWeight);

      // 3. Расчет количества целых яиц под размер выбранной кондитером категории
      const targetEggWeight = EGG_WEIGHTS[eggCategory];
      const rawTargetEggs = targetMelangeGrams / targetEggWeight;

      const rec = computeEggRecommendation(rawTargetEggs, eggCategory, targetMelangeGrams);
      return {
        id: item.id,
        name: item.name,
        originalQuantity: item.quantity,
        scaledQuantity: rec.wholeEggs,
        unit: 'шт',
        isEgg: true,
        eggRecommendation: rec,
      };
    }

    return {
      id: item.id,
      name: item.name,
      originalQuantity: item.quantity,
      scaledQuantity: Math.round(rawScaled),
      unit: item.unit,
      isEgg: false,
    };
  });
}

export interface ScaledDessertCostInput {
  baseWeightKg: number;
  rawIngredientsCostRub: number;
  packagingCostRub: number;
  customDecorCostRub: number;
  laborCostRub: number;
  overheadCostRub: number;
  targetMarginPercent: number;
  taxRatePercent: number;
  currentSellingPriceRub: number;
  ratio: number;
}

export interface ScaledDessertCostResult {
  scaledWeightKg: number;
  scaledRawIngredientsCostRub: number;
  scaledCostPriceRub: number;
  scaledSellingPriceRub: number;
  priceDeltaRub: number;
  scaledNetProfitRub: number;
  scaledPocketIncomeRub: number;
}

/**
 * Пересчитывает вес, себестоимость, цену продажи и прибыль десерта при изменении формы на коэффициент K.
 * Синхронизировано с логикой расчёта в CalculatorScreen.
 */
export function computeScaledDessertFinancials(
  input: ScaledDessertCostInput,
): ScaledDessertCostResult {
  const safeRatio = input.ratio > 0 && Number.isFinite(input.ratio) ? input.ratio : 1;
  const scaledWeightKg = Math.max(0.1, Number((input.baseWeightKg * safeRatio).toFixed(2)));
  const scaledRawIngredientsCostRub = roundCurrency(
    Math.max(0, input.rawIngredientsCostRub * safeRatio),
  );

  const financials = computeDessertFinancials({
    rawIngredientsCostRub: scaledRawIngredientsCostRub,
    packagingCostRub: input.packagingCostRub,
    customDecorCostRub: input.customDecorCostRub,
    laborCostRub: input.laborCostRub,
    overheadCostRub: input.overheadCostRub,
    targetMarginPercent: input.targetMarginPercent,
    taxRatePercent: input.taxRatePercent,
    baseWeightKg: scaledWeightKg,
  });

  return {
    scaledWeightKg,
    scaledRawIngredientsCostRub,
    scaledCostPriceRub: financials.calculatedCostPriceRub,
    scaledSellingPriceRub: financials.recommendedSellingPriceRub,
    priceDeltaRub: roundCurrency(
      financials.recommendedSellingPriceRub - input.currentSellingPriceRub,
    ),
    scaledNetProfitRub: financials.netProfitRub,
    scaledPocketIncomeRub: financials.pocketIncomeRub,
  };
}
