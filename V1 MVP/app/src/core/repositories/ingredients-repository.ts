import { db } from '@/core/database/client';
import { ingredients } from '@/core/database/schema';
import { SEED_INGREDIENTS } from '@/core/database/seed-pantry';
import {
  type RepriceSummary,
  updateIngredientPriceAndCascade,
} from '@/core/services/cascading-repricing';
import dayjs from 'dayjs';
import { type InferSelectModel, and, desc, eq, like, sql } from 'drizzle-orm';
import { Platform } from 'react-native';

export type IngredientRecord = InferSelectModel<typeof ingredients>;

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

// In-memory и localStorage состояние для веб-браузера (где C-движок SQLite недоступен)
let webIngredientsState: IngredientRecord[] | null = null;

function persistWebIngredients(list: IngredientRecord[]): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem('bakecost_web_ingredients', JSON.stringify(list));
    } catch (err) {
      console.warn('Не удалось сохранить ингредиенты в localStorage:', err);
    }
  }
}

function getWebIngredients(): IngredientRecord[] {
  if (!webIngredientsState) {
    let saved: IngredientRecord[] | null = null;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem('bakecost_web_ingredients');
        if (raw) {
          saved = JSON.parse(raw);
        }
      } catch (err) {
        console.warn('Не удалось прочитать ингредиенты из localStorage:', err);
      }
    }

    if (saved && Array.isArray(saved) && saved.length > 0) {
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

/**
 * Получение списка сырья для экрана «Кладовая».
 * Фильтрует неархивированные и неудаленные записи, поддерживает фильтрацию по категории и поиск по подстроке.
 * Сортировка: сначала пользовательские (isCustom = true), затем по алфавиту.
 */
export async function getPantryIngredients(
  params: PantryFilterParams = {},
): Promise<IngredientRecord[]> {
  if (Platform.OS === 'web') {
    let list = getWebIngredients().filter((item) => !item.isArchived && !item.deletedAt);
    if (params.category && params.category !== 'all') {
      list = list.filter((item) => item.category === params.category);
    }
    if (params.searchQuery && params.searchQuery.trim().length > 0) {
      const q = params.searchQuery.trim().toLowerCase();
      list = list.filter((item) => item.name.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => {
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

  return db
    .select()
    .from(ingredients)
    .where(and(...conditions))
    .orderBy(desc(ingredients.isCustom), ingredients.name)
    .all();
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
    const list = getWebIngredients();
    const item = list.find((i) => i.id === id);
    if (!item) {
      throw new Error(`Ингредиент с id "${id}" не найден в базе данных`);
    }
    item.packagePriceRub = newPriceRub;
    item.costPerUnit = Number((newPriceRub / item.packageWeightOrQuantity).toFixed(4));
    item.updatedAt = dayjs().toISOString();
    persistWebIngredients(list);
    return { ingredient: { ...item } };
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
): Promise<IngredientRecord> {
  if (dto.packageWeightOrQuantity <= 0) {
    throw new Error('Вес или количество в пачке должно быть больше 0');
  }
  if (dto.packagePriceRub < 0) {
    throw new Error('Цена пачки не может быть отрицательной');
  }

  const id = `custom_${crypto.randomUUID()}`;
  const costPerUnit = Number((dto.packagePriceRub / dto.packageWeightOrQuantity).toFixed(4));
  const now = dayjs().toISOString();

  if (Platform.OS === 'web') {
    const list = getWebIngredients();
    const item: IngredientRecord = {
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
    list.unshift(item);
    persistWebIngredients(list);
    return { ...item };
  }

  db.insert(ingredients)
    .values({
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
    })
    .run();

  const created = db.select().from(ingredients).where(eq(ingredients.id, id)).get();

  if (!created) {
    throw new Error(`Не удалось получить созданный ингредиент "${id}"`);
  }

  return created;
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
}
