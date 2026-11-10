import * as schema from './schema';

export type AppDatabase = {
  select: () => {
    from: (table: unknown) => {
      where: (condition: unknown) => {
        get: () => Record<string, unknown> | null;
        all: () => Record<string, unknown>[];
      };
      get: () => Record<string, unknown> | null;
      all: () => Record<string, unknown>[];
    };
  };
  insert: (table: unknown) => {
    values: (records: unknown) => {
      run: () => void;
      onConflictDoNothing: () => Promise<void>;
    };
  };
  update: (table: unknown) => {
    set: (data: unknown) => {
      where: (condition: unknown) => {
        run: () => void;
      };
    };
  };
};

export interface MockSqliteDatabase {
  execSync: (sql: string) => void;
  execAsync: (sql: string) => Promise<void>;
  runSync: (sql: string) => { lastInsertRowId: number; changes: number };
  getFirstSync: <T>(sql: string) => T | null;
  getAllAsync: <T>(sql: string) => Promise<T[]>;
  withTransactionSync: <T>(fn: () => T) => T;
}

const mockExpoSqlite: MockSqliteDatabase = {
  execSync: () => {},
  execAsync: async () => {},
  runSync: () => ({ lastInsertRowId: 1, changes: 1 }),
  getFirstSync: <T>() => ({ user_version: 1 }) as unknown as T,
  getAllAsync: async () => [],
  withTransactionSync: <T>(fn: () => T): T => fn(),
};

const mockDb: AppDatabase = {
  select: () => ({
    from: () => ({
      where: () => ({
        get: () => null,
        all: () => [],
      }),
      get: () => null,
      all: () => [],
    }),
  }),
  insert: () => ({
    values: () => ({
      run: () => {},
      onConflictDoNothing: async () => {},
    }),
  }),
  update: () => ({
    set: () => ({
      where: () => ({
        run: () => {},
      }),
    }),
  }),
};

export function getExpoSqlite(): MockSqliteDatabase {
  return mockExpoSqlite;
}

export function getDb(): AppDatabase {
  return mockDb;
}

export const expoSqlite = mockExpoSqlite;
export const db = mockDb;
