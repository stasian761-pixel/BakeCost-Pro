import { usageEvents } from '@/core/database/schema';
import {
  deleteDessertBakingLosses,
  loadDessertBakingLosses,
  resetWebDessertLossesStorageForTests,
  saveDessertBakingLosses,
} from '@/core/services/dessert-losses-storage';
import { createInMemorySqliteAppDb } from '@/test/sqlite-test-helper';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('DessertLossesStorage (Локальное сохранение потерь за конкретным десертом)', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    Platform.OS = 'ios';
    resetWebDessertLossesStorageForTests();
  });

  afterEach(() => {
    Platform.OS = originalOs;
    resetWebDessertLossesStorageForTests();
  });

  it('сохраняет, обновляет и изолирует потери для каждого dessertId в SQLite usage_events', () => {
    const { db } = createInMemorySqliteAppDb();

    expect(loadDessertBakingLosses('dessert_1', db)).toBeNull();

    saveDessertBakingLosses('dessert_1', { bakeLossPct: 9, trimLossPct: 14 }, db);
    saveDessertBakingLosses('dessert_2', { bakeLossPct: 15, trimLossPct: 8 }, db);

    expect(loadDessertBakingLosses('dessert_1', db)).toEqual({ bakeLossPct: 9, trimLossPct: 14 });
    expect(loadDessertBakingLosses('dessert_2', db)).toEqual({ bakeLossPct: 15, trimLossPct: 8 });

    // Повторное сохранение обновляет существующую запись без дублирования строк в usage_events
    saveDessertBakingLosses('dessert_1', { bakeLossPct: 45, trimLossPct: -3 }, db);
    expect(loadDessertBakingLosses('dessert_1', db)).toEqual({ bakeLossPct: 30, trimLossPct: 0 });
    expect(db.select().from(usageEvents).all()).toHaveLength(2);

    // Удаление очищает только нужный dessertId
    deleteDessertBakingLosses('dessert_1', db);
    expect(loadDessertBakingLosses('dessert_1', db)).toBeNull();
    expect(loadDessertBakingLosses('dessert_2', db)).toEqual({ bakeLossPct: 15, trimLossPct: 8 });
  });

  it('корректно сохраняет и читает локальные потери в Web localStorage', () => {
    Platform.OS = 'web';

    saveDessertBakingLosses('web_dessert_1', { bakeLossPct: 11, trimLossPct: 13 });
    expect(loadDessertBakingLosses('web_dessert_1')).toEqual({ bakeLossPct: 11, trimLossPct: 13 });

    deleteDessertBakingLosses('web_dessert_1');
    expect(loadDessertBakingLosses('web_dessert_1')).toBeNull();
  });
});
