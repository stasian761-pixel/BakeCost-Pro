import { vi } from 'vitest';

export interface SQLiteRunResult {
  lastInsertRowId: number;
  changes: number;
}

export interface SQLiteDatabase {
  execSync: (source: string) => void;
  execAsync: (source: string) => Promise<void>;
  runSync: (source: string, ...params: unknown[]) => SQLiteRunResult;
  runAsync: (source: string, ...params: unknown[]) => Promise<SQLiteRunResult>;
  getAllSync: <T>(source: string, ...params: unknown[]) => T[];
  getAllAsync: <T>(source: string, ...params: unknown[]) => Promise<T[]>;
  getFirstSync: <T>(source: string, ...params: unknown[]) => T | null;
  getFirstAsync: <T>(source: string, ...params: unknown[]) => Promise<T | null>;
  withTransactionSync: (cb: () => void) => void;
  withTransactionAsync: (cb: () => Promise<unknown>) => Promise<unknown>;
}

export class MockSQLiteStatement {
  executeSync = vi.fn().mockReturnValue({
    lastInsertRowId: 1,
    changes: 1,
    getFirstSync: vi.fn().mockReturnValue(null),
    getAllSync: vi.fn().mockReturnValue([]),
    resetSync: vi.fn(),
  });
  executeForRawResultSync = vi.fn().mockReturnValue({
    getAllSync: vi.fn().mockReturnValue([]),
    getFirstSync: vi.fn().mockReturnValue(null),
    resetSync: vi.fn(),
  });
  executeForRawResultAsync = vi.fn().mockResolvedValue({
    getAllAsync: vi.fn().mockResolvedValue([]),
    getFirstAsync: vi.fn().mockResolvedValue(null),
    resetAsync: vi.fn(),
  });
  executeAsync = vi.fn().mockResolvedValue({
    lastInsertRowId: 1,
    changes: 1,
    getFirstAsync: vi.fn().mockResolvedValue(null),
    getAllAsync: vi.fn().mockResolvedValue([]),
    resetAsync: vi.fn(),
  });
  finalizeSync = vi.fn();
  finalizeAsync = vi.fn().mockResolvedValue(undefined);
}

export class MockSQLiteDatabase implements SQLiteDatabase {
  execSync = vi.fn();
  execAsync = vi.fn().mockResolvedValue(undefined);
  runSync = vi.fn().mockReturnValue({ lastInsertRowId: 1, changes: 1 });
  runAsync = vi.fn().mockResolvedValue({ lastInsertRowId: 1, changes: 1 });
  getAllSync = vi.fn().mockReturnValue([]);
  getAllAsync = vi.fn().mockResolvedValue([]);
  getFirstSync = vi.fn().mockReturnValue(null);
  getFirstAsync = vi.fn().mockResolvedValue(null);
  prepareSync = vi.fn().mockReturnValue(new MockSQLiteStatement());
  prepareAsync = vi.fn().mockResolvedValue(new MockSQLiteStatement());
  withTransactionSync = vi.fn((cb: () => void) => cb());
  withTransactionAsync = vi.fn(async (cb: () => Promise<unknown>) => cb());
}

export function openDatabaseSync(_name?: string, _options?: unknown): MockSQLiteDatabase {
  return new MockSQLiteDatabase();
}

export async function openDatabaseAsync(
  _name?: string,
  _options?: unknown
): Promise<MockSQLiteDatabase> {
  return new MockSQLiteDatabase();
}

export default {
  openDatabaseSync,
  openDatabaseAsync,
  MockSQLiteDatabase,
};
