import { type AppDatabase, db } from '@/core/database/client';
import {
  type Dessert,
  type DessertComponent,
  type SubRecipe,
  dessertComponents,
  desserts,
  ingredients,
  subRecipeItems,
  subRecipes,
} from '@/core/database/schema';
import { ensureStarterCatalogSeeded } from '@/core/database/seed-catalog';
import {
  getWebDessertComponents,
  getWebDesserts,
  getWebIngredients,
  getWebSubRecipeItems,
  getWebSubRecipes,
  persistWebDessertComponents,
  persistWebDesserts,
  persistWebSubRecipeItems,
  persistWebSubRecipes,
} from '@/core/database/web-catalog-storage';
import {
  type CulinaryLossConfig,
  type SubRecipeCategory,
  computeCulinaryLosses,
  inferRawBatchWeightFromNetOutput,
} from '@/core/services/culinary-loss-engine';
import {
  deleteDessertBakingLosses,
  loadDessertBakingLosses,
  saveDessertBakingLosses,
} from '@/core/services/dessert-losses-storage';
import { normalizePackagingPresetId } from '@/core/services/packaging-bundles';
import { computeDessertFinancials, roundCurrency } from '@/core/services/pricing-math';
import { bumpVoiceCacheEpoch } from '@/core/services/voice-cache-bus';
import { generateUUID } from '@/utils/uuid';
import dayjs from 'dayjs';
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { Platform } from 'react-native';

export type DessertRecord = Dessert;
export type CatalogDessertItem = DessertRecord;

export interface SubRecipeItemView {
  id: string;
  subRecipeId: string;
  ingredientId: string;
  name: string;
  unitType: 'g' | 'ml' | 'pcs' | 'm';
  costPerUnit: number;
  grossWeightG: number;
  computedCostRub: number;
  itemOrder: number;
}

export interface CatalogSubRecipeItem extends SubRecipe {
  usedInDessertsCount: number;
  items?: SubRecipeItemView[];
}

export interface CreateSubRecipeItemInput {
  ingredientId: string;
  grossWeightG: number;
}

export interface CatalogDessertFilterParams {
  category?: Dessert['category'] | 'all';
  searchQuery?: string;
}

export interface DessertComponentDetail {
  id: string;
  componentType: 'sub_recipe' | 'ingredient';
  subRecipeId?: string | null;
  ingredientId?: string | null;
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
  primarySubRecipe?: SubRecipe | null;
  linkedSubRecipes?: readonly SubRecipe[];
  dessertBakingLosses?: CulinaryLossConfig | null;
}

function collectLinkedSubRecipes(
  components: readonly DessertComponentDetail[],
  subMap: ReadonlyMap<string, SubRecipe>,
): SubRecipe[] {
  const seen = new Set<string>();
  const linkedSubs: SubRecipe[] = [];
  for (const comp of components) {
    if (comp.componentType === 'sub_recipe' && comp.subRecipeId && !seen.has(comp.subRecipeId)) {
      const sr = subMap.get(comp.subRecipeId);
      if (sr) {
        seen.add(sr.id);
        linkedSubs.push(sr);
      }
    }
  }
  return linkedSubs;
}

function pickPrimarySubRecipe(
  components: readonly DessertComponentDetail[],
  subMap: ReadonlyMap<string, SubRecipe>,
): SubRecipe | null {
  const linkedSubs = collectLinkedSubRecipes(components, subMap);
  return linkedSubs.find((sr) => sr.category === 'sponge') ?? linkedSubs[0] ?? null;
}

function resolveDessertRawIngredientsCost(
  dessert: DessertRecord,
  components: readonly DessertComponentDetail[],
): number {
  if (components.length > 0) {
    return roundCurrency(components.reduce((acc, item) => acc + item.computedCostRub, 0));
  }
  return roundCurrency(
    Math.max(
      0,
      dessert.calculatedCostPriceRub -
        dessert.packagingCostRub -
        dessert.customDecorCostRub -
        dessert.laborCostRub -
        dessert.overheadCostRub,
    ),
  );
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

    const allWebItems = getWebSubRecipeItems();
    const allWebIngredients = new Map(getWebIngredients().map((i) => [i.id, i]));
    const itemsBySubRecipe = new Map<string, SubRecipeItemView[]>();

    for (const it of allWebItems) {
      const ing = allWebIngredients.get(it.ingredientId);
      const list = itemsBySubRecipe.get(it.subRecipeId) ?? [];
      list.push({
        id: it.id,
        subRecipeId: it.subRecipeId,
        ingredientId: it.ingredientId,
        name: ing?.name ?? 'Сырье',
        unitType: (ing?.unitType as 'g' | 'ml' | 'pcs' | 'm') ?? 'g',
        costPerUnit: ing?.costPerUnit ?? 0,
        grossWeightG: it.grossWeightG,
        computedCostRub: it.computedCostRub,
        itemOrder: it.itemOrder,
      });
      itemsBySubRecipe.set(it.subRecipeId, list);
    }

    return getWebSubRecipes()
      .filter((sr) => !sr.isArchived && !sr.deletedAt)
      .filter((sr) => matchesSearch(sr.name, q))
      .map((sr) => ({
        ...sr,
        usedInDessertsCount: usageMap.get(sr.id)?.size ?? 0,
        items: (itemsBySubRecipe.get(sr.id) ?? []).sort((a, b) => a.itemOrder - b.itemOrder),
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

    const itemRows = database.all<{
      id: string;
      subRecipeId: string;
      ingredientId: string;
      name: string;
      unitType: 'g' | 'ml' | 'pcs' | 'm';
      costPerUnit: number;
      grossWeightG: number;
      computedCostRub: number;
      itemOrder: number;
    }>(sql`
      SELECT 
        sri.id as id,
        sri.sub_recipe_id as subRecipeId,
        sri.ingredient_id as ingredientId,
        i.name as name,
        i.unit_type as unitType,
        i.cost_per_unit as costPerUnit,
        sri.gross_weight_g as grossWeightG,
        sri.computed_cost_rub as computedCostRub,
        sri.item_order as itemOrder
      FROM sub_recipe_items sri
      JOIN ingredients i ON i.id = sri.ingredient_id
      ORDER BY sri.item_order ASC
    `);

    const itemsBySubRecipe = new Map<string, SubRecipeItemView[]>();
    for (const r of itemRows) {
      const list = itemsBySubRecipe.get(r.subRecipeId) ?? [];
      list.push({
        id: r.id,
        subRecipeId: r.subRecipeId,
        ingredientId: r.ingredientId,
        name: r.name,
        unitType: r.unitType,
        costPerUnit: r.costPerUnit,
        grossWeightG: r.grossWeightG,
        computedCostRub: r.computedCostRub,
        itemOrder: r.itemOrder,
      });
      itemsBySubRecipe.set(r.subRecipeId, list);
    }

    return rows
      .filter((sr) => matchesSearch(sr.name, q))
      .map((sr) => ({
        ...sr,
        usedInDessertsCount: usageMap.get(sr.id) ?? 0,
        items: itemsBySubRecipe.get(sr.id) ?? [],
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
            subRecipeId: comp.subRecipeId,
            ingredientId: null,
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
          subRecipeId: null,
          ingredientId: comp.ingredientId,
          title: ing?.name ?? 'Ингредиент',
          quantityGOrUnits: comp.quantityGOrUnits,
          unitLabel: ing ? UNIT_LABELS[ing.unitType] : 'г',
          computedCostRub: comp.computedCostRub,
          layerOrder: comp.layerOrder,
        };
      });

    const rawIngredientsCostRub = resolveDessertRawIngredientsCost(dessert, components);

    return {
      dessert,
      components,
      rawIngredientsCostRub,
      primarySubRecipe: pickPrimarySubRecipe(components, subMap),
      linkedSubRecipes: collectLinkedSubRecipes(components, subMap),
      dessertBakingLosses: loadDessertBakingLosses(dessertId, database),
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

    const subRows = database.select().from(subRecipes).all();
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
          subRecipeId: comp.subRecipeId,
          ingredientId: null,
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
        subRecipeId: null,
        ingredientId: comp.ingredientId,
        title: ing?.name ?? 'Ингредиент',
        quantityGOrUnits: comp.quantityGOrUnits,
        unitLabel: ing ? UNIT_LABELS[ing.unitType] : 'г',
        computedCostRub: comp.computedCostRub,
        layerOrder: comp.layerOrder,
      };
    });

    const rawIngredientsCostRub = resolveDessertRawIngredientsCost(dessert, components);

    return {
      dessert,
      components,
      rawIngredientsCostRub,
      primarySubRecipe: pickPrimarySubRecipe(components, subMap),
      linkedSubRecipes: collectLinkedSubRecipes(components, subMap),
      dessertBakingLosses: loadDessertBakingLosses(dessertId, database),
    };
  } catch {
    return null;
  }
}

