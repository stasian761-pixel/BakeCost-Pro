import type { AppDatabase } from '@/core/database/client';
import {
  resetStarterCatalogSeedStateForTests,
  seedStarterCatalog,
} from '@/core/database/seed-catalog';
import { resetWebCatalogStorageForTests } from '@/core/database/web-catalog-storage';
import { updateIngredientPriceAndCascade } from '@/core/services/cascading-repricing';
import { updateWebIngredientPriceAndCascade } from '@/core/services/web-cascading-repricing';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createInMemorySqliteAppDb } from '../../../test/sqlite-test-helper';
import {
  getCatalogDesserts,
  getCatalogSubRecipes,
  getDessertDetailsById,
} from '../desserts-repository';

describe('DessertsRepository (VF-003)', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    resetStarterCatalogSeedStateForTests();
    resetWebCatalogStorageForTests();
  });

  afterEach(() => {
    (Platform as { OS: string }).OS = originalOs;
  });

  it('возвращает реальный каталог десертов, заготовок и деталей рецепта из SQLite', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    const allDesserts = await getCatalogDesserts({}, db);
    expect(allDesserts).toHaveLength(4);

    const bentoOnly = await getCatalogDesserts({ category: 'bento' }, db);
    expect(bentoOnly).toHaveLength(1);
    expect(bentoOnly[0].name).toContain('Ягодный пломбир');

    const bySearch = await getCatalogDesserts({ searchQuery: 'чизкейк' }, db);
    expect(bySearch).toHaveLength(1);
    expect(bySearch[0].id).toBe('seed_dessert_cheesecake_truffle');

    const subs = await getCatalogSubRecipes(undefined, db);
    expect(subs).toHaveLength(3);
    const cream = subs.find((s) => s.id === 'seed_sub_cream_cheese');
    expect(cream?.usedInDessertsCount).toBe(3);

    // После каскадного подорожания Cremette проверяем отображение предыдущей себестоимости
    await updateIngredientPriceAndCascade(db, 'ing_cremette_800', 600);
    const details = await getDessertDetailsById('seed_dessert_velvet_cloud', db);
    expect(details).not.toBeNull();
    expect(details?.components).toHaveLength(4);
    expect(details?.dessert.previousCostPriceRub).not.toBeNull();
    expect(details?.dessert.calculatedCostPriceRub).toBeGreaterThan(
      details?.dessert.previousCostPriceRub ?? 0,
    );
  });

  it('работает в Web-режиме (localStorage) и отражает каскадный пересчет', async () => {
    (Platform as { OS: string }).OS = 'web';

    const initialDesserts = await getCatalogDesserts();
    expect(initialDesserts).toHaveLength(4);

    const initialSubs = await getCatalogSubRecipes('малиновое');
    expect(initialSubs).toHaveLength(1);
    expect(initialSubs[0].usedInDessertsCount).toBe(3);

    updateWebIngredientPriceAndCascade('ing_puree_raspberry', 1200);
    const updatedDetails = await getDessertDetailsById('seed_dessert_velvet_cloud');
    expect(updatedDetails?.dessert.previousCostPriceRub).not.toBeNull();
    expect(updatedDetails?.dessert.calculatedCostPriceRub).toBeGreaterThan(
      updatedDetails?.dessert.previousCostPriceRub ?? 0,
    );
  });

  it('возвращает null при запросе несуществующего десерта (SQLite и Web) и поддерживает category=all', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    const allExplicit = await getCatalogDesserts({ category: 'all' }, db);
    expect(allExplicit).toHaveLength(4);

    await expect(getDessertDetailsById('missing_dessert_id', db)).resolves.toBeNull();

    (Platform as { OS: string }).OS = 'web';
    await expect(getDessertDetailsById('missing_dessert_id')).resolves.toBeNull();
  });

  it('безопасно возвращает пустые списки и null при ошибке SQLite', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    const brokenDb = {
      select: () => {
        throw new Error('DB unavailable');
      },
    } as unknown as AppDatabase;

    await expect(getCatalogDesserts({}, brokenDb)).resolves.toEqual([]);
    await expect(getCatalogSubRecipes(undefined, brokenDb)).resolves.toEqual([]);
    await expect(getDessertDetailsById('seed_dessert_velvet_cloud', brokenDb)).resolves.toBeNull();
  });
});
