import { type ExpoSQLiteDatabase, drizzle } from 'drizzle-orm/expo-sqlite';
import * as SQLite from 'expo-sqlite';
import { configureDatabasePragmas } from './migrator';
import * as schema from './schema';

export type AppDatabase = ExpoSQLiteDatabase<typeof schema>;

let expoDbInstance: SQLite.SQLiteDatabase | null = null;
let drizzleDbInstance: AppDatabase | null = null;

/**
 * Возвращает (или инициализирует) синглтон нативного подключения к SQLite.
 */
export function getExpoSqlite(): SQLite.SQLiteDatabase {
  if (!expoDbInstance) {
    expoDbInstance = SQLite.openDatabaseSync('bakecost.db', {
      enableChangeListener: true,
    });
    configureDatabasePragmas(expoDbInstance);
  }
  return expoDbInstance;
}

/**
 * Возвращает (или инициализирует) синглтон Drizzle ORM.
 */
export function getDb(): AppDatabase {
  if (!drizzleDbInstance) {
    const sqlite = getExpoSqlite();
    drizzleDbInstance = drizzle(sqlite, { schema });
  }
  return drizzleDbInstance;
}

/**
 * Прокси-объект для прозрачного прямого доступа к expoSqlite без немедленного сайд-эффекта при импорте.
 */
export const expoSqlite = new Proxy({} as SQLite.SQLiteDatabase, {
  has(_target, prop) {
    return prop in getExpoSqlite();
  },
  getPrototypeOf(_target) {
    return Object.getPrototypeOf(getExpoSqlite());
  },
  get(_target, prop, receiver) {
    const instance = getExpoSqlite();
    const value = Reflect.get(instance, prop, receiver);
    if (typeof value === 'function') {
      return (value as (...args: unknown[]) => unknown).bind(instance);
    }
    return value;
  },
});

/**
 * Прокси-объект для прозрачного прямого доступа к drizzle db без немедленного сайд-эффекта при импорте.
 */
export const db = new Proxy({} as AppDatabase, {
  has(_target, prop) {
    return prop in getDb();
  },
  getPrototypeOf(_target) {
    return Object.getPrototypeOf(getDb());
  },
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    if (typeof value === 'function') {
      return (value as (...args: unknown[]) => unknown).bind(instance);
    }
    return value;
  },
});
