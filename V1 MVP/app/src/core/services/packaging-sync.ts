import { type AppDatabase, db } from '@/core/database/client';
import { type Dessert, type Ingredient, desserts, ingredients } from '@/core/database/schema';
import { SEED_INGREDIENTS } from '@/core/database/seed-pantry';
import {
  getWebDessertComponents,
  getWebDesserts,
  getWebIngredients,
  persistWebDesserts,
} from '@/core/database/web-catalog-storage';
import dayjs from 'dayjs';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { Platform } from 'react-native';
import {
  type PackagingBundleItem,
  type PackagingBundlePreset,
  calculatePackagingCost,
  getAllPackagingPresets,
  getPackagingPreset,
  normalizePackagingPresetId,
} from './packaging-bundles';
import { computeDessertFinancials, roundCurrency, roundUnitCost } from './pricing-math';

const SEED_PACKAGE_UNIT_COST_MAP = new Map<string, number>(
  SEED_INGREDIENTS.map((item) => [
    item.id,
    roundUnitCost(item.packagePriceRub / item.packageWeightOrQuantity),
  ]),
);

function resolveItemPriceFromIngredients(
  item: PackagingBundleItem,
  ingMap: ReadonlyMap<string, Ingredient>,
): PackagingBundleItem {
  if (!item.ingredientId) {
    return { ...item };
  }

  const matched = ingMap.get(item.ingredientId);
  if (!matched || matched.deletedAt || matched.isArchived) {
    return { ...item };
  }

  const seedUnitCost = SEED_PACKAGE_UNIT_COST_MAP.get(item.ingredientId);
  if (seedUnitCost !== undefined && Math.abs(matched.costPerUnit - seedUnitCost) < 0.0001) {
    // При дефолтной цене из стартового сида сохраняем эталонные ровные суммы (например, 280 ₽ и 145 ₽)
    return { ...item };
  }

  const qty = item.quantityInBundle && item.quantityInBundle > 0 ? item.quantityInBundle : 1;
  return {
    ...item,
    priceRub: roundCurrency(matched.costPerUnit * qty),
  };
}

/**
 * Синхронно пересчитывает пресет упаковки на основе переданного списка ингредиентов Кладовой.
 */
export function resolvePackagingPresetFromIngredients(
  presetId: string,
  ingredientsList: readonly Ingredient[],
): PackagingBundlePreset {
  const basePreset = getPackagingPreset(presetId);
  const ingMap = new Map<string, Ingredient>(ingredientsList.map((ing) => [ing.id, ing]));

  const resolvedItems = basePreset.items.map((item) =>
    resolveItemPriceFromIngredients(item, ingMap),
  );
  const resolvedTotal = calculatePackagingCost(resolvedItems);

  return {
    ...basePreset,
    items: resolvedItems,
    defaultTotalRub: resolvedTotal,
  };
}

/**
 * Возвращает все базовые пресеты упаковки с актуальными ценами из Кладовой (SQLite / Web).
 */
export async function resolveDynamicPackagingPresets(
  database: AppDatabase = db,
): Promise<PackagingBundlePreset[]> {
  let activeIngredients: Ingredient[] = [];

  if (Platform.OS === 'web') {
    activeIngredients = getWebIngredients().filter((ing) => !ing.isArchived && !ing.deletedAt);
  } else {
    try {
      activeIngredients = database
        .select()
        .from(ingredients)
        .where(and(eq(ingredients.isArchived, false), isNull(ingredients.deletedAt)))
        .all();
    } catch {
      return getAllPackagingPresets();
    }
  }

  return getAllPackagingPresets().map((preset) =>
    resolvePackagingPresetFromIngredients(preset.id, activeIngredients),
  );
}

/**
 * Возвращает один пресет упаковки с актуальными ценами из Кладовой (SQLite / Web).
 */
export async function resolveDynamicPreset(
  presetId: string,
  database: AppDatabase = db,
): Promise<PackagingBundlePreset> {
  const presets = await resolveDynamicPackagingPresets(database);
  const normalizedId = normalizePackagingPresetId(presetId);
  return presets.find((p) => p.id === normalizedId) ?? getPackagingPreset(normalizedId);
}

export interface ApplyPackagingPresetToDessertInput {
  dessertId: string;
  presetId: string;
  activeItemIds?: string[];
  packagingCostOverrideRub?: number;
}

/**
 * Сохраняет выбранный комплект упаковки (код пресета и стоимость) для десерта в SQLite / Web
 * и пересчитывает его себестоимость, розничную цену и прибыль «в карман», не затрагивая заказы.
 */
