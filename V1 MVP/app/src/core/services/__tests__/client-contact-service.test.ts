import {
  formatPhoneDisplay,
  makePhoneCall,
  normalizeWhatsAppNumber,
  openWhatsAppChat,
  sanitizePhoneNumber,
} from '@/core/services/client-contact-service';
import * as Linking from 'expo-linking';
import { Alert } from 'react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('ClientContactService (VF-011: Быстрые коммуникации tel: и whatsapp://)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('sanitizePhoneNumber & normalizeWhatsAppNumber', () => {
    it('очищает телефон, сохраняя знак плюс', () => {
      expect(sanitizePhoneNumber('+7 (999) 123-45-67')).toBe('+79991234567');
      expect(sanitizePhoneNumber('8 999 000 11 22')).toBe('89990001122');
      expect(sanitizePhoneNumber(null)).toBe('');
      expect(sanitizePhoneNumber(undefined)).toBe('');
    });

    it('нормализует номера РФ для WhatsApp (заменяет 8 на 7 или добавляет 7 к 10 цифрам)', () => {
      expect(normalizeWhatsAppNumber('89991234567')).toBe('79991234567');
      expect(normalizeWhatsAppNumber('+7 (999) 123-45-67')).toBe('79991234567');
      expect(normalizeWhatsAppNumber('9991234567')).toBe('79991234567');
      expect(normalizeWhatsAppNumber(null)).toBe('');
    });

    it('форматирует телефон для красивого отображения', () => {
      expect(formatPhoneDisplay('+79991234567')).toBe('+7 (999) 123-45-67');
      expect(formatPhoneDisplay('89991234567')).toBe('+7 (999) 123-45-67');
      expect(formatPhoneDisplay(null)).toBe('Номер не указан');
    });
  });

  describe('makePhoneCall', () => {
    it('совершает звонок через Linking.openURL с схемой tel:', async () => {
      const openSpy = vi.spyOn(Linking, 'openURL').mockResolvedValue(true as never);

      const result = await makePhoneCall('+7 (999) 777-66-55');

      expect(result.success).toBe(true);
      expect(result.targetUrl).toBe('tel:+79997776655');
      expect(openSpy).toHaveBeenCalledWith('tel:+79997776655');
    });

    it('показывает Alert и возвращает success=false при отсутствии номера', async () => {
      const alertSpy = vi.spyOn(Alert, 'alert');
      const openSpy = vi.spyOn(Linking, 'openURL');

      const result = await makePhoneCall(null);

      expect(result.success).toBe(false);
      expect(alertSpy).toHaveBeenCalledWith(
        'Номер не указан',
        expect.stringContaining('отсутствует контактный номер'),
      );
      expect(openSpy).not.toHaveBeenCalled();
    });

    it('безопасно обрабатывает исключение от Linking', async () => {
      vi.spyOn(Linking, 'openURL').mockRejectedValue(new Error('Dialer unavailable'));

      const result = await makePhoneCall('+79990001122');

      expect(result.success).toBe(false);
      expect(result.errorMessage).toBe('Dialer unavailable');
    });
  });

  describe('openWhatsAppChat', () => {
    it('открывает нативный whatsapp:// диплинк с приветствием и номером заказа', async () => {
      const openSpy = vi.spyOn(Linking, 'openURL').mockResolvedValue(true as never);

      const result = await openWhatsAppChat('+7 (999) 123-45-67', 'Марина', '1050');

      expect(result.success).toBe(true);
      expect(result.targetUrl).toContain('whatsapp://send?phone=79991234567');
      expect(result.targetUrl).toContain(encodeURIComponent('Марина'));
      expect(result.targetUrl).toContain(encodeURIComponent('1050'));
      expect(openSpy).toHaveBeenCalled();
    });

    it('при сбое нативного диплинка переключается на веб-фоллбэк https://wa.me/', async () => {
      const openSpy = vi
        .spyOn(Linking, 'openURL')
        .mockRejectedValueOnce(new Error('WhatsApp not installed'))
        .mockResolvedValueOnce(true as never);

      const result = await openWhatsAppChat('89991234567', 'Алексей', '1051');

      expect(result.success).toBe(true);
      expect(result.targetUrl).toContain('https://wa.me/79991234567');
      expect(openSpy).toHaveBeenCalledTimes(2);
    });

    it('показывает Alert при пустом номере телефона для WhatsApp', async () => {
      const alertSpy = vi.spyOn(Alert, 'alert');
      const openSpy = vi.spyOn(Linking, 'openURL');

      const result = await openWhatsAppChat(null, 'Дмитрий', '1052');

      expect(result.success).toBe(false);
      expect(alertSpy).toHaveBeenCalledWith(
        'Номер не указан',
        expect.stringContaining('WhatsApp'),
      );
      expect(openSpy).not.toHaveBeenCalled();
    });
  });
});
