import { describe, expect, it } from 'vitest';
import { simulateProfit } from '../profit-simulator';

describe('ProfitSimulator (VF-006: Симулятор чистой прибыли и налог НПД)', () => {
  it('рассчитывает эталонную финансовую модель торта (прямые затраты 1 060.50 ₽, 3.5 ч работы, маржа 50%, НПД 4%)', () => {
    const input = {
      costPrimeRub: 1060.5, // 780.50 ₽ сырье + 280 ₽ коробка
      laborHours: 3.5,
      hourlyRateRub: 450.0, // 1 575.00 ₽ труд
      targetMarginPct: 50.0,
      isNpdTaxEnabled: true,
      isB2BClient: false, // 4% физлицо
    };

    const result = simulateProfit(input, 2.0);

    // Оплата труда мастера: 3.5 * 450 = 1 575 ₽
    expect(result.laborCostRub).toBe(1575.0);
    // Полная базовая себестоимость: 1 060.50 + 1 575.00 = 2 635.50 ₽
    expect(result.totalBaseCostRub).toBe(2635.5);

    // Знаменатель: 1 - 0.50 - 0.04 = 0.46
    // Точная цена: 2 635.50 / 0.46 = 5 729.35 ₽
    expect(result.rawRetailPriceRub).toBe(5729.35);

    // Округление до 50 ₽ вверх: 5 750 ₽
    expect(result.recommendedRetailPriceRub).toBe(5750.0);

    // Сумма налога для чека в «Мой налог» (4% от 5 750 ₽): 230.00 ₽
    expect(result.taxAmountRub).toBe(230.0);
    expect(result.taxRatePercent).toBe(4.0);

    // Чистый заработок мастера «В карман»: 5 750 - 1 060.50 - 230 = 4 459.50 ₽
    expect(result.netPocketIncomeRub).toBe(4459.5);

    // Предпринимательская прибыль сверх почасовой оплаты: 4 459.50 - 1 575 = 2 884.50 ₽
    expect(result.pureEntrepreneurProfitRub).toBe(2884.5);

    // Цена за килограмм (2.0 кг): 5 750 / 2 = 2 875 ₽/кг
    expect(result.pricePerKgRub).toBe(2875.0);
  });

  it('при расчете с юрлицом (B2B) налог НПД увеличивается до 6%', () => {
    const input = {
      costPrimeRub: 1000.0,
      laborHours: 2.0,
      hourlyRateRub: 400.0, // труд = 800 ₽
      targetMarginPct: 40.0,
      isNpdTaxEnabled: true,
      isB2BClient: true, // 6% юрлицо
    };

    const result = simulateProfit(input, 1.5);

    expect(result.taxRatePercent).toBe(6.0);
    // Знаменатель: 1 - 0.40 - 0.06 = 0.54
    // 1800 / 0.54 = 3 333.33 ₽ -> Округление до 50 ₽ вверх: 3 350 ₽
    expect(result.recommendedRetailPriceRub).toBe(3350.0);
    expect(result.taxAmountRub).toBe(201.0); // 3350 * 0.06
  });

  it('при отключении налога НПД сумма налога равна 0 ₽', () => {
    const input = {
      costPrimeRub: 1000.0,
      laborHours: 2.0,
      hourlyRateRub: 400.0,
      targetMarginPct: 50.0,
      isNpdTaxEnabled: false,
      isB2BClient: false,
    };

    const result = simulateProfit(input, 1.0);

    expect(result.taxRatePercent).toBe(0.0);
    expect(result.taxAmountRub).toBe(0.0);
    // 1800 / 0.50 = 3600 ₽
    expect(result.recommendedRetailPriceRub).toBe(3600.0);
    expect(result.netPocketIncomeRub).toBe(2600.0); // 3600 - 1000
  });

  it('кондитерское округление точно округляет с шагом 50 ₽ вверх', () => {
    // Если точная цена кратна 50 ₽, она не завышается
    const exact = simulateProfit({
      costPrimeRub: 500,
      laborHours: 0,
      hourlyRateRub: 0,
      targetMarginPct: 50,
      isNpdTaxEnabled: false,
      isB2BClient: false,
    });
    // 500 / 0.5 = 1000 ₽ (уже кратно 50)
    expect(exact.recommendedRetailPriceRub).toBe(1000.0);

    // Если точная цена 1001 ₽, она округляется до 1050 ₽
    const rounded = simulateProfit({
      costPrimeRub: 500.5,
      laborHours: 0,
      hourlyRateRub: 0,
      targetMarginPct: 50,
      isNpdTaxEnabled: false,
      isB2BClient: false,
    });
    // 500.5 / 0.5 = 1001.0 -> 1050 ₽
    expect(rounded.recommendedRetailPriceRub).toBe(1050.0);
  });

  it('рассчитывает произвольную ставку налога из настроек (например, 22% НДС/ОСНО или 15% УСН)', () => {
    const input = {
      costPrimeRub: 1000.0,
      laborHours: 2.0,
      hourlyRateRub: 400.0, // 800 ₽ труд -> базовая себестоимость 1800 ₽
      targetMarginPct: 45.0,
      isNpdTaxEnabled: true,
      isB2BClient: false,
      customTaxRatePercent: 22.0, // 22% НДС
    };

    const result = simulateProfit(input, 1.0);

    expect(result.taxRatePercent).toBe(22.0);
    // Знаменатель: 1 - 0.45 - 0.22 = 0.33
    // Сырая цена: 1800 / 0.33 = 5454.55 ₽
    // Округление до 50 ₽: 5500.00 ₽
    expect(result.recommendedRetailPriceRub).toBe(5500.0);
    // Налог 22% от 5500 = 1210.00 ₽
    expect(result.taxAmountRub).toBe(1210.0);
    // Чистый заработок «В карман»: 5500 - 1000 (сырье) - 1210 (налог) = 3290.00 ₽
    expect(result.netPocketIncomeRub).toBe(3290.0);
  });
});
