import { createRequire } from 'node:module';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { describe, expect, it } from 'vitest';
import { DDL_STATEMENTS, bootstrapDatabase, configureDatabasePragmas } from '../migrator';
import * as schema from '../schema';

const require = createRequire(import.meta.url);

interface RawSqliteStatement {
  run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
  setReturnArrays?(enabled: boolean): void;
  columns?(): { name: string }[];
}

interface RawSqliteDb {
  exec(sqlText: string): void;
  prepare(sqlText: string): RawSqliteStatement;
}

const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (path: string) => RawSqliteDb;
};

function createEmptyTestDb() {
  const sqlite = new DatabaseSync(':memory:');

  const sqliteAdapter: Pick<SQLiteDatabase, 'execSync'> = {
    execSync(source: string) {
      sqlite.exec(source);
    },
  };

  const expoLikeClient = {
    execSync(source: string) {
      sqlite.exec(source);
    },
    prepareSync(source: string) {
      return {
        executeSync(params: unknown[] = []) {
          const stmt = sqlite.prepare(source);
          const bound = params.map((p) => (typeof p === 'boolean' ? (p ? 1 : 0) : p));
          const trimmed = source.trim().toLowerCase();
          const isQuery =
            trimmed.startsWith('select') ||
            trimmed.startsWith('pragma') ||
            /\breturning\b/.test(trimmed);

          if (!isQuery) {
            const res = stmt.run(...bound);
            return {
              changes: res.changes,
              lastInsertRowId: Number(res.lastInsertRowid),
              getAllSync: () => [],
              getFirstSync: () => null,
            };
          }

          const rows = stmt.all(...bound) as Record<string, unknown>[];
          return {
            changes: 0,
            lastInsertRowId: 0,
            getAllSync: () => rows,
            getFirstSync: () => rows[0] ?? null,
          };
        },
        executeForRawResultSync(params: unknown[] = []) {
          const stmt = sqlite.prepare(source);
          const bound = params.map((p) => (typeof p === 'boolean' ? (p ? 1 : 0) : p));
          if (typeof stmt.setReturnArrays === 'function') {
            stmt.setReturnArrays(true);
            const rows = stmt.all(...bound) as unknown[][];
            return { getAllSync: () => rows };
          }
          const cols = typeof stmt.columns === 'function' ? stmt.columns() : [];
          const rows = stmt.all(...bound) as Record<string, unknown>[];
          return {
            getAllSync: () =>
              rows.map((row) =>
                cols.length > 0 ? cols.map((c) => row[c.name]) : Object.values(row),
              ),
          };
        },
      };
    },
  };

  const drizzleDb = drizzle(expoLikeClient as unknown as SQLiteDatabase, { schema });
  return { sqlite, sqliteAdapter, drizzleDb };
}

describe('migrator: configureDatabasePragmas & bootstrapDatabase', () => {
  it('включает PRAGMA foreign_keys, synchronous NORMAL, temp_store MEMORY и cache_size -8000', () => {
    const { sqlite, sqliteAdapter } = createEmptyTestDb();

    configureDatabasePragmas(sqliteAdapter);

    const fk = sqlite.prepare('PRAGMA foreign_keys;').get() as { foreign_keys: number };
    const sync = sqlite.prepare('PRAGMA synchronous;').get() as { synchronous: number };
    const tempStore = sqlite.prepare('PRAGMA temp_store;').get() as { temp_store: number };
    const cacheSize = sqlite.prepare('PRAGMA cache_size;').get() as { cache_size: number };

    expect(fk.foreign_keys).toBe(1);
    expect(sync.synchronous).toBe(1);
    expect(tempStore.temp_store).toBe(2);
    expect(cacheSize.cache_size).toBe(-8000);
  });

  it('содержит непустой набор DDL-инструкций и создает все 8 таблиц через bootstrapDatabase', async () => {
    const { sqlite, sqliteAdapter, drizzleDb } = createEmptyTestDb();
    expect(DDL_STATEMENTS.length).toBeGreaterThan(8);

    await bootstrapDatabase(sqliteAdapter, drizzleDb);

    const tables = sqlite
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name;")
      .all() as { name: string }[];
    const tableNames = tables.map((t) => t.name);

    expect(tableNames).toEqual(
      expect.arrayContaining([
        'bakery_settings',
        'ingredients',
        'sub_recipes',
        'sub_recipe_items',
        'desserts',
        'dessert_components',
        'orders',
        'usage_events',
      ]),
    );

    const settings = drizzleDb
      .select()
      .from(schema.bakerySettings)
      .where(eq(schema.bakerySettings.id, 'default'))
      .get();

    expect(settings).toBeDefined();
    expect(settings?.bakeryName).toBe('Моя Кондитерская');
    expect(settings?.laborHourlyRateRub).toBe(400);
    expect(settings?.kitchenOverheadPercent).toBe(5);
    expect(settings?.defaultTaxRatePercent).toBe(4);
    expect(settings?.defaultMarginPercent).toBe(50);
    expect(settings?.defaultPackagingCostRub).toBe(280);
    expect(settings?.currency).toBe('RUB');
    expect(settings?.enableKeepAwake).toBe(true);
  });

  it('идемпотентна: повторный bootstrapDatabase не перезаписывает измененные настройки кондитерской', async () => {
    const { sqlite, sqliteAdapter, drizzleDb } = createEmptyTestDb();

    await bootstrapDatabase(sqliteAdapter, drizzleDb);

    drizzleDb
      .update(schema.bakerySettings)
      .set({
        bakeryName: 'Авторская мастерская',
        laborHourlyRateRub: 650,
        enableKeepAwake: false,
      })
      .where(eq(schema.bakerySettings.id, 'default'))
      .run();

    await bootstrapDatabase(sqliteAdapter, drizzleDb);

    const rows = sqlite.prepare('SELECT id FROM bakery_settings;').all() as { id: string }[];
    expect(rows).toHaveLength(1);

    const updated = drizzleDb
      .select()
      .from(schema.bakerySettings)
      .where(eq(schema.bakerySettings.id, 'default'))
      .get();

    expect(updated?.bakeryName).toBe('Авторская мастерская');
    expect(updated?.laborHourlyRateRub).toBe(650);
    expect(updated?.enableKeepAwake).toBe(false);
  });
});
