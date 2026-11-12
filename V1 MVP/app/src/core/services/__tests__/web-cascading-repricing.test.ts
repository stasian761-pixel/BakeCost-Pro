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
  getIngredientImpactPreview,
  updateIngredientPackagePriceWithCascade,
} from '@/core/repositories/ingredients-repository';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  calculateWebOrderInflationImpact,
  getWebIngredientCascadeImpact,
  updateWebIngredientPriceAndCascade,
} from '../web-cascading-repricing';

describe('Web Cascading Repricing Engine (VF-003, Platform.OS === web)', () => {
  const originalOs = Platform.OS;

  beforeEach(async () => {
    (Platform as { OS: string }).OS = 'web';
    resetStarterCatalogSeedStateForTests();
    resetWebCatalogStorageForTests();
    await ensureStarterCatalogSeeded();
  });

  afterEach(() => {
    (Platform as { OS: string }).OS = originalOs;
  });

  it('предсказывает затронутые полуфабрикаты и торты без дубликатов', async () => {
    const cremetteImpact = await getIngredientImpactPreview('ing_cremette_800');
    expect(cremetteImpact.subRecipesCount).toBe(1);
    expect(cremetteImpact.dessertsCount).toBe(4);

    // Масло 82.5%: через sub_sponge_choc + напрямую в других десертах
    const butterImpact = getWebIngredientCascadeImpact('ing_butter_825');
    expect(butterImpact.subRecipesCount).toBe(1);
    expect(butterImpact.dessertsCount).toBe(4);

    // EC-2: неиспользуемый ингредиент
    const unusedImpact = getWebIngredientCascadeImpact('ing_ribbon_25mm');
    expect(unusedImpact).toEqual({ subRecipesCount: 0, dessertsCount: 0 });
  });

  it('каскадно обновляет Web-каталог и сохраняет Order Price Protection Guard', async () => {
    const ordersBefore = getWebOrders().map((o) => ({
      id: o.id,
      agreedPriceRub: o.agreedPriceRub,
      costPriceSnapshotRub: o.costPriceSnapshotRub,
    }));

    const cremetteDessertBefore = getWebDesserts().find(
      (d) => d.id === 'seed_dessert_velvet_cloud',
    );
    expect(cremetteDessertBefore).toBeDefined();

    // Подорожание Cremette с 480 до 640 ₽ (+0.20 ₽/г)
    const result = await updateIngredientPackagePriceWithCascade('ing_cremette_800', 640);

    expect(result.ingredient.packagePriceRub).toBe(640);
    expect(result.summary).toBeDefined();
    expect(result.summary?.updatedSubRecipesCount).toBe(1);
    expect(result.summary?.updatedDessertsCount).toBe(4);
    expect(result.summary?.signedMaxDeltaRub).toBeGreaterThan(0);

    const creamSub = getWebSubRecipes().find((sr) => sr.id === 'seed_sub_cream_cheese');
    expect(creamSub?.computedCostRub).toBeGreaterThan(493.9);

    const cremetteDessertAfter = getWebDesserts().find((d) => d.id === 'seed_dessert_velvet_cloud');
    expect(cremetteDessertAfter?.previousCostPriceRub).toBe(
      cremetteDessertBefore?.calculatedCostPriceRub,
    );
    expect(cremetteDessertAfter?.calculatedCostPriceRub).toBeGreaterThan(
      cremetteDessertBefore?.calculatedCostPriceRub ?? 0,
    );

    // Order Price Protection Guard: orders не изменились
    const ordersAfter = getWebOrders();
    for (const prevOrder of ordersBefore) {
      const current = ordersAfter.find((o) => o.id === prevOrder.id);
      expect(current?.agreedPriceRub).toBe(prevOrder.agreedPriceRub);
      expect(current?.costPriceSnapshotRub).toBe(prevOrder.costPriceSnapshotRub);
    }

    const orderImpact = calculateWebOrderInflationImpact('seed_ord_1041');
    expect(orderImpact?.inflationDeltaRub).toBeGreaterThan(0);
    expect(orderImpact?.adjustedNetProfitRub).toBeLessThan(orderImpact?.originalNetProfitRub ?? 0);
  });

  it('EC-1: корректно фиксирует отрицательную дельту при удешевлении сырья', () => {
    const drop = updateWebIngredientPriceAndCascade('ing_butter_825', 180);

    expect(drop.summary.signedMaxDeltaRub).toBeLessThan(0);
    expect(drop.summary.maxDeltaRub).toBeGreaterThan(0);
    expect(drop.summary.updatedDessertsCount).toBe(4);
  });
});
