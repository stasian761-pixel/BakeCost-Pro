import { type db, getDb } from '@/core/database/client';
import { ingredients } from '@/core/database/schema';
import { resetStarterCatalogSeedStateForTests } from '@/core/database/seed-catalog';
import { resetWebCatalogStorageForTests } from '@/core/database/web-catalog-storage';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createCustomIngredient,
  deleteIngredient,
  getIngredientImpactPreview,
  getPantryIngredients,
  updateIngredientPackagePrice,
  updateIngredientPackagePriceWithCascade,
} from '../ingredients-repository';

describe('IngredientsRepository (VF-002)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getPantryIngredients', () => {
    it('возвращает список ингредиентов с сортировкой и фильтрами', async () => {
      const drizzleDb = getDb();

      const mockItems = [
        {
          id: 'custom_1',
          userId: 'local_user',
          name: 'Фисташковая паста',
          category: 'purees',
          packageWeightOrQuantity: 200,
          packagePriceRub: 800,
          costPerUnit: 4.0,
          unitType: 'g',
          pieceWeightG: null,
          isCustom: true,
          isArchived: false,
          createdAt: '2026-10-01T10:00:00.000Z',
          updatedAt: '2026-10-01T10:00:00.000Z',
          deletedAt: null,
        },
        {
          id: 'ing_cremette_800',
          userId: 'local_user',
          name: 'Творожный сыр Cremette',
          category: 'dairy',
          packageWeightOrQuantity: 800,
          packagePriceRub: 480,
          costPerUnit: 0.6,
          unitType: 'g',
          pieceWeightG: null,
          isCustom: false,
          isArchived: false,
          createdAt: '2026-10-01T10:00:00.000Z',
          updatedAt: '2026-10-01T10:00:00.000Z',
          deletedAt: null,
        },
      ];

      const mockAll = vi.fn().mockReturnValue(mockItems);
      const mockOrderBy = vi.fn().mockReturnValue({ all: mockAll });
      const mockWhere = vi.fn().mockReturnValue({ orderBy: mockOrderBy });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as unknown as ReturnType<
        typeof db.select
      >);

      const result = await getPantryIngredients({
        category: 'dairy',
        searchQuery: 'сыр',
      });

      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('Фисташковая паста');
      expect(mockFrom).toHaveBeenCalledWith(ingredients);
      expect(mockWhere).toHaveBeenCalled();
      expect(mockOrderBy).toHaveBeenCalled();
      expect(mockAll).toHaveBeenCalled();
    });

    it('корректно обрабатывает пустые параметры фильтрации', async () => {
      const drizzleDb = getDb();
      const mockAll = vi.fn().mockReturnValue([]);
      const mockOrderBy = vi.fn().mockReturnValue({ all: mockAll });
      const mockWhere = vi.fn().mockReturnValue({ orderBy: mockOrderBy });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as unknown as ReturnType<
        typeof db.select
      >);

      const result = await getPantryIngredients();
      expect(result).toEqual([]);
      expect(mockAll).toHaveBeenCalled();
    });

    it('рассчитывает и прикрепляет статистику использования в заготовках и десертах', async () => {
      const drizzleDb = getDb();
      const mockItems = [
        {
          id: 'ing_cream_33',
          userId: 'local_user',
          name: 'Сливки 33%',
          category: 'dairy',
          packageWeightOrQuantity: 1000,
          packagePriceRub: 430,
          costPerUnit: 0.43,
          unitType: 'ml',
          pieceWeightG: null,
          isCustom: false,
          isArchived: false,
          createdAt: '2026-10-01T10:00:00.000Z',
          updatedAt: '2026-10-01T10:00:00.000Z',
          deletedAt: null,
        },
      ];

      const mockAll = vi.fn().mockReturnValue(mockItems);
      const mockOrderBy = vi.fn().mockReturnValue({ all: mockAll });
      const mockWhere = vi.fn().mockReturnValue({ orderBy: mockOrderBy });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as unknown as ReturnType<
        typeof db.select
      >);

      vi.spyOn(drizzleDb, 'all')
        .mockReturnValueOnce([{ ingredient_id: 'ing_cream_33', cnt: 2 }] as never)
        .mockReturnValueOnce([{ ingredient_id: 'ing_cream_33', cnt: 1 }] as never);

      const result = await getPantryIngredients();
      expect(result).toHaveLength(1);
      expect(result[0].usedInSubRecipesCount).toBe(2);
      expect(result[0].usedInDessertsCount).toBe(1);
    });
  });

  describe('updateIngredientPackagePrice', () => {
    it('пересчитывает costPerUnit и обновляет запись', async () => {
      const drizzleDb = getDb();
      vi.spyOn(drizzleDb, 'transaction').mockImplementation((cb: unknown) =>
        (cb as (tx: unknown) => unknown)(drizzleDb),
      );
      vi.spyOn(drizzleDb, 'run').mockReturnValue({ changes: 1, lastInsertRowid: 1 } as never);
      vi.spyOn(drizzleDb, 'all').mockReturnValue([] as never);

      const existingItem = {
        id: 'ing_butter_825',
        userId: 'local_user',
        name: 'Масло сливочное 82.5%',
        category: 'dairy',
        packageWeightOrQuantity: 180,
        packagePriceRub: 245.0,
        costPerUnit: 1.3611,
        unitType: 'g',
        pieceWeightG: null,
        isCustom: false,
        isArchived: false,
        createdAt: '2026-10-01T10:00:00.000Z',
        updatedAt: '2026-10-01T10:00:00.000Z',
        deletedAt: null,
      };

      const updatedItem = {
        ...existingItem,
        packagePriceRub: 270.0,
        costPerUnit: 1.5, // 270 / 180 = 1.5
        updatedAt: '2026-10-02T10:00:00.000Z',
      };

      const mockGet = vi.fn().mockReturnValueOnce(existingItem).mockReturnValueOnce(updatedItem);
      const mockWhere = vi.fn().mockReturnValue({
        get: mockGet,
        all: vi.fn().mockReturnValue([]),
      });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as unknown as ReturnType<
        typeof db.select
      >);

      const mockRun = vi.fn();
      const mockUpdateWhere = vi.fn().mockReturnValue({ run: mockRun });
      const mockSet = vi.fn().mockReturnValue({ where: mockUpdateWhere });
      const updateSpy = vi
        .spyOn(drizzleDb, 'update')
        .mockReturnValue({ set: mockSet } as unknown as ReturnType<typeof db.update>);

      const result = await updateIngredientPackagePrice('ing_butter_825', 270.0);

      expect(updateSpy).toHaveBeenCalledWith(ingredients);
      expect(mockSet).toHaveBeenCalledWith(
        expect.objectContaining({
          packagePriceRub: 270.0,
          costPerUnit: 1.5,
        }),
      );
      expect(mockRun).toHaveBeenCalled();
      expect(result.packagePriceRub).toBe(270.0);
      expect(result.costPerUnit).toBe(1.5);
    });

    it('выбрасывает ошибку при отрицательной цене', async () => {
      await expect(updateIngredientPackagePrice('ing_butter_825', -50.0)).rejects.toThrow(
        'Цена пачки не может быть отрицательной',
      );
    });

    it('выбрасывает ошибку, если ингредиент не найден', async () => {
      const drizzleDb = getDb();
      vi.spyOn(drizzleDb, 'transaction').mockImplementation((cb: unknown) =>
        (cb as (tx: unknown) => unknown)(drizzleDb),
      );
      const mockGet = vi.fn().mockReturnValue(null);
      const mockWhere = vi.fn().mockReturnValue({ get: mockGet });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as unknown as ReturnType<
        typeof db.select
      >);

      await expect(updateIngredientPackagePrice('non_existent', 500)).rejects.toThrow('не найден');
    });
  });

  describe('createCustomIngredient', () => {
    it('создает кастомное сырье с расчетом себестоимости и флагом isCustom = true', async () => {
      const drizzleDb = getDb();

      const createdItem = {
        id: 'custom_abc',
        userId: 'local_user',
        name: 'Пектин яблочный',
        category: 'decor',
        packageWeightOrQuantity: 100,
        packagePriceRub: 350.0,
        costPerUnit: 3.5,
        unitType: 'g',
        pieceWeightG: null,
        isCustom: true,
        isArchived: false,
        createdAt: '2026-10-01T10:00:00.000Z',
        updatedAt: '2026-10-01T10:00:00.000Z',
        deletedAt: null,
      };

      const mockGet = vi.fn().mockReturnValue(createdItem);
      const mockWhere = vi.fn().mockReturnValue({ get: mockGet });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as unknown as ReturnType<
        typeof db.select
      >);

      const mockRun = vi.fn();
      const mockValues = vi.fn().mockReturnValue({ run: mockRun });
      const insertSpy = vi
        .spyOn(drizzleDb, 'insert')
        .mockReturnValue({ values: mockValues } as unknown as ReturnType<typeof db.insert>);

      const result = await createCustomIngredient({
        name: 'Пектин яблочный',
        category: 'decor',
        packageWeightOrQuantity: 100,
        packagePriceRub: 350.0,
        unitType: 'g',
      });

      expect(insertSpy).toHaveBeenCalledWith(ingredients);
      expect(mockValues).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Пектин яблочный',
          packageWeightOrQuantity: 100,
          packagePriceRub: 350.0,
          costPerUnit: 3.5,
          isCustom: true,
        }),
      );
      expect(mockRun).toHaveBeenCalled();
      expect(result.isCustom).toBe(true);
    });

    it('валидирует положительный вес пачки', async () => {
      await expect(
        createCustomIngredient({
          name: 'Тест',
          category: 'other',
          packageWeightOrQuantity: 0,
          packagePriceRub: 100,
        }),
      ).rejects.toThrow('Вес или количество в пачке должно быть больше 0');
    });
  });

  describe('deleteIngredient', () => {
    it('выполняет мягкое удаление (soft delete)', async () => {
      const drizzleDb = getDb();
      const mockRun = vi.fn();
      const mockWhere = vi.fn().mockReturnValue({ run: mockRun });
      const mockSet = vi.fn().mockReturnValue({ where: mockWhere });
      const updateSpy = vi
        .spyOn(drizzleDb, 'update')
        .mockReturnValue({ set: mockSet } as unknown as ReturnType<typeof db.update>);

      await deleteIngredient('ing_test_del');

      expect(updateSpy).toHaveBeenCalledWith(ingredients);
      expect(mockSet).toHaveBeenCalledWith(
        expect.objectContaining({
          deletedAt: expect.any(String),
        }),
      );
      expect(mockRun).toHaveBeenCalled();
    });
  });

  describe('getIngredientImpactPreview & Web/Error edge cases', () => {
    const originalOs = Platform.OS;

    afterEach(() => {
      (Platform as { OS: string }).OS = originalOs;
      resetStarterCatalogSeedStateForTests();
      resetWebCatalogStorageForTests();
    });

    it('getIngredientImpactPreview возвращает { 0, 0 } при ошибке SQLite', async () => {
      const drizzleDb = getDb();
      vi.spyOn(drizzleDb, 'all').mockImplementation(() => {
        throw new Error('SQLite read failure');
      });

      const impact = await getIngredientImpactPreview('ing_cremette_800');
      expect(impact).toEqual({ subRecipesCount: 0, dessertsCount: 0 });
    });

    it('updateIngredientPackagePriceWithCascade выбрасывает ошибку, если запись исчезла после обновления', async () => {
      const drizzleDb = getDb();
      vi.spyOn(drizzleDb, 'transaction').mockImplementation((cb: unknown) =>
        (cb as (tx: unknown) => unknown)(drizzleDb),
      );
      vi.spyOn(drizzleDb, 'run').mockReturnValue({ changes: 1, lastInsertRowid: 1 } as never);
      vi.spyOn(drizzleDb, 'all').mockReturnValue([] as never);

      const existingItem = {
        id: 'ing_vanished',
        userId: 'local_user',
        name: 'Сливки 33%',
        category: 'dairy',
        packageWeightOrQuantity: 1000,
        packagePriceRub: 430,
        costPerUnit: 0.43,
        unitType: 'ml',
        pieceWeightG: null,
        isCustom: false,
        isArchived: false,
        createdAt: '2026-10-01T10:00:00.000Z',
        updatedAt: '2026-10-01T10:00:00.000Z',
        deletedAt: null,
      };
      const mockGet = vi.fn().mockReturnValueOnce(existingItem).mockReturnValueOnce(undefined);
      const mockWhere = vi.fn().mockReturnValue({
        get: mockGet,
        all: vi.fn().mockReturnValue([]),
      });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as unknown as ReturnType<
        typeof db.select
      >);
      const mockSet = vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ run: vi.fn() }) });
      vi.spyOn(drizzleDb, 'update').mockReturnValue({ set: mockSet } as unknown as ReturnType<
        typeof db.update
      >);

      await expect(updateIngredientPackagePriceWithCascade('ing_vanished', 500)).rejects.toThrow(
        'Не удалось получить обновленный ингредиент "ing_vanished"',
      );
    });

    it('createCustomIngredient отклоняет отрицательную цену и сохраняет pieceWeightG', async () => {
      await expect(
        createCustomIngredient({
          name: 'Ягоды',
          category: 'purees',
          packageWeightOrQuantity: 250,
          packagePriceRub: -10,
        }),
      ).rejects.toThrow('Цена пачки не может быть отрицательной');

      const drizzleDb = getDb();
      const createdEgg = {
        id: 'custom_quail',
        userId: 'local_user',
        name: 'Яйцо перепелиное',
        category: 'flours_sugars',
        packageWeightOrQuantity: 20,
        packagePriceRub: 180,
        costPerUnit: 9,
        unitType: 'pcs',
        pieceWeightG: 12,
        isCustom: true,
        isArchived: false,
        createdAt: '2026-10-01T10:00:00.000Z',
        updatedAt: '2026-10-01T10:00:00.000Z',
        deletedAt: null,
      };
      const mockGet = vi.fn().mockReturnValue(createdEgg);
      const mockWhere = vi.fn().mockReturnValue({ get: mockGet });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.spyOn(drizzleDb, 'select').mockReturnValue({ from: mockFrom } as unknown as ReturnType<
        typeof db.select
      >);
      const mockValues = vi.fn().mockReturnValue({ run: vi.fn() });
      vi.spyOn(drizzleDb, 'insert').mockReturnValue({ values: mockValues } as unknown as ReturnType<
        typeof db.insert
      >);

      const result = await createCustomIngredient({
        name: 'Яйцо перепелиное',
        category: 'flours_sugars',
        packageWeightOrQuantity: 20,
        packagePriceRub: 180,
        unitType: 'pcs',
        pieceWeightG: 12,
      });

      expect(mockValues).toHaveBeenCalledWith(
        expect.objectContaining({
          unitType: 'pcs',
          pieceWeightG: 12,
        }),
      );
      expect(result.pieceWeightG).toBe(12);
    });

    it('поддерживает фильтрацию, добавление и soft-delete на платформе web', async () => {
      (Platform as { OS: string }).OS = 'web';
      resetStarterCatalogSeedStateForTests();
      resetWebCatalogStorageForTests();

      const custom = await createCustomIngredient({
        name: 'Яблочное пюре домашнее',
        category: 'purees',
        packageWeightOrQuantity: 500,
        packagePriceRub: 250,
        unitType: 'g',
      });

      const listAll = await getPantryIngredients();
      expect(listAll[0].id).toBe(custom.id);

      const filtered = await getPantryIngredients({
        category: 'purees',
        searchQuery: 'яблочное',
      });
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe(custom.id);

      await deleteIngredient(custom.id);
      const afterDelete = await getPantryIngredients({
        category: 'purees',
        searchQuery: 'яблочное',
      });
      expect(afterDelete).toHaveLength(0);
    });
  });
});
