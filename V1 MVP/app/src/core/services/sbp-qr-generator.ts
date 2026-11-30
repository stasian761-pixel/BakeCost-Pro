/**
 * Генератор платежных строк и QR-кода СБП для оплаты задатка 50% (VF-010).
 *
 * Поддерживает два стандарта:
 * 1. Режим 1 (по умолчанию): Нативный СБП диплинк по номеру телефона мастера.
 * 2. Режим 2 (ГОСТ Р 56042-2014): Банковский платежный стандарт ST00012 для расчетных счетов ИП.
 */

export interface SbpPhoneQrParams {
  phone: string;
  depositAmountRub: number;
  orderNumber: string;
}

export interface GostQrParams {
  recipientName: string;
  bankAccount: string;
  bic: string;
  bankName: string;
  depositAmountRub: number;
  orderNumber: string;
}

export interface SbpShareTextParams {
  depositAmountRub: number;
  orderNumber: string;
  phone?: string | null;
  bankName?: string | null;
  recipientName?: string | null;
  paymentUrl?: string | null;
}

/**
 * Очистка строк от разделителей '|', переносов строк и табуляций для защиты от сбоев банковских парсеров.
 */
export function sanitizeQrString(input: string): string {
  return input.replace(/[|\r\n\t]/g, ' ').trim();
}

/**
 * Нормализация российского номера телефона к формату +79XXXXXXXXX.
 */
export function normalizeRussianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return `+7${digits.slice(1)}`;
  }
  if (digits.length === 10) {
    return `+7${digits}`;
  }
  if (digits.length > 0) {
    return `+${digits}`;
  }
  return '+79990000000';
}

/**
 * Расчет суммы задатка (по умолчанию 50%) с округлением до целых рублей.
 */
export function calculateDepositAmount(totalOrderPriceRub: number, depositPercent = 50): number {
  if (totalOrderPriceRub <= 0) return 0;
  return Math.round(totalOrderPriceRub * (depositPercent / 100));
}

/**
 * Режим 1: Генерация нативной платежной строки СБП по номеру телефона (sbp://pay).
 */
export function generateNativeSbpQrPayload(params: SbpPhoneQrParams): string {
  const phone = normalizeRussianPhone(params.phone);
  const amountStr = params.depositAmountRub.toFixed(2);
  const message = encodeURIComponent(sanitizeQrString(`Задаток заказ #${params.orderNumber}`));

  return `sbp://pay?phone=${phone}&amount=${amountStr}&message=${message}`;
}

/**
 * Режим 2: Банковский стандарт ГОСТ Р 56042-2014 (ST00012).
 * Перевод суммы в копейки (Sum=...) и разделение полей символом '|'.
 */
export function generateGostQrPayload(params: GostQrParams): string {
  const sumKopecks = Math.round(params.depositAmountRub * 100);
  const purpose = sanitizeQrString(`Задаток заказ #${params.orderNumber}`);

  return [
    'ST00012',
    `Name=${sanitizeQrString(params.recipientName)}`,
    `PersonalAcc=${sanitizeQrString(params.bankAccount)}`,
    `BankName=${sanitizeQrString(params.bankName)}`,
    `BIC=${sanitizeQrString(params.bic)}`,
    `Sum=${sumKopecks}`,
    `Purpose=${purpose}`,
  ].join('|');
}

/**
 * Формирование форматированного текста реквизитов для мессенджеров и email.
 */
export function formatSbpShareText(params: SbpShareTextParams): string {
  const phone = params.phone ? normalizeRussianPhone(params.phone) : 'не указан';
  const bank = params.bankName || 'Банк получателя (СБП)';
  const recipient = params.recipientName || 'Кондитерская';

  const lines = [
    `💳 Для подтверждения заказа #${params.orderNumber} переведите задаток ${params.depositAmountRub} ₽ по СБП:`,
    `• Телефон: ${phone}`,
    `• Банк: ${bank}`,
    `• Получатель: ${recipient}`,
  ];

  if (params.paymentUrl) {
    lines.push(`• Прямая ссылка для быстрой оплаты: ${params.paymentUrl}`);
  }

  return lines.join('\n');
}