export interface UpdateSubRecipeLossesInput {
  subRecipeId: string;
  bakeLossPct: number;
  trimLossPct: number;
  category?: SubRecipeCategory;
  rawBatchWeightGrams?: number;
  rawBatchCostRub?: number;
  name?: string;
  items?: CreateSubRecipeItemInput[];
}

export interface UpdateSubRecipeLossesResult {
  subRecipe: SubRecipe;
  updatedDessertsCount: number;
}

export interface DessertScalingBundle {
  dessert: DessertRecord;
  rawIngredientsCostRub: number;
  recipeItems: { id: string; name: string; quantity: number; unit: string }[];
}

/**
 * Извлекает детали десерта и развёрнутый список ингредиентов (включая состав полуфабрикатов)
 * для точного пересчёта формы в Pan Scaler (VF-008).
 */
export async function getDessertScalingBundle(
  dessertId: string,
  database: AppDatabase = db,
): Promise<DessertScalingBundle | null> {
  const details = await getDessertDetailsById(dessertId, database);
  if (!details) return null;

  const aggregated = new Map<
    string,
    { id: string; name: string; quantity: number; unit: string }
  >();

  const addItem = (id: string, name: string, quantity: number, unit: string) => {
    if (quantity <= 0) return;
    const key = `${id}__${unit}`;
    const existing = aggregated.get(key);
    if (existing) {
      existing.quantity = Number((existing.quantity + quantity).toFixed(2));
    } else {
      aggregated.set(key, {
        id,
        name,
        quantity: Number(quantity.toFixed(2)),
        unit,
      });
    }
  };

  if (Platform.OS === 'web') {
    const subMap = new Map(getWebSubRecipes().map((sr) => [sr.id, sr]));
    const ingMap = new Map(getWebIngredients().map((ing) => [ing.id, ing]));
    const allSubItems = getWebSubRecipeItems();

    for (const comp of details.components) {
      if (comp.componentType === 'ingredient' && comp.ingredientId) {
        const ing = ingMap.get(comp.ingredientId);
        addItem(
          comp.ingredientId,
          ing?.name ?? comp.title,
          comp.quantityGOrUnits,
          ing ? UNIT_LABELS[ing.unitType] : comp.unitLabel,
        );
      } else if (comp.componentType === 'sub_recipe' && comp.subRecipeId) {
        const sub = subMap.get(comp.subRecipeId);
        const share =
          sub && sub.outputNetWeightG > 0 ? comp.quantityGOrUnits / sub.outputNetWeightG : 1;
        const items = allSubItems.filter((item) => item.subRecipeId === comp.subRecipeId);
        for (const item of items) {
          const ing = ingMap.get(item.ingredientId);
          addItem(
            item.ingredientId,
            ing?.name ?? 'Ингредиент',
            item.grossWeightG * share,
            ing ? UNIT_LABELS[ing.unitType] : 'г',
          );
        }
      }
    }
  } else {
    try {
      const subRows = database.select().from(subRecipes).all();
      const ingRows = database
        .select({ id: ingredients.id, name: ingredients.name, unitType: ingredients.unitType })
        .from(ingredients)
        .all();
      const allSubItems = database.select().from(subRecipeItems).all();

      const subMap = new Map(subRows.map((sr) => [sr.id, sr]));
      const ingMap = new Map(ingRows.map((ing) => [ing.id, ing]));

      for (const comp of details.components) {
        if (comp.componentType === 'ingredient' && comp.ingredientId) {
          const ing = ingMap.get(comp.ingredientId);
          addItem(
            comp.ingredientId,
            ing?.name ?? comp.title,
            comp.quantityGOrUnits,
            ing ? UNIT_LABELS[ing.unitType] : comp.unitLabel,
          );
        } else if (comp.componentType === 'sub_recipe' && comp.subRecipeId) {
          const sub = subMap.get(comp.subRecipeId);
          const share =
            sub && sub.outputNetWeightG > 0 ? comp.quantityGOrUnits / sub.outputNetWeightG : 1;
          const items = allSubItems.filter((item) => item.subRecipeId === comp.subRecipeId);
          for (const item of items) {
            const ing = ingMap.get(item.ingredientId);
            addItem(
              item.ingredientId,
              ing?.name ?? 'Ингредиент',
              item.grossWeightG * share,
              ing ? UNIT_LABELS[ing.unitType] : 'г',
            );
          }
        }
      }
    } catch {
      // Fallback на пустой список ингредиентов
    }
  }

  return {
    dessert: details.dessert,
    rawIngredientsCostRub: details.rawIngredientsCostRub,
    recipeItems: Array.from(aggregated.values()),
  };
}

