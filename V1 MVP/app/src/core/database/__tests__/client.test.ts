import { describe, expect, it, vi } from 'vitest';
import { db, expoSqlite, getDb, getExpoSqlite } from '../client';
import { bootstrapDatabase, configureDatabasePragmas } from '../migrator';
import * as schema from '../schema';

describe('Database Client & Bootstrap (Task 02)', () => {
  it('инициализирует синглтон expoSqlite и вызывает PRAGMA конфигурацию', () => {
    const sqlite = getExpoSqlite();
    expect(sqlite).toBeDefined();
    expect(sqlite.execSync).toHaveBeenCalledWith(
      expect.stringContaining('PRAGMA foreign_keys = ON;'),
    );
  });

  it('инициализирует Drizzle DB синглтон', () => {
    const drizzleDb = getDb();
    expect(drizzleDb).toBeDefined();
  });

  it('позволяет обращаться через прозрачные прокси-экспорты db и expoSqlite', () => {
    expect(expoSqlite.execSync).toBeDefined();
    expect(db.select).toBeDefined();
    expect(db.insert).toBeDefined();
  });

  it('configureDatabasePragmas выполняет все 5 обязательных PRAGMA', () => {
    const mockDb = { execSync: vi.fn() };
    configureDatabasePragmas(mockDb);

    expect(mockDb.execSync).toHaveBeenCalledWith(
      expect.stringContaining('PRAGMA journal_mode = WAL;'),
    );
    expect(mockDb.execSync).toHaveBeenCalledWith(
      expect.stringContaining('PRAGMA foreign_keys = ON;'),
    );
    expect(mockDb.execSync).toHaveBeenCalledWith(
      expect.stringContaining('PRAGMA synchronous = NORMAL;'),
    );
    expect(mockDb.execSync).toHaveBeenCalledWith(
      expect.stringContaining('PRAGMA temp_store = MEMORY;'),
    );
    expect(mockDb.execSync).toHaveBeenCalledWith(
      expect.stringContaining('PRAGMA cache_size = -8000;'),
    );
  });

  it('bootstrapDatabase выполняет DDL и инициализирует дефолтные настройки bakery_settings', async () => {
    const mockSqlite = {
      execSync: vi.fn(),
      execAsync: vi.fn(),
      runAsync: vi.fn(),
      getAllAsync: vi.fn(),
      getFirstAsync: vi.fn(),
      withTransactionAsync: vi.fn(),
    };

    const mockRun = vi.fn();
    const mockValues = vi.fn().mockReturnValue({ run: mockRun });
    const mockInsert = vi.fn().mockReturnValue({ values: mockValues });
    const mockGet = vi.fn().mockReturnValue(null); // нет существующих настроек
    const mockWhere = vi.fn().mockReturnValue({ get: mockGet });
    const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
    const mockSelect = vi.fn().mockReturnValue({ from: mockFrom });

    // Mock Drizzle-совместимого интерфейса
    const mockDrizzleDb = {
      select: mockSelect,
      insert: mockInsert,
    };

    await bootstrapDatabase(
      mockSqlite,
      mockDrizzleDb as unknown as Parameters<typeof bootstrapDatabase>[1],
    );

    // Должен был настроить PRAGMA и выполнить DDL
    expect(mockSqlite.execSync).toHaveBeenCalledWith(
      expect.stringContaining('PRAGMA foreign_keys = ON;'),
    );
    expect(mockSqlite.execSync).toHaveBeenCalledWith(
      expect.stringContaining('CREATE TABLE IF NOT EXISTS bakery_settings'),
    );

    // Должен вставить дефолтные настройки
    expect(mockSelect).toHaveBeenCalled();
    expect(mockInsert).toHaveBeenCalledWith(schema.bakerySettings);
    expect(mockValues).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'default',
        bakeryName: 'Моя Кондитерская',
        laborHourlyRateRub: 400.0,
      }),
    );
    expect(mockRun).toHaveBeenCalled();
  });

  it('bootstrapDatabase не перезаписывает уже существующие настройки', async () => {
    const mockSqlite = {
      execSync: vi.fn(),
      execAsync: vi.fn(),
      runAsync: vi.fn(),
      getAllAsync: vi.fn(),
      getFirstAsync: vi.fn(),
      withTransactionAsync: vi.fn(),
    };

    const mockRun = vi.fn();
    const mockValues = vi.fn().mockReturnValue({ run: mockRun });
    const mockInsert = vi.fn().mockReturnValue({ values: mockValues });
    const mockGet = vi.fn().mockReturnValue({ id: 'default', bakeryName: 'Существующая' });
    const mockWhere = vi.fn().mockReturnValue({ get: mockGet });
    const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
    const mockSelect = vi.fn().mockReturnValue({ from: mockFrom });

    const mockDrizzleDb = {
      select: mockSelect,
      insert: mockInsert,
    };

    await bootstrapDatabase(
      mockSqlite,
      mockDrizzleDb as unknown as Parameters<typeof bootstrapDatabase>[1],
    );

    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockRun).not.toHaveBeenCalled();
  });
});
