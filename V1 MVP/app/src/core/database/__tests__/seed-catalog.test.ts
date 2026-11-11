import { Platform } from 'react-native';
import { beforeEach, describe, expect, it } from 'vitest';
import { createInMemorySqliteAppDb } from '../../../test/sqlite-test-helper';
import {
  dessertComponents,
  desserts,
  orders,
  subRecipeItems,
  subRecipes,
  usageEvents,
} from '../schema';
import {
  buildStarterCatalogBundle,
  ensureStarterCatalogSeeded,
  resetStarterCatalogSeedStateForTests,
  seedStarterCatalog,
} from '../seed-catalog';
import { SEED_INGREDIENTS } from '../seed-pantry';
import {
  getWebDessertComponents,
  getWebDesserts,
  getWebOrders,
  getWebSubRecipeItems,
  getWebSubRecipes,
  isWebStarterCatalogSeeded,
  resetWebCatalogStorageForTests,
} from '../web-catalog-storage';

describe('seed-catalog (VF-003 Starter Catalog Seed)', () => {
  beforeEach(() => {
    resetStarterCatalogSeedStateForTests();
    resetWebCatalogStorageForTests();
  });

  it('строит математически согласованный стартовый каталог из SEED_INGREDIENTS', () => {
    const costMap = new Map<string, number>(
      SEED_INGREDIENTS.map((item) => [
        item.id,
        Number((item.packagePriceRub / item.packageWeightOrQuantity).toFixed(4)),
      ]),
    );

    const bundle = buildStarterCatalogBundle(costMap);

    expect(bundle.subRecipes).toHaveLength(3);
    expect(bundle.subRecipeItems).toHaveLength(12);
    expect(bundle.desserts).toHaveLength(4);
    expect(bundle.dessertComponents).toHaveLength(15);
    expect(bundle.orders).toHaveLength(3);

    // Проверяем, что цена каждого заказа равна снимку рекомендованной цены связанного десерта
    for (const order of bundle.orders) {
      const linked = bundle.desserts.find((d) => d.id === order.dessertId);
      expect(linked).toBeDefined();
      expect(order.agreedPriceRub).toBe(linked?.recommendedSellingPriceRub);
      expect(order.costPriceSnapshotRub).toBe(linked?.calculatedCostPriceRub);
    }

    // Проверяем наличие прямого ингредиента + полуфабриката в стартовых десертах (для EC-3)
    const velvetComponents = bundle.dessertComponents.filter(
      (dc) => dc.dessertId === 'seed_dessert_velvet_cloud',
    );
    expect(velvetComponents.some((c) => c.componentType === 'sub_recipe')).toBe(true);
    expect(velvetComponents.some((c) => c.componentType === 'ingredient')).toBe(true);
  });

  it('идемпотентно сеет полуфабрикаты, десерты и заказы в реальный SQLite', async () => {
    const { db } = createInMemorySqliteAppDb();

    await seedStarterCatalog(db);

    expect(db.select().from(subRecipes).all()).toHaveLength(3);
    expect(db.select().from(subRecipeItems).all()).toHaveLength(12);
    expect(db.select().from(desserts).all()).toHaveLength(4);
    expect(db.select().from(dessertComponents).all()).toHaveLength(15);
    expect(db.select().from(orders).all()).toHaveLength(3);

    const events = db.select().from(usageEvents).all();
    expect(events.some((e) => e.eventType === 'starter_catalog_seeded_v1')).toBe(true);

    // Меняем цену одного десерта вручную и запускаем сид повторно — пользовательские данные не затираются
    const { eq } = await import('drizzle-orm');
    db.update(desserts)
      .set({ calculatedCostPriceRub: 7777.77 })
      .where(eq(desserts.id, 'seed_dessert_velvet_cloud'))
      .run();

    await seedStarterCatalog(db);

    const preserved = db
      .select()
      .from(desserts)
      .where(eq(desserts.id, 'seed_dessert_velvet_cloud'))
      .get();
    expect(preserved?.calculatedCostPriceRub).toBe(7777.77);
  });

  it('корректно инициализирует Web-каталог через localStorage-хранилище', async () => {
    const originalOs = Platform.OS;
    (Platform as { OS: string }).OS = 'web';

    try {
      await ensureStarterCatalogSeeded();
      expect(isWebStarterCatalogSeeded()).toBe(true);
      expect(getWebSubRecipes()).toHaveLength(3);
      expect(getWebSubRecipeItems()).toHaveLength(12);
      expect(getWebDesserts()).toHaveLength(4);
      expect(getWebDessertComponents()).toHaveLength(15);
      expect(getWebOrders()).toHaveLength(3);

      // Повторный вызов не дублирует записи
      await ensureStarterCatalogSeeded();
      expect(getWebDesserts()).toHaveLength(4);
    } finally {
      (Platform as { OS: string }).OS = originalOs;
    }
  });
});
