import { getDb } from '@/core/database/client';
import { usageEvents } from '@/core/database/schema';
import dayjs from 'dayjs';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BETA_EXPIRATION_DAYS,
  BETA_EXPIRATION_MESSAGE,
  BETA_STORAGE_KEY,
  activateChefKey,
  getBetaAccessStatus,
  getStoredBetaRecord,
  setCachedBetaRecord,
  validateChefKey,
} from '../beta-access-service';

describe('BetaAccessService (Закрытый бета-тест: Chef Key и тайм-лимит 35 дней)', () => {
  beforeEach(() => {
    setCachedBetaRecord(null);
  });

  it('validateChefKey валидирует персональные ключи 15 шефов и мастер-ключ, игнорируя регистр и пробелы', () => {
    expect(validateChefKey('CHEF-2026-01')).toBe(true);
    expect(validateChefKey('chef-2026-01')).toBe(true);
    expect(validateChefKey('  CHEF-2026-15  ')).toBe(true);
    expect(validateChefKey('BAKE-CHEF-PRO')).toBe(true);

    expect(validateChefKey('INVALID-KEY')).toBe(false);
    expect(validateChefKey('')).toBe(false);
    expect(validateChefKey('CHEF-2026-16')).toBe(false); // Только 15 шефов
  });

  it('activateChefKey выбрасывает ошибку при неверном ключе', async () => {
    await expect(activateChefKey('WRONG_KEY')).rejects.toThrow(
      'Неверный ключ доступа. Обратитесь к организатору тестирования.',
    );
  });

  it('activateChefKey активирует доступ на 35 дней вперед', async () => {
    const record = await activateChefKey('chef-2026-05');

    expect(record.isActivated).toBe(true);
    expect(record.activatedKey).toBe('CHEF-2026-05');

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
      activatedAt: now.toISOString(),
      expiresAt: now.add(20, 'day').toISOString(), // Осталось 20 дней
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
      activatedAt: now.subtract(31, 'day').toISOString(),
      expiresAt: now.add(4, 'day').toISOString(), // Осталось 4 дня (<= 5 дней)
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
      activatedAt: now.subtract(36, 'day').toISOString(),
      expiresAt: now.subtract(1, 'day').toISOString(), // Истек вчера
    });

    const status = await getBetaAccessStatus();
    expect(status.status).toBe('expired');
    expect(status.daysRemaining).toBe(0);
    expect(status.warningMessage).toBe(BETA_EXPIRATION_MESSAGE);
  });

  describe('Персистентность в SQLite (Native) и localStorage (Web)', () => {
    const originalOs = Platform.OS;

    afterEach(() => {
      (Platform as { OS: string }).OS = originalOs;
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
      setCachedBetaRecord(null);
    });

    it('в Web-режиме сохраняет и восстанавливает запись из localStorage, а битый JSON игнорирует', async () => {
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

      await activateChefKey('CHEF-2026-07');
      expect(storageMap.get(BETA_STORAGE_KEY)).toBeDefined();

      setCachedBetaRecord(null);
      const restored = await getStoredBetaRecord();
      expect(restored?.activatedKey).toBe('CHEF-2026-07');

      vi.spyOn(console, 'warn').mockImplementation(() => {});
      setCachedBetaRecord(null);
      storageMap.set(BETA_STORAGE_KEY, '{broken_json');
      await expect(getStoredBetaRecord()).resolves.toBeNull();
    });

    it('в Native-режиме вставляет новую запись в usage_events, обновляет существующую и читает ее при холодном старте', async () => {
      (Platform as { OS: string }).OS = 'ios';
      const drizzleDb = getDb();

      // 1. Первая активация: existing = null -> insert
      const mockGetMissing = vi.fn().mockReturnValue(undefined);
      vi.spyOn(drizzleDb, 'select').mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({ get: mockGetMissing }),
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
          eventType: 'beta_activation',
          resourceId: 'CHEF-2026-02',
        }),
      );
      expect(mockInsertRun).toHaveBeenCalledTimes(1);

      // 2. Повторная активация: existing найден -> update
      const mockGetExisting = vi.fn().mockReturnValue({
        id: 'beta_activation_event',
        eventType: 'beta_activation',
        metadataJson: JSON.stringify({
          isActivated: true,
          activatedKey: 'CHEF-2026-02',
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
    });
  });
});
