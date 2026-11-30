import * as settingsRepo from '@/core/repositories/settings-repository';
import type { BakerySettingsRecord } from '@/core/store/settings-store';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getOrderDepositQrPayload } from '../payment-settings-service';

describe('payment-settings-service (VF-010)', () => {
  const baseMockSettings: BakerySettingsRecord = {
    id: 'default',
    userId: 'local_user',
    chefName: 'Анна В.',
    bakeryName: 'Кондитерская Анны',
    laborHourlyRateRub: 450,
    kitchenOverheadPercent: 5,
    defaultTaxRatePercent: 4,
    defaultMarginPercent: 50,
    defaultPackagingCostRub: 280,
    sbpPhone: '+7 (916) 111-22-33',
    sbpBankName: 'Т-Банк',
    sbpRecipientName: 'Анна В.',
    bankAccount: null,
    bankBic: null,
    sbpPaymentUrl: null,
    currency: 'RUB',
    enableKeepAwake: true,
    createdAt: '2026-10-15T10:00:00.000Z',
    updatedAt: '2026-10-15T10:00:00.000Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('AC-4: automatically pulls baker phone, bank, and name from bakery settings', async () => {
    vi.spyOn(settingsRepo, 'getBakerySettings').mockResolvedValue(baseMockSettings);

    const result = await getOrderDepositQrPayload({
      totalOrderPriceRub: 3850,
      orderNumber: 'ORD-101',
    });

    expect(result.depositRub).toBe(1925);
    expect(result.depositPercent).toBe(50);
    expect(result.mode).toBe('sbp_phone');
    expect(result.hasConfiguredPhone).toBe(true);
    expect(result.recipientInfo.phone).toBe('+7 (916) 111-22-33');
    expect(result.recipientInfo.bankName).toBe('Т-Банк');
    expect(result.recipientInfo.recipientName).toBe('Анна В.');
    expect(result.qrString).toContain('sbp://pay?phone=+79161112233&amount=1925.00');
    expect(result.shareText).toContain('Т-Банк');
  });

  it('switches to GOST ST00012 mode if full bank account and BIC are configured', async () => {
    const gostSettings: BakerySettingsRecord = {
      ...baseMockSettings,
      sbpRecipientName: 'ИП Иванова А.С.',
      bankAccount: '40802810000000001234',
      bankBic: '044525225',
      sbpBankName: 'ПАО Сбербанк',
    };
    vi.spyOn(settingsRepo, 'getBakerySettings').mockResolvedValue(gostSettings);

    const result = await getOrderDepositQrPayload({
      totalOrderPriceRub: 4000,
      orderNumber: 'ORD-102',
    });

    expect(result.mode).toBe('gost');
    expect(result.depositRub).toBe(2000);
    expect(result.qrString).toContain('ST00012');
    expect(result.qrString).toContain('Sum=200000');
    expect(result.qrString).toContain('PersonalAcc=40802810000000001234');
  });

  it('prioritizes direct https payment URL for native smartphone camera app scanning', async () => {
    const urlSettings: BakerySettingsRecord = {
      ...baseMockSettings,
      sbpPaymentUrl: 'https://qr.nspk.ru/AD100004BER3G27891?type=02&bank=100000000004',
    };
    vi.spyOn(settingsRepo, 'getBakerySettings').mockResolvedValue(urlSettings);

    const result = await getOrderDepositQrPayload({
      totalOrderPriceRub: 5000,
      orderNumber: 'ORD-999',
    });

    expect(result.mode).toBe('https_url');
    expect(result.depositRub).toBe(2500);
    expect(result.qrString).toBe('https://qr.nspk.ru/AD100004BER3G27891?type=02&bank=100000000004');
    expect(result.shareText).toContain('https://qr.nspk.ru/AD100004BER3G27891');
  });

  it('flags unconfigured phone if sbpPhone is empty or null', async () => {
    const emptyPhoneSettings: BakerySettingsRecord = {
      ...baseMockSettings,
      sbpPhone: null,
    };
    vi.spyOn(settingsRepo, 'getBakerySettings').mockResolvedValue(emptyPhoneSettings);

    const result = await getOrderDepositQrPayload({
      totalOrderPriceRub: 2000,
      orderNumber: 'ORD-103',
    });

    expect(result.hasConfiguredPhone).toBe(false);
    expect(result.qrString).toContain('+79990000000');
  });
});
