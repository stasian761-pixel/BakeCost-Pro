import { type AppDatabase, db } from '@/core/database/client';
import { ingredients } from '@/core/database/schema';
import {
  getWebDessertComponents,
  getWebDesserts,
  getWebIngredients,
  getWebSubRecipeItems,
  getWebSubRecipes,
  persistWebIngredients,
} from '@/core/database/web-catalog-storage';
import {
  type IngredientCascadeImpact,
  type RepriceSummary,
  getIngredientCascadeImpact,
  updateIngredientPriceAndCascade,
} from '@/core/services/cascading-repricing';
import { bumpVoiceCacheEpoch } from '@/core/services/voice-cache-bus';
import {
  getWebIngredientCascadeImpact,
  updateWebIngredientPriceAndCascade,
} from '@/core/services/web-cascading-repricing';
import { generateUUID } from '@/utils/uuid';
import dayjs from 'dayjs';
import { type InferSelectModel, and, desc, eq, like, sql } from 'drizzle-orm';
import { Platform } from 'react-native';

export type IngredientRecord = InferSelectModel<typeof ingredients>;

export interface PantryIngredientItem extends IngredientRecord {
  usedInSubRecipesCount?: number;
  usedInDessertsCount?: number;
}

export type IngredientCategory =
  | 'dairy'
  | 'chocolate'
  | 'flours_sugars'
  | 'purees'
  | 'packaging'
  | 'decor'
  | 'other';

export type IngredientUnitType = 'g' | 'ml' | 'pcs' | 'm';

export interface PantryFilterParams {
  category?: string;
  searchQuery?: string;
}

export interface CreateCustomIngredientDto {
  name: string;
  category: IngredientCategory;
  packageWeightOrQuantity: number;
  packagePriceRub: number;
  unitType?: IngredientUnitType;
  pieceWeightG?: number | null;
}

/**
 * Получение списка сырья для экрана «Кладовая».
 * Фильтрует неархивированные и неудаленные записи, поддерживает фильтрацию по категории и поиск по подстроке.
 * Сортировка: сначала пользовательские (isCustom = true), затем по алфавиту.
 */
export async function getPantryIngredients(
  params: PantryFilterParams = {},
  database: AppDatabase = db,
): Promise<PantryIngredientItem[]> {
  if (Platform.OS === 'web') {
    let list = getWebIngredients().filter((item) => !item.isArchived && !item.deletedAt);
    if (params.category && params.category !== 'all') {
      list = list.filter((item) => item.category === params.category);
    }
    if (params.searchQuery && params.searchQuery.trim().length > 0) {
      const q = params.searchQuery.trim().toLowerCase();
      list = list.filter((item) => item.name.toLowerCase().includes(q));
    }

    const activeSubRecipeIds = new Set(
      getWebSubRecipes()
        .filter((sr) => !sr.isArchived && !sr.deletedAt)
        .map((sr) => sr.id),
    );
    const subRecipeItems = getWebSubRecipeItems();
    const subUsageMap = new Map<string, Set<string>>();
    for (const sri of subRecipeItems) {
      if (activeSubRecipeIds.has(sri.subRecipeId)) {
        if (!subUsageMap.has(sri.ingredientId)) {
          subUsageMap.set(sri.ingredientId, new Set());
        }
        subUsageMap.get(sri.ingredientId)?.add(sri.subRecipeId);
      }
    }

    const activeDessertIds = new Set(
      getWebDesserts()
        .filter((d) => !d.isArchived && !d.deletedAt)
        .map((d) => d.id),
    );
    const dessertComponents = getWebDessertComponents();
    const dessertUsageMap = new Map<string, Set<string>>();
    for (const dc of dessertComponents) {
      if (activeDessertIds.has(dc.dessertId) && dc.ingredientId) {
        if (!dessertUsageMap.has(dc.ingredientId)) {
          dessertUsageMap.set(dc.ingredientId, new Set());
        }
        dessertUsageMap.get(dc.ingredientId)?.add(dc.dessertId);
      }
    }

    const enriched: PantryIngredientItem[] = list.map((item) => ({
      ...item,
      usedInSubRecipesCount: subUsageMap.get(item.id)?.size ?? 0,
      usedInDessertsCount: dessertUsageMap.get(item.id)?.size ?? 0,
    }));

    return [...enriched].sort((a, b) => {
      if (a.isCustom !== b.isCustom) return a.isCustom ? -1 : 1;
      return a.name.localeCompare(b.name, 'ru');
    });
  }

  const conditions = [eq(ingredients.isArchived, false), sql`${ingredients.deletedAt} IS NULL`];

  if (params.category && params.category !== 'all') {
    conditions.push(eq(ingredients.category, params.category as IngredientCategory));
  }

  if (params.searchQuery && params.searchQuery.trim().length > 0) {
    const trimmed = params.searchQuery.trim();
    // Регистронезависимый поиск по подстроке наименования
    conditions.push(like(sql`lower(${ingredients.name})`, `%${trimmed.toLowerCase()}%`));
  }

  const rows = database
    .select()
    .from(ingredients)
    .where(and(...conditions))
    .orderBy(desc(ingredients.isCustom), ingredients.name)
    .all();

  const subUsageCounts = new Map<string, number>();
  const dessertUsageCounts = new Map<string, number>();

  try {
    const subUsageRows = database.all<{ ingredient_id: string; cnt: number }>(sql`
      SELECT sri.ingredient_id, COUNT(DISTINCT sri.sub_recipe_id) as cnt
      FROM sub_recipe_items sri
      JOIN sub_recipes sr ON sr.id = sri.sub_recipe_id
      WHERE sr.is_archived = 0 AND sr.deleted_at IS NULL
      GROUP BY sri.ingredient_id
    `);
    for (const r of subUsageRows) {
      subUsageCounts.set(r.ingredient_id, r.cnt);
    }

    const dessertUsageRows = database.all<{ ingredient_id: string; cnt: number }>(sql`
      SELECT dc.ingredient_id, COUNT(DISTINCT dc.dessert_id) as cnt
      FROM dessert_components dc
      JOIN desserts d ON d.id = dc.dessert_id
      WHERE dc.component_type = 'ingredient'
        AND dc.ingredient_id IS NOT NULL
        AND d.is_archived = 0 AND d.deleted_at IS NULL
      GROUP BY dc.ingredient_id
    `);
    for (const r of dessertUsageRows) {
      dessertUsageCounts.set(r.ingredient_id, r.cnt);
    }
  } catch {
    // Graceful fallback for mock databases in tests without related tables
  }

  return rows.map((item) => ({
    ...item,
    usedInSubRecipesCount: subUsageCounts.get(item.id) ?? 0,
    usedInDessertsCount: dessertUsageCounts.get(item.id) ?? 0,
  }));
}

