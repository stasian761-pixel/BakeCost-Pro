/**
 * Симулятор чистой прибыли кондитера («В карман») и налоговый щит НПД (VF-006).
 *
 * Разделяет выручку и реальный чистый доход мастера:
 * 1. Формула удержания: P_raw = C_base / (1 - M - T_npd), где C_base = C_prime + L_work.
 * 2. Кондитерское округление: шаг 50 ₽ вверх для презентабельности перед заказчиком.
 * 3. Налог НПД (4% физлица / 6% юрлица) рассчитывается от итоговой цены для приложения «Мой налог».
 * 4. Чистый доход «В карман»: W_pocket = P_retail - C_prime - T_npd = Оплата своего времени + прибыль.
 */

export interface ProfitSimulatorInput {
  costPrimeRub: number; // Прямые затраты: сырье + упаковка + декор + накладные
  laborHours: number; // Трудозатраты в часах (например, 3.5 ч)
  hourlyRateRub: number; // Часовая ставка (по умолчанию 400-450 ₽/ч)
  targetMarginPct: number; // Слайдер маржи (30% .. 70%)
  isNpdTaxEnabled: boolean; // Включен ли налог самозанятого
  isB2BClient: boolean; // Юрлицо (6%) vs физлицо (4%)
  customTaxRatePercent?: number; // Настраиваемая ставка налога из настроек или десерта (например, 22%, 15%, 6%, 4%, 0%)
}

export interface ProfitSimulatorResult {
  recommendedRetailPriceRub: number;
  rawRetailPriceRub: number;
  netPocketIncomeRub: number; // Совокупный чистый доход «В карман»
  pureEntrepreneurProfitRub: number; // Чистая прибыль сверх оплаты трудозатрат
  laborCostRub: number; // Оплата труда мастера
  taxAmountRub: number; // Сумма налога для чека НПД
  effectiveMarginPct: number; // Реальная эффективная маржинальность (%)
  pricePerKgRub: number; // Цена за килограмм
  totalBaseCostRub: number; // Себестоимость с учетом труда
  taxRatePercent: number; // Примененная ставка налога (0%, 4% или 6%)
}

export const DEFAULT_TARGET_MARGIN_PCT = 50.0;
export const MIN_RECOMMENDED_MARGIN_PCT = 30.0;
export const MAX_RECOMMENDED_MARGIN_PCT = 70.0;

/**
 * Расчет рекомендуемой цены десерта, налога НПД и чистого заработка «В карман».
 *
 * @param input Параметры затрат, маржи и налога
 * @param baseWeightKg Вес готового десерта в кг (по умолчанию 2.0 кг)
 */
export function simulateProfit(
  input: ProfitSimulatorInput,
  baseWeightKg = 2.0,
): ProfitSimulatorResult {
  const safeCostPrime = Math.max(0, input.costPrimeRub);
  const safeLaborHours = Math.max(0, input.laborHours);
  const safeHourlyRate = Math.max(0, input.hourlyRateRub);

  // Ограничиваем маржу безопасным диапазоном от 5% до 85%
  const clampedMargin = Math.min(85, Math.max(5, input.targetMarginPct));
  const targetMarginRatio = clampedMargin / 100;

  const taxRate =
    input.customTaxRatePercent !== undefined
      ? Math.max(0, input.customTaxRatePercent) / 100
      : input.isNpdTaxEnabled
        ? input.isB2BClient
          ? 0.06
          : 0.04
        : 0.0;
  const taxRatePercent = Number((taxRate * 100).toFixed(2));

  const laborCostRub = Number((safeLaborHours * safeHourlyRate).toFixed(2));
  const totalBaseCostRub = Number((safeCostPrime + laborCostRub).toFixed(2));

  // Защита от деления на ноль: знаменатель не может быть меньше 0.05
  const denominator = Math.max(0.05, 1 - targetMarginRatio - taxRate);
  const rawRetailPriceRub = Number((totalBaseCostRub / denominator).toFixed(2));

  // Кондитерское округление до 50 ₽ вверх: 2 635.50 -> 2 650.00 ₽
  const recommendedRetailPriceRub =
    rawRetailPriceRub > 0 ? Math.ceil(rawRetailPriceRub / 50) * 50 : 0;

  const taxAmountRub = Number((recommendedRetailPriceRub * taxRate).toFixed(2));

  // Чистый доход мастера «В карман»: Выручка минус прямые расходы минус налог
  const netPocketIncomeRub = Number(
    Math.max(0, recommendedRetailPriceRub - safeCostPrime - taxAmountRub).toFixed(2),
  );

  // Предпринимательская прибыль сверх почасовой оплаты труда
  const pureEntrepreneurProfitRub = Number((netPocketIncomeRub - laborCostRub).toFixed(2));

  // Эффективная маржинальность от итоговой цены продажи
  const effectiveMarginPct =
    recommendedRetailPriceRub > 0
      ? Number(((netPocketIncomeRub / recommendedRetailPriceRub) * 100).toFixed(1))
      : 0;

  const safeWeight = Math.max(0.1, baseWeightKg);
  const pricePerKgRub = Number((recommendedRetailPriceRub / safeWeight).toFixed(2));

  return {
    recommendedRetailPriceRub,
    rawRetailPriceRub,
    netPocketIncomeRub,
    pureEntrepreneurProfitRub,
    laborCostRub,
    taxAmountRub,
    effectiveMarginPct,
    pricePerKgRub,
    totalBaseCostRub,
    taxRatePercent,
  };
}
