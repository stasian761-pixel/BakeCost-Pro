import { type AppDatabase, db } from '@/core/database/client';
import {
  type Dessert,
  type SubRecipe,
  dessertComponents,
  desserts,
  ingredients,
  subRecipes,
} from '@/core/database/schema';
import { ensureStarterCatalogSeeded } from '@/core/database/seed-catalog';
import {
  getWebDessertComponents,
  getWebDesserts,
  getWebIngredients,
  getWebSubRecipes,
} from '@/core/database/web-catalog-storage';
import { roundCurrency } from '@/core/services/pricing-math';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { Platform } from 'react-native';

export type DessertRecord = Dessert;

export interface CatalogSubRecipeItem extends SubRecipe {
  usedInDessertsCount: number;
}

export interface CatalogDessertFilterParams {
  category?: Dessert['category'] | 'all';
  searchQuery?: string;
}

export interface DessertComponentDetail {
  id: string;
  componentType: 'sub_recipe' | 'ingredient';
  title: string;
  quantityGOrUnits: number;
  unitLabel: string;
  computedCostRub: number;
  layerOrder: number;
}

export interface DessertDetailsView {
  dessert: DessertRecord;
  components: DessertComponentDetail[];
  rawIngredientsCostRub: number;
}

const UNIT_LABELS: Record<'g' | 'ml' | 'pcs' | 'm', string> = {
  g: 'г',
  ml: 'мл',
  pcs: 'шт',
  m: 'м',
};

function matchesSearch(text: string | null | undefined, query?: string): boolean {
  if (!query || query.trim().length === 0) return true;
  if (!text) return false;
  return text.toLowerCase().includes(query.trim().toLowerCase());
}

/**
 * Загружает список активных десертов из каталога (Native SQLite / Web localStorage).
 */
export async function getCatalogDesserts(
  params: CatalogDessertFilterParams = {},
  database: AppDatabase = db,
): Promise<DessertRecord[]> {
  await ensureStarterCatalogSeeded(database);

  const q = params.searchQuery?.trim();
  const cat = params.category;

  if (Platform.OS === 'web') {
    return getWebDesserts()
      .filter((d) => !d.isArchived && !d.deletedAt)
      .filter((d) => !cat || cat === 'all' || d.category === cat)
      .filter((d) => matchesSearch(d.name, q) || matchesSearch(d.flavorDescription, q))
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }

  try {
    const conditions = [eq(desserts.isArchived, false), isNull(desserts.deletedAt)];
    if (cat && cat !== 'all') {
      conditions.push(eq(desserts.category, cat));
    }

    const rows = database
      .select()
      .from(desserts)
      .where(and(...conditions))
      .all();

    return rows
      .filter((d) => matchesSearch(d.name, q) || matchesSearch(d.flavorDescription, q))
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  } catch {
    return [];
  }
}

/**
 * Загружает список активных полуфабрикатов с подсчетом использования в десертах.
 */
