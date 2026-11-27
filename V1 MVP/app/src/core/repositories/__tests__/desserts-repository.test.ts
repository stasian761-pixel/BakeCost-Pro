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
  createSubRecipe,
  getCatalogDesserts,
  getCatalogSubRecipes,
  getDessertDetailsById,
  getSubRecipeWithItems,
  updateSubRecipeWithItemsAndCascade,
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

  it('загружает заготовку со всеми входящими ингредиентами (getSubRecipeWithItems) в SQLite и Web', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    const sponge = await getSubRecipeWithItems('seed_sub_sponge_choc', db);
    expect(sponge).not.toBeNull();
    expect(sponge?.items).toBeDefined();
    expect(sponge?.items?.length).toBe(6);
    expect(sponge?.items?.[0].name).toBeDefined();
    expect(sponge?.items?.[0].grossWeightG).toBeGreaterThan(0);
    expect(sponge?.items?.[0].computedCostRub).toBeGreaterThan(0);

    // Web-режим
    (Platform as { OS: string }).OS = 'web';
    const webCream = await getSubRecipeWithItems('seed_sub_cream_cheese');
    expect(webCream).not.toBeNull();
    expect(webCream?.items).toHaveLength(3);
    const cremetteItem = webCream?.items?.find((i) => i.ingredientId === 'ing_cremette_800');
    expect(cremetteItem?.name).toContain('Cremette');
    expect(cremetteItem?.grossWeightG).toBe(600);
  });

  it('создает заготовку с набором ингредиентов из Кладовой и сохраняет sub_recipe_items (SQLite и Web)', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    const newSub = await createSubRecipe(
      {
        name: 'Кастомный крем из Кладовой',
        category: 'cream',
        bakeLossPct: 0,
        trimLossPct: 0,
        items: [
          { ingredientId: 'ing_cremette_800', grossWeightG: 400 },
          { ingredientId: 'ing_cream_33', grossWeightG: 200 },
        ],
      },
      db,
    );

    expect(newSub.id).toBeDefined();
    expect(newSub.name).toBe('Кастомный крем из Кладовой');
    expect(newSub.computedCostRub).toBeGreaterThan(0);
    expect(newSub.outputNetWeightG).toBe(600);

    const loaded = await getSubRecipeWithItems(newSub.id, db);
    expect(loaded).not.toBeNull();
    expect(loaded?.items).toHaveLength(2);
    expect(loaded?.items?.[0].grossWeightG).toBe(400);

    // Web-режим
    (Platform as { OS: string }).OS = 'web';
    const webSub = await createSubRecipe({
      name: 'Веб конфи',
      category: 'confit',
      bakeLossPct: 5,
      trimLossPct: 0,
      items: [
        { ingredientId: 'ing_puree_raspberry', grossWeightG: 300 },
        { ingredientId: 'ing_sugar_white', grossWeightG: 50 },
      ],
    });

    const webLoaded = await getSubRecipeWithItems(webSub.id);
    expect(webLoaded?.items).toHaveLength(2);
    expect(webLoaded?.outputNetWeightG).toBe(Math.round(350 * 0.95));
  });

  it('обновляет состав заготовки (updateSubRecipeWithItemsAndCascade) и каскадно пересчитывает связанные торты', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    const initialDetails = await getDessertDetailsById('seed_dessert_velvet_cloud', db);
    const initialCost = initialDetails?.dessert.calculatedCostPriceRub ?? 0;

    const updateResult = await updateSubRecipeWithItemsAndCascade(
      {
        subRecipeId: 'seed_sub_cream_cheese',
        name: 'Супер сырный крем',
        bakeLossPct: 0,
        trimLossPct: 0,
        items: [
          { ingredientId: 'ing_cremette_800', grossWeightG: 1000 },
          { ingredientId: 'ing_cream_33', grossWeightG: 300 },
        ],
      },
      db,
    );

    expect(updateResult.updatedDessertsCount).toBeGreaterThan(0);
    expect(updateResult.subRecipe.name).toBe('Супер сырный крем');

    const updatedLoaded = await getSubRecipeWithItems('seed_sub_cream_cheese', db);
    expect(updatedLoaded?.items).toHaveLength(2);
    expect(
      updatedLoaded?.items?.find((i) => i.ingredientId === 'ing_cremette_800')?.grossWeightG,
    ).toBe(1000);

    const updatedDetails = await getDessertDetailsById('seed_dessert_velvet_cloud', db);
    expect(updatedDetails?.dessert.calculatedCostPriceRub).toBeGreaterThan(initialCost);
  });
});
