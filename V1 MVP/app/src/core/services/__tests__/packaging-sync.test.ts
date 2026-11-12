import { desserts, orders } from '@/core/database/schema';
import {
  ensureStarterCatalogSeeded,
  resetStarterCatalogSeedStateForTests,
} from '@/core/database/seed-catalog';
import {
  getWebDesserts,
  getWebIngredients,
  getWebOrders,
  persistWebIngredients,
  resetWebCatalogStorageForTests,
} from '@/core/database/web-catalog-storage';
import { updateIngredientPriceAndCascade } from '@/core/services/cascading-repricing';
import {
  applyPackagingPresetToDessert,
  resolveDynamicPackagingPresets,
  resolvePackagingPresetFromIngredients,
} from '@/core/services/packaging-sync';
import { createInMemorySqliteAppDb } from '@/test/sqlite-test-helper';
import { eq } from 'drizzle-orm';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('Task 07 / VF-005: Динамическая синхронизация упаковки с Кладовой и сохранение в БД', () => {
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

  it('сохраняет эталонные суммы (280 ₽ / 145 ₽) на базовых сидах и обновляет комплект при изменении цен в SQLite', async () => {
    const { db } = createInMemorySqliteAppDb();
    await ensureStarterCatalogSeeded(db);

    const baselinePresets = await resolveDynamicPackagingPresets(db);
    const cakeBaseline = baselinePresets.find((p) => p.id === 'standard_cake_d24');
    const cupcakesBaseline = baselinePresets.find((p) => p.id === 'cupcakes_6x');
    expect(cakeBaseline?.defaultTotalRub).toBe(280);
    expect(cupcakesBaseline?.defaultTotalRub).toBe(145);

    // Повышаем коробку d24 с 135 до 165 (+30 ₽) и бобину ленты (23 м) со 180 до 230 ₽ (10 ₽/м => 2 м = 20 ₽ вместо 16 ₽)
    await updateIngredientPriceAndCascade(db, 'ing_box_d24', 165);
    await updateIngredientPriceAndCascade(db, 'ing_ribbon_25mm', 230);

    const updatedPresets = await resolveDynamicPackagingPresets(db);
    const cakeUpdated = updatedPresets.find((p) => p.id === 'standard_cake_d24');
    // 165 + 65 + 20 + 55 + 9 = 314 ₽
    expect(cakeUpdated?.defaultTotalRub).toBe(314);
    expect(cakeUpdated?.items.find((i) => i.id === 'p_ribbon')?.priceRub).toBe(20);
  });

  it('applyPackagingPresetToDessert сохраняет выбранный пресет и пересчитывает экономику десерта в SQLite без изменения orders', async () => {
    const { db } = createInMemorySqliteAppDb();
    await ensureStarterCatalogSeeded(db);

    const beforeDessert = db
      .select()
      .from(desserts)
      .where(eq(desserts.id, 'seed_dessert_velvet_cloud'))
      .get();
    const ordersBefore = db.select().from(orders).all();

    expect(beforeDessert?.packagingPresetCode).toBe('standard_cake_d24');
    expect(beforeDessert?.packagingCostRub).toBe(280);

    const updated = await applyPackagingPresetToDessert(
      {
        dessertId: 'seed_dessert_velvet_cloud',
        presetId: 'bento_box', // алиас для bento_cake (110 ₽)
      },
      db,
    );

    expect(updated.packagingPresetCode).toBe('bento_cake');
    expect(updated.packagingCostRub).toBe(110);
    expect(updated.previousCostPriceRub).toBe(beforeDessert?.calculatedCostPriceRub);
    expect(updated.calculatedCostPriceRub).toBe(
      Number(((beforeDessert?.calculatedCostPriceRub ?? 0) - 170).toFixed(2)),
    );

    // Заказы не затронуты
    expect(db.select().from(orders).all()).toEqual(ordersBefore);
  });

  it('синхронизирует пресеты и сохраняет упаковку десерта в Web localStorage режиме', async () => {
    Platform.OS = 'web';
    await ensureStarterCatalogSeeded();

    // Поднимаем цену коробки капкейков с 85 до 105 (+20 ₽ -> итого 165 ₽)
    const nextWebIng = getWebIngredients().map((ing) =>
      ing.id === 'ing_box_cupcakes_6' ? { ...ing, packagePriceRub: 105, costPerUnit: 105 } : ing,
    );
    persistWebIngredients(nextWebIng);

    const resolved = resolvePackagingPresetFromIngredients('cupcakes_6x', nextWebIng);
    expect(resolved.defaultTotalRub).toBe(165);

    const ordersBefore = getWebOrders().map((o) => ({ ...o }));
    const updated = await applyPackagingPresetToDessert({
      dessertId: 'seed_dessert_velvet_cloud',
      presetId: 'cupcakes_6x',
    });

    expect(updated.packagingPresetCode).toBe('cupcakes_6x');
    expect(updated.packagingCostRub).toBe(165);
    expect(
      getWebDesserts().find((d) => d.id === 'seed_dessert_velvet_cloud')?.packagingCostRub,
    ).toBe(165);
    expect(getWebOrders()).toEqual(ordersBefore);
  });
});
