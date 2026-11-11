import type {
  Dessert,
  DessertComponent,
  Ingredient,
  Order,
  SubRecipe,
  SubRecipeItem,
} from './schema';
import { SEED_INGREDIENTS } from './seed-pantry';

const WEB_STORAGE_KEYS = {
  ingredients: 'bakecost_web_ingredients',
  subRecipes: 'bakecost_web_sub_recipes',
  subRecipeItems: 'bakecost_web_sub_recipe_items',
  desserts: 'bakecost_web_desserts',
  dessertComponents: 'bakecost_web_dessert_components',
  orders: 'bakecost_web_orders',
  starterCatalogSeeded: 'bakecost_web_starter_catalog_seeded_v1',
} as const;

let webIngredientsState: Ingredient[] | null = null;
let webSubRecipesState: SubRecipe[] | null = null;
let webSubRecipeItemsState: SubRecipeItem[] | null = null;
let webDessertsState: Dessert[] | null = null;
let webDessertComponentsState: DessertComponent[] | null = null;
let webOrdersState: Order[] | null = null;
let webStarterCatalogSeededFlag = false;

function getLocalStorage(): Storage | null {
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    return window.localStorage;
  }
  return null;
}

function readJsonArray<T>(key: string): T[] | null {
  const storage = getLocalStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch (err) {
    console.warn(`Не удалось прочитать ключ ${key} из localStorage:`, err);
    return null;
  }
}

function writeJsonArray<T>(key: string, data: T[]): void {
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn(`Не удалось сохранить ключ ${key} в localStorage:`, err);
  }
}

export function getWebIngredients(): Ingredient[] {
  if (!webIngredientsState) {
    const saved = readJsonArray<Ingredient>(WEB_STORAGE_KEYS.ingredients);
    if (saved && saved.length > 0) {
      webIngredientsState = saved;
    } else {
      webIngredientsState = SEED_INGREDIENTS.map((item) => ({
        id: item.id,
        userId: 'local_user',
        name: item.name,
        packageWeightOrQuantity: item.packageWeightOrQuantity,
        packagePriceRub: item.packagePriceRub,
        costPerUnit: Number((item.packagePriceRub / item.packageWeightOrQuantity).toFixed(4)),
        unitType: item.unitType,
        pieceWeightG: item.pieceWeightG ?? null,
        category: item.category,
        isCustom: false,
        isArchived: false,
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
        deletedAt: null,
      }));
      persistWebIngredients(webIngredientsState);
    }
  }
  return webIngredientsState;
}

export function persistWebIngredients(list: Ingredient[]): void {
  webIngredientsState = list;
  writeJsonArray(WEB_STORAGE_KEYS.ingredients, list);
}

export function getWebSubRecipes(): SubRecipe[] {
  if (!webSubRecipesState) {
    webSubRecipesState = readJsonArray<SubRecipe>(WEB_STORAGE_KEYS.subRecipes) ?? [];
  }
  return webSubRecipesState;
}

export function persistWebSubRecipes(list: SubRecipe[]): void {
  webSubRecipesState = list;
  writeJsonArray(WEB_STORAGE_KEYS.subRecipes, list);
}

export function getWebSubRecipeItems(): SubRecipeItem[] {
  if (!webSubRecipeItemsState) {
    webSubRecipeItemsState = readJsonArray<SubRecipeItem>(WEB_STORAGE_KEYS.subRecipeItems) ?? [];
  }
  return webSubRecipeItemsState;
}

export function persistWebSubRecipeItems(list: SubRecipeItem[]): void {
  webSubRecipeItemsState = list;
  writeJsonArray(WEB_STORAGE_KEYS.subRecipeItems, list);
}

export function getWebDesserts(): Dessert[] {
  if (!webDessertsState) {
    webDessertsState = readJsonArray<Dessert>(WEB_STORAGE_KEYS.desserts) ?? [];
  }
  return webDessertsState;
}

export function persistWebDesserts(list: Dessert[]): void {
  webDessertsState = list;
  writeJsonArray(WEB_STORAGE_KEYS.desserts, list);
}

export function getWebDessertComponents(): DessertComponent[] {
  if (!webDessertComponentsState) {
    webDessertComponentsState =
      readJsonArray<DessertComponent>(WEB_STORAGE_KEYS.dessertComponents) ?? [];
  }
  return webDessertComponentsState;
}

export function persistWebDessertComponents(list: DessertComponent[]): void {
  webDessertComponentsState = list;
  writeJsonArray(WEB_STORAGE_KEYS.dessertComponents, list);
}

export function getWebOrders(): Order[] {
  if (!webOrdersState) {
    webOrdersState = readJsonArray<Order>(WEB_STORAGE_KEYS.orders) ?? [];
  }
  return webOrdersState;
}

export function persistWebOrders(list: Order[]): void {
  webOrdersState = list;
  writeJsonArray(WEB_STORAGE_KEYS.orders, list);
}

export function isWebStarterCatalogSeeded(): boolean {
  if (webStarterCatalogSeededFlag) return true;
  const storage = getLocalStorage();
  if (storage?.getItem(WEB_STORAGE_KEYS.starterCatalogSeeded) === '1') {
    webStarterCatalogSeededFlag = true;
    return true;
  }
  return false;
}

export function markWebStarterCatalogSeeded(): void {
  webStarterCatalogSeededFlag = true;
  const storage = getLocalStorage();
  try {
    storage?.setItem(WEB_STORAGE_KEYS.starterCatalogSeeded, '1');
  } catch {
    // ignore storage quota errors in sandboxed/private browsers
  }
}

export function resetWebCatalogStorageForTests(): void {
  webIngredientsState = null;
  webSubRecipesState = null;
  webSubRecipeItemsState = null;
  webDessertsState = null;
  webDessertComponentsState = null;
  webOrdersState = null;
  webStarterCatalogSeededFlag = false;

  const storage = getLocalStorage();
  if (!storage) return;
  for (const key of Object.values(WEB_STORAGE_KEYS)) {
    storage.removeItem(key);
  }
}
