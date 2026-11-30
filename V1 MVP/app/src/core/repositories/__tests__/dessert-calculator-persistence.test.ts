import { desserts, orders, subRecipes } from '@/core/database/schema';
import {
  resetStarterCatalogSeedStateForTests,
  seedStarterCatalog,
} from '@/core/database/seed-catalog';
import {
  getWebDesserts,
  getWebOrders,
  resetWebCatalogStorageForTests,
} from '@/core/database/web-catalog-storage';
import {
  getDessertDetailsById,
  getDessertScalingBundle,
  saveDessertCalculation,
} from '@/core/repositories/desserts-repository';
import { createInMemorySqliteAppDb } from '@/test/sqlite-test-helper';
import { eq } from 'drizzle-orm';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('Task 08 / VF-006: Загрузка и сохранение расчетов реальных десертов (SQLite + Web)', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    Platform.OS = 'ios';
    resetStarterCatalogSeedStateForTests();
    resetWebCatalogStorageForTests();
  });

  afterEach(() => {
    Platform.OS = originalOs;
    resetStarterCatalogSeedStateForTests();
    resetWebCatalogStorageForTests();
  });

  it('загружает primarySubRecipe и обновляет существующий десерт + потери полуфабриката в SQLite, сохраняя заказы', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    const details = await getDessertDetailsById('seed_dessert_velvet_cloud', db);
    expect(details).not.toBeNull();
    expect(details?.primarySubRecipe?.id).toBe('seed_sub_sponge_choc');
    expect(details?.components.some((c) => c.subRecipeId === 'seed_sub_sponge_choc')).toBe(true);

    const initialOrders = db.select().from(orders).all();
    const initialCost = details?.dessert.calculatedCostPriceRub ?? 0;

    // Обновляем маржу до 55%, режим Б2Б 6%, упаковку bento_cake и потери бисквита 15% / 15%
    const saved = await saveDessertCalculation(
      {
        dessertId: 'seed_dessert_velvet_cloud',
        name: details?.dessert.name ?? 'Шоколадный шифон с малиной',
        category: details?.dessert.category,
        baseWeightKg: 2.0,
        baseDiameterCm: 18,
        rawIngredientsCostRub: details?.rawIngredientsCostRub ?? 0,
        packagingPresetCode: 'bento_cake',
        packagingCostRub: 110,
        customDecorCostRub: 200,
        laborHours: 3.5,
        laborCostRub: 1575,
        overheadCostRub: 120,
        targetMarginPercent: 55,
        taxRatePercent: 6,
        subRecipeLossUpdate: {
          subRecipeId: 'seed_sub_sponge_choc',
          bakeLossPct: 15,
          trimLossPct: 15,
          category: 'sponge',
        },
      },
      db,
    );

    expect(saved.packagingPresetCode).toBe('bento_cake');
    expect(saved.packagingCostRub).toBe(110);
    expect(saved.targetMarginPercent).toBe(55);
    expect(saved.taxRatePercent).toBe(6);
    expect(saved.recommendedSellingPriceRub % 50).toBe(0);
    expect(saved.previousCostPriceRub).toBe(initialCost);

    const updatedSub = db
      .select()
      .from(subRecipes)
      .where(eq(subRecipes.id, 'seed_sub_sponge_choc'))
      .get();
    expect(updatedSub?.bakeLossPct).toBe(15);
    expect(updatedSub?.trimLossPct).toBe(15);

    expect(db.select().from(orders).all()).toEqual(initialOrders);
  });

  it('создает новый десерт в SQLite при dessertId=null и защищает CHECK constraints', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    const created = await saveDessertCalculation(
      {
        dessertId: null,
        name: 'Торт Медовый авторский',
        category: 'cake',
        flavorDescription: 'Гречишный мед и сметанный крем',
        baseWeightKg: 2.2,
        baseDiameterCm: 20,
        rawIngredientsCostRub: 680,
        packagingPresetCode: 'standard_cake_d24',
        packagingCostRub: 280,
        customDecorCostRub: 100,
        laborHours: 3.0,
        laborCostRub: 1350,
        overheadCostRub: 90,
        targetMarginPercent: 99, // Проверка защиты margin + tax < 100
        taxRatePercent: 6,
        components: [
          {
            componentType: 'sub_recipe',
            subRecipeId: 'seed_sub_cream_cheese',
            ingredientId: null,
            quantityGOrUnits: 400,
            computedCostRub: 200,
          },
        ],
      },
      db,
    );

    expect(created.id).toBeTruthy();
    expect(created.targetMarginPercent + created.taxRatePercent).toBeLessThan(100);

    const inDb = db.select().from(desserts).where(eq(desserts.id, created.id)).get();
    expect(inDb?.name).toBe('Торт Медовый авторский');
    const createdDetails = await getDessertDetailsById(created.id, db);
    expect(createdDetails?.components).toHaveLength(1);
    expect(createdDetails?.components[0].subRecipeId).toBe('seed_sub_cream_cheese');
  });

  it('сохраняет и обновляет десерты в Web localStorage режиме', async () => {
    Platform.OS = 'web';

    const details = await getDessertDetailsById('seed_dessert_velvet_cloud');
    expect(details?.primarySubRecipe?.id).toBe('seed_sub_sponge_choc');

    const ordersBefore = getWebOrders().map((o) => ({ ...o }));
    const saved = await saveDessertCalculation({
      dessertId: 'seed_dessert_velvet_cloud',
      name: 'Шоколадный шифон Обновленный',
      baseWeightKg: 2.0,
      rawIngredientsCostRub: details?.rawIngredientsCostRub ?? 500,
      packagingPresetCode: 'standard_cake_d24',
      packagingCostRub: 280,
      customDecorCostRub: 150,
      laborHours: 4.0,
      laborCostRub: 1800,
      overheadCostRub: 120,
      targetMarginPercent: 50,
      taxRatePercent: 4,
    });

    expect(saved.name).toBe('Шоколадный шифон Обновленный');
    expect(saved.laborHours).toBe(4.0);
    expect(getWebDesserts().find((d) => d.id === 'seed_dessert_velvet_cloud')?.laborCostRub).toBe(
      1800,
    );
    expect(getWebOrders()).toEqual(ordersBefore);
  });

  it('извлекает развёрнутый состав ингредиентов реального десерта для Pan Scaler (SQLite)', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    const bundle = await getDessertScalingBundle('seed_dessert_velvet_cloud', db);
    expect(bundle).not.toBeNull();
    expect(bundle?.dessert.id).toBe('seed_dessert_velvet_cloud');
    expect(bundle?.rawIngredientsCostRub).toBeGreaterThan(0);
    expect(bundle?.recipeItems.length).toBeGreaterThan(0);
    // Яйца и мука из полуфабриката бисквита + тёмный шоколад из прямых ингредиентов
    expect(bundle?.recipeItems.some((item) => item.name.toLowerCase().includes('яйц'))).toBe(true);
    expect(bundle?.recipeItems.some((item) => item.name.toLowerCase().includes('шоколад'))).toBe(
      true,
    );
  });

  it('сохраняет bakingLosses локально за конкретным десертом без изменения общей заготовки и соседних рецептов', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    const beforeSub = db
      .select()
      .from(subRecipes)
      .where(eq(subRecipes.id, 'seed_sub_sponge_choc'))
      .get();
    const siblingBefore = db
      .select()
      .from(desserts)
      .where(eq(desserts.id, 'seed_dessert_cupcakes_choc'))
      .get();

    const saved = await saveDessertCalculation(
      {
        dessertId: 'seed_dessert_velvet_cloud',
        name: 'Шоколадный шифон с малиной',
        baseWeightKg: 2.0,
        rawIngredientsCostRub: 680,
        packagingPresetCode: 'standard_cake_d24',
        packagingCostRub: 280,
        customDecorCostRub: 150,
        laborHours: 3.0,
        laborCostRub: 1350,
        overheadCostRub: 120,
        targetMarginPercent: 45,
        taxRatePercent: 4,
        bakingLosses: {
          bakeLossPct: 16,
          trimLossPct: 14,
        },
      },
      db,
    );

    const reloaded = await getDessertDetailsById(saved.id, db);
    expect(reloaded?.dessertBakingLosses).toEqual({ bakeLossPct: 16, trimLossPct: 14 });
    expect(reloaded?.linkedSubRecipes?.length).toBeGreaterThanOrEqual(2);

    // Общая заготовка и соседние торты (Капкейки) остались с прежними параметрами
    const afterSub = db
      .select()
      .from(subRecipes)
      .where(eq(subRecipes.id, 'seed_sub_sponge_choc'))
      .get();
    const siblingAfter = db
      .select()
      .from(desserts)
      .where(eq(desserts.id, 'seed_dessert_cupcakes_choc'))
      .get();
    expect(afterSub?.bakeLossPct).toBe(beforeSub?.bakeLossPct);
    expect(siblingAfter?.calculatedCostPriceRub).toBe(siblingBefore?.calculatedCostPriceRub);
  });
});
