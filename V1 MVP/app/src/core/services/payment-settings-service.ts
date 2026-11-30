import { getBakerySettings } from '@/core/repositories/settings-repository';
import {
  calculateDepositAmount,
  formatSbpShareText,
  generateGostQrPayload,
  generateNativeSbpQrPayload,
} from './sbp-qr-generator';

export interface PaymentQrOptions {
  totalOrderPriceRub: number;
  orderNumber: string;
  depositPercent?: number;
}

export interface DepositQrResult {
  qrString: string;
  depositRub: number;
  depositPercent: number;
  mode: 'https_url' | 'sbp_phone' | 'gost';
  hasConfiguredPhone: boolean;
  recipientInfo: {
    phone: string;
    bankName: string;
    recipientName: string;
    bankAccount?: string | null;
    bankBic?: string | null;
    paymentUrl?: string | null;
  };
  shareText: string;
}

/**
 * Формирует платежную строку и реквизиты СБП на задаток заказа (VF-010).
 * Автоматически подтягивает прямую ссылку СБП, телефон мастера и банк из профиля.
 */
export async function getOrderDepositQrPayload(
  options: PaymentQrOptions,
): Promise<DepositQrResult> {
  const settings = await getBakerySettings();
  const depositPercent = options.depositPercent ?? 50;
  const depositRub = calculateDepositAmount(options.totalOrderPriceRub, depositPercent);

  const rawPhone = settings.sbpPhone?.trim() ?? '';
  const hasConfiguredPhone = rawPhone.length >= 10;
  const phone = hasConfiguredPhone ? rawPhone : '+79990000000';
  const bankName = settings.sbpBankName?.trim() || 'Т-Банк / Сбербанк';
  const recipientName =
    settings.sbpRecipientName?.trim() || settings.bakeryName || 'Анна В. (Кондитер)';

  // Приоритет 1: Прямая персональная ссылка СБП / QR из банка (HTTPS Universal Link)
  const paymentUrl = settings.sbpPaymentUrl?.trim();
  const isHttpsLink = Boolean(
    paymentUrl && (paymentUrl.startsWith('https://') || paymentUrl.startsWith('http://')),
  );

  if (isHttpsLink && paymentUrl) {
    const shareText = formatSbpShareText({
      depositAmountRub: depositRub,
      orderNumber: options.orderNumber,
      phone,
      bankName,
      recipientName,
      paymentUrl,
    });

    return {
      qrString: paymentUrl,
      depositRub,
      depositPercent,
      mode: 'https_url',
      hasConfiguredPhone: true,
      recipientInfo: {
        phone,
        bankName,
        recipientName,
        paymentUrl,
      },
      shareText,
    };
  }

  // Приоритет 2: Если заполнены полные реквизиты расчетного счета (20 знаков счета, 9 знаков БИК)
  const bankAccount = settings.bankAccount?.trim() ?? '';
  const bankBic = settings.bankBic?.trim() ?? '';
  const isGostReady =
    bankAccount.length === 20 &&
    bankBic.length === 9 &&
    Boolean(settings.sbpRecipientName && settings.sbpRecipientName.trim().length > 0);

  if (isGostReady) {
    const qrString = generateGostQrPayload({
      recipientName,
      bankAccount,
      bic: bankBic,
      bankName,
      depositAmountRub: depositRub,
      orderNumber: options.orderNumber,
    });

    const shareText = formatSbpShareText({
      depositAmountRub: depositRub,
      orderNumber: options.orderNumber,
      phone,
      bankName,
      recipientName,
    });

    return {
      qrString,
      depositRub,
      depositPercent,
      mode: 'gost',
      hasConfiguredPhone,
      recipientInfo: {
        phone,
        bankName,
        recipientName,
        bankAccount: settings.bankAccount,
        bankBic: settings.bankBic,
      },
      shareText,
    };
  }

  // Режим по умолчанию: нативный СБП перевод по телефону
  const qrString = generateNativeSbpQrPayload({
    phone,
    depositAmountRub: depositRub,
    orderNumber: options.orderNumber,
  });

  const shareText = formatSbpShareText({
    depositAmountRub: depositRub,
    orderNumber: options.orderNumber,
    phone: hasConfiguredPhone ? phone : null,
    bankName,
    recipientName,
  });

  return {
    qrString,
    depositRub,
    depositPercent,
    mode: 'sbp_phone',
    hasConfiguredPhone,
    recipientInfo: {
      phone,
      bankName,
      recipientName,
    },
    shareText,
  };
}