/**
 * Загружает один полуфабрикат по идентификатору (Native SQLite / Web localStorage).
 */
export async function getSubRecipeById(
  subRecipeId: string,
  database: AppDatabase = db,
): Promise<SubRecipe | null> {
  await ensureStarterCatalogSeeded(database);

  if (Platform.OS === 'web') {
    return getWebSubRecipes().find((sr) => sr.id === subRecipeId && !sr.deletedAt) ?? null;
  }

  try {
    const row = database
      .select()
      .from(subRecipes)
      .where(and(eq(subRecipes.id, subRecipeId), isNull(subRecipes.deletedAt)))
      .get();
    return row ?? null;
  } catch {
    return null;
  }
}

/**
 * Загружает заготовку со всеми входящими ингредиентами из sub_recipe_items.
 */
export async function getSubRecipeWithItems(
  subRecipeId: string,
  database: AppDatabase = db,
): Promise<CatalogSubRecipeItem | null> {
  const list = await getCatalogSubRecipes(undefined, database);
  return list.find((sr) => sr.id === subRecipeId) ?? null;
}

export interface CreateSubRecipeInput {
  name: string;
  category: SubRecipeCategory;
  rawBatchWeightGrams?: number;
  rawBatchCostRub?: number;
  bakeLossPct: number;
  trimLossPct: number;
  items?: CreateSubRecipeItemInput[];
}

/**
 * Создает новую заготовку (полуфабрикат) с расчетом чистого выхода и удельной стоимости за 100 г (VF-004).
 * Поддерживает создание как из списка сырья Кладовой (items), так и прямой ввод веса/стоимости.
 */
export async function createSubRecipe(
  input: CreateSubRecipeInput,
  database: AppDatabase = db,
): Promise<SubRecipe> {
  await ensureStarterCatalogSeeded(database);

  const safeName = input.name.trim();
  if (!safeName) {
    throw new Error('Укажите название заготовки');
  }

  const bakeClamped = Number(Math.min(30, Math.max(0, input.bakeLossPct)).toFixed(1));
  const trimClamped = Number(Math.min(30, Math.max(0, input.trimLossPct)).toFixed(1));

  let computedCostRub = 0;
  let rawBatchWeightG = 0;
  let computedItems: Array<{
    ingredientId: string;
    grossWeightG: number;
    computedCostRub: number;
    itemOrder: number;
  }> = [];

  if (input.items && input.items.length > 0) {
    if (Platform.OS === 'web') {
      const webIngredients = new Map(getWebIngredients().map((i) => [i.id, i]));
      computedItems = input.items.map((it, idx) => {
        const ing = webIngredients.get(it.ingredientId);
        if (!ing) {
          throw new Error(`Ингредиент с ID "${it.ingredientId}" не найден в Кладовой.`);
        }
        const grossWeightG = Math.max(0.1, Number(it.grossWeightG) || 0);
        const itemCost = roundCurrency(grossWeightG * ing.costPerUnit);
        rawBatchWeightG += grossWeightG;
        computedCostRub = roundCurrency(computedCostRub + itemCost);
        return {
          ingredientId: it.ingredientId,
          grossWeightG,
          computedCostRub: itemCost,
          itemOrder: idx + 1,
        };
      });
    } else {
      const ingIds = input.items.map((it) => it.ingredientId);
      const ingRows = database
        .select()
        .from(ingredients)
        .where(inArray(ingredients.id, ingIds))
        .all();
      const ingMap = new Map(ingRows.map((i) => [i.id, i]));

      computedItems = input.items.map((it, idx) => {
        const ing = ingMap.get(it.ingredientId);
        if (!ing) {
          throw new Error(`Ингредиент с ID "${it.ingredientId}" не найден в Кладовой.`);
        }
        const grossWeightG = Math.max(0.1, Number(it.grossWeightG) || 0);
        const itemCost = roundCurrency(grossWeightG * ing.costPerUnit);
        rawBatchWeightG += grossWeightG;
        computedCostRub = roundCurrency(computedCostRub + itemCost);
        return {
          ingredientId: it.ingredientId,
          grossWeightG,
          computedCostRub: itemCost,
          itemOrder: idx + 1,
        };
      });
    }
  } else {
    if (!Number.isFinite(input.rawBatchWeightGrams) || (input.rawBatchWeightGrams ?? 0) <= 0) {
      throw new Error('Вес замеса заготовки должен быть больше 0 г');
    }
    if (!Number.isFinite(input.rawBatchCostRub) || (input.rawBatchCostRub ?? 0) < 0) {
      throw new Error('Стоимость сырья не может быть отрицательной');
    }
    rawBatchWeightG = Math.max(1, Math.round(input.rawBatchWeightGrams ?? 0));
    computedCostRub = roundCurrency(input.rawBatchCostRub ?? 0);
  }

  const safeCost = roundCurrency(computedCostRub);
  const safeRawWeight = Math.max(1, Math.round(rawBatchWeightG));

  const lossResult = computeCulinaryLosses(safeCost, safeRawWeight, {
    bakeLossPct: bakeClamped,
    trimLossPct: trimClamped,
  });

  const nowIso = dayjs().toISOString();
  const newSubId = `sub_${generateUUID()}`;
  const newSubRecipe: SubRecipe = {
    id: newSubId,
    userId: 'local_user',
    name: safeName,
    category: input.category,
    bakeLossPct: bakeClamped,
    trimLossPct: trimClamped,
    outputNetWeightG: Math.max(1, lossResult.netOutputWeightGrams),
    computedCostRub: safeCost,
    costPer100gRub: lossResult.costPer100gRub,
    isArchived: false,
    createdAt: nowIso,
    updatedAt: nowIso,
    deletedAt: null,
  };

  if (Platform.OS === 'web') {
    const existing = getWebSubRecipes();
    persistWebSubRecipes([...existing, newSubRecipe]);
    if (computedItems.length > 0) {
      const existingItems = getWebSubRecipeItems();
      const newItems = computedItems.map((ci) => ({
        id: `sri_${generateUUID()}`,
        userId: 'local_user',
        subRecipeId: newSubId,
        ingredientId: ci.ingredientId,
        itemOrder: ci.itemOrder,
        grossWeightG: ci.grossWeightG,
        computedCostRub: ci.computedCostRub,
        createdAt: nowIso,
        updatedAt: nowIso,
      }));
      persistWebSubRecipeItems([...existingItems, ...newItems]);
    }
    return newSubRecipe;
  }

  database.transaction((tx) => {
    tx.insert(subRecipes).values(newSubRecipe).run();
    if (computedItems.length > 0) {
      tx.insert(subRecipeItems)
        .values(
          computedItems.map((ci) => ({
            id: `sri_${generateUUID()}`,
            userId: 'local_user',
            subRecipeId: newSubId,
            ingredientId: ci.ingredientId,
            itemOrder: ci.itemOrder,
            grossWeightG: ci.grossWeightG,
            computedCostRub: ci.computedCostRub,
            createdAt: nowIso,
            updatedAt: nowIso,
          })),
        )
        .run();
    }
  });

  bumpVoiceCacheEpoch(database);
  return newSubRecipe;
}

