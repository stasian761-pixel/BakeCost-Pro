import { createRequire } from 'node:module';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import type { AppDatabase } from '../core/database/client';
import { DDL_STATEMENTS } from '../core/database/migrator';
import * as schema from '../core/database/schema';

const require = createRequire(import.meta.url);

interface NodeSqliteStatement {
  run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
  setReturnArrays?(enabled: boolean): void;
  columns?(): { name: string }[];
}

export interface NodeSqliteSync {
  exec(sqlText: string): void;
  prepare(sqlText: string): NodeSqliteStatement;
}

const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (path: string) => NodeSqliteSync;
};

function toBindableParams(params: unknown[]): unknown[] {
  return params.map((p) => {
    if (typeof p === 'boolean') return p ? 1 : 0;
    return p;
  });
}

function rowObjectToArray(row: Record<string, unknown>, columns: { name: string }[]): unknown[] {
  return columns.map((col) => row[col.name]);
}

/**
 * Создает реальную in-memory SQLite БД (`node:sqlite`) с полной DDL-схемой V1 MVP
 * и подключает настоящий Drizzle `ExpoSQLiteDatabase`, совместимый с `AppDatabase`.
 */
export function createInMemorySqliteAppDb(): { sqlite: NodeSqliteSync; db: AppDatabase } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  for (const statement of DDL_STATEMENTS) {
    sqlite.exec(statement);
  }

  const fakeExpoClient = {
    execSync(source: string) {
      sqlite.exec(source);
    },
    prepareSync(source: string) {
      return {
        executeSync(params: unknown[] = []) {
          const stmt = sqlite.prepare(source);
          const bound = toBindableParams(params);
          const trimmed = source.trim().toLowerCase();
          const hasReturning = /\breturning\b/.test(trimmed);
          const isQuery =
            trimmed.startsWith('select') || trimmed.startsWith('pragma') || hasReturning;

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
          const bound = toBindableParams(params);
          if (typeof stmt.setReturnArrays === 'function') {
            stmt.setReturnArrays(true);
            const rows = stmt.all(...bound) as unknown[][];
            return {
              getAllSync: () => rows,
            };
          }
          const cols = typeof stmt.columns === 'function' ? stmt.columns() : [];
          const rows = stmt.all(...bound) as Record<string, unknown>[];
          const arrayRows = rows.map((row) =>
            cols.length > 0 ? rowObjectToArray(row, cols) : Object.values(row),
          );
          return {
            getAllSync: () => arrayRows,
          };
        },
      };
    },
  };

  const db = drizzle(fakeExpoClient as unknown as SQLiteDatabase, { schema });
  return { sqlite, db };
}
