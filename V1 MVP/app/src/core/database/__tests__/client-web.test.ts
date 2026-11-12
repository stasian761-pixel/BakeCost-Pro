import { describe, expect, it, vi } from 'vitest';
import { db, expoSqlite, getDb, getExpoSqlite } from '../client.web';
import webSqliteMock, {
  SQLiteProvider,
  openDatabaseAsync,
  openDatabaseSync,
  useSQLiteContext,
} from '../expo-sqlite-web-mock';

describe('expo-sqlite-web-mock & client.web', () => {
  it('expo-sqlite-web-mock предоставляет безопасные заглушки для web-сборки', async () => {
    const syncDb = openDatabaseSync('bakecost.db');
    const asyncDb = await openDatabaseAsync('bakecost.db');

    expect(() => syncDb.execSync('SELECT 1;')).not.toThrow();
    await expect(syncDb.execAsync('SELECT 1;')).resolves.toBeUndefined();
    expect(syncDb.runSync('INSERT INTO test VALUES (1);')).toEqual({
      lastInsertRowId: 1,
      changes: 1,
    });
    expect(syncDb.getFirstSync<{ user_version: number }>('PRAGMA user_version;')).toEqual({
      user_version: 1,
    });
    await expect(asyncDb.getAllAsync('SELECT * FROM test;')).resolves.toEqual([]);
    expect(syncDb.withTransactionSync(() => 'ok')).toBe('ok');
    expect(() => syncDb.closeSync()).not.toThrow();
    await expect(syncDb.closeAsync()).resolves.toBeUndefined();

    expect(SQLiteProvider({ children: 'content' })).toBe('content');
    expect(useSQLiteContext().getFirstSync('PRAGMA user_version;')).toEqual({ user_version: 1 });
    expect(webSqliteMock.openDatabaseSync).toBe(openDatabaseSync);
    expect(webSqliteMock.openDatabaseAsync).toBe(openDatabaseAsync);
  });

  it('client.web возвращает согласованные getExpoSqlite/getDb и не падает при базовых запросах', async () => {
    expect(getExpoSqlite()).toBe(expoSqlite);
    expect(getDb()).toBe(db);

    const txResult = vi.fn(() => 42);
    expect(expoSqlite.withTransactionSync(txResult)).toBe(42);
    expect(txResult).toHaveBeenCalledTimes(1);
    expect(expoSqlite.getFirstSync('PRAGMA user_version;')).toEqual({ user_version: 1 });
    expect(expoSqlite.runSync('SELECT 1;')).toEqual({ lastInsertRowId: 1, changes: 1 });
    await expect(expoSqlite.execAsync('SELECT 1;')).resolves.toBeUndefined();
    await expect(expoSqlite.getAllAsync('SELECT 1;')).resolves.toEqual([]);

    expect(db.select().from('bakery_settings').get()).toBeNull();
    expect(db.select().from('bakery_settings').all()).toEqual([]);
    expect(db.select().from('bakery_settings').where('cond').get()).toBeNull();
    expect(db.select().from('bakery_settings').where('cond').all()).toEqual([]);
    expect(() => db.insert('ingredients').values([]).run()).not.toThrow();
    await expect(
      db.insert('ingredients').values([]).onConflictDoNothing(),
    ).resolves.toBeUndefined();
    expect(() => db.update('bakery_settings').set({}).where('cond').run()).not.toThrow();
  });
});
