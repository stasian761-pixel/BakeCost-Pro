import { db } from '@/core/database/client';
import { desserts, orders, usageEvents } from '@/core/database/schema';
import { generateUUID } from '@/utils/uuid';
import dayjs from 'dayjs';
import { eq, isNull } from 'drizzle-orm';
import { Platform } from 'react-native';

/**
 * Сервис управления доступом к закрытому бета-тестированию (Chef Key, Device Binding, Pulse & Remote Revoke).
 *
 * 1. Защищает приложение от раздачи «в массы» без блокировки работы на кухне (100% Offline-First).
 * 2. 15 персональных ключей доступа для фокус-группы кондитеров + 1 мастер-ключ.
 * 3. Привязка ключа к локальному deviceId установки и анонимный пульс активности при наличии сети.
 * 4. Удаленный отзыв «мертвых душ» (revoked) с сохранением локальной блокировки даже в авиарежиме.
 * 5. Тайм-лимит сборки: строго 35 дней с момента активации (предупреждение за <= 5 дней).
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
export const BETA_PULSE_TIMEOUT_MS = 4000;
export const BETA_STORAGE_KEY = 'bakecost_beta_access';
export const BETA_DEVICE_ID_STORAGE_KEY = 'bakecost_beta_device_id';
export const BETA_EXPIRATION_MESSAGE =
  'Тестовый период закрытого бета-теста завершен. Спасибо за участие!';
export const BETA_REVOKED_MESSAGE = 'Участие в закрытом пуле завершено';
export const BETA_REVOKED_ERROR_MESSAGE =
  'Ключ доступа аннулирован или уже активирован на другом устройстве.';

export interface BetaAccessRecord {
  isActivated: boolean;
  activatedKey: string;
  deviceId?: string;
  activatedAt: string; // ISO
  expiresAt: string; // ISO
  isRevoked?: boolean;
  revokedAt?: string; // ISO
  lastPulseAt?: string; // ISO
}

export type BetaAccessStatusType = 'unactivated' | 'active' | 'warning' | 'expired' | 'revoked';

export interface BetaAccessStatus {
  status: BetaAccessStatusType;
  isActivated: boolean;
  daysRemaining: number;
  activatedKey: string | null;
  expiresAt: string | null;
  warningMessage: string | null;
}

export interface BetaAnonymousStats {
  dessertsCount: number;
  ordersCount: number;
  lastActiveAt: string;
}

export interface BetaPulsePayload {
  key: string;
  deviceId: string;
  appVersion: string;
  stats: BetaAnonymousStats;
}

export type BetaPulseServerDecision = 'active' | 'revoked' | 'device_mismatch';

export interface BetaPulseServerResponse {
  status: BetaPulseServerDecision;
}

// In-memory кэш для синхронного доступа и оптимизации рендера
let cachedBetaRecord: BetaAccessRecord | null = null;
let cachedDeviceId: string | null = null;

export function setCachedBetaRecord(record: BetaAccessRecord | null): void {
  cachedBetaRecord = record;
  if (record === null) {
    cachedDeviceId = null;
  }
}

export function setCachedDeviceId(deviceId: string | null): void {
  cachedDeviceId = deviceId;
}

/**
 * Возвращает endpoint для анонимного пульса альфа-теста, если он задан в конфигурации сборки.
 */
export function getBetaAccessEndpoint(): string | null {
  const raw = process.env.EXPO_PUBLIC_BETA_ACCESS_URL?.trim();
  return raw ? raw : null;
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
        cachedBetaRecord = JSON.parse(raw) as BetaAccessRecord;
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
 * Единый helper сохранения записи активации/отзыва в локальное хранилище (Web localStorage или SQLite).
 */
async function persistBetaRecord(record: BetaAccessRecord): Promise<void> {
  cachedBetaRecord = record;

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(BETA_STORAGE_KEY, JSON.stringify(record));
    } catch (err) {
      console.warn('Не удалось сохранить статус бета-доступа в localStorage:', err);
    }
    return;
  }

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
            resourceId: record.activatedKey,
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
            resourceId: record.activatedKey,
            metadataJson: JSON.stringify(record),
          })
          .run();
      }
    } catch (err) {
      console.error('Не удалось сохранить статус бета-доступа в SQLite:', err);
    }
  }
}

/**
 * Возвращает или создает стабильный локальный идентификатор установки устройства (без ПДн и IMEI).
 */
export async function getOrCreateDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId;

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      const existing = window.localStorage.getItem(BETA_DEVICE_ID_STORAGE_KEY)?.trim();
      if (existing) {
        cachedDeviceId = existing;
        return existing;
      }
      const generated = generateUUID();
      window.localStorage.setItem(BETA_DEVICE_ID_STORAGE_KEY, generated);
      cachedDeviceId = generated;
      return generated;
    } catch (err) {
      console.warn('Не удалось сохранить deviceId в localStorage:', err);
    }
  }

  if (Platform.OS !== 'web') {
    try {
      const row = db
        .select()
        .from(usageEvents)
        .where(eq(usageEvents.eventType, 'beta_device_id'))
        .get();

      if (row?.resourceId) {
        cachedDeviceId = row.resourceId;
        return row.resourceId;
      }

      const generated = generateUUID();
      db.insert(usageEvents)
        .values({
          id: 'beta_device_id_event',
          userId: 'local_user',
          eventType: 'beta_device_id',
          resourceId: generated,
          metadataJson: JSON.stringify({ createdAt: dayjs().toISOString() }),
        })
        .run();

      cachedDeviceId = generated;
      return generated;
    } catch (err) {
      console.warn('Не удалось прочитать/сохранить deviceId в SQLite:', err);
    }
  }

  const fallbackId = generateUUID();
  cachedDeviceId = fallbackId;
  return fallbackId;
}