export async function applyPackagingPresetToDessert(
  input: ApplyPackagingPresetToDessertInput,
  database: AppDatabase = db,
): Promise<Dessert> {
  const normalizedPresetId = normalizePackagingPresetId(input.presetId);
  const dynamicPreset = await resolveDynamicPreset(normalizedPresetId, database);
  const packagingCostRub = roundCurrency(
    Math.max(
      0,
      input.packagingCostOverrideRub ??
        calculatePackagingCost(dynamicPreset.items, input.activeItemIds),
    ),
  );
  const nowIso = dayjs().toISOString();

  if (Platform.OS === 'web') {
    const dessertsList = getWebDesserts();
    const targetIdx = dessertsList.findIndex((d) => d.id === input.dessertId && !d.deletedAt);
    if (targetIdx === -1) {
      throw new Error(`Десерт с ID "${input.dessertId}" не найден.`);
    }

    const current = dessertsList[targetIdx];
    const rawIngredientsCostRub = roundCurrency(
      getWebDessertComponents()
        .filter((comp) => comp.dessertId === current.id)
        .reduce((acc, comp) => acc + comp.computedCostRub, 0),
    );

    const financials = computeDessertFinancials({
      rawIngredientsCostRub,
      packagingCostRub,
      customDecorCostRub: current.customDecorCostRub,
      laborCostRub: current.laborCostRub,
      overheadCostRub: current.overheadCostRub,
      targetMarginPercent: current.targetMarginPercent,
      taxRatePercent: current.taxRatePercent,
      baseWeightKg: current.baseWeightKg,
    });

    const updatedDessert: Dessert = {
      ...current,
      previousCostPriceRub: current.calculatedCostPriceRub,
      packagingPresetCode: normalizedPresetId,
      packagingCostRub,
      calculatedCostPriceRub: financials.calculatedCostPriceRub,
      recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
      sellingPricePerKgRub: financials.sellingPricePerKgRub,
      netProfitRub: financials.netProfitRub,
      pocketIncomeRub: financials.pocketIncomeRub,
      lastRepricedAt: nowIso,
      updatedAt: nowIso,
    };

    const nextDesserts = [...dessertsList];
    nextDesserts[targetIdx] = updatedDessert;
    persistWebDesserts(nextDesserts);
    return updatedDessert;
  }

  return database.transaction((tx) => {
    const current = tx
      .select()
      .from(desserts)
      .where(and(eq(desserts.id, input.dessertId), isNull(desserts.deletedAt)))
      .get();

    if (!current) {
      throw new Error(`Десерт с ID "${input.dessertId}" не найден.`);
    }

    const compSumRow = tx.get<{ totalCost: number }>(sql`
      SELECT ROUND(COALESCE(SUM(computed_cost_rub), 0), 2) as totalCost
      FROM dessert_components
      WHERE dessert_id = ${current.id}
    `);
    const rawIngredientsCostRub = Number(compSumRow?.totalCost ?? 0);

    const financials = computeDessertFinancials({
      rawIngredientsCostRub,
      packagingCostRub,
      customDecorCostRub: current.customDecorCostRub,
      laborCostRub: current.laborCostRub,
      overheadCostRub: current.overheadCostRub,
      targetMarginPercent: current.targetMarginPercent,
      taxRatePercent: current.taxRatePercent,
      baseWeightKg: current.baseWeightKg,
    });

    tx.update(desserts)
      .set({
        previousCostPriceRub: current.calculatedCostPriceRub,
        packagingPresetCode: normalizedPresetId,
        packagingCostRub,
        calculatedCostPriceRub: financials.calculatedCostPriceRub,
        recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
        sellingPricePerKgRub: financials.sellingPricePerKgRub,
        netProfitRub: financials.netProfitRub,
        pocketIncomeRub: financials.pocketIncomeRub,
        lastRepricedAt: nowIso,
        updatedAt: nowIso,
      })
      .where(eq(desserts.id, current.id))
      .run();

    return {
      ...current,
      previousCostPriceRub: current.calculatedCostPriceRub,
      packagingPresetCode: normalizedPresetId,
      packagingCostRub,
      calculatedCostPriceRub: financials.calculatedCostPriceRub,
      recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
      sellingPricePerKgRub: financials.sellingPricePerKgRub,
      netProfitRub: financials.netProfitRub,
      pocketIncomeRub: financials.pocketIncomeRub,
      lastRepricedAt: nowIso,
      updatedAt: nowIso,
    };
  });
}
