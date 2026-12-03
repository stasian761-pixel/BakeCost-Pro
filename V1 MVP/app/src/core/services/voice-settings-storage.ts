import { type AppDatabase, db } from '@/core/database/client';
import { usageEvents } from '@/core/database/schema';
import dayjs from 'dayjs';
import { eq } from 'drizzle-orm';
import { Platform } from 'react-native';

export type VoiceGender = 'female' | 'male';

export const VOICE_GENDER_EVENT_TYPE = 'kitchen_voice_gender_v1';
export const WEB_VOICE_GENDER_KEY = 'bakecost_kitchen_voice_gender_v1';

let cachedVoiceGender: VoiceGender = 'female';
let hasLoadedFromStorage = false;

export function normalizeVoiceGender(raw: unknown): VoiceGender {
  return raw === 'male' ? 'male' : 'female';
}

export function getVoiceDisplayName(gender: VoiceGender): string {
  return gender === 'male' ? 'Мужской (Дмитрий)' : 'Женский (Алёна)';
}

export function getCachedVoiceGender(): VoiceGender {
  return cachedVoiceGender;
}

export function resetVoiceGenderCache(): void {
  cachedVoiceGender = 'female';
  hasLoadedFromStorage = false;
}

/**
 * Загружает сохранённый пол голоса ассистента из локального хранилища (SQLite / Web).
 */
export async function loadVoiceGender(database: AppDatabase = db): Promise<VoiceGender> {
  if (hasLoadedFromStorage) {
    return cachedVoiceGender;
  }

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(WEB_VOICE_GENDER_KEY);
        if (raw) {
          cachedVoiceGender = normalizeVoiceGender(raw);
          hasLoadedFromStorage = true;
          return cachedVoiceGender;
        }
      } catch {
        // Игнорируем ошибку доступа к localStorage
      }
    }
    hasLoadedFromStorage = true;
    return cachedVoiceGender;
  }

  try {
    const rows = database
      .select()
      .from(usageEvents)
      .where(eq(usageEvents.eventType, VOICE_GENDER_EVENT_TYPE))
      .all();

    const latest = rows[rows.length - 1];
    if (latest?.metadataJson) {
      const parsed = JSON.parse(latest.metadataJson) as { gender?: unknown };
      cachedVoiceGender = normalizeVoiceGender(parsed.gender);
    }
  } catch {
    // Безопасный фоллбэк к голосу по умолчанию
  }

  hasLoadedFromStorage = true;
  return cachedVoiceGender;
}

/**
 * Сохраняет выбранный пол голоса ассистента офлайн (100% без сети).
 */
export async function saveVoiceGender(
  gender: VoiceGender,
  database: AppDatabase = db,
): Promise<VoiceGender> {
  const normalized = normalizeVoiceGender(gender);
  cachedVoiceGender = normalized;
  hasLoadedFromStorage = true;

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(WEB_VOICE_GENDER_KEY, normalized);
      } catch {
        // Игнорируем ошибку записи
      }
    }
    return normalized;
  }

  try {
    database.delete(usageEvents).where(eq(usageEvents.eventType, VOICE_GENDER_EVENT_TYPE)).run();
    database
      .insert(usageEvents)
      .values({
        eventType: VOICE_GENDER_EVENT_TYPE,
        resourceId: 'voice_gender',
        metadataJson: JSON.stringify({ gender: normalized }),
        createdAt: dayjs().toISOString(),
      })
      .run();
  } catch {
    // Состояние уже обновлено в памяти на текущий сеанс
  }

  return normalized;
}
