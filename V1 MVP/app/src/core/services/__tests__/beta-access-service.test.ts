import { getDb } from '@/core/database/client';
import { desserts, orders, usageEvents } from '@/core/database/schema';
import dayjs from 'dayjs';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BETA_DEVICE_ID_STORAGE_KEY,
  BETA_EXPIRATION_DAYS,
  BETA_EXPIRATION_MESSAGE,
  BETA_REVOKED_ERROR_MESSAGE,
  BETA_REVOKED_MESSAGE,
  BETA_STORAGE_KEY,
  activateChefKey,
  collectAnonymousBetaStats,
  getBetaAccessStatus,
  getOrCreateDeviceId,
  getStoredBetaRecord,
  setCachedBetaRecord,
  setCachedDeviceId,
  syncBetaPulse,
  validateChefKey,
} from '../beta-access-service';

describe('BetaAccessService (Закрытый бета-тест: Chef Key, Device Binding, Pulse и Remote Revoke)', () => {
  beforeEach(() => {
    setCachedBetaRecord(null);
    setCachedDeviceId(null);
    vi.stubEnv('EXPO_PUBLIC_BETA_ACCESS_URL', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('validateChefKey валидирует персональные ключи 15 шефов и мастер-ключ, игнорируя регистр и пробелы', () => {
    expect(validateChefKey('CHEF-2026-01')).toBe(true);
    expect(validateChefKey('chef-2026-01')).toBe(true);
    expect(validateChefKey('  CHEF-2026-15  ')).toBe(true);
    expect(validateChefKey('BAKE-CHEF-PRO')).toBe(true);

    expect(validateChefKey('INVALID-KEY')).toBe(false);
    expect(validateChefKey('')).toBe(false);
    expect(validateChefKey('CHEF-2026-16')).toBe(false);
  });

  it('activateChefKey выбрасывает ошибку при неверном ключе', async () => {
    await expect(activateChefKey('WRONG_KEY')).rejects.toThrow(
      'Неверный ключ доступа. Обратитесь к организатору тестирования.',
    );
  });

  it('activateChefKey активирует доступ на 35 дней вперед и привязывает deviceId', async () => {
    const record = await activateChefKey('chef-2026-05');

    expect(record.isActivated).toBe(true);
    expect(record.activatedKey).toBe('CHEF-2026-05');
    expect(record.deviceId).toBeTruthy();
    expect(record.isRevoked).toBe(false);

    const activatedAt = dayjs(record.activatedAt);
    const expiresAt = dayjs(record.expiresAt);
    expect(expiresAt.diff(activatedAt, 'day')).toBe(BETA_EXPIRATION_DAYS);
  });

  it('getBetaAccessStatus возвращает статус unactivated до активации', async () => {
    setCachedBetaRecord(null);
    const status = await getBetaAccessStatus();

    expect(status.status).toBe('unactivated');
    expect(status.isActivated).toBe(false);
    expect(status.daysRemaining).toBe(0);
    expect(status.warningMessage).toBeNull();
  });

  it('getBetaAccessStatus возвращает active и null warningMessage при остатке более 5 дней', async () => {
    const now = dayjs();
    setCachedBetaRecord({
      isActivated: true,
      activatedKey: 'CHEF-2026-01',
      deviceId: 'dev-1',
      activatedAt: now.toISOString(),
      expiresAt: now.add(20, 'day').toISOString(),
    });

    const status = await getBetaAccessStatus();
    expect(status.status).toBe('active');
    expect(status.isActivated).toBe(true);
    expect(status.daysRemaining).toBe(20);
    expect(status.warningMessage).toBeNull();
  });

  it('getBetaAccessStatus возвращает warning за 5 дней до окончания тайм-лимита с сообщением', async () => {
    const now = dayjs();
    setCachedBetaRecord({
      isActivated: true,
      activatedKey: 'CHEF-2026-01',
      deviceId: 'dev-1',
      activatedAt: now.subtract(31, 'day').toISOString(),
      expiresAt: now.add(4, 'day').toISOString(),
    });

    const status = await getBetaAccessStatus();
    expect(status.status).toBe('warning');
    expect(status.daysRemaining).toBe(4);
    expect(status.warningMessage).toBe(BETA_EXPIRATION_MESSAGE);
  });

  it('getBetaAccessStatus возвращает expired после истечения 35 дней с блокирующим сообщением', async () => {
    const now = dayjs();
    setCachedBetaRecord({
      isActivated: true,
      activatedKey: 'CHEF-2026-01',
      deviceId: 'dev-1',
      activatedAt: now.subtract(36, 'day').toISOString(),
      expiresAt: now.subtract(1, 'day').toISOString(),
    });

    const status = await getBetaAccessStatus();
    expect(status.status).toBe('expired');
    expect(status.daysRemaining).toBe(0);
    expect(status.warningMessage).toBe(BETA_EXPIRATION_MESSAGE);
  });

  it('getBetaAccessStatus возвращает revoked при локальном флаге isRevoked (даже в оффлайне)', async () => {
    const now = dayjs();
    setCachedBetaRecord({
      isActivated: true,
      activatedKey: 'CHEF-2026-03',
      deviceId: 'dev-3',
      activatedAt: now.subtract(5, 'day').toISOString(),
      expiresAt: now.add(30, 'day').toISOString(),
      isRevoked: true,
      revokedAt: now.toISOString(),
    });

    const status = await getBetaAccessStatus();
    expect(status.status).toBe('revoked');
    expect(status.daysRemaining).toBe(0);
    expect(status.activatedKey).toBe('CHEF-2026-03');
    expect(status.warningMessage).toBe(BETA_REVOKED_MESSAGE);
  });

  describe('Анонимный пульс и удаленный отзыв ключа (syncBetaPulse)', () => {
    it('не делает сетевых вызовов, если EXPO_PUBLIC_BETA_ACCESS_URL не задан', async () => {
      const fetchSpy = vi.fn();
      vi.stubGlobal('fetch', fetchSpy);

      const now = dayjs();
      setCachedBetaRecord({
        isActivated: true,
        activatedKey: 'CHEF-2026-02',
        deviceId: 'dev-2',
        activatedAt: now.toISOString(),
        expiresAt: now.add(35, 'day').toISOString(),
      });

      const status = await syncBetaPulse();
      expect(status.status).toBe('active');
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('отправляет обезличенный пульс и обновляет lastPulseAt при ответе active', async () => {
      process.env.EXPO_PUBLIC_BETA_ACCESS_URL = 'https://example.test/api/beta/pulse';
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ status: 'active' }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const now = dayjs();
      setCachedBetaRecord({
        isActivated: true,
        activatedKey: 'CHEF-2026-04',
        deviceId: 'dev-4',
        activatedAt: now.toISOString(),
        expiresAt: now.add(35, 'day').toISOString(),
      });

      const status = await syncBetaPulse();
      expect(status.status).toBe('active');
      expect(fetchMock).toHaveBeenCalledTimes(1);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('https://example.test/api/beta/pulse');
      expect(init.method).toBe('POST');
      const sentBody = JSON.parse(String(init.body)) as {
        key: string;
        deviceId: string;
        stats: { dessertsCount: number; ordersCount: number; lastActiveAt: string };
      };
      expect(sentBody.key).toBe('CHEF-2026-04');
      expect(sentBody.deviceId).toBe('dev-4');
      expect(typeof sentBody.stats.dessertsCount).toBe('number');
      expect(typeof sentBody.stats.ordersCount).toBe('number');

      const stored = await getStoredBetaRecord();
      expect(stored?.lastPulseAt).toBeTruthy();
      expect(stored?.isRevoked).toBeFalsy();
    });

    it('переводит локальный статус в revoked при ответе сервера revoked или device_mismatch', async () => {
      process.env.EXPO_PUBLIC_BETA_ACCESS_URL = 'https://example.test/api/beta/pulse';
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({ status: 'revoked' }),
        }),
      );

      const now = dayjs();
      setCachedBetaRecord({
        isActivated: true,
        activatedKey: 'CHEF-2026-06',
        deviceId: 'dev-6',
        activatedAt: now.toISOString(),
        expiresAt: now.add(30, 'day').toISOString(),
      });

      const status = await syncBetaPulse();
      expect(status.status).toBe('revoked');

      const stored = await getStoredBetaRecord();
      expect(stored?.isRevoked).toBe(true);
      expect(stored?.revokedAt).toBeTruthy();

      // Повторный вызов при уже отозванном ключе не дергает сеть повторно
      const fetchMock2 = vi.fn();
      vi.stubGlobal('fetch', fetchMock2);
      const statusAfter = await syncBetaPulse();
      expect(statusAfter.status).toBe('revoked');
      expect(fetchMock2).not.toHaveBeenCalled();
    });

    it('переводит статус в revoked при ответе device_mismatch', async () => {
      process.env.EXPO_PUBLIC_BETA_ACCESS_URL = 'https://example.test/api/beta/pulse';
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({ status: 'device_mismatch' }),
        }),
      );

      const now = dayjs();
      setCachedBetaRecord({
        isActivated: true,
        activatedKey: 'CHEF-2026-08',
        deviceId: 'dev-8',
        activatedAt: now.toISOString(),
        expiresAt: now.add(30, 'day').toISOString(),
      });

      const status = await syncBetaPulse();
      expect(status.status).toBe('revoked');
    });

    it('тихо игнорирует сетевые сбои и сохраняет Offline-First работу', async () => {
      process.env.EXPO_PUBLIC_BETA_ACCESS_URL = 'https://example.test/api/beta/pulse';
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network offline')));

      const now = dayjs();
      setCachedBetaRecord({
        isActivated: true,
        activatedKey: 'CHEF-2026-09',
        deviceId: 'dev-9',
        activatedAt: now.toISOString(),
        expiresAt: now.add(30, 'day').toISOString(),
      });

      const status = await syncBetaPulse();
      expect(status.status).toBe('active');
    });

    it('бесшовно продлевает истекший 35-дневный доступ на +90 дней PRO (founding_chef_pro_3m) через syncBetaPulse', async () => {
      process.env.EXPO_PUBLIC_BETA_ACCESS_URL = 'https://example.test/api/beta/pulse';
      const now = dayjs();
      const extendedIso = now.add(90, 'day').toISOString();

      setCachedBetaRecord({
        isActivated: true,
        activatedKey: 'CHEF-2026-12',
        deviceId: 'dev-12',
        activatedAt: now.subtract(40, 'day').toISOString(),
        expiresAt: now.subtract(5, 'day').toISOString(),
      });

      // До синхронизации локальный статус истёк
      expect((await getBetaAccessStatus()).status).toBe('expired');

      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({
            status: 'active',
            rewardTier: 'founding_chef_pro_3m',
            expiresAt: extendedIso,
          }),
        }),
      );

      const status = await syncBetaPulse();
      expect(status.status).toBe('active');
      expect(status.rewardTier).toBe('founding_chef_pro_3m');
      expect(status.daysRemaining).toBeGreaterThanOrEqual(89);
      expect(status.warningMessage).toBeNull();
    });

    it('снимает тайм-лимит (graceUnlocked), позволяя пользоваться приложением как есть после 35 дней', async () => {
      process.env.EXPO_PUBLIC_BETA_ACCESS_URL = 'https://example.test/api/beta/pulse';
      const now = dayjs();

      setCachedBetaRecord({
        isActivated: true,
        activatedKey: 'CHEF-2026-13',
        deviceId: 'dev-13',
        activatedAt: now.subtract(50, 'day').toISOString(),
        expiresAt: now.subtract(15, 'day').toISOString(),
      });

      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({
            status: 'active',
            graceUnlocked: true,
          }),
        }),
      );

      const status = await syncBetaPulse();
      expect(status.status).toBe('active');
      expect(status.graceUnlocked).toBe(true);
      expect(status.warningMessage).toBeNull();
    });

    it('activateChefKey отклоняет ключ, если сервер онлайн ответил revoked или device_mismatch', async () => {
      process.env.EXPO_PUBLIC_BETA_ACCESS_URL = 'https://example.test/api/beta/pulse';
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({ status: 'device_mismatch' }),
        }),
      );

      setCachedDeviceId('dev-new');
      await expect(activateChefKey('CHEF-2026-10')).rejects.toThrow(BETA_REVOKED_ERROR_MESSAGE);
      expect(await getStoredBetaRecord()).toBeNull();
    });

    it('activateChefKey разрешает активацию в авиарежиме (сеть недоступна), даже если URL задан', async () => {
      process.env.EXPO_PUBLIC_BETA_ACCESS_URL = 'https://example.test/api/beta/pulse';
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('No internet')));

      setCachedDeviceId('dev-offline');
      const record = await activateChefKey('CHEF-2026-11');
      expect(record.isActivated).toBe(true);
      expect(record.activatedKey).toBe('CHEF-2026-11');
      expect(record.deviceId).toBe('dev-offline');
    });
  });

  describe('Персистентность в SQLite (Native) и localStorage (Web)', () => {
    const originalOs = Platform.OS;

    afterEach(() => {
      (Platform as { OS: string }).OS = originalOs;
      setCachedBetaRecord(null);
      setCachedDeviceId(null);
    });

    it('в Web-режиме сохраняет и восстанавливает запись и deviceId из localStorage, а битый JSON игнорирует', async () => {
      (Platform as { OS: string }).OS = 'web';
      const storageMap = new Map<string, string>();
      vi.stubGlobal('window', {
        localStorage: {
          getItem: (key: string) => storageMap.get(key) ?? null,
          setItem: (key: string, val: string) => {
            storageMap.set(key, val);
          },
        },
      });

      const deviceId = await getOrCreateDeviceId();
      expect(storageMap.get(BETA_DEVICE_ID_STORAGE_KEY)).toBe(deviceId);

      setCachedDeviceId(null);
      expect(await getOrCreateDeviceId()).toBe(deviceId);

      await activateChefKey('CHEF-2026-07');
      expect(storageMap.get(BETA_STORAGE_KEY)).toBeDefined();

      setCachedBetaRecord(null);
      const restored = await getStoredBetaRecord();
      expect(restored?.activatedKey).toBe('CHEF-2026-07');
      expect(restored?.deviceId).toBe(deviceId);

      vi.spyOn(console, 'warn').mockImplementation(() => {});
      setCachedBetaRecord(null);
      storageMap.set(BETA_STORAGE_KEY, '{broken_json');
      await expect(getStoredBetaRecord()).resolves.toBeNull();
    });

    it('в Native-режиме сохраняет deviceId, вставляет/обновляет beta_activation и считает обезличенную статистику', async () => {
      (Platform as { OS: string }).OS = 'android';
      const drizzleDb = getDb();

      // 1. Первая активация: device_id еще нет, activation еще нет -> 2 insert
      const mockGetMissing = vi.fn().mockReturnValue(undefined);
      vi.spyOn(drizzleDb, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            get: mockGetMissing,
            all: vi.fn().mockReturnValue([]),
          }),
        }),
      } as never);
      const mockInsertRun = vi.fn();
      const mockValues = vi.fn().mockReturnValue({ run: mockInsertRun });
      const insertSpy = vi
        .spyOn(drizzleDb, 'insert')
        .mockReturnValue({ values: mockValues } as never);

      await activateChefKey('CHEF-2026-02');
      expect(insertSpy).toHaveBeenCalledWith(usageEvents);
      expect(mockValues).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'beta_device_id',
        }),
      );
      expect(mockValues).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: 'beta_activation',
          resourceId: 'CHEF-2026-02',
        }),
      );
      expect(mockInsertRun).toHaveBeenCalledTimes(2);

      // 2. Повторная активация: deviceId уже в кэше, activation найден -> update
      const mockGetExisting = vi.fn().mockReturnValue({
        id: 'beta_activation_event',
        eventType: 'beta_activation',
        metadataJson: JSON.stringify({
          isActivated: true,
          activatedKey: 'CHEF-2026-02',
          deviceId: 'dev-cached',
          activatedAt: dayjs().toISOString(),
          expiresAt: dayjs().add(35, 'day').toISOString(),
        }),
      });
      vi.spyOn(drizzleDb, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({ get: mockGetExisting }),
        }),
      } as never);
      const mockUpdateRun = vi.fn();
      const mockUpdateWhere = vi.fn().mockReturnValue({ run: mockUpdateRun });
      const mockSet = vi.fn().mockReturnValue({ where: mockUpdateWhere });
      const updateSpy = vi.spyOn(drizzleDb, 'update').mockReturnValue({ set: mockSet } as never);

      await activateChefKey('BAKE-CHEF-PRO');
      expect(updateSpy).toHaveBeenCalledWith(usageEvents);
      expect(mockSet).toHaveBeenCalledWith(
        expect.objectContaining({
          resourceId: 'BAKE-CHEF-PRO',
        }),
      );
      expect(mockUpdateRun).toHaveBeenCalledTimes(1);

      // 3. Чтение из SQLite при пустом кэше
      setCachedBetaRecord(null);
      const loaded = await getStoredBetaRecord();
      expect(loaded?.activatedKey).toBe('CHEF-2026-02');

      // 4. Сбор обезличенной статистики из таблиц desserts и orders
      const fromMock = vi.fn((table: unknown) => ({
        where: vi.fn().mockReturnValue({
          all: vi
            .fn()
            .mockReturnValue(
              table === desserts ? [{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }] : [{ id: 'o1' }],
            ),
        }),
      }));
      vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: fromMock } as never);

      const stats = await collectAnonymousBetaStats();
      expect(stats.dessertsCount).toBe(3);
      expect(stats.ordersCount).toBe(1);
      expect(fromMock).toHaveBeenCalledWith(desserts);
      expect(fromMock).toHaveBeenCalledWith(orders);
    });
  });
});
