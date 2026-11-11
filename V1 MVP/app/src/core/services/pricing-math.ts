/**
 * Детерминированные финансовые и калькуляционные функции BakeCost Pro (VF-003).
 * Вынесены в чистый модуль без зависимостей от SQLite/UI для DRY-переиспользования
 * между нативным каскадом SQLite, веб-хранилищем и стартовым сидингом каталога.
 */

export interface DessertFinancialInputs {
  rawIngredientsCostRub: number;
  packagingCostRub: number;
  customDecorCostRub: number;
  laborCostRub: number;
  overheadCostRub: number;
  targetMarginPercent: number;
  taxRatePercent: number;
  baseWeightKg: number;
}

export interface DessertFinancialResult {
  calculatedCostPriceRub: number;
  recommendedSellingPriceRub: number;
  sellingPricePerKgRub: number;
  netProfitRub: number;
  pocketIncomeRub: number;
}

export interface OrderInflationCalculationInput {
  orderId: string;
  orderNumber: string;
  clientName: string;
  dessertId: string | null;
  agreedPriceRub: number;
  costPriceSnapshotRub: number;
  currentCalculatedCostRub: number;
}

export interface OrderInflationImpact {
  orderId: string;
  orderNumber: string;
  clientName: string;
  dessertId: string | null;
  agreedPriceRub: number;
  costPriceSnapshotRub: number;
  currentCalculatedCostRub: number;
  inflationDeltaRub: number;
  originalNetProfitRub: number;
  adjustedNetProfitRub: number;
}

/**
 * Округляет денежную сумму до 2 знаков с защитой от IEEE 754 артефактов.
 */
export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Number(value.toFixed(2));
}

/**
 * Округляет удельную стоимость сырья за 1 г / 1 мл / 1 шт до 4 знаков.
 */
export function roundUnitCost(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Number(value.toFixed(4));
}

/**
 * Вычисляет рекомендованную цену розницы с шагом округления вверх 50 ₽.
 * Формула: P_retail = Math.ceil( (C_prime / (1 - Margin/100 - Tax/100)) / 50 ) * 50
 */
export function calculateRecommendedSellingPrice(
  fullPrimeCostRub: number,
  targetMarginPercent: number,
  taxRatePercent: number,
): number {
  if (fullPrimeCostRub <= 0) return 0;
  const marginRatio = Math.max(0, targetMarginPercent) / 100;
  const taxRatio = Math.max(0, taxRatePercent) / 100;
  const divisor = Math.max(0.05, 1 - marginRatio - taxRatio);
  const rawPrice = fullPrimeCostRub / divisor;
  return Math.ceil(rawPrice / 50) * 50;
}

/**
 * Рассчитывает полную себестоимость, рекомендованную цену розницы,
 * цену за кг, чистую прибыль и общий доход кондитера «в карман».
 */
export function computeDessertFinancials(inputs: DessertFinancialInputs): DessertFinancialResult {
  const calculatedCostPriceRub = roundCurrency(
    inputs.rawIngredientsCostRub +
      inputs.packagingCostRub +
      inputs.customDecorCostRub +
      inputs.laborCostRub +
      inputs.overheadCostRub,
  );

  const recommendedSellingPriceRub = calculateRecommendedSellingPrice(
    calculatedCostPriceRub,
    inputs.targetMarginPercent,
    inputs.taxRatePercent,
  );

  const baseWeight = inputs.baseWeightKg > 0 ? inputs.baseWeightKg : 1.0;
  const sellingPricePerKgRub = roundCurrency(recommendedSellingPriceRub / baseWeight);
  const taxRatio = inputs.taxRatePercent / 100;
  const taxAmount = roundCurrency(recommendedSellingPriceRub * taxRatio);
  const netProfitRub = roundCurrency(
    recommendedSellingPriceRub - calculatedCostPriceRub - taxAmount,
  );
  const pocketIncomeRub = roundCurrency(inputs.laborCostRub + netProfitRub);

  return {
    calculatedCostPriceRub,
    recommendedSellingPriceRub,
    sellingPricePerKgRub,
    netProfitRub,
    pocketIncomeRub,
  };
}

/**
 * Вычисляет влияние инфляции на заказ без мутации согласованной цены (Order Price Protection Guard).
 */
export function computeOrderInflationImpactFromValues(
  input: OrderInflationCalculationInput,
): OrderInflationImpact {
  const inflationDeltaRub = roundCurrency(
    input.currentCalculatedCostRub - input.costPriceSnapshotRub,
  );
  const originalNetProfitRub = roundCurrency(input.agreedPriceRub - input.costPriceSnapshotRub);
  const adjustedNetProfitRub = roundCurrency(input.agreedPriceRub - input.currentCalculatedCostRub);

  return {
    orderId: input.orderId,
    orderNumber: input.orderNumber,
    clientName: input.clientName,
    dessertId: input.dessertId,
    agreedPriceRub: input.agreedPriceRub,
    costPriceSnapshotRub: input.costPriceSnapshotRub,
    currentCalculatedCostRub: input.currentCalculatedCostRub,
    inflationDeltaRub,
    originalNetProfitRub,
    adjustedNetProfitRub,
  };
}
