/**
 * Безопасный веб-мок для expo-sqlite в браузере (где нативный C-движок недоступен).
 * Предотвращает ошибку "Cannot find native module ExpoSQLite".
 */

export interface MockSQLiteDatabase {
  execSync: (sql: string) => void;
  execAsync: (sql: string) => Promise<void>;
  runSync: (sql: string) => { lastInsertRowId: number; changes: number };
  getFirstSync: <T>(sql: string) => T | null;
  getAllAsync: <T>(sql: string) => Promise<T[]>;
  withTransactionSync: <T>(fn: () => T) => T;
  closeSync: () => void;
  closeAsync: () => Promise<void>;
}

export function openDatabaseSync(_name: string, _options?: unknown): MockSQLiteDatabase {
  return {
    execSync: () => {},
    execAsync: async () => {},
    runSync: () => ({ lastInsertRowId: 1, changes: 1 }),
    getFirstSync: <T>() => ({ user_version: 1 }) as unknown as T,
    getAllAsync: async () => [],
    withTransactionSync: <T>(fn: () => T): T => fn(),
    closeSync: () => {},
    closeAsync: async () => {},
  };
}

export async function openDatabaseAsync(
  name: string,
  options?: unknown,
): Promise<MockSQLiteDatabase> {
  return openDatabaseSync(name, options);
}

export const SQLiteProvider = ({ children }: { children?: unknown }) => children;
export const useSQLiteContext = () => openDatabaseSync('bakecost.db');

export default {
  openDatabaseSync,
  openDatabaseAsync,
  SQLiteProvider,
  useSQLiteContext,
};