/**
 * Сохраняет пресеты/проценты кулинарных потерь (упёк, срезка, категория) полуфабриката в SQLite/Web
 * и каскадно пересчитывает зависимые слои десертов, сохраняя неприкосновенность заказов.
 */
export async function updateSubRecipeLossesAndCascade(
  input: UpdateSubRecipeLossesInput,
  database: AppDatabase = db,
): Promise<UpdateSubRecipeLossesResult> {
  if (Platform.OS === 'web' && getWebSubRecipes().length === 0) {
    await ensureStarterCatalogSeeded(database);
  }

  const bakeClamped = Number(Math.min(30, Math.max(0, input.bakeLossPct)).toFixed(1));
  const trimClamped = Number(Math.min(30, Math.max(0, input.trimLossPct)).toFixed(1));
  const nowIso = dayjs().toISOString();

  if (Platform.OS === 'web') {
    const subList = getWebSubRecipes();
    const targetIdx = subList.findIndex((sr) => sr.id === input.subRecipeId && !sr.deletedAt);
    if (targetIdx === -1) {
      throw new Error(`Полуфабрикат с ID "${input.subRecipeId}" не найден.`);
    }

    const current = subList[targetIdx];
    const nextName = input.name?.trim() ? input.name.trim() : current.name;
    const nextCategory = input.category ?? current.category;
    let computedItems: Array<{
      ingredientId: string;
      grossWeightG: number;
      computedCostRub: number;
      itemOrder: number;
    }> = [];

    let calculatedBatchCostRub = input.rawBatchCostRub;
    let calculatedRawWeightG = input.rawBatchWeightGrams;

    if (input.items && input.items.length > 0) {
      const webIngredients = new Map(getWebIngredients().map((i) => [i.id, i]));
      let totalWeight = 0;
      let totalCost = 0;
      computedItems = input.items.map((it, idx) => {
        const ing = webIngredients.get(it.ingredientId);
        if (!ing) throw new Error(`Ингредиент с ID "${it.ingredientId}" не найден в Кладовой.`);
        const grossWeightG = Math.max(0.1, Number(it.grossWeightG) || 0);
        const itemCost = roundCurrency(grossWeightG * ing.costPerUnit);
        totalWeight += grossWeightG;
        totalCost = roundCurrency(totalCost + itemCost);
        return {
          ingredientId: it.ingredientId,
          grossWeightG,
          computedCostRub: itemCost,
          itemOrder: idx + 1,
        };
      });
      calculatedBatchCostRub = totalCost;
      calculatedRawWeightG = Math.max(1, Math.round(totalWeight));
    }

    const nextBatchCostRub =
      calculatedBatchCostRub !== undefined &&
      Number.isFinite(calculatedBatchCostRub) &&
      calculatedBatchCostRub >= 0
        ? roundCurrency(calculatedBatchCostRub)
        : current.computedCostRub;
    const rawBatchWeightG =
      calculatedRawWeightG && calculatedRawWeightG > 0
        ? calculatedRawWeightG
        : inferRawBatchWeightFromNetOutput(
            current.outputNetWeightG,
            current.bakeLossPct,
            current.trimLossPct,
          );

    const lossResult = computeCulinaryLosses(nextBatchCostRub, rawBatchWeightG, {
      bakeLossPct: bakeClamped,
      trimLossPct: trimClamped,
    });

    const updatedSubRecipe: SubRecipe = {
      ...current,
      name: nextName,
      category: nextCategory,
      bakeLossPct: bakeClamped,
      trimLossPct: trimClamped,
      computedCostRub: nextBatchCostRub,
      outputNetWeightG: Math.max(1, lossResult.netOutputWeightGrams),
      costPer100gRub: lossResult.costPer100gRub,
      updatedAt: nowIso,
    };

    const nextSubRecipes = [...subList];
    nextSubRecipes[targetIdx] = updatedSubRecipe;
    persistWebSubRecipes(nextSubRecipes);

    if (input.items !== undefined) {
      const otherItems = getWebSubRecipeItems().filter(
        (it) => it.subRecipeId !== input.subRecipeId,
      );
      const newItems = computedItems.map((ci) => ({
        id: `sri_${generateUUID()}`,
        userId: 'local_user',
        subRecipeId: input.subRecipeId,
        ingredientId: ci.ingredientId,
        itemOrder: ci.itemOrder,
        grossWeightG: ci.grossWeightG,
        computedCostRub: ci.computedCostRub,
        createdAt: nowIso,
        updatedAt: nowIso,
      }));
      persistWebSubRecipeItems([...otherItems, ...newItems]);
    }

    const components = getWebDessertComponents();
    const affectedDessertIds = new Set<string>();
    const nextComponents = components.map((comp) => {
      if (comp.componentType === 'sub_recipe' && comp.subRecipeId === updatedSubRecipe.id) {
        affectedDessertIds.add(comp.dessertId);
        return {
          ...comp,
          computedCostRub: roundCurrency(
            (updatedSubRecipe.costPer100gRub / 100) * comp.quantityGOrUnits,
          ),
          updatedAt: nowIso,
        };
      }
      return comp;
    });

    let updatedDessertsCount = 0;
    if (affectedDessertIds.size > 0) {
      persistWebDessertComponents(nextComponents);

      const nextDesserts = getWebDesserts().map((dessert) => {
        if (!affectedDessertIds.has(dessert.id) || dessert.isArchived || dessert.deletedAt) {
          return dessert;
        }
        updatedDessertsCount += 1;
        const rawIngredientsCostRub = roundCurrency(
          nextComponents
            .filter((comp) => comp.dessertId === dessert.id)
            .reduce((acc, comp) => acc + comp.computedCostRub, 0),
        );
        const financials = computeDessertFinancials({
          rawIngredientsCostRub,
          packagingCostRub: dessert.packagingCostRub,
          customDecorCostRub: dessert.customDecorCostRub,
          laborCostRub: dessert.laborCostRub,
          overheadCostRub: dessert.overheadCostRub,
          targetMarginPercent: dessert.targetMarginPercent,
          taxRatePercent: dessert.taxRatePercent,
          baseWeightKg: dessert.baseWeightKg,
        });

        return {
          ...dessert,
          previousCostPriceRub: dessert.calculatedCostPriceRub,
          calculatedCostPriceRub: financials.calculatedCostPriceRub,
          recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
          sellingPricePerKgRub: financials.sellingPricePerKgRub,
          netProfitRub: financials.netProfitRub,
          pocketIncomeRub: financials.pocketIncomeRub,
          lastRepricedAt: nowIso,
          updatedAt: nowIso,
        };
      });

      persistWebDesserts(nextDesserts);
    }

    return {
      subRecipe: updatedSubRecipe,
      updatedDessertsCount,
    };
  }

  return database.transaction((tx) => {
    const current = tx
      .select()
      .from(subRecipes)
      .where(and(eq(subRecipes.id, input.subRecipeId), isNull(subRecipes.deletedAt)))
      .get();

    if (!current) {
      throw new Error(`Полуфабрикат с ID "${input.subRecipeId}" не найден.`);
    }

    const nextName = input.name?.trim() ? input.name.trim() : current.name;
    const nextCategory = input.category ?? current.category;
    let computedItems: Array<{
      ingredientId: string;
      grossWeightG: number;
      computedCostRub: number;
      itemOrder: number;
    }> = [];

    let calculatedBatchCostRub = input.rawBatchCostRub;
    let calculatedRawWeightG = input.rawBatchWeightGrams;

    if (input.items && input.items.length > 0) {
      const ingIds = input.items.map((it) => it.ingredientId);
      const ingRows = tx.select().from(ingredients).where(inArray(ingredients.id, ingIds)).all();
      const ingMap = new Map(ingRows.map((i) => [i.id, i]));
      let totalWeight = 0;
      let totalCost = 0;
      computedItems = input.items.map((it, idx) => {
        const ing = ingMap.get(it.ingredientId);
        if (!ing) throw new Error(`Ингредиент с ID "${it.ingredientId}" не найден в Кладовой.`);
        const grossWeightG = Math.max(0.1, Number(it.grossWeightG) || 0);
        const itemCost = roundCurrency(grossWeightG * ing.costPerUnit);
        totalWeight += grossWeightG;
        totalCost = roundCurrency(totalCost + itemCost);
        return {
          ingredientId: it.ingredientId,
          grossWeightG,
          computedCostRub: itemCost,
          itemOrder: idx + 1,
        };
      });
      calculatedBatchCostRub = totalCost;
      calculatedRawWeightG = Math.max(1, Math.round(totalWeight));
    }

    const nextBatchCostRub =
      calculatedBatchCostRub !== undefined &&
      Number.isFinite(calculatedBatchCostRub) &&
      calculatedBatchCostRub >= 0
        ? roundCurrency(calculatedBatchCostRub)
        : current.computedCostRub;
    const rawBatchWeightG =
      calculatedRawWeightG && calculatedRawWeightG > 0
        ? calculatedRawWeightG
        : inferRawBatchWeightFromNetOutput(
            current.outputNetWeightG,
            current.bakeLossPct,
            current.trimLossPct,
          );

    const lossResult = computeCulinaryLosses(nextBatchCostRub, rawBatchWeightG, {
      bakeLossPct: bakeClamped,
      trimLossPct: trimClamped,
    });

    const nextOutputWeightG = Math.max(1, lossResult.netOutputWeightGrams);
    const nextCostPer100g = lossResult.costPer100gRub;

    tx.update(subRecipes)
      .set({
        name: nextName,
        category: nextCategory,
        bakeLossPct: bakeClamped,
        trimLossPct: trimClamped,
        computedCostRub: nextBatchCostRub,
        outputNetWeightG: nextOutputWeightG,
        costPer100gRub: nextCostPer100g,
        updatedAt: nowIso,
      })
      .where(eq(subRecipes.id, current.id))
      .run();

    if (input.items !== undefined) {
      tx.delete(subRecipeItems).where(eq(subRecipeItems.subRecipeId, input.subRecipeId)).run();
      if (computedItems.length > 0) {
        tx.insert(subRecipeItems)
          .values(
            computedItems.map((ci) => ({
              id: `sri_${generateUUID()}`,
              userId: 'local_user',
              subRecipeId: input.subRecipeId,
              ingredientId: ci.ingredientId,
              itemOrder: ci.itemOrder,
              grossWeightG: ci.grossWeightG,
              computedCostRub: ci.computedCostRub,
              createdAt: nowIso,
              updatedAt: nowIso,
            })),
          )
          .run();
      }
    }

    const updatedSubRecipe: SubRecipe = {
      ...current,
      name: nextName,
      category: nextCategory,
      bakeLossPct: bakeClamped,
      trimLossPct: trimClamped,
      computedCostRub: nextBatchCostRub,
      outputNetWeightG: nextOutputWeightG,
      costPer100gRub: nextCostPer100g,
      updatedAt: nowIso,
    };

    const linkedComponents = tx
      .select()
      .from(dessertComponents)
      .where(eq(dessertComponents.subRecipeId, current.id))
      .all();

    if (linkedComponents.length === 0) {
      return {
        subRecipe: updatedSubRecipe,
        updatedDessertsCount: 0,
      };
    }

    tx.run(sql`
      UPDATE dessert_components
      SET computed_cost_rub = ROUND((${nextCostPer100g} / 100.0) * quantity_g_or_units, 2),
          updated_at = ${nowIso}
      WHERE sub_recipe_id = ${current.id}
    `);

    const affectedDessertIds = Array.from(new Set(linkedComponents.map((comp) => comp.dessertId)));
    const targetDesserts = tx
      .select()
      .from(desserts)
      .where(
        and(
          inArray(desserts.id, affectedDessertIds),
          eq(desserts.isArchived, false),
          isNull(desserts.deletedAt),
        ),
      )
      .all();

    let updatedDessertsCount = 0;

    for (const dessert of targetDesserts) {
      const compSumRow = tx.get<{ totalCost: number }>(sql`
        SELECT ROUND(COALESCE(SUM(computed_cost_rub), 0), 2) as totalCost
        FROM dessert_components
        WHERE dessert_id = ${dessert.id}
      `);
      const rawIngredientsCostRub = Number(compSumRow?.totalCost ?? 0);

      const financials = computeDessertFinancials({
        rawIngredientsCostRub,
        packagingCostRub: dessert.packagingCostRub,
        customDecorCostRub: dessert.customDecorCostRub,
        laborCostRub: dessert.laborCostRub,
        overheadCostRub: dessert.overheadCostRub,
        targetMarginPercent: dessert.targetMarginPercent,
        taxRatePercent: dessert.taxRatePercent,
        baseWeightKg: dessert.baseWeightKg,
      });

      tx.update(desserts)
        .set({
          previousCostPriceRub: dessert.calculatedCostPriceRub,
          calculatedCostPriceRub: financials.calculatedCostPriceRub,
          recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
          sellingPricePerKgRub: financials.sellingPricePerKgRub,
          netProfitRub: financials.netProfitRub,
          pocketIncomeRub: financials.pocketIncomeRub,
          lastRepricedAt: nowIso,
          updatedAt: nowIso,
        })
        .where(eq(desserts.id, dessert.id))
        .run();

      updatedDessertsCount += 1;
    }

    return {
      subRecipe: updatedSubRecipe,
      updatedDessertsCount,
    };
  });
}

