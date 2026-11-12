import { desserts, orders, subRecipes } from '@/core/database/schema';
import {
  ensureStarterCatalogSeeded,
  resetStarterCatalogSeedStateForTests,
} from '@/core/database/seed-catalog';
import {
  getWebDesserts,
  getWebOrders,
  getWebSubRecipes,
  resetWebCatalogStorageForTests,
} from '@/core/database/web-catalog-storage';
import {
  getSubRecipeById,
  updateSubRecipeLossesAndCascade,
} from '@/core/repositories/desserts-repository';
import { createInMemorySqliteAppDb } from '@/test/sqlite-test-helper';
import { eq } from 'drizzle-orm';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('Task 06 / VF-004: Персистентность кулинарных потерь и каскад (SQLite + Web)', () => {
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

  it('обновляет проценты потерь в SQLite sub_recipes, пересчитывает cost_per_100g и каскадно обновляет desserts, не трогая orders', async () => {
    const { db } = createInMemorySqliteAppDb();
    await ensureStarterCatalogSeeded(db);

    const initialSub = await getSubRecipeById('seed_sub_sponge_choc', db);
    expect(initialSub).not.toBeNull();
    expect(initialSub?.bakeLossPct).toBe(10);
    expect(initialSub?.trimLossPct).toBe(12);
    expect(initialSub?.outputNetWeightG).toBe(800);

    const initialDessert = db
      .select()
      .from(desserts)
      .where(eq(desserts.id, 'seed_dessert_velvet_cloud'))
      .get();
    expect(initialDessert).toBeDefined();

    const initialOrders = db.select().from(orders).all();
    const initialAgreedPrices = initialOrders.map((o) => ({
      id: o.id,
      agreedPriceRub: o.agreedPriceRub,
      costPriceSnapshotRub: o.costPriceSnapshotRub,
    }));

    // Повышаем потери бисквита: упёк 20%, срезка 20%
    const result = await updateSubRecipeLossesAndCascade(
      {
        subRecipeId: 'seed_sub_sponge_choc',
        bakeLossPct: 20,
        trimLossPct: 20,
        category: 'sponge',
      },
      db,
    );

    expect(result.subRecipe.bakeLossPct).toBe(20);
    expect(result.subRecipe.trimLossPct).toBe(20);
    // Выход уменьшился относительно исходных 800 г (до ~646 г), стоимость за 100 г выросла
    expect(result.subRecipe.outputNetWeightG).toBeLessThan(800);
    expect(result.subRecipe.costPer100gRub).toBeGreaterThan(initialSub?.costPer100gRub ?? 0);
    expect(result.updatedDessertsCount).toBeGreaterThanOrEqual(1);

    const updatedSubRow = db
      .select()
      .from(subRecipes)
      .where(eq(subRecipes.id, 'seed_sub_sponge_choc'))
      .get();
    expect(updatedSubRow?.bakeLossPct).toBe(20);
    expect(updatedSubRow?.trimLossPct).toBe(20);

    const updatedDessert = db
      .select()
      .from(desserts)
      .where(eq(desserts.id, 'seed_dessert_velvet_cloud'))
      .get();
    expect(updatedDessert?.previousCostPriceRub).toBe(initialDessert?.calculatedCostPriceRub);
    expect(updatedDessert?.calculatedCostPriceRub).toBeGreaterThan(
      initialDessert?.calculatedCostPriceRub ?? 0,
    );

    // Order Price Protection Guard: заказы неприкосновенны
    const ordersAfter = db.select().from(orders).all();
    expect(
      ordersAfter.map((o) => ({
        id: o.id,
        agreedPriceRub: o.agreedPriceRub,
        costPriceSnapshotRub: o.costPriceSnapshotRub,
      })),
    ).toEqual(initialAgreedPrices);
  });

  it('безопасно ограничивает (clamping) некорректные значения потерь при записи в SQLite (CHECK >= 0 < 100)', async () => {
    const { db } = createInMemorySqliteAppDb();
    await ensureStarterCatalogSeeded(db);

    const clampedHigh = await updateSubRecipeLossesAndCascade(
      {
        subRecipeId: 'seed_sub_cream_cheese',
        bakeLossPct: 95,
        trimLossPct: -15,
        category: 'cream',
      },
      db,
    );

    expect(clampedHigh.subRecipe.bakeLossPct).toBe(30);
    expect(clampedHigh.subRecipe.trimLossPct).toBe(0);
    expect(clampedHigh.subRecipe.outputNetWeightG).toBe(700);
  });

  it('поддерживает обновление пресета и каскадный пересчет в Web localStorage режиме', async () => {
    Platform.OS = 'web';
    await ensureStarterCatalogSeeded();

    const beforeDessert = getWebDesserts().find((d) => d.id === 'seed_dessert_velvet_cloud');
    const ordersBefore = getWebOrders().map((o) => ({ ...o }));
    expect(beforeDessert).toBeDefined();

    // Переключаем бисквит на режим без потерь (0/0) — выход растет с 800 до ~1010 г, себестоимость снижается
    const res = await updateSubRecipeLossesAndCascade({
      subRecipeId: 'seed_sub_sponge_choc',
      bakeLossPct: 0,
      trimLossPct: 0,
      category: 'cream',
    });

    expect(res.subRecipe.category).toBe('cream');
    expect(res.subRecipe.outputNetWeightG).toBe(1010);
    expect(res.updatedDessertsCount).toBeGreaterThanOrEqual(1);

    const storedSub = getWebSubRecipes().find((sr) => sr.id === 'seed_sub_sponge_choc');
    expect(storedSub?.bakeLossPct).toBe(0);
    expect(storedSub?.trimLossPct).toBe(0);

    const afterDessert = getWebDesserts().find((d) => d.id === 'seed_dessert_velvet_cloud');
    expect(afterDessert?.calculatedCostPriceRub).toBeLessThan(
      beforeDessert?.calculatedCostPriceRub ?? Number.POSITIVE_INFINITY,
    );
    expect(getWebOrders()).toEqual(ordersBefore);
  });
});
