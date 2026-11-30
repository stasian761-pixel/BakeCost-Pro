import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  Dessert,
  DessertComponent,
  Ingredient,
  Order,
  SubRecipe,
  SubRecipeItem,
} from '../schema';
import { SEED_INGREDIENTS } from '../seed-pantry';
import {
  getWebDessertComponents,
  getWebDesserts,
  getWebIngredients,
  getWebOrders,
  getWebSubRecipeItems,
  getWebSubRecipes,
  isWebStarterCatalogSeeded,
  markWebStarterCatalogSeeded,
  persistWebDessertComponents,
  persistWebDesserts,
  persistWebIngredients,
  persistWebOrders,
  persistWebSubRecipeItems,
  persistWebSubRecipes,
  resetWebCatalogStorageForTests,
} from '../web-catalog-storage';

function createMemoryLocalStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('web-catalog-storage (localStorage adapter)', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    resetWebCatalogStorageForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetWebCatalogStorageForTests();
  });

  it('возвращает 30 стартовых ингредиентов при отсутствии window/localStorage', () => {
    const ingredients = getWebIngredients();

    expect(ingredients).toHaveLength(SEED_INGREDIENTS.length);
    const cremette = ingredients.find((item) => item.id === 'ing_cremette_800');
    expect(cremette?.costPerUnit).toBeCloseTo(
      Number(
        (cremette ? cremette.packagePriceRub / cremette.packageWeightOrQuantity : 0).toFixed(4),
      ),
      4,
    );
    expect(isWebStarterCatalogSeeded()).toBe(false);
  });

  it('сохраняет и восстанавливает ингредиенты из localStorage, а при битом JSON откатывается к сиду', () => {
    const storage = createMemoryLocalStorage();
    vi.stubGlobal('window', { localStorage: storage });

    const initial = getWebIngredients();
    expect(initial).toHaveLength(30);
    expect(storage.getItem('bakecost_web_ingredients')).not.toBeNull();

    // Подменяем сохраненный список пользовательской ценой
    const customList: Ingredient[] = [
      {
        ...initial[0],
        packagePriceRub: 999,
      },
    ];
    persistWebIngredients(customList);
    expect(JSON.parse(storage.getItem('bakecost_web_ingredients') ?? '[]')).toHaveLength(1);

    // Эмулируем перезагрузку страницы при непустом localStorage
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    resetWebCatalogStorageForTests();
    storage.setItem('bakecost_web_ingredients', JSON.stringify(customList));
    expect(getWebIngredients()).toHaveLength(1);
    expect(getWebIngredients()[0].packagePriceRub).toBe(999);

    // Битый JSON должен безопасно откатываться к SEED_INGREDIENTS
    resetWebCatalogStorageForTests();
    storage.setItem('bakecost_web_ingredients', '{invalid-json');
    expect(getWebIngredients()).toHaveLength(30);

    // Не-массив в localStorage тоже должен откатываться к SEED_INGREDIENTS
    resetWebCatalogStorageForTests();
    storage.setItem('bakecost_web_ingredients', JSON.stringify({ notAnArray: true }));
    expect(getWebIngredients()).toHaveLength(30);
  });

  it('сохраняет и читает полуфабрикаты, десерты, компоненты и заказы в localStorage', () => {
    const storage = createMemoryLocalStorage();
    vi.stubGlobal('window', { localStorage: storage });

    const subRecipe: SubRecipe = {
      id: 'sub_test',
      userId: 'local_user',
      name: 'Бисквит тест',
      category: 'sponge',
      bakeLossPct: 10,
      trimLossPct: 12,
      outputNetWeightG: 500,
      computedCostRub: 200,
      costPer100gRub: 40,
      isArchived: false,
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
      deletedAt: null,
    };
    const subRecipeItem: SubRecipeItem = {
      id: 'sri_test',
      userId: 'local_user',
      subRecipeId: 'sub_test',
      ingredientId: 'ing_butter_825',
      itemOrder: 1,
      grossWeightG: 100,
      computedCostRub: 100,
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
    };
    const dessert: Dessert = {
      id: 'des_test',
      userId: 'local_user',
      name: 'Торт тест',
      category: 'cake',
      shapeType: 'round',
      baseDiameterCm: 18,
      baseWidthCm: null,
      baseLengthCm: null,
      baseWeightKg: 2.0,
      weightBufferG: 150,
      packagingPresetCode: 'standard_cake_d24',
      packagingCostRub: 280,
      customDecorCostRub: 0,
      laborHours: 3.5,
      laborCostRub: 1400,
      overheadCostRub: 150,
      targetMarginPercent: 50,
      taxRatePercent: 4,
      previousCostPriceRub: null,
      calculatedCostPriceRub: 1205,
      recommendedSellingPriceRub: 2700,
      sellingPricePerKgRub: 1350,
      netProfitRub: 1350,
      pocketIncomeRub: 2750,
      photoUri: null,
      flavorDescription: null,
      isArchived: false,
      lastRepricedAt: null,
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
      deletedAt: null,
    };
    const component: DessertComponent = {
      id: 'dc_test',
      userId: 'local_user',
      dessertId: 'des_test',
      componentType: 'sub_recipe',
      subRecipeId: 'sub_test',
      ingredientId: null,
      layerOrder: 1,
      quantityGOrUnits: 500,
      computedCostRub: 200,
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
    };
    const order: Order = {
      id: 'ord_test',
      userId: 'local_user',
      orderNumber: 'ORD-TEST-01',
      clientName: 'Ольга',
      clientPhone: '+79990001122',
      dessertId: 'des_test',
      dessertTitleSnapshot: 'Торт тест',
      cakeWeightKg: 1.5,
      actualWeightKg: null,
      dueDate: '2026-11-15T12:00:00.000Z',
      agreedPriceRub: 2500,
      costPriceSnapshotRub: 1205,
      depositRequiredRub: 1250,
      depositPaidRub: 1250,
      isDepositPaid: true,
      depositPaidAt: '2026-11-10T10:00:00.000Z',
      finalPaymentRub: 0,
      isFullyPaid: false,
      settledAt: null,
      status: 'confirmed',
      cancellationReason: null,
      decorNotes: null,
      createdAt: '2026-11-10T10:00:00.000Z',
      updatedAt: '2026-11-10T10:00:00.000Z',
      deletedAt: null,
    };

    persistWebSubRecipes([subRecipe]);
    persistWebSubRecipeItems([subRecipeItem]);
    persistWebDesserts([dessert]);
    persistWebDessertComponents([component]);
    persistWebOrders([order]);
    markWebStarterCatalogSeeded();

    expect(getWebSubRecipes()).toHaveLength(1);
    expect(getWebSubRecipeItems()).toHaveLength(1);
    expect(getWebDesserts()).toHaveLength(1);
    expect(getWebDessertComponents()).toHaveLength(1);
    expect(getWebOrders()).toHaveLength(1);
    expect(isWebStarterCatalogSeeded()).toBe(true);

    // Проверяем чтение с нуля из localStorage
    const snapshot = new Map<string, string>();
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k) {
        const val = storage.getItem(k);
        if (val !== null) snapshot.set(k, val);
      }
    }

    resetWebCatalogStorageForTests();
    for (const [k, v] of snapshot.entries()) {
      storage.setItem(k, v);
    }

    expect(isWebStarterCatalogSeeded()).toBe(true);
    expect(getWebSubRecipes()[0].id).toBe('sub_test');
    expect(getWebSubRecipeItems()[0].id).toBe('sri_test');
    expect(getWebDesserts()[0].id).toBe('des_test');
    expect(getWebDessertComponents()[0].id).toBe('dc_test');
    expect(getWebOrders()[0].id).toBe('ord_test');
  });

  it('не падает при ошибке QuotaExceededError в localStorage.setItem', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const brokenStorage: Storage = {
      ...createMemoryLocalStorage(),
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    vi.stubGlobal('window', { localStorage: brokenStorage });

    expect(() => persistWebDesserts([])).not.toThrow();
    expect(() => markWebStarterCatalogSeeded()).not.toThrow();
    expect(warnSpy).toHaveBeenCalled();
  });
});