// Note: invalidate cache after updateSubRecipeLossesAndCascade commits

export interface SaveDessertComponentInput {
  componentType: 'sub_recipe' | 'ingredient';
  subRecipeId?: string | null;
  ingredientId?: string | null;
  quantityGOrUnits: number;
  computedCostRub: number;
}

export interface SaveDessertCalculationInput {
  dessertId?: string | null;
  name: string;
  category?: Dessert['category'];
  flavorDescription?: string | null;
  baseWeightKg: number;
  weightBufferG?: number;
  baseDiameterCm?: number | null;
  rawIngredientsCostRub: number;
  packagingPresetCode: string;
  packagingCostRub: number;
  customDecorCostRub: number;
  laborHours: number;
  laborCostRub: number;
  overheadCostRub: number;
  targetMarginPercent: number;
  taxRatePercent: number;
  components?: readonly SaveDessertComponentInput[];
  bakingLosses?: CulinaryLossConfig | null;
  subRecipeLossUpdate?: {
    subRecipeId: string;
    bakeLossPct: number;
    trimLossPct: number;
    category?: SubRecipeCategory;
  } | null;
}

/**
 * Сохраняет параметры расчёта калькулятора в SQLite или Web localStorage (обновляет существующий десерт
 * или создаёт новую запись в каталоге), при необходимости синхронизируя потери связанного полуфабриката.
 * Таблица `orders` остаётся неприкосновенной.
 */
