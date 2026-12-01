import * as Linking from 'expo-linking';
import { Alert } from 'react-native';

export interface ContactActionResult {
  success: boolean;
  action: 'call' | 'whatsapp';
  targetUrl: string | null;
  errorMessage?: string;
}

/**
 * Очищает номер телефона, оставляя только цифры и знак плюс в начале.
 */
export function sanitizePhoneNumber(phone: string | null | undefined): string {
  if (!phone) return '';
  const trimmed = phone.trim();
  const hasLeadingPlus = trimmed.startsWith('+');
  const digitsOnly = trimmed.replace(/\D/g, '');
  return hasLeadingPlus ? `+${digitsOnly}` : digitsOnly;
}

/**
 * Нормализует номер для WhatsApp (строго цифры с кодом страны, без '+').
 * Для номеров РФ (11 цифр, начинающихся с 8) заменяет 8 на 7.
 */
export function normalizeWhatsAppNumber(phone: string | null | undefined): string {
  if (!phone) return '';
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('8')) {
    digits = `7${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `7${digits}`;
  }
  return digits;
}

/**
 * Форматирует телефон для отображения на экране (+7 999 123-45-67).
 */
export function formatPhoneDisplay(phone: string | null | undefined): string {
  if (!phone) return 'Номер не указан';
  const digits = normalizeWhatsAppNumber(phone);
  if (digits.length === 11 && digits.startsWith('7')) {
    return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
  }
  return phone;
}

/**
 * Совершает нативный телефонный звонок через схему tel:
 */
export async function makePhoneCall(
  phone: string | null | undefined,
): Promise<ContactActionResult> {
  const sanitized = sanitizePhoneNumber(phone);
  if (!sanitized || sanitized.replace(/\D/g, '').length < 3) {
    Alert.alert('Номер не указан', 'В заказе отсутствует контактный номер телефона клиента.');
    return {
      success: false,
      action: 'call',
      targetUrl: null,
      errorMessage: 'Телефон не указан или некорректен',
    };
  }

  const telUrl = `tel:${sanitized}`;
  try {
    await Linking.openURL(telUrl);
    return {
      success: true,
      action: 'call',
      targetUrl: telUrl,
    };
  } catch (error) {
    console.warn('[ClientContactService] Ошибка вызова tel:', error);
    return {
      success: false,
      action: 'call',
      targetUrl: telUrl,
      errorMessage: error instanceof Error ? error.message : 'Не удалось открыть диалер',
    };
  }
}

/**
 * Открывает чат WhatsApp с клиентом с предзаполненным вежливым приветствием.
 * При отсутствии нативного приложения WhatsApp использует веб-фоллбэк https://wa.me/
 */
export async function openWhatsAppChat(
  phone: string | null | undefined,
  clientName: string,
  orderNumber: string,
): Promise<ContactActionResult> {
  const waNumber = normalizeWhatsAppNumber(phone);
  if (!waNumber || waNumber.length < 5) {
    Alert.alert('Номер не указан', 'В заказе отсутствует контактный номер телефона для WhatsApp.');
    return {
      success: false,
      action: 'whatsapp',
      targetUrl: null,
      errorMessage: 'Телефон не указан для WhatsApp',
    };
  }

  const namePart = clientName?.trim() ? `, ${clientName.trim()}` : '';
  const messageText = `Здравствуйте${namePart}! По поводу вашего заказа #${orderNumber} в кондитерской:`;
  const encodedText = encodeURIComponent(messageText);

  const nativeWaUrl = `whatsapp://send?phone=${waNumber}&text=${encodedText}`;
  const webWaUrl = `https://wa.me/${waNumber}?text=${encodedText}`;

  try {
    // Пробуем нативный диплинк
    await Linking.openURL(nativeWaUrl);
    return {
      success: true,
      action: 'whatsapp',
      targetUrl: nativeWaUrl,
    };
  } catch (_nativeError) {
    // Фоллбэк на браузерную веб-версию wa.me
    try {
      await Linking.openURL(webWaUrl);
      return {
        success: true,
        action: 'whatsapp',
        targetUrl: webWaUrl,
      };
    } catch (webError) {
      console.warn('[ClientContactService] Ошибка открытия WhatsApp веб-фоллбэка:', webError);
      return {
        success: false,
        action: 'whatsapp',
        targetUrl: webWaUrl,
        errorMessage: webError instanceof Error ? webError.message : 'Не удалось открыть WhatsApp',
      };
    }
  }
}
