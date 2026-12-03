import { createInMemorySqliteAppDb } from '@/test/sqlite-test-helper';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  getCachedVoiceGender,
  getVoiceDisplayName,
  loadVoiceGender,
  resetVoiceGenderCache,
  saveVoiceGender,
} from '../voice-settings-storage';

describe('VoiceSettingsStorage (выбор мужского/женского голоса в SQLite)', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    Platform.OS = 'android';
    resetVoiceGenderCache();
  });

  afterEach(() => {
    Platform.OS = originalOs;
    resetVoiceGenderCache();
  });

  it('по умолчанию использует женский голос (Алёна) и позволяет переключить на мужской (Дмитрий)', async () => {
    const { db } = createInMemorySqliteAppDb();

    const initial = await loadVoiceGender(db);
    expect(initial).toBe('female');
    expect(getVoiceDisplayName(initial)).toBe('Женский (Алёна)');

    await saveVoiceGender('male', db);
    expect(getCachedVoiceGender()).toBe('male');
    expect(getVoiceDisplayName('male')).toBe('Мужской (Дмитрий)');

    // Сброс кэша -> чтение реально из SQLite
    resetVoiceGenderCache();
    const reloaded = await loadVoiceGender(db);
    expect(reloaded).toBe('male');
  });
});