export async function saveDessertCalculation(
  input: SaveDessertCalculationInput,
  database: AppDatabase = db,
): Promise<DessertRecord> {
  if (Platform.OS === 'web' && getWebDesserts().length === 0) {
    await ensureStarterCatalogSeeded(database);
  }

  const nowIso = dayjs().toISOString();
  const safeName = input.name.trim() || 'Авторский десерт';
  const safeWeightKg = Math.max(0.1, Number(input.baseWeightKg.toFixed(2)));
  const safeWeightBufferG = Math.max(
    0,
    input.weightBufferG !== undefined ? Number(input.weightBufferG.toFixed(1)) : 150.0,
  );
  const safeDiameterCm = Math.max(6, Number((input.baseDiameterCm ?? 18).toFixed(1)));
  const safeTaxRate = Math.min(80, Math.max(0, input.taxRatePercent));
  const safeMargin = Math.min(
    Math.max(5, 95 - safeTaxRate),
    Math.max(5, input.targetMarginPercent),
  );
  const normalizedPresetCode = normalizePackagingPresetId(input.packagingPresetCode);
  const safePackagingCost = roundCurrency(Math.max(0, input.packagingCostRub));
  const safeDecorCost = roundCurrency(Math.max(0, input.customDecorCostRub));
  const safeLaborHours = Math.max(0, Number(input.laborHours.toFixed(1)));
  const safeLaborCost = roundCurrency(Math.max(0, input.laborCostRub));
  const safeOverheadCost = roundCurrency(Math.max(0, input.overheadCostRub));
  const safeRawCost = roundCurrency(Math.max(0, input.rawIngredientsCostRub));

  let initialPreviousCostRub: number | null = null;
  if (input.dessertId && input.subRecipeLossUpdate) {
    if (Platform.OS === 'web') {
      const existingBeforeCascade = getWebDesserts().find(
        (d) => d.id === input.dessertId && !d.deletedAt,
      );
      initialPreviousCostRub = existingBeforeCascade?.calculatedCostPriceRub ?? null;
    } else {
      const existingBeforeCascade = database
        .select({ calculatedCostPriceRub: desserts.calculatedCostPriceRub })
        .from(desserts)
        .where(eq(desserts.id, input.dessertId))
        .get();
      initialPreviousCostRub = existingBeforeCascade?.calculatedCostPriceRub ?? null;
    }
  }

  if (input.subRecipeLossUpdate) {
    await updateSubRecipeLossesAndCascade(input.subRecipeLossUpdate, database);
  }

  if (Platform.OS === 'web') {
    const dessertsList = getWebDesserts();
    const existingIdx = input.dessertId
      ? dessertsList.findIndex((d) => d.id === input.dessertId && !d.deletedAt)
      : -1;

    const effectiveRawCost =
      existingIdx !== -1 && input.subRecipeLossUpdate
        ? roundCurrency(
            getWebDessertComponents()
              .filter((c) => c.dessertId === dessertsList[existingIdx].id)
              .reduce((acc, c) => acc + c.computedCostRub, 0),
          )
        : safeRawCost;

    const financials = computeDessertFinancials({
      rawIngredientsCostRub: effectiveRawCost,
      packagingCostRub: safePackagingCost,
      customDecorCostRub: safeDecorCost,
      laborCostRub: safeLaborCost,
      overheadCostRub: safeOverheadCost,
      targetMarginPercent: safeMargin,
      taxRatePercent: safeTaxRate,
      baseWeightKg: safeWeightKg,
    });

    if (existingIdx !== -1) {
      const current = dessertsList[existingIdx];
      const updated: Dessert = {
        ...current,
        name: safeName,
        category: input.category ?? current.category,
        flavorDescription: input.flavorDescription ?? current.flavorDescription,
        baseWeightKg: safeWeightKg,
        weightBufferG: safeWeightBufferG,
        baseDiameterCm: current.shapeType === 'round' ? safeDiameterCm : current.baseDiameterCm,
        packagingPresetCode: normalizedPresetCode,
        packagingCostRub: safePackagingCost,
        customDecorCostRub: safeDecorCost,
        laborHours: safeLaborHours,
        laborCostRub: safeLaborCost,
        overheadCostRub: safeOverheadCost,
        targetMarginPercent: safeMargin,
        taxRatePercent: safeTaxRate,
        previousCostPriceRub: initialPreviousCostRub ?? current.calculatedCostPriceRub,
        calculatedCostPriceRub: financials.calculatedCostPriceRub,
        recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
        sellingPricePerKgRub: financials.sellingPricePerKgRub,
        netProfitRub: financials.netProfitRub,
        pocketIncomeRub: financials.pocketIncomeRub,
        lastRepricedAt: nowIso,
        updatedAt: nowIso,
      };
      const nextDesserts = [...dessertsList];
      nextDesserts[existingIdx] = updated;
      persistWebDesserts(nextDesserts);
      if (input.components !== undefined) {
        const otherComps = getWebDessertComponents().filter((c) => c.dessertId !== updated.id);
        const newComps: DessertComponent[] = input.components.map((comp, index) => ({
          id: `dc_${generateUUID()}`,
          userId: 'local_user',
          dessertId: updated.id,
          componentType: comp.componentType,
          subRecipeId: comp.componentType === 'sub_recipe' ? (comp.subRecipeId ?? null) : null,
          ingredientId: comp.componentType === 'ingredient' ? (comp.ingredientId ?? null) : null,
          layerOrder: index + 1,
          quantityGOrUnits: Math.max(0.1, comp.quantityGOrUnits),
          computedCostRub: roundCurrency(Math.max(0, comp.computedCostRub)),
          createdAt: nowIso,
          updatedAt: nowIso,
        }));
        persistWebDessertComponents([...otherComps, ...newComps]);
      }
      if (input.bakingLosses) {
        saveDessertBakingLosses(updated.id, input.bakingLosses, database);
      }
      return updated;
    }

    const createdId = generateUUID();
    const created: Dessert = {
      id: createdId,
      userId: 'local_user',
      name: safeName,
      category: input.category ?? 'cake',
      shapeType: 'round',
      baseDiameterCm: safeDiameterCm,
      baseWidthCm: null,
      baseLengthCm: null,
      baseWeightKg: safeWeightKg,
      weightBufferG: safeWeightBufferG,
      packagingPresetCode: normalizedPresetCode,
      packagingCostRub: safePackagingCost,
      customDecorCostRub: safeDecorCost,
      laborHours: safeLaborHours,
      laborCostRub: safeLaborCost,
      overheadCostRub: safeOverheadCost,
      targetMarginPercent: safeMargin,
      taxRatePercent: safeTaxRate,
      previousCostPriceRub: null,
      calculatedCostPriceRub: financials.calculatedCostPriceRub,
      recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
      sellingPricePerKgRub: financials.sellingPricePerKgRub,
      netProfitRub: financials.netProfitRub,
      pocketIncomeRub: financials.pocketIncomeRub,
      photoUri: null,
      flavorDescription: input.flavorDescription ?? null,
      isArchived: false,
      lastRepricedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    };
    persistWebDesserts([...dessertsList, created]);
    if (input.components && input.components.length > 0) {
      const existingComps = getWebDessertComponents();
      const newComps: DessertComponent[] = input.components.map((comp, index) => ({
        id: `dc_${generateUUID()}`,
        userId: 'local_user',
        dessertId: created.id,
        componentType: comp.componentType,
        subRecipeId: comp.componentType === 'sub_recipe' ? (comp.subRecipeId ?? null) : null,
        ingredientId: comp.componentType === 'ingredient' ? (comp.ingredientId ?? null) : null,
        layerOrder: index + 1,
        quantityGOrUnits: Math.max(0.1, comp.quantityGOrUnits),
        computedCostRub: roundCurrency(Math.max(0, comp.computedCostRub)),
        createdAt: nowIso,
        updatedAt: nowIso,
      }));
      persistWebDessertComponents([...existingComps, ...newComps]);
    }
    if (input.bakingLosses) {
      saveDessertBakingLosses(created.id, input.bakingLosses, database);
    }
    return created;
  }

  const savedDessert = database.transaction((tx) => {
    const existing = input.dessertId
      ? tx
          .select()
          .from(desserts)
          .where(and(eq(desserts.id, input.dessertId), isNull(desserts.deletedAt)))
          .get()
      : undefined;

    let effectiveRawCost = safeRawCost;
    if (existing && input.subRecipeLossUpdate) {
      const compSumRow = tx.get<{ totalCost: number }>(sql`
        SELECT ROUND(COALESCE(SUM(computed_cost_rub), 0), 2) as totalCost
        FROM dessert_components
        WHERE dessert_id = ${existing.id}
      `);
      effectiveRawCost = Number(compSumRow?.totalCost ?? safeRawCost);
    }

    const financials = computeDessertFinancials({
      rawIngredientsCostRub: effectiveRawCost,
      packagingCostRub: safePackagingCost,
      customDecorCostRub: safeDecorCost,
      laborCostRub: safeLaborCost,
      overheadCostRub: safeOverheadCost,
      targetMarginPercent: safeMargin,
      taxRatePercent: safeTaxRate,
      baseWeightKg: safeWeightKg,
    });

    if (existing) {
      tx.update(desserts)
        .set({
          name: safeName,
          category: input.category ?? existing.category,
          flavorDescription: input.flavorDescription ?? existing.flavorDescription,
          baseWeightKg: safeWeightKg,
          weightBufferG: safeWeightBufferG,
          baseDiameterCm: existing.shapeType === 'round' ? safeDiameterCm : existing.baseDiameterCm,
          packagingPresetCode: normalizedPresetCode,
          packagingCostRub: safePackagingCost,
          customDecorCostRub: safeDecorCost,
          laborHours: safeLaborHours,
          laborCostRub: safeLaborCost,
          overheadCostRub: safeOverheadCost,
          targetMarginPercent: safeMargin,
          taxRatePercent: safeTaxRate,
          previousCostPriceRub: initialPreviousCostRub ?? existing.calculatedCostPriceRub,
          calculatedCostPriceRub: financials.calculatedCostPriceRub,
          recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
          sellingPricePerKgRub: financials.sellingPricePerKgRub,
          netProfitRub: financials.netProfitRub,
          pocketIncomeRub: financials.pocketIncomeRub,
          lastRepricedAt: nowIso,
          updatedAt: nowIso,
        })
        .where(eq(desserts.id, existing.id))
        .run();

      if (input.components !== undefined) {
        tx.delete(dessertComponents).where(eq(dessertComponents.dessertId, existing.id)).run();
        if (input.components.length > 0) {
          const newComps: DessertComponent[] = input.components.map((comp, index) => ({
            id: `dc_${generateUUID()}`,
            userId: 'local_user',
            dessertId: existing.id,
            componentType: comp.componentType,
            subRecipeId: comp.componentType === 'sub_recipe' ? (comp.subRecipeId ?? null) : null,
            ingredientId: comp.componentType === 'ingredient' ? (comp.ingredientId ?? null) : null,
            layerOrder: index + 1,
            quantityGOrUnits: Math.max(0.1, comp.quantityGOrUnits),
            computedCostRub: roundCurrency(Math.max(0, comp.computedCostRub)),
            createdAt: nowIso,
            updatedAt: nowIso,
          }));
          tx.insert(dessertComponents).values(newComps).run();
        }
      }

      return {
        ...existing,
        name: safeName,
        category: input.category ?? existing.category,
        flavorDescription: input.flavorDescription ?? existing.flavorDescription,
        baseWeightKg: safeWeightKg,
        weightBufferG: safeWeightBufferG,
        baseDiameterCm: existing.shapeType === 'round' ? safeDiameterCm : existing.baseDiameterCm,
        packagingPresetCode: normalizedPresetCode,
        packagingCostRub: safePackagingCost,
        customDecorCostRub: safeDecorCost,
        laborHours: safeLaborHours,
        laborCostRub: safeLaborCost,
        overheadCostRub: safeOverheadCost,
        targetMarginPercent: safeMargin,
        taxRatePercent: safeTaxRate,
        previousCostPriceRub: initialPreviousCostRub ?? existing.calculatedCostPriceRub,
        calculatedCostPriceRub: financials.calculatedCostPriceRub,
        recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
        sellingPricePerKgRub: financials.sellingPricePerKgRub,
        netProfitRub: financials.netProfitRub,
        pocketIncomeRub: financials.pocketIncomeRub,
        lastRepricedAt: nowIso,
        updatedAt: nowIso,
      };
    }

    const newId = generateUUID();
    const inserted: Dessert = {
      id: newId,
      userId: 'local_user',
      name: safeName,
      category: input.category ?? 'cake',
      shapeType: 'round',
      baseDiameterCm: safeDiameterCm,
      baseWidthCm: null,
      baseLengthCm: null,
      baseWeightKg: safeWeightKg,
      weightBufferG: safeWeightBufferG,
      packagingPresetCode: normalizedPresetCode,
      packagingCostRub: safePackagingCost,
      customDecorCostRub: safeDecorCost,
      laborHours: safeLaborHours,
      laborCostRub: safeLaborCost,
      overheadCostRub: safeOverheadCost,
      targetMarginPercent: safeMargin,
      taxRatePercent: safeTaxRate,
      previousCostPriceRub: null,
      calculatedCostPriceRub: financials.calculatedCostPriceRub,
      recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
      sellingPricePerKgRub: financials.sellingPricePerKgRub,
      netProfitRub: financials.netProfitRub,
      pocketIncomeRub: financials.pocketIncomeRub,
      photoUri: null,
      flavorDescription: input.flavorDescription ?? null,
      isArchived: false,
      lastRepricedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    };

    tx.insert(desserts).values(inserted).run();

    if (input.components && input.components.length > 0) {
      const newComps: DessertComponent[] = input.components.map((comp, index) => ({
        id: `dc_${generateUUID()}`,
        userId: 'local_user',
        dessertId: newId,
        componentType: comp.componentType,
        subRecipeId: comp.componentType === 'sub_recipe' ? (comp.subRecipeId ?? null) : null,
        ingredientId: comp.componentType === 'ingredient' ? (comp.ingredientId ?? null) : null,
        layerOrder: index + 1,
        quantityGOrUnits: Math.max(0.1, comp.quantityGOrUnits),
        computedCostRub: roundCurrency(Math.max(0, comp.computedCostRub)),
        createdAt: nowIso,
        updatedAt: nowIso,
      }));
      tx.insert(dessertComponents).values(newComps).run();
    }

    return inserted;
  });

  if (input.bakingLosses) {
    saveDessertBakingLosses(savedDessert.id, input.bakingLosses, database);
  }

  bumpVoiceCacheEpoch(database);
  return savedDessert;
}

