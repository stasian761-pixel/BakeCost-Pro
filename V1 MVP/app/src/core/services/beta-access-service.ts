import { db } from '@/core/database/client';
import { usageEvents } from '@/core/database/schema';
import dayjs from 'dayjs';
import { eq } from 'drizzle-orm';
import { Platform } from 'react-native';

/**
 * Сервис управления доступом к закрытому бета-тестированию (Chef Key & Time-bomb Kill-Switch).
 *
 * 1. Защищает приложение от раздачи «в массы» без использования удаленного бэкенда.
 * 2. 15 персональных ключей доступа для фокус-группы кондитеров + 1 мастер-ключ.
 * 3. Тайм-лимит сборки: строго 35 дней с момента активации.
 * 4. За 5 дней до окончания тайм-лимита активируется статус 'warning' с напоминанием:
 *    «Тестовый период закрытого бета-теста завершен. Спасибо за участие!».
 * 5. По истечении 35 дней активируется статус 'expired' с блокировкой доступа.
 */

export const BETA_VALID_KEYS: readonly string[] = [
  'CHEF-2026-01',
  'CHEF-2026-02',
  'CHEF-2026-03',
  'CHEF-2026-04',
  'CHEF-2026-05',
  'CHEF-2026-06',
  'CHEF-2026-07',
  'CHEF-2026-08',
  'CHEF-2026-09',
  'CHEF-2026-10',
  'CHEF-2026-11',
  'CHEF-2026-12',
  'CHEF-2026-13',
  'CHEF-2026-14',
  'CHEF-2026-15',
  'BAKE-CHEF-PRO', // Мастер-ключ для разработчика/владельца
];

export const BETA_EXPIRATION_DAYS = 35;
export const BETA_WARNING_DAYS = 5;
export const BETA_STORAGE_KEY = 'bakecost_beta_access';
export const BETA_EXPIRATION_MESSAGE =
  'Тестовый период закрытого бета-теста завершен. Спасибо за участие!';

export interface BetaAccessRecord {
  isActivated: boolean;
  activatedKey: string;
  activatedAt: string; // ISO
  expiresAt: string; // ISO
}

export type BetaAccessStatusType = 'unactivated' | 'active' | 'warning' | 'expired';

export interface BetaAccessStatus {
  status: BetaAccessStatusType;
  isActivated: boolean;
  daysRemaining: number;
  activatedKey: string | null;
  expiresAt: string | null;
  warningMessage: string | null;
}

// In-memory кэш для синхронного доступа и оптимизации рендера
let cachedBetaRecord: BetaAccessRecord | null = null;

export function setCachedBetaRecord(record: BetaAccessRecord | null): void {
  cachedBetaRecord = record;
}

/**
 * Проверка валидности введенного ключа шефа (регистронезависимо, с очисткой пробелов).
 */
export function validateChefKey(rawKey: string): boolean {
  if (!rawKey) return false;
  const normalized = rawKey.trim().toUpperCase();
  return BETA_VALID_KEYS.includes(normalized);
}

/**
 * Чтение сохраненного состояния активации из локального хранилища (SQLite или Web localStorage).
 */
export async function getStoredBetaRecord(): Promise<BetaAccessRecord | null> {
  if (cachedBetaRecord) return cachedBetaRecord;

  // Для веб-браузера читаем из localStorage
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(BETA_STORAGE_KEY);
      if (raw) {
        cachedBetaRecord = JSON.parse(raw);
        return cachedBetaRecord;
      }
    } catch (err) {
      console.warn('Не удалось прочитать статус бета-доступа из localStorage:', err);
    }
  }

  // Для нативного устройства читаем запись из таблицы usage_events
  if (Platform.OS !== 'web') {
    try {
      const row = db
        .select()
        .from(usageEvents)
        .where(eq(usageEvents.eventType, 'beta_activation'))
        .get();

      if (row?.metadataJson) {
        cachedBetaRecord = JSON.parse(row.metadataJson) as BetaAccessRecord;
        return cachedBetaRecord;
      }
    } catch (err) {
      console.warn('Не удалось прочитать статус бета-доступа из SQLite:', err);
    }
  }

  return null;
}

/**
 * Активация приложения по персональному ключу шефа на 35 дней.
 */
export async function activateChefKey(rawKey: string): Promise<BetaAccessRecord> {
  if (!validateChefKey(rawKey)) {
    throw new Error('Неверный ключ доступа. Обратитесь к организатору тестирования.');
  }

  const normalized = rawKey.trim().toUpperCase();
  const now = dayjs();
  const expiresAt = now.add(BETA_EXPIRATION_DAYS, 'day').toISOString();

  const record: BetaAccessRecord = {
    isActivated: true,
    activatedKey: normalized,
    activatedAt: now.toISOString(),
    expiresAt,
  };

  cachedBetaRecord = record;

  // Сохраняем в Web localStorage
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(BETA_STORAGE_KEY, JSON.stringify(record));
    } catch (err) {
      console.warn('Не удалось сохранить статус бета-доступа в localStorage:', err);
    }
  }

  // Сохраняем в нативную SQLite
  if (Platform.OS !== 'web') {
    try {
      const id = 'beta_activation_event';
      const existing = db
        .select()
        .from(usageEvents)
        .where(eq(usageEvents.eventType, 'beta_activation'))
        .get();

      if (existing) {
        db.update(usageEvents)
          .set({
            resourceId: normalized,
            metadataJson: JSON.stringify(record),
          })
          .where(eq(usageEvents.eventType, 'beta_activation'))
          .run();
      } else {
        db.insert(usageEvents)
          .values({
            id,
            userId: 'local_user',
            eventType: 'beta_activation',
            resourceId: normalized,
            metadataJson: JSON.stringify(record),
          })
          .run();
      }
    } catch (err) {
      console.error('Не удалось сохранить активацию в SQLite:', err);
    }
  }

  return record;
}

/**
 * Получение текущего статуса доступа (активен, предупреждение за <= 5 дней, истек, не активирован).
 */
export async function getBetaAccessStatus(): Promise<BetaAccessStatus> {
  const record = await getStoredBetaRecord();

  if (!record || !record.isActivated || !record.expiresAt) {
    return {
      status: 'unactivated',
      isActivated: false,
      daysRemaining: 0,
      activatedKey: null,
      expiresAt: null,
      warningMessage: null,
    };
  }

  const now = dayjs();
  const expiresAt = dayjs(record.expiresAt);
  const diffHours = expiresAt.diff(now, 'hour');
  const daysRemaining = Math.max(0, Math.ceil(diffHours / 24));

  if (diffHours <= 0) {
    return {
      status: 'expired',
      isActivated: true,
      daysRemaining: 0,
      activatedKey: record.activatedKey,
      expiresAt: record.expiresAt,
      warningMessage: BETA_EXPIRATION_MESSAGE,
    };
  }

  if (daysRemaining <= BETA_WARNING_DAYS) {
    return {
      status: 'warning',
      isActivated: true,
      daysRemaining,
      activatedKey: record.activatedKey,
      expiresAt: record.expiresAt,
      warningMessage: BETA_EXPIRATION_MESSAGE,
    };
  }

  return {
    status: 'active',
    isActivated: true,
    daysRemaining,
    activatedKey: record.activatedKey,
    expiresAt: record.expiresAt,
    warningMessage: null,
  };
}
