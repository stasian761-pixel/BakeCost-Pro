/**
 * Сервисный модуль расчета технологических потерь выпечки (VF-004: Упёк и срезка).
 *
 * Устраняет системную ошибку кондитеров, калькулирующих себестоимость по сырому замесу:
 * 1. Упёк в печи (Oven Shrinkage): испарение влаги (по умолчанию 10%).
 * 2. Срезка купола (Dome Trimming): технологическое выравнивание ярусов (по умолчанию 12%).
 *
 * Финансовый эффект: суммарная потеря массы ~20.8%, что повышает удельную себестоимость
 * полезного бисквита на +26.3% (K_loss = 1.2626).
 */

export type SubRecipeCategory =
  | 'sponge'
  | 'cream'
  | 'confit'
  | 'caramel'
  | 'crunch'
  | 'syrup'
  | 'other';

export interface CulinaryLossConfig {
  bakeLossPct: number; // 0..30% (потери влаги при выпечке)
  trimLossPct: number; // 0..30% (срезка купола и подпеченных боков)
}

export interface CulinaryLossResult {
  rawBatchWeightGrams: number;
  netOutputWeightGrams: number;
  rawCostRub: number;
  netCostRub: number;
  costPer100gRub: number;
  lossMultiplier: number;
  totalLossPercentage: number;
  deltaRub: number;
}

export interface RawIngredientBatchItem {
  quantity: number;
  unitType: 'g' | 'ml' | 'pcs' | 'm';
  pieceWeightG?: number | null;
  costRub?: number;
}

export const DEFAULT_BISCUIT_LOSS_CONFIG: CulinaryLossConfig = {
  bakeLossPct: 10.0,
  trimLossPct: 12.0,
};

export const ZERO_LOSS_CONFIG: CulinaryLossConfig = {
  bakeLossPct: 0.0,
  trimLossPct: 0.0,
};

export const SUB_RECIPE_CATEGORY_LOSS_PRESETS: Record<SubRecipeCategory, CulinaryLossConfig> = {
  sponge: DEFAULT_BISCUIT_LOSS_CONFIG,
  cream: ZERO_LOSS_CONFIG,
  confit: ZERO_LOSS_CONFIG,
  caramel: ZERO_LOSS_CONFIG,
  crunch: ZERO_LOSS_CONFIG,
  syrup: ZERO_LOSS_CONFIG,
  other: ZERO_LOSS_CONFIG,
};

export const SUB_RECIPE_CATEGORY_LABELS: Record<SubRecipeCategory, string> = {
  sponge: 'Бисквит',
  cream: 'Крем',
  confit: 'Конфи / Кули',
  caramel: 'Карамель / Пралине',
  crunch: 'Хрустящий слой',
  syrup: 'Пропитка / Сироп',
  other: 'Другое',
};

export const SUB_RECIPE_CATEGORY_FULL_LABELS: Record<SubRecipeCategory, string> = {
  sponge: 'Бисквит / Корж',
  cream: 'Крем / Начинка',
  confit: 'Конфи / Ягоды',
  caramel: 'Карамель / Пралине',
  crunch: 'Хрустящий слой',
  syrup: 'Пропитка / Сироп',
  other: 'Полуфабрикат',
};

/**
 * Возвращает дефолтную конфигурацию кулинарных потерь для категории полуфабриката (VF-004).
 * Для бисквита ('sponge') это +10% упёк и +12% срезка; для кремов и начинок — 0% / 0%.
 */
export function getDefaultLossConfigForCategory(category: SubRecipeCategory): CulinaryLossConfig {
  const preset = SUB_RECIPE_CATEGORY_LOSS_PRESETS[category] ?? ZERO_LOSS_CONFIG;
  return {
    bakeLossPct: preset.bakeLossPct,
    trimLossPct: preset.trimLossPct,
  };
}

/**
 * Восстанавливает сырой вес замеса по текущему полезному выходу и прошлым процентам потерь.
 */
export function inferRawBatchWeightFromNetOutput(
  outputNetWeightG: number,
  bakeLossPct: number,
  trimLossPct: number,
): number {
  const safeNetWeight = Math.max(1, outputNetWeightG);
  const bakeClamped = Math.min(30, Math.max(0, bakeLossPct));
  const trimClamped = Math.min(30, Math.max(0, trimLossPct));
  const yieldFactor = (1 - bakeClamped / 100) * (1 - trimClamped / 100);
  return Math.max(1, safeNetWeight / Math.max(0.01, yieldFactor));
}

/**
 * Расчет суммарного сырого веса замеса с учетом веса штучных ингредиентов (например, яиц С1 = 55 г).
 */
export function calculateRawBatchWeight(items: RawIngredientBatchItem[]): number {
  let totalGrams = 0;
  for (const item of items) {
    if (item.unitType === 'pcs') {
      const pieceWeight = item.pieceWeightG && item.pieceWeightG > 0 ? item.pieceWeightG : 55.0;
      totalGrams += item.quantity * pieceWeight;
    } else if (item.unitType === 'g' || item.unitType === 'ml') {
      totalGrams += item.quantity;
    }
  }
  return Math.round(totalGrams);
}

/**
 * Расчет технологических потерь бисквита и фактической удельной себестоимости.
 *
 * @param rawCostRub Суммарная стоимость сырья замеса в рублях
 * @param rawBatchWeightGrams Вес сырого замеса в граммах
 * @param config Настройки упёка и срезки (0..30%)
 */
export function computeCulinaryLosses(
  rawCostRub: number,
  rawBatchWeightGrams: number,
  config: CulinaryLossConfig = DEFAULT_BISCUIT_LOSS_CONFIG,
): CulinaryLossResult {
  const safeCost = Math.max(0, rawCostRub);
  const safeRawWeight = Math.max(0, rawBatchWeightGrams);

  const bakeClamped = Math.min(30, Math.max(0, config.bakeLossPct));
  const trimClamped = Math.min(30, Math.max(0, config.trimLossPct));

  // Коэффициент выхода полезной массы Y = (1 - S_bake / 100) * (1 - S_trim / 100)
  const yieldFactor = (1 - bakeClamped / 100) * (1 - trimClamped / 100);
  const lossMultiplier = Number((1 / Math.max(0.0001, yieldFactor)).toFixed(4));

  const netOutputWeightGrams =
    safeRawWeight > 0 ? Math.max(1, Math.round(safeRawWeight * yieldFactor)) : 0;
  const netCostRub = Number(safeCost.toFixed(2));

  const costPer100gRub =
    netOutputWeightGrams > 0 ? Number(((netCostRub / netOutputWeightGrams) * 100).toFixed(2)) : 0;

  const totalLossPercentage = Number(((1 - yieldFactor) * 100).toFixed(1));
  const deltaRub = Number((netCostRub * (lossMultiplier - 1)).toFixed(2));

  return {
    rawBatchWeightGrams: safeRawWeight,
    netOutputWeightGrams,
    rawCostRub: netCostRub,
    netCostRub,
    costPer100gRub,
    lossMultiplier,
    totalLossPercentage,
    deltaRub,
  };
}