/**
 * Мягкое удаление десерта из каталога (установка deletedAt).
 */
export async function deleteDessertById(
  dessertId: string,
  database: AppDatabase = db,
): Promise<boolean> {
  const nowIso = dayjs().toISOString();
  if (Platform.OS === 'web') {
    const list = getWebDesserts();
    const updated = list.map((d) => (d.id === dessertId ? { ...d, deletedAt: nowIso } : d));
    persistWebDesserts(updated);
    deleteDessertBakingLosses(dessertId, database);
    return true;
  }
  try {
    database
      .update(desserts)
      .set({ deletedAt: nowIso, updatedAt: nowIso })
      .where(eq(desserts.id, dessertId))
      .run();
    deleteDessertBakingLosses(dessertId, database);
    bumpVoiceCacheEpoch(database);
    return true;
  } catch (err) {
    console.error('[deleteDessertById] error:', err);
    return false;
  }
}

/**
 * Мягкое удаление полуфабриката из каталога (установка deletedAt).
 */
export async function deleteSubRecipeById(
  subRecipeId: string,
  database: AppDatabase = db,
): Promise<boolean> {
  const nowIso = dayjs().toISOString();
  if (Platform.OS === 'web') {
    const list = getWebSubRecipes();
    const updated = list.map((s) => (s.id === subRecipeId ? { ...s, deletedAt: nowIso } : s));
    persistWebSubRecipes(updated);
    return true;
  }
  try {
    database
      .update(subRecipes)
      .set({ deletedAt: nowIso, updatedAt: nowIso })
      .where(eq(subRecipes.id, subRecipeId))
      .run();
    bumpVoiceCacheEpoch(database);
    return true;
  } catch (err) {
    console.error('[deleteSubRecipeById] error:', err);
    return false;
  }
}

/**
 * Алиас для обновления состава и кулинарных потерь полуфабриката (VF-002, VF-004).
 */
export const updateSubRecipeWithItemsAndCascade = updateSubRecipeLossesAndCascade;
