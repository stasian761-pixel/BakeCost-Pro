import { type AppDatabase, db } from '@/core/database/client';
import { usageEvents } from '@/core/database/schema';
import type { CulinaryLossConfig } from '@/core/services/culinary-loss-engine';
import { generateUUID } from '@/utils/uuid';
import dayjs from 'dayjs';
import { and, eq } from 'drizzle-orm';
import { Platform } from 'react-native';

export const DESSERT_BAKING_LOSSES_EVENT_TYPE = 'dessert_baking_losses';
export const WEB_DESSERT_BAKING_LOSSES_KEY = 'bakecost_dessert_baking_losses_v1';

type DessertBakingLossesMap = Record<string, CulinaryLossConfig>;

let webBakingLossesState: DessertBakingLossesMap | null = null;

function clampLossPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Number(Math.min(30, Math.max(0, value)).toFixed(1));
}

function normalizeLossConfig(config: CulinaryLossConfig): CulinaryLossConfig {
  return {
    bakeLossPct: clampLossPct(config.bakeLossPct),
    trimLossPct: clampLossPct(config.trimLossPct),
  };
}

function parseLossConfigJson(raw: string | null | undefined): CulinaryLossConfig | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      'bakeLossPct' in parsed &&
      'trimLossPct' in parsed &&
      typeof parsed.bakeLossPct === 'number' &&
      typeof parsed.trimLossPct === 'number'
    ) {
      return normalizeLossConfig({
        bakeLossPct: parsed.bakeLossPct,
        trimLossPct: parsed.trimLossPct,
      });
    }
  } catch {
    // Игнорируем повреждённый JSON
  }
  return null;
}

function readWebLossMap(): DessertBakingLossesMap {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(WEB_DESSERT_BAKING_LOSSES_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const result: DessertBakingLossesMap = {};
          for (const [id, entry] of Object.entries(parsed)) {
            if (
              entry &&
              typeof entry === 'object' &&
              'bakeLossPct' in entry &&
              'trimLossPct' in entry &&
              typeof entry.bakeLossPct === 'number' &&
              typeof entry.trimLossPct === 'number'
            ) {
              result[id] = normalizeLossConfig({
                bakeLossPct: entry.bakeLossPct,
                trimLossPct: entry.trimLossPct,
              });
            }
          }
          webBakingLossesState = result;
          return { ...result };
        }
      }
    } catch {
      // Игнорируем ошибку чтения localStorage
    }
  }
  return webBakingLossesState ? { ...webBakingLossesState } : {};
}

function writeWebLossMap(map: DessertBakingLossesMap): void {
  webBakingLossesState = { ...map };
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(WEB_DESSERT_BAKING_LOSSES_KEY, JSON.stringify(map));
  } catch (err) {
    console.warn('[DessertLosses] Не удалось сохранить потери десерта в localStorage:', err);
  }
}

/**
 * Загружает локальные потери выпечки бисквита конкретного десерта (Native SQLite usage_events или Web localStorage).
 */
export function loadDessertBakingLosses(
  dessertId: string,
  database: AppDatabase = db,
): CulinaryLossConfig | null {
  if (!dessertId) return null;

  if (Platform.OS === 'web') {
    const map = readWebLossMap();
    return map[dessertId] ? { ...map[dessertId] } : null;
  }

  try {
    const row = database
      .select()
      .from(usageEvents)
      .where(
        and(
          eq(usageEvents.eventType, DESSERT_BAKING_LOSSES_EVENT_TYPE),
          eq(usageEvents.resourceId, dessertId),
        ),
      )
      .get();

    return parseLossConfigJson(row?.metadataJson);
  } catch (err) {
    console.warn('[DessertLosses] Ошибка чтения потерь десерта из SQLite:', err);
    return null;
  }
}

/**
 * Сохраняет локальные потери выпечки бисквита строго за конкретным десертом (не затрагивая другие десерты).
 */
export function saveDessertBakingLosses(
  dessertId: string,
  config: CulinaryLossConfig,
  database: AppDatabase = db,
): CulinaryLossConfig {
  const normalized = normalizeLossConfig(config);
  if (!dessertId) return normalized;

  if (Platform.OS === 'web') {
    const map = readWebLossMap();
    map[dessertId] = normalized;
    writeWebLossMap(map);
    return normalized;
  }

  const metadataJson = JSON.stringify(normalized);
  try {
    const existing = database
      .select({ id: usageEvents.id })
      .from(usageEvents)
      .where(
        and(
          eq(usageEvents.eventType, DESSERT_BAKING_LOSSES_EVENT_TYPE),
          eq(usageEvents.resourceId, dessertId),
        ),
      )
      .get();

    if (existing) {
      database
        .update(usageEvents)
        .set({ metadataJson })
        .where(eq(usageEvents.id, existing.id))
        .run();
    } else {
      database
        .insert(usageEvents)
        .values({
          id: `dbl_${generateUUID()}`,
          userId: 'local_user',
          eventType: DESSERT_BAKING_LOSSES_EVENT_TYPE,
          resourceId: dessertId,
          metadataJson,
          createdAt: dayjs().toISOString(),
        })
        .run();
    }
  } catch (err) {
    console.warn('[DessertLosses] Ошибка сохранения потерь десерта в SQLite:', err);
  }

  return normalized;
}

/**
 * Удаляет локальные потери выпечки при мягком удалении десерта.
 */
export function deleteDessertBakingLosses(dessertId: string, database: AppDatabase = db): void {
  if (!dessertId) return;

  if (Platform.OS === 'web') {
    const map = readWebLossMap();
    if (dessertId in map) {
      delete map[dessertId];
      writeWebLossMap(map);
    }
    return;
  }

  try {
    database
      .delete(usageEvents)
      .where(
        and(
          eq(usageEvents.eventType, DESSERT_BAKING_LOSSES_EVENT_TYPE),
          eq(usageEvents.resourceId, dessertId),
        ),
      )
      .run();
  } catch (err) {
    console.warn('[DessertLosses] Ошибка удаления потерь десерта из SQLite:', err);
  }
}

export function resetWebDessertLossesStorageForTests(): void {
  webBakingLossesState = null;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(WEB_DESSERT_BAKING_LOSSES_KEY);
    } catch {
      // ignore
    }
  }
}