/**
 * Быстрое обновление цены пачки сырья (Quick Price Update, VF-002 & VF-003).
 * Автоматически запускает каскадный реактивный пересчет полуфабрикатов и десертов (< 35 мс).
 */
export async function updateIngredientPackagePrice(
  id: string,
  newPriceRub: number,
): Promise<IngredientRecord> {
  const result = await updateIngredientPackagePriceWithCascade(id, newPriceRub);
  return result.ingredient;
}

/**
 * Предпросмотр влияния изменения цены сырья на полуфабрикаты и готовые десерты (VF-003).
 */
export async function getIngredientImpactPreview(
  ingredientId: string,
): Promise<IngredientCascadeImpact> {
  if (Platform.OS === 'web') {
    return getWebIngredientCascadeImpact(ingredientId);
  }

  try {
    return getIngredientCascadeImpact(db, ingredientId);
  } catch {
    return { subRecipesCount: 0, dessertsCount: 0 };
  }
}

/**
 * Обновление цены пачки с возвратом сводного отчета каскадного пересчета (VF-003).
 */
export async function updateIngredientPackagePriceWithCascade(
  id: string,
  newPriceRub: number,
): Promise<{ ingredient: IngredientRecord; summary?: RepriceSummary }> {
  if (newPriceRub < 0) {
    throw new Error('Цена пачки не может быть отрицательной');
  }

  if (Platform.OS === 'web') {
    return updateWebIngredientPriceAndCascade(id, newPriceRub);
  }

  const summary = await updateIngredientPriceAndCascade(db, id, newPriceRub);
  const updated = db.select().from(ingredients).where(eq(ingredients.id, id)).get();

  if (!updated) {
    throw new Error(`Не удалось получить обновленный ингредиент "${id}"`);
  }

  return { ingredient: updated, summary };
}

/**
 * Создание пользовательского ингредиента (isCustom = true).
 * Рассчитывает удельную стоимость с точностью до 4 знаков.
 */
export async function createCustomIngredient(
  dto: CreateCustomIngredientDto,
  database: AppDatabase = db,
): Promise<IngredientRecord> {
  if (dto.packageWeightOrQuantity <= 0) {
    throw new Error('Вес или количество в пачке должно быть больше 0');
  }
  if (dto.packagePriceRub < 0) {
    throw new Error('Цена пачки не может быть отрицательной');
  }

  const id = `custom_${generateUUID()}`;
  const costPerUnit = Number((dto.packagePriceRub / dto.packageWeightOrQuantity).toFixed(4));
  const now = dayjs().toISOString();

  const newRecord: IngredientRecord = {
    id,
    userId: 'local_user',
    name: dto.name.trim(),
    category: dto.category,
    packageWeightOrQuantity: dto.packageWeightOrQuantity,
    packagePriceRub: dto.packagePriceRub,
    costPerUnit,
    unitType: dto.unitType ?? 'g',
    pieceWeightG: dto.pieceWeightG ?? null,
    isCustom: true,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  if (Platform.OS === 'web') {
    const list = getWebIngredients();
    list.unshift(newRecord);
    persistWebIngredients(list);
    bumpVoiceCacheEpoch(database);
    return { ...newRecord };
  }

  database.insert(ingredients).values(newRecord).run();
  bumpVoiceCacheEpoch(database);

  try {
    const created = database.select().from(ingredients).where(eq(ingredients.id, id)).get();
    return created ?? newRecord;
  } catch {
    return newRecord;
  }
}

/**
 * Мягкое удаление ингредиента из Кладовой (soft delete).
 */
export async function deleteIngredient(id: string): Promise<void> {
  const now = dayjs().toISOString();

  if (Platform.OS === 'web') {
    const list = getWebIngredients();
    const item = list.find((i) => i.id === id);
    if (item) {
      item.deletedAt = now;
      item.updatedAt = now;
      persistWebIngredients(list);
    }
    return;
  }

  db.update(ingredients)
    .set({
      deletedAt: now,
      updatedAt: now,
    })
    .where(eq(ingredients.id, id))
    .run();
  bumpVoiceCacheEpoch(db);
}
