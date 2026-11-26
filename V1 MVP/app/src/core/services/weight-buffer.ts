import { roundCurrency } from './pricing-math';

export const PASTRY_WEIGHT_TOLERANCE_GRAMS = 10;
export const BENTO_WEIGHT_TOLERANCE_GRAMS = 50;
export const DEFAULT_WEIGHT_TOLERANCE_GRAMS = 150;
export const TIERED_CAKE_WEIGHT_TOLERANCE_GRAMS = 200;

export const WEIGHT_TOLERANCE_PRESETS = [10, 50, 100, 150, 200] as const;

export interface WeightBufferSettings {
  targetWeightKg: number;
  toleranceGrams: number; // 10 / 50 / 100 / 150 / 200 г
  safetyCostMarginPct?: number; // 5% страховка себестоимости по сырью
  pricePerKgRub?: number;
  depositPaidRub?: number;
}

export interface WeightToleranceSummary {
  targetWeightKg: number;
  toleranceGrams: number;
  minWeightKg: number;
  maxWeightKg: number;
  displayToleranceText: string;
  legalDisclaimerText: string;
  costEvaluationWeightKg: number;
}

export interface ActualWeightHandoverResult {
  actualWeightKg: number;
  targetWeightKg: number;
  weightDeltaGrams: number;
  isWithinTolerance: boolean;
  excessGrams: number;
  deficitGrams: number;
  excessSurchargeRub: number;
  finalRecalculatedTotalRub: number;
  depositPaidRub: number;
  remainingBalanceRub: number;
  statusBadge: 'within_tolerance' | 'excess' | 'deficit';
  statusDescription: string;
}

/**
 * Возвращает рекомендованный допуск веса по умолчанию в зависимости от категории десерта.
 * - cupcakes: 10 г (пирожные и капкейки)
 * - bento: 50 г
 * - cake / cheesecake / tart / other: 150 г
 */
export function getDefaultToleranceForCategory(category: string): number {
  switch (category) {
    case 'cupcakes':
      return PASTRY_WEIGHT_TOLERANCE_GRAMS;
    case 'bento':
      return BENTO_WEIGHT_TOLERANCE_GRAMS;
    default:
      return DEFAULT_WEIGHT_TOLERANCE_GRAMS;
  }
}

/**
 * Расчет диапазонов допустимого веса и страховой массы сырья (VF-007).
 * Закладывает +5% технологического запаса для покрытия случайного перевеса
 * и формулирует юридический дисклеймер крафтового производства.
 */
export function computeWeightToleranceSummary(
  targetWeightKg: number,
  toleranceGrams: number = DEFAULT_WEIGHT_TOLERANCE_GRAMS,
  safetyCostMarginPct = 5.0,
): WeightToleranceSummary {
  const safeTarget = Math.max(0.01, targetWeightKg);
  const safeToleranceGrams = Math.max(0, toleranceGrams);
  const toleranceKg = safeToleranceGrams / 1000;

  const minWeightKg = Math.max(0.01, Number((safeTarget - toleranceKg).toFixed(3)));
  const maxWeightKg = Number((safeTarget + toleranceKg).toFixed(3));
  const costEvaluationWeightKg = Number(
    (safeTarget * (1 + Math.max(0, safetyCostMarginPct) / 100)).toFixed(3),
  );

  const formattedTargetWeight =
    Number(safeTarget.toFixed(3)) === Number(safeTarget.toFixed(1))
      ? safeTarget.toFixed(1)
      : String(Number(safeTarget.toFixed(3)));

  const displayToleranceText =
    safeToleranceGrams > 0
      ? `Вес: ${formattedTargetWeight} кг (±${safeToleranceGrams} г без доплаты)`
      : `Вес: ${formattedTargetWeight} кг (поштучно)`;

  const legalDisclaimerText =
    safeToleranceGrams > 0
      ? `Ручная работа: допустимое технологическое отклонение веса ±${safeToleranceGrams} г без изменения согласованной стоимости.`
      : 'Ручная работа: штучный кондитерский расчет.';

  return {
    targetWeightKg: safeTarget,
    toleranceGrams: safeToleranceGrams,
    minWeightKg,
    maxWeightKg,
    displayToleranceText,
    legalDisclaimerText,
    costEvaluationWeightKg,
  };
}

/**
 * Расчет финального чека при передаче торта клиенту на весах.
 * - Если фактический вес уложился в буфер (±toleranceGrams):
 *   стоимость строго фиксирована по смете (Order Price Protection Guard).
 * - Если перевес превысил буфер (> +toleranceGrams) и передана цена за кг:
 *   доплата рассчитывается за граммы, превышающие буфер.
 * - Если недовес превысил буфер (< -toleranceGrams):
 *   система фиксирует статус дефицита для согласования скидки с клиентом.
 */
export function calculateHandoverBalance(
  agreedPriceRub: number,
  depositPaidRub: number,
  targetWeightKg: number,
  actualWeightKg: number,
  toleranceGrams: number = DEFAULT_WEIGHT_TOLERANCE_GRAMS,
  pricePerKgRub?: number,
): ActualWeightHandoverResult {
  const safeAgreed = Math.max(0, agreedPriceRub);
  const safeDeposit = Math.max(0, depositPaidRub);
  const safeTarget = Math.max(0.01, targetWeightKg);
  const safeActual = Math.max(0, actualWeightKg);
  const safeTolerance = Math.max(0, toleranceGrams);

  const weightDeltaGrams = Math.round((safeActual - safeTarget) * 1000);
  const isWithinTolerance = Math.abs(weightDeltaGrams) <= safeTolerance;

  let excessGrams = 0;
  let deficitGrams = 0;
  let excessSurchargeRub = 0;
  let finalRecalculatedTotalRub = safeAgreed;
  let statusBadge: 'within_tolerance' | 'excess' | 'deficit' = 'within_tolerance';
  let statusDescription = `В пределах нормы (±${safeTolerance} г)`;

  if (!isWithinTolerance) {
    if (weightDeltaGrams > safeTolerance) {
      excessGrams = weightDeltaGrams - safeTolerance;
      statusBadge = 'excess';
      if (pricePerKgRub && pricePerKgRub > 0) {
        const excessKg = excessGrams / 1000;
        excessSurchargeRub = roundCurrency(excessKg * pricePerKgRub);
        finalRecalculatedTotalRub = roundCurrency(safeAgreed + excessSurchargeRub);
        statusDescription = `Перевес +${weightDeltaGrams} г (доплата за ${excessGrams} г: +${excessSurchargeRub} ₽)`;
      } else {
        statusDescription = `Перевес +${weightDeltaGrams} г (свыше нормы на ${excessGrams} г)`;
      }
    } else {
      deficitGrams = Math.abs(weightDeltaGrams) - safeTolerance;
      statusBadge = 'deficit';
      statusDescription = `Недовес ${weightDeltaGrams} г (ниже нормы на ${deficitGrams} г)`;
    }
  }

  const remainingBalanceRub = Math.max(0, roundCurrency(finalRecalculatedTotalRub - safeDeposit));

  return {
    actualWeightKg: safeActual,
    targetWeightKg: safeTarget,
    weightDeltaGrams,
    isWithinTolerance,
    excessGrams,
    deficitGrams,
    excessSurchargeRub,
    finalRecalculatedTotalRub,
    depositPaidRub: safeDeposit,
    remainingBalanceRub,
    statusBadge,
    statusDescription,
  };
}
