import { getDb } from '@/core/database/client';
import { bakerySettings } from '@/core/database/schema';
import { useBakerySettingsStore } from '@/core/store/settings-store';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
      sbpPaymentUrl: null,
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
      chefName: 'Шеф-кондитер',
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
      sbpPaymentUrl: null,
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

  it('getBakerySettings создает запись по умолчанию в SQLite, если таблица пуста', async () => {
    const drizzleDb = getDb();

    const mockGet = vi.fn().mockReturnValue(undefined);
    const mockWhere = vi.fn().mockReturnValue({ get: mockGet });
    const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
    vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as never);

    const mockRun = vi.fn();
    const mockValues = vi.fn().mockReturnValue({ run: mockRun });
    const insertSpy = vi
      .spyOn(drizzleDb, 'insert')
      .mockReturnValue({ values: mockValues } as never);

    const created = await getBakerySettings();

    expect(insertSpy).toHaveBeenCalledWith(bakerySettings);
    expect(mockValues).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'default',
        laborHourlyRateRub: 400.0,
        defaultPackagingCostRub: 280.0,
      }),
    );
    expect(mockRun).toHaveBeenCalled();
    expect(created.bakeryName).toBe('Моя Кондитерская');
    expect(useBakerySettingsStore.getState().settings?.id).toBe('default');
  });

  it('updateBakerySettings выбрасывает ошибку, если стор настроек пуст', async () => {
    const drizzleDb = getDb();
    vi.spyOn(drizzleDb, 'update').mockReturnValue({
      set: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ run: vi.fn() }) }),
    } as never);

    await expect(updateBakerySettings({ laborHourlyRateRub: 500 })).rejects.toThrow(
      'Не удалось получить обновленные настройки кондитерской',
    );
  });

  describe('Web-режим (Platform.OS === web)', () => {
    const originalOs = Platform.OS;

    beforeEach(() => {
      (Platform as { OS: string }).OS = 'web';
    });

    afterEach(() => {
      (Platform as { OS: string }).OS = originalOs;
      vi.unstubAllGlobals();
    });

    it('getBakerySettings возвращает кэшированный стор или дефолт без вставки в SQLite', async () => {
      const drizzleDb = getDb();
      const insertSpy = vi.spyOn(drizzleDb, 'insert');
      vi.spyOn(drizzleDb, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({ get: vi.fn().mockReturnValue(null) }),
        }),
      } as never);

      const fallback = await getBakerySettings();
      expect(fallback.bakeryName).toBe('Моя Кондитерская');
      expect(insertSpy).not.toHaveBeenCalled();

      useBakerySettingsStore.getState().updateSettings({ laborHourlyRateRub: 700 });
      const fromStore = await getBakerySettings();
      expect(fromStore.laborHourlyRateRub).toBe(700);
    });

    it('updateBakerySettings сохраняет настройки в localStorage и переживает ошибку квоты', async () => {
      const drizzleDb = getDb();
      const updateSpy = vi.spyOn(drizzleDb, 'update');
      const setItemMock = vi.fn();
      vi.stubGlobal('window', { localStorage: { setItem: setItemMock } });

      await getBakerySettings();
      const updated = await updateBakerySettings({
        bakeryName: 'Web Bakery',
        laborHourlyRateRub: 480,
      });

      expect(updateSpy).not.toHaveBeenCalled();
      expect(updated.bakeryName).toBe('Web Bakery');
      expect(setItemMock).toHaveBeenCalledWith(
        'bakecost_bakery_settings',
        expect.stringContaining('Web Bakery'),
      );

      // Ошибка localStorage не должна ломать обновление стора
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      setItemMock.mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });
      const updatedAfterErr = await updateBakerySettings({ defaultPackagingCostRub: 320 });
      expect(updatedAfterErr.defaultPackagingCostRub).toBe(320);
    });
  });
});
