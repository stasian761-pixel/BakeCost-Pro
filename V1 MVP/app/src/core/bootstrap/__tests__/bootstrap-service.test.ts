import { type db, getDb, getExpoSqlite } from '@/core/database/client';
import * as migrator from '@/core/database/migrator';
import { bakerySettings } from '@/core/database/schema';
import * as seedModule from '@/core/database/seed-pantry';
import { useBakerySettingsStore } from '@/core/store/settings-store';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bootstrapApplication } from '../bootstrap-service';

describe('BootstrapService (Cold Boot Lifecycle, VF-001 & VF-002)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBakerySettingsStore.getState().resetSettings();
  });

  it('при первом запуске (user_version = 0) выполняет bootstrapDatabase, посев сырья и устанавливает user_version = 1', async () => {
    const sqlite = getExpoSqlite();
    const drizzleDb = getDb();

    // 1. Мокаем user_version = 0 (первый запуск)
    vi.spyOn(sqlite, 'getFirstAsync').mockResolvedValue({ user_version: 0 });
    const execSyncSpy = vi.spyOn(sqlite, 'execSync');
    const bootstrapDbSpy = vi
      .spyOn(migrator, 'bootstrapDatabase')
      .mockImplementation(async () => {});
    const seedSpy = vi.spyOn(seedModule, 'seedPantryAutumn2026').mockImplementation(async () => {});

    // 2. Мокаем наличие настроек в базе данных
    const mockSettings = {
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
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
    };

    const mockGet = vi.fn().mockReturnValue(mockSettings);
    const mockWhere = vi.fn().mockReturnValue({ get: mockGet });
    const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
    vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as unknown as ReturnType<
      typeof db.select
    >);

    const result = await bootstrapApplication();

    // Проверяем результат первого запуска
    expect(result.isFirstLaunch).toBe(true);
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
    expect(result.durationMs).toBeLessThanOrEqual(300);

    // Проверяем вызовы инициализации
    expect(bootstrapDbSpy).toHaveBeenCalledTimes(1);
    expect(seedSpy).toHaveBeenCalledTimes(1);
    expect(execSyncSpy).toHaveBeenCalledWith('PRAGMA user_version = 1;');

    // Проверяем гидратацию стора
    const storeSettings = useBakerySettingsStore.getState().settings;
    expect(storeSettings).toEqual(mockSettings);
    expect(useBakerySettingsStore.getState().isLoading).toBe(false);
  });

  it('при повторном запуске (user_version >= 1) не вызывает bootstrapDatabase и seed повторно', async () => {
    const sqlite = getExpoSqlite();
    const drizzleDb = getDb();

    // Мокаем теплый запуск (user_version = 1)
    vi.spyOn(sqlite, 'getFirstAsync').mockResolvedValue({ user_version: 1 });
    const bootstrapDbSpy = vi
      .spyOn(migrator, 'bootstrapDatabase')
      .mockImplementation(async () => {});
    const seedSpy = vi.spyOn(seedModule, 'seedPantryAutumn2026').mockImplementation(async () => {});
    const execSyncSpy = vi.spyOn(sqlite, 'execSync');

    const customSettings = {
      id: 'default',
      userId: 'local_user',
      bakeryName: 'Кондитерская Шефа (изменено пользователем)',
      laborHourlyRateRub: 650.0,
      kitchenOverheadPercent: 6.0,
      defaultTaxRatePercent: 4.0,
      defaultMarginPercent: 55.0,
      defaultPackagingCostRub: 300.0,
      sbpPhone: '+79990001122',
      sbpBankName: 'Сбербанк',
      sbpRecipientName: 'Шеф Кондитер',
      bankAccount: null,
      bankBic: null,
      currency: 'RUB',
      enableKeepAwake: true,
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-02T10:00:00.000Z',
    };

    const mockGet = vi.fn().mockReturnValue(customSettings);
    const mockWhere = vi.fn().mockReturnValue({ get: mockGet });
    const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
    vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as unknown as ReturnType<
      typeof db.select
    >);

    const result = await bootstrapApplication();

    expect(result.isFirstLaunch).toBe(false);
    expect(bootstrapDbSpy).not.toHaveBeenCalled();
    expect(seedSpy).not.toHaveBeenCalled();
    expect(execSyncSpy).not.toHaveBeenCalledWith('PRAGMA user_version = 1;');

    // Пользовательские настройки успешно загружены в стор
    expect(useBakerySettingsStore.getState().settings?.bakeryName).toBe(
      'Кондитерская Шефа (изменено пользователем)',
    );
    expect(useBakerySettingsStore.getState().settings?.laborHourlyRateRub).toBe(650.0);
  });

  it('выполняет аварийное восстановление дефолтных настроек, если запись id = default отсутствует', async () => {
    const sqlite = getExpoSqlite();
    const drizzleDb = getDb();

    vi.spyOn(sqlite, 'getFirstAsync').mockResolvedValue({ user_version: 1 });

    const restoredSettings = {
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
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
    };

    // Сначала запись отсутствует (null), затем после вставки возвращается восстановленная запись
    const mockGet = vi.fn().mockReturnValueOnce(null).mockReturnValueOnce(restoredSettings);
    const mockWhere = vi.fn().mockReturnValue({ get: mockGet });
    const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
    vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as unknown as ReturnType<
      typeof db.select
    >);

    const mockRun = vi.fn();
    const mockValues = vi.fn().mockReturnValue({ run: mockRun });
    const insertSpy = vi
      .spyOn(drizzleDb, 'insert')
      .mockReturnValue({ values: mockValues } as unknown as ReturnType<typeof db.insert>);

    const result = await bootstrapApplication();

    expect(result.isFirstLaunch).toBe(false);
    // Проверяем вызов аварийного восстановления
    expect(insertSpy).toHaveBeenCalledWith(bakerySettings);
    expect(mockValues).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'default',
        bakeryName: 'Моя Кондитерская',
        laborHourlyRateRub: 400.0,
      }),
    );
    expect(mockRun).toHaveBeenCalledTimes(1);

    // Стор гидратирован восстановленными настройками
    expect(useBakerySettingsStore.getState().settings).toEqual(restoredSettings);
  });

  it('на платформе Web гидратирует настройки из localStorage при их наличии', async () => {
    const { Platform } = await import('react-native');
    const originalOs = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });

    const mockSaved = {
      id: 'default',
      userId: 'local_user',
      bakeryName: 'Тестовая Кондитерская',
      laborHourlyRateRub: 600.0,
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
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
    };

    // Мокаем window.localStorage
    const getItemSpy = vi.fn().mockReturnValue(JSON.stringify(mockSaved));
    vi.stubGlobal('window', {
      localStorage: {
        getItem: getItemSpy,
        setItem: vi.fn(),
      },
    });

    try {
      const result = await bootstrapApplication();
      expect(result.isFirstLaunch).toBe(false);
      expect(useBakerySettingsStore.getState().settings?.laborHourlyRateRub).toBe(600.0);
      expect(getItemSpy).toHaveBeenCalledWith('bakecost_bakery_settings');
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOs, configurable: true });
      vi.unstubAllGlobals();
    }
  });

  it('при ошибке чтения PRAGMA user_version трактует запуск как первый (userVersion = 0)', async () => {
    const sqlite = getExpoSqlite();
    const drizzleDb = getDb();

    vi.spyOn(sqlite, 'getFirstAsync').mockRejectedValue(new Error('PRAGMA failed'));
    const bootstrapDbSpy = vi
      .spyOn(migrator, 'bootstrapDatabase')
      .mockImplementation(async () => {});
    const seedSpy = vi.spyOn(seedModule, 'seedPantryAutumn2026').mockImplementation(async () => {});
    const execSyncSpy = vi.spyOn(sqlite, 'execSync');

    const mockSettings = {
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
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-01T10:00:00.000Z',
    };
    vi.spyOn(drizzleDb, 'select').mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({ get: vi.fn().mockReturnValue(mockSettings) }),
      }),
    } as unknown as ReturnType<typeof db.select>);

    const result = await bootstrapApplication();

    expect(result.isFirstLaunch).toBe(true);
    expect(bootstrapDbSpy).toHaveBeenCalledTimes(1);
    expect(seedSpy).toHaveBeenCalledTimes(1);
    expect(execSyncSpy).toHaveBeenCalledWith('PRAGMA user_version = 1;');
  });

  it('на платформе Web при битом JSON в localStorage откатывается к дефолтным настройкам', async () => {
    const { Platform } = await import('react-native');
    const originalOs = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const setItemSpy = vi.fn().mockImplementation(() => {
      throw new Error('QuotaExceeded');
    });
    vi.stubGlobal('window', {
      localStorage: {
        getItem: vi.fn().mockReturnValue('{corrupted_json'),
        setItem: setItemSpy,
      },
    });

    try {
      const result = await bootstrapApplication();
      expect(result.isFirstLaunch).toBe(true);
      expect(useBakerySettingsStore.getState().settings?.bakeryName).toBe('Моя Кондитерская');
      expect(setItemSpy).toHaveBeenCalledWith(
        'bakecost_bakery_settings',
        expect.stringContaining('Моя Кондитерская'),
      );
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOs, configurable: true });
      vi.unstubAllGlobals();
    }
  });
});