export async function getCatalogSubRecipes(
  searchQuery?: string,
  database: AppDatabase = db,
): Promise<CatalogSubRecipeItem[]> {
  await ensureStarterCatalogSeeded(database);
  const q = searchQuery?.trim();

  if (Platform.OS === 'web') {
    const activeDessertIds = new Set(
      getWebDesserts()
        .filter((d) => !d.isArchived && !d.deletedAt)
        .map((d) => d.id),
    );
    const usageMap = new Map<string, Set<string>>();

    for (const comp of getWebDessertComponents()) {
      if (
        comp.componentType === 'sub_recipe' &&
        comp.subRecipeId &&
        activeDessertIds.has(comp.dessertId)
      ) {
        const set = usageMap.get(comp.subRecipeId) ?? new Set<string>();
        set.add(comp.dessertId);
        usageMap.set(comp.subRecipeId, set);
      }
    }

    return getWebSubRecipes()
      .filter((sr) => !sr.isArchived && !sr.deletedAt)
      .filter((sr) => matchesSearch(sr.name, q))
      .map((sr) => ({
        ...sr,
        usedInDessertsCount: usageMap.get(sr.id)?.size ?? 0,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }

  try {
    const rows = database
      .select()
      .from(subRecipes)
      .where(and(eq(subRecipes.isArchived, false), isNull(subRecipes.deletedAt)))
      .all();

    const usageRows = database.all<{ subRecipeId: string; cnt: number }>(sql`
      SELECT dc.sub_recipe_id as subRecipeId, COUNT(DISTINCT dc.dessert_id) as cnt
      FROM dessert_components dc
      JOIN desserts d ON d.id = dc.dessert_id
      WHERE dc.component_type = 'sub_recipe'
        AND dc.sub_recipe_id IS NOT NULL
        AND d.is_archived = 0
        AND d.deleted_at IS NULL
      GROUP BY dc.sub_recipe_id
    `);

    const usageMap = new Map<string, number>(
      usageRows.map((row) => [row.subRecipeId, Number(row.cnt)]),
    );

    return rows
      .filter((sr) => matchesSearch(sr.name, q))
      .map((sr) => ({
        ...sr,
        usedInDessertsCount: usageMap.get(sr.id) ?? 0,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  } catch {
    return [];
  }
}

/**
 * Загружает детальную карточку десерта вместе со всеми слоями сборки (полуфабрикаты и прямое сырье).
 */
export async function getDessertDetailsById(
  dessertId: string,
  database: AppDatabase = db,
): Promise<DessertDetailsView | null> {
  await ensureStarterCatalogSeeded(database);

  if (Platform.OS === 'web') {
    const dessert = getWebDesserts().find((d) => d.id === dessertId && !d.deletedAt);
    if (!dessert) return null;

    const subMap = new Map(getWebSubRecipes().map((sr) => [sr.id, sr]));
    const ingMap = new Map(getWebIngredients().map((ing) => [ing.id, ing]));

    const components = getWebDessertComponents()
      .filter((comp) => comp.dessertId === dessertId)
      .sort((a, b) => a.layerOrder - b.layerOrder)
      .map<DessertComponentDetail>((comp) => {
        if (comp.componentType === 'sub_recipe' && comp.subRecipeId) {
          const sr = subMap.get(comp.subRecipeId);
          return {
            id: comp.id,
            componentType: 'sub_recipe',
            title: sr?.name ?? 'Полуфабрикат',
            quantityGOrUnits: comp.quantityGOrUnits,
            unitLabel: 'г',
            computedCostRub: comp.computedCostRub,
            layerOrder: comp.layerOrder,
          };
        }

        const ing = comp.ingredientId ? ingMap.get(comp.ingredientId) : undefined;
        return {
          id: comp.id,
          componentType: 'ingredient',
          title: ing?.name ?? 'Ингредиент',
          quantityGOrUnits: comp.quantityGOrUnits,
          unitLabel: ing ? UNIT_LABELS[ing.unitType] : 'г',
          computedCostRub: comp.computedCostRub,
          layerOrder: comp.layerOrder,
        };
      });

    const rawIngredientsCostRub = roundCurrency(
      components.reduce((acc, item) => acc + item.computedCostRub, 0),
    );

    return {
      dessert,
      components,
      rawIngredientsCostRub,
    };
  }

  try {
    const dessert = database
      .select()
      .from(desserts)
      .where(and(eq(desserts.id, dessertId), isNull(desserts.deletedAt)))
      .get();

    if (!dessert) return null;

    const rawComponents = database
      .select()
      .from(dessertComponents)
      .where(eq(dessertComponents.dessertId, dessertId))
      .orderBy(asc(dessertComponents.layerOrder))
      .all();

    const subRows = database
      .select({ id: subRecipes.id, name: subRecipes.name })
      .from(subRecipes)
      .all();
    const ingRows = database
      .select({ id: ingredients.id, name: ingredients.name, unitType: ingredients.unitType })
      .from(ingredients)
      .all();

    const subMap = new Map(subRows.map((sr) => [sr.id, sr]));
    const ingMap = new Map(ingRows.map((ing) => [ing.id, ing]));

    const components = rawComponents.map<DessertComponentDetail>((comp) => {
      if (comp.componentType === 'sub_recipe' && comp.subRecipeId) {
        const sr = subMap.get(comp.subRecipeId);
        return {
          id: comp.id,
          componentType: 'sub_recipe',
          title: sr?.name ?? 'Полуфабрикат',
          quantityGOrUnits: comp.quantityGOrUnits,
          unitLabel: 'г',
          computedCostRub: comp.computedCostRub,
          layerOrder: comp.layerOrder,
        };
      }

      const ing = comp.ingredientId ? ingMap.get(comp.ingredientId) : undefined;
      return {
        id: comp.id,
        componentType: 'ingredient',
        title: ing?.name ?? 'Ингредиент',
        quantityGOrUnits: comp.quantityGOrUnits,
        unitLabel: ing ? UNIT_LABELS[ing.unitType] : 'г',
        computedCostRub: comp.computedCostRub,
        layerOrder: comp.layerOrder,
      };
    });

    const rawIngredientsCostRub = roundCurrency(
      components.reduce((acc, item) => acc + item.computedCostRub, 0),
    );

    return {
      dessert,
      components,
      rawIngredientsCostRub,
    };
  } catch {
    return null;
  }
}
