import { getDb } from '@/core/database/client';
import { bakerySettings } from '@/core/database/schema';
import { useBakerySettingsStore } from '@/core/store/settings-store';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBakerySettings, updateBakerySettings } from '../settings-repository';

describe('SettingsRepository (VF-001)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBakerySettingsStore.getState().resetSettings();
  });

  it('getBakerySettings извлекает настройки из SQLite и обновляет Zustand', async () => {
    const drizzleDb = getDb();

    const mockRecord = {
      id: 'default',
      userId: 'local_user',
      bakeryName: 'Кондитерская Анны',
      laborHourlyRateRub: 450.0,
      kitchenOverheadPercent: 6.0,
      defaultTaxRatePercent: 4.0,
      defaultMarginPercent: 55.0,
      defaultPackagingCostRub: 280.0,
      sbpPhone: null,
      sbpBankName: null,
      sbpRecipientName: null,
      bankAccount: null,
      bankBic: null,
      currency: 'RUB',
      enableKeepAwake: true,
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
    };

    const mockGet = vi.fn().mockReturnValue(mockRecord);
    const mockWhere = vi.fn().mockReturnValue({ get: mockGet });
    const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
    vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as never);

    const settings = await getBakerySettings();

    expect(settings.laborHourlyRateRub).toBe(450.0);
    expect(useBakerySettingsStore.getState().settings?.laborHourlyRateRub).toBe(450.0);
  });

  it('updateBakerySettings обновляет SQLite и синхронизирует состояние стора', async () => {
    const drizzleDb = getDb();

    // Предварительно устанавливаем состояние в сторе
    useBakerySettingsStore.getState().setSettings({
      id: 'default',
      userId: 'local_user',
      bakeryName: 'Моя Кондитерская',
      laborHourlyRateRub: 400.0,
      kitchenOverheadPercent: 5.0,
      defaultTaxRatePercent: 4.0,
      defaultMarginPercent: 50.0,
      defaultPackagingCostRub: 280.0,
      sbpPhone: null,
      sbpBankName: null,
      sbpRecipientName: null,
      bankAccount: null,
      bankBic: null,
      currency: 'RUB',
      enableKeepAwake: true,
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
    });

    const mockRun = vi.fn();
    const mockWhere = vi.fn().mockReturnValue({ run: mockRun });
    const mockSet = vi.fn().mockReturnValue({ where: mockWhere });
    const updateSpy = vi.spyOn(drizzleDb, 'update').mockReturnValue({ set: mockSet } as never);

    const updated = await updateBakerySettings({
      laborHourlyRateRub: 550.0,
      defaultTaxRatePercent: 6.0,
    });

    expect(updateSpy).toHaveBeenCalledWith(bakerySettings);
    expect(mockSet).toHaveBeenCalledWith(
      expect.objectContaining({
        laborHourlyRateRub: 550.0,
        defaultTaxRatePercent: 6.0,
      }),
    );
    expect(mockRun).toHaveBeenCalled();
    expect(updated.laborHourlyRateRub).toBe(550.0);
    expect(updated.defaultTaxRatePercent).toBe(6.0);
    expect(useBakerySettingsStore.getState().settings?.laborHourlyRateRub).toBe(550.0);
  });
});
