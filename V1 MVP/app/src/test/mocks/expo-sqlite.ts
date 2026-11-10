import { vi } from 'vitest';

export interface SQLiteRunResult {
  lastInsertRowId: number;
  changes: number;
}

export interface SQLiteDatabase {
  execSync: (source: string) => void;
  execAsync: (source: string) => Promise<void>;
  runAsync: (source: string, ...params: unknown[]) => Promise<SQLiteRunResult>;
  getAllAsync: <T>(source: string, ...params: unknown[]) => Promise<T[]>;
  getFirstAsync: <T>(source: string, ...params: unknown[]) => Promise<T | null>;
  withTransactionAsync: (cb: () => Promise<unknown>) => Promise<unknown>;
}

export function openDatabaseSync(_name: string, _options?: unknown): SQLiteDatabase {
  return {
    execSync: vi.fn(),
    execAsync: vi.fn().mockResolvedValue(undefined),
    runAsync: vi.fn().mockResolvedValue({ lastInsertRowId: 1, changes: 1 }),
    getAllAsync: vi.fn().mockResolvedValue([]),
    getFirstAsync: vi.fn().mockResolvedValue(null),
    withTransactionAsync: async (cb: () => Promise<unknown>) => cb(),
  };
}

export async function openDatabaseAsync(
  _name: string,
  _options?: unknown,
): Promise<SQLiteDatabase> {
  return openDatabaseSync(_name, _options);
}

export default {
  openDatabaseSync,
  openDatabaseAsync,
};
