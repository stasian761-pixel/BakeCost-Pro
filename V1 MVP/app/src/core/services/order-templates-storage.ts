import { db } from '@/core/database/client';
import { usageEvents } from '@/core/database/schema';
import { eq } from 'drizzle-orm';
import { Platform } from 'react-native';

export const ORDER_TEMPLATES_STORAGE_KEY = 'bakecost_order_template_ids_v1';
export const ORDER_TEMPLATES_EVENT_TYPE = 'order_templates_config';
export const ORDER_TEMPLATES_EVENT_ID = 'order_templates_config_event';

/**
 * Идентификаторы десертов стартового каталога, назначенных шаблонами по умолчанию.
 */
export const DEFAULT_TEMPLATE_IDS = [
  'seed_dessert_velvet_cloud',
  'seed_dessert_bento_berry',
  'seed_dessert_cupcakes_choc',
  'seed_dessert_cheesecake_truffle',
] as const;

function parseTemplateIdsJson(raw: string | null | undefined): string[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string');
    }
  } catch {
    // Игнорируем поврежденный JSON и откатываемся к дефолтному списку
  }
  return null;
}

/**
 * Синхронное чтение начальных шаблонов при инициализации модуля (Web localStorage или дефолт).
 */
export function loadInitialTemplateIdsSync(): string[] {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    const parsed = parseTemplateIdsJson(window.localStorage.getItem(ORDER_TEMPLATES_STORAGE_KEY));
    if (parsed !== null) {
      return parsed;
    }
  }
  return [...DEFAULT_TEMPLATE_IDS];
}

/**
 * Асинхронная загрузка сохраненных быстрых шаблонов из локального хранилища:
 * - Web: window.localStorage
 * - Native (Android / iOS): таблица usage_events в локальной SQLite
 */
export async function loadPersistedTemplateIds(): Promise<string[]> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      const parsed = parseTemplateIdsJson(window.localStorage.getItem(ORDER_TEMPLATES_STORAGE_KEY));
      if (parsed !== null) {
        return parsed;
      }
    }
    return [...DEFAULT_TEMPLATE_IDS];
  }

  try {
    const row = db
      .select()
      .from(usageEvents)
      .where(eq(usageEvents.eventType, ORDER_TEMPLATES_EVENT_TYPE))
      .get();

    const parsed = parseTemplateIdsJson(row?.metadataJson);
    if (parsed !== null) {
      return parsed;
    }
  } catch (err) {
    console.warn('[OrderTemplates] Не удалось прочитать шаблоны из SQLite:', err);
  }

  return [...DEFAULT_TEMPLATE_IDS];
}

/**
 * Сохраняет актуальный список ID быстрых шаблонов заказов в постоянное хранилище
 * (localStorage на Web и SQLite usage_events на Android/iOS).
 */
export function persistTemplateIds(ids: string[]): void {
  const payloadJson = JSON.stringify(ids);

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(ORDER_TEMPLATES_STORAGE_KEY, payloadJson);
      } catch {
        // Игнорируем переполнение квоты localStorage
      }
    }
    return;
  }

  try {
    const existing = db
      .select()
      .from(usageEvents)
      .where(eq(usageEvents.eventType, ORDER_TEMPLATES_EVENT_TYPE))
      .get();

    if (existing) {
      db.update(usageEvents)
        .set({
          metadataJson: payloadJson,
        })
        .where(eq(usageEvents.eventType, ORDER_TEMPLATES_EVENT_TYPE))
        .run();
    } else {
      db.insert(usageEvents)
        .values({
          id: ORDER_TEMPLATES_EVENT_ID,
          userId: 'local_user',
          eventType: ORDER_TEMPLATES_EVENT_TYPE,
          resourceId: 'quick_order_templates',
          metadataJson: payloadJson,
        })
        .run();
    }
  } catch (err) {
    console.warn('[OrderTemplates] Не удалось сохранить шаблоны в SQLite:', err);
  }
}
