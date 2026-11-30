import { describe, expect, it } from 'vitest';
import {
  calculateDepositAmount,
  formatSbpShareText,
  generateGostQrPayload,
  generateNativeSbpQrPayload,
  normalizeRussianPhone,
  sanitizeQrString,
} from '../sbp-qr-generator';

describe('VF-010: Dynamic SBP Payment QR Generator', () => {
  describe('1. Text Sanitization and Phone Normalization', () => {
    it('sanitizes pipe characters and whitespace from QR fields', () => {
      expect(sanitizeQrString('ИП Иванов|Иван\n\tСергеевич')).toBe('ИП Иванов Иван  Сергеевич');
      expect(sanitizeQrString('  Торт|Сникерс  ')).toBe('Торт Сникерс');
    });

    it('normalizes various Russian phone number formats to +79XXXXXXXXX', () => {
      expect(normalizeRussianPhone('89161234567')).toBe('+79161234567');
      expect(normalizeRussianPhone('+7 (916) 123-45-67')).toBe('+79161234567');
      expect(normalizeRussianPhone('9161234567')).toBe('+79161234567');
      expect(normalizeRussianPhone('+79998887766')).toBe('+79998887766');
    });
  });

  describe('2. Deposit Amount Calculation (AC-2)', () => {
    it('AC-2: computes strictly 50% deposit for 3 850 ₽ -> 1 925 ₽', () => {
      const deposit = calculateDepositAmount(3850);
      expect(deposit).toBe(1925);
    });

    it('Edge case 1: handles odd sums (3 855 ₽) rounding up to full rubles (1 928 ₽)', () => {
      const deposit = calculateDepositAmount(3855);
      expect(deposit).toBe(1928); // 3855 * 0.5 = 1927.5 -> 1928
    });

    it('handles zero or negative order prices', () => {
      expect(calculateDepositAmount(0)).toBe(0);
      expect(calculateDepositAmount(-500)).toBe(0);
    });
  });

  describe('3. Native SBP QR Deeplink (Mode 1)', () => {
    it('AC-1: generates valid native SBP URI with phone, amount and encoded purpose', () => {
      const payload = generateNativeSbpQrPayload({
        phone: '+7 (916) 123-45-67',
        depositAmountRub: 1925,
        orderNumber: 'ORD-042',
      });

      expect(payload).toContain('sbp://pay?phone=+79161234567&amount=1925.00&message=');
      expect(payload).toContain(encodeURIComponent('Задаток заказ #ORD-042'));
    });
  });

  describe('4. Banking Standard GOST R 56042-2014 ST00012 (Mode 2)', () => {
    it('generates compliant ST00012 payload with sum in kopecks', () => {
      const payload = generateGostQrPayload({
        recipientName: 'ИП Иванова Анна Сергеевна',
        bankAccount: '40802810000000001234',
        bic: '044525225',
        bankName: 'ПАО СБЕРБАНК',
        depositAmountRub: 1925,
        orderNumber: 'ORD-042',
      });

      const parts = payload.split('|');
      expect(parts[0]).toBe('ST00012');
      expect(parts).toContain('Name=ИП Иванова Анна Сергеевна');
      expect(parts).toContain('PersonalAcc=40802810000000001234');
      expect(parts).toContain('BankName=ПАО СБЕРБАНК');
      expect(parts).toContain('BIC=044525225');
      expect(parts).toContain('Sum=192500'); // 1 925 ₽ in kopecks
      expect(parts).toContain('Purpose=Задаток заказ #ORD-042');
    });
  });

  describe('5. Formatted Messenger Text', () => {
    it('formats readable payment details for sharing in messengers and email', () => {
      const text = formatSbpShareText({
        depositAmountRub: 1925,
        orderNumber: 'ORD-042',
        phone: '+79161234567',
        bankName: 'Т-Банк',
        recipientName: 'Анна В.',
      });

      expect(text).toContain(
        '💳 Для подтверждения заказа #ORD-042 переведите задаток 1925 ₽ по СБП:',
      );
      expect(text).toContain('• Телефон: +79161234567');
      expect(text).toContain('• Банк: Т-Банк');
      expect(text).toContain('• Получатель: Анна В.');
    });
  });
});