/**
 * Собирает строго обезличенные счетчики активности из локальной БД (без имен, телефонов, рецептов и сумм).
 */
export async function collectAnonymousBetaStats(): Promise<BetaAnonymousStats> {
  const lastActiveAt = dayjs().toISOString();

  if (Platform.OS === 'web') {
    return { dessertsCount: 0, ordersCount: 0, lastActiveAt };
  }

  try {
    const activeDesserts = db
      .select({ id: desserts.id })
      .from(desserts)
      .where(isNull(desserts.deletedAt))
      .all();
    const activeOrders = db
      .select({ id: orders.id })
      .from(orders)
      .where(isNull(orders.deletedAt))
      .all();

    return {
      dessertsCount: activeDesserts.length,
      ordersCount: activeOrders.length,
      lastActiveAt,
    };
  } catch (err) {
    console.warn('Не удалось собрать анонимную статистику активности:', err);
    return { dessertsCount: 0, ordersCount: 0, lastActiveAt };
  }
}

function isBetaPulseDecision(value: unknown): value is BetaPulseServerDecision {
  return value === 'active' || value === 'revoked' || value === 'device_mismatch';
}

/**
 * Выполняет одиночный сетевой запрос проверки/пульса с жестким таймаутом.
 * При отсутствии сети или ошибке возвращает null (никогда не выбрасывает исключение).
 */
async function sendBetaPulseRequest(
  endpoint: string,
  payload: BetaPulsePayload,
): Promise<BetaPulseServerDecision | null> {
  if (typeof fetch !== 'function') {
    return null;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), BETA_PULSE_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as Partial<BetaPulseServerResponse>;
    return isBetaPulseDecision(data.status) ? data.status : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Активация приложения по персональному ключу шефа на 35 дней с привязкой к deviceId.
 * При наличии сети и настроенного endpoint проверяет, не отозван ли ключ и не занят ли другим устройством.
 * В авиарежиме / без сети не блокирует локальную активацию (100% Offline-First).
 */
export async function activateChefKey(rawKey: string): Promise<BetaAccessRecord> {
  if (!validateChefKey(rawKey)) {
    throw new Error('Неверный ключ доступа. Обратитесь к организатору тестирования.');
  }

  const normalized = rawKey.trim().toUpperCase();
  const deviceId = await getOrCreateDeviceId();
  const now = dayjs();
  const expiresAt = now.add(BETA_EXPIRATION_DAYS, 'day').toISOString();

  let lastPulseAt: string | undefined;
  const endpoint = getBetaAccessEndpoint();
  if (endpoint) {
    const stats = await collectAnonymousBetaStats();
    const decision = await sendBetaPulseRequest(endpoint, {
      key: normalized,
      deviceId,
      appVersion: '1.0.0',
      stats,
    });

    if (decision === 'revoked' || decision === 'device_mismatch') {
      throw new Error(BETA_REVOKED_ERROR_MESSAGE);
    }

    if (decision === 'active') {
      lastPulseAt = now.toISOString();
    }
  }

  const record: BetaAccessRecord = {
    isActivated: true,
    activatedKey: normalized,
    deviceId,
    activatedAt: now.toISOString(),
    expiresAt,
    isRevoked: false,
    ...(lastPulseAt ? { lastPulseAt } : {}),
  };

  await persistBetaRecord(record);
  return record;
}

/**
 * Фоновый анонимный пульс активности ключа при наличии интернета.
 * Не блокирует холодный старт, не ломает офлайн-работу, но фиксирует удаленный отзыв локально.
 */
export async function syncBetaPulse(): Promise<BetaAccessStatus> {
  const record = await getStoredBetaRecord();
  if (!record || !record.isActivated || record.isRevoked) {
    return getBetaAccessStatus();
  }

  const endpoint = getBetaAccessEndpoint();
  if (!endpoint) {
    return getBetaAccessStatus();
  }

  const deviceId = record.deviceId ?? (await getOrCreateDeviceId());
  const stats = await collectAnonymousBetaStats();
  const decision = await sendBetaPulseRequest(endpoint, {
    key: record.activatedKey,
    deviceId,
    appVersion: '1.0.0',
    stats,
  });

  if (decision === 'revoked' || decision === 'device_mismatch') {
    const nowIso = dayjs().toISOString();
    await persistBetaRecord({
      ...record,
      deviceId,
      isRevoked: true,
      revokedAt: nowIso,
      lastPulseAt: nowIso,
    });
  } else if (decision === 'active') {
    await persistBetaRecord({
      ...record,
      deviceId,
      lastPulseAt: dayjs().toISOString(),
    });
  }

  return getBetaAccessStatus();
}

/**
 * Получение текущего статуса доступа (не активирован, активен, предупреждение <= 5 дн., истек, отозван).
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

  if (record.isRevoked) {
    return {
      status: 'revoked',
      isActivated: true,
      daysRemaining: 0,
      activatedKey: record.activatedKey,
      expiresAt: record.expiresAt,
      warningMessage: BETA_REVOKED_MESSAGE,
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
