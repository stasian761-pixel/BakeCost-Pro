/**
 * Утилиты форматирования денежных величин и безопасного вывода валюты.
 * Инвариант BakeCost Pro: 100% защита от отрыва символа валюты (₽) и разрядов тысяч
 * на мобильных экранах любой ширины с использованием неразрывного пробела (NBSP, \u00A0).
 */

/**
 * Константа неразрывного пробела (Non-Breaking Space, Unicode U+00A0).
 * Предотвращает перенос символа валюты или единиц измерения на новую строку.
 */
export const NBSP = '\u00A0';

export interface FormatCurrencyOptions {
  /**
   * Количество десятичных знаков:
   * - number (например, 2 или 0)
   * - 'auto': если число целое — 0 знаков, если есть дробная часть — 2 знака
   * По умолчанию: 2.
   */
  decimals?: number | 'auto';

  /**
   * Разделитель целой и дробной части.
   * По умолчанию: '.'
   */
  decimalSeparator?: '.' | ',';

  /**
   * Показывать ли символ валюты ₽.
   * По умолчанию: true.
   */
  showSymbol?: boolean;

  /**
   * Дополнительный суффикс единицы измерения (например "/кг", "/100 г", "/шт").
   * Будет присоединен с неразрывным пробелом (если не начинается со слэша).
   */
  unitSuffix?: string;
}

/**
 * Форматирует числовое значение суммы в валютную строку с неразрывными пробелами.
 *
 * Примеры:
 * - formatCurrency(3950, { decimals: 2 }) => "3\u00A0950.00\u00A0₽"
 * - formatCurrency(780.5, { decimals: 2 }) => "780.50\u00A0₽"
 * - formatCurrency(1575, { decimals: 0 }) => "1\u00A0575\u00A0₽"
 * - formatCurrency(82, { decimals: 0, unitSuffix: '/ 100 г' }) => "82\u00A0₽ / 100\u00A0г"
 */
export function formatCurrency(amount: number, options?: FormatCurrencyOptions): string {
  if (!Number.isFinite(amount)) {
    return `0.00${NBSP}₽`;
  }

  const decimalsOption = options?.decimals ?? 2;
  const decimalSeparator = options?.decimalSeparator ?? '.';
  const showSymbol = options?.showSymbol ?? true;
  const unitSuffix = options?.unitSuffix;

  let decPlaces = 2;
  if (decimalsOption === 'auto') {
    decPlaces = Number.isInteger(amount) ? 0 : 2;
  } else if (typeof decimalsOption === 'number') {
    decPlaces = Math.max(0, Math.floor(decimalsOption));
  }

  // Защита от IEEE 754 погрешностей округления
  const factor = 10 ** decPlaces;
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  const rounded = Math.round(absAmount * factor) / factor;
  const fixedStr = rounded.toFixed(decPlaces);

  const [intPart, fracPart] = fixedStr.split('.');

  // Разделение групп тысяч неразрывным пробелом NBSP
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);

  let formatted = `${isNegative ? '-' : ''}${formattedInt}`;
  if (fracPart !== undefined && fracPart.length > 0) {
    formatted += `${decimalSeparator}${fracPart}`;
  }

  if (showSymbol) {
    formatted += `${NBSP}₽`;
  }

  if (unitSuffix) {
    const safeSuffix = unitSuffix.replace(/[ ]+/g, NBSP);
    if (safeSuffix.startsWith('/')) {
      formatted += ` ${safeSuffix}`;
    } else {
      formatted += `${NBSP}${safeSuffix}`;
    }
  }

  return formatted;
}

/**
 * Безопасно преобразует готовую строку с ценой (например "3 950.00 ₽" или "1 380 ₽"),
 * заменяя все обычные пробелы в разделителях тысяч, перед знаком ₽ и в единицах измерения
 * на неразрывные пробелы NBSP (\u00A0).
 */
export function withNonBreakingRuble(text: string): string {
  if (!text) return text;

  let result = text;
  // Заменяем обычные пробелы между цифрами (разделители тысяч)
  // Важно: используем явный пробел [ ], так как \s в JS включает \u00A0
  while (/(\d)[ ]+(\d{3})/.test(result)) {
    result = result.replace(/(\d)[ ]+(\d{3})/g, `$1${NBSP}$2`);
  }

  // Заменяем обычные пробелы перед ₽
  result = result.replace(/[ ]+₽/g, `${NBSP}₽`);

  // Заменяем обычные пробелы перед единицами измерения (г, кг, мл, л, шт, м, см, ч)
  result = result.replace(/(\d+)[ ]+(г|кг|мл|л|шт|м|см|ч)(?![а-яА-ЯёЁa-zA-Z0-9])/g, `$1${NBSP}$2`);

  return result;
}
