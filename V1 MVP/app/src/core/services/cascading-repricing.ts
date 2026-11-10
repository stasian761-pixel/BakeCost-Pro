import type { AppDatabase } from '@/core/database/client';
import {
  dessertComponents,
  desserts,
  ingredients,
  orders,
  subRecipeItems,
  subRecipes,
} from '@/core/database/schema';
import dayjs from 'dayjs';
import { eq, sql } from 'drizzle-orm';

/**
 * Сводный отчет о результатах каскадного пересчета цен (VF-003).
 */
export interface RepriceSummary {
  ingredientId: string;
  ingredientName: string;
  oldPackagePriceRub: number;
  newPackagePriceRub: number;
  oldUnitCost: number;
  newUnitCost: number;
  unitDelta: number;
  updatedSubRecipesCount: number;
  updatedDessertsCount: number;
  maxDeltaRub: number;
  executionTimeMs: number;
}

/**
 * Структура анализа влияния инфляции на согласованный заказ клиента (Order Price Protection Guard).
 */
export interface OrderInflationImpact {
  orderId: string;
  orderNumber: string;
  clientName: string;
  dessertId: string | null;
  agreedPriceRub: number;
  costPriceSnapshotRub: number;
  currentCalculatedCostRub: number;
  inflationDeltaRub: number;
  originalNetProfitRub: number;
  adjustedNetProfitRub: number;
}

/**
 * Вычисляет рекомендованную цену розницы с шагом округления вверх 50 ₽.
 * Формула: P_retail = Math.ceil( (C_prime / (1 - Margin/100 - Tax/100)) / 50 ) * 50
 */
export function calculateRecommendedSellingPrice(
  fullPrimeCostRub: number,
  targetMarginPercent: number,
  taxRatePercent: number,
): number {
  if (fullPrimeCostRub <= 0) return 0;
  const marginRatio = Math.max(0, targetMarginPercent) / 100;
  const taxRatio = Math.max(0, taxRatePercent) / 100;
  const divisor = Math.max(0.05, 1 - marginRatio - taxRatio);
  const rawPrice = fullPrimeCostRub / divisor;
  return Math.ceil(rawPrice / 50) * 50;
}

/**
 * Транзакционный каскадный реактивный пересчет себестоимости полуфабрикатов и десертов
 * при изменении закупочной стоимости сырья в Кладовой (VF-003, Task 05).
 *
 * Инварианты:
 * 1. Время выполнения < 35 мс.
 * 2. Полная изоляция таблицы `orders` — согласованные цены и снепшоты остаются замороженными.
 * 3. Фиксация `previous_cost_price_rub` в `desserts` для индикации инфляции.
 */
export async function updateIngredientPriceAndCascade(
  database: AppDatabase,
  ingredientId: string,
  newPackagePriceRub: number,
): Promise<RepriceSummary> {
  if (newPackagePriceRub < 0) {
    throw new Error('Цена пачки не может быть отрицательной');
  }

  const startTime = Date.now();

  return database.transaction((tx) => {
    // 1. Получаем текущие данные сырья
    const targetIng = tx.select().from(ingredients).where(eq(ingredients.id, ingredientId)).get();

    if (!targetIng) {
      throw new Error(`[Reprice] Ингредиент с ID "${ingredientId}" не найден в базе данных.`);
    }

    const oldPackagePriceRub = targetIng.packagePriceRub;
    const oldUnitCost = targetIng.costPerUnit;
    const newUnitCost = Number((newPackagePriceRub / targetIng.packageWeightOrQuantity).toFixed(4));
    const unitDelta = Number((newUnitCost - oldUnitCost).toFixed(4));
    const nowIso = dayjs().toISOString();

    // 2. Обновляем стоимость пачки и удельную цену в таблице ingredients
    tx.update(ingredients)
      .set({
        packagePriceRub: newPackagePriceRub,
        costPerUnit: newUnitCost,
        updatedAt: nowIso,
      })
      .where(eq(ingredients.id, ingredientId))
      .run();

    // Если цена не изменилась (дельта нулевая) — завершаем без лишней нагрузки
    if (Math.abs(unitDelta) < 0.0001) {
      return {
        ingredientId,
        ingredientName: targetIng.name,
        oldPackagePriceRub,
        newPackagePriceRub,
        oldUnitCost,
        newUnitCost,
        unitDelta: 0,
        updatedSubRecipesCount: 0,
        updatedDessertsCount: 0,
        maxDeltaRub: 0,
        executionTimeMs: Date.now() - startTime,
      };
    }

    // 3. Обновляем строки рецептур sub_recipe_items
    const affectedItems = tx
      .select({
        subRecipeId: subRecipeItems.subRecipeId,
      })
      .from(subRecipeItems)
      .where(eq(subRecipeItems.ingredientId, ingredientId))
      .all();

    const affectedSubRecipeIds = Array.from(new Set(affectedItems.map((i) => i.subRecipeId)));

    if (affectedSubRecipeIds.length > 0) {
      // 3.1. Обновляем computed_cost_rub в позициях рецептур
      tx.run(sql`
        UPDATE sub_recipe_items
        SET computed_cost_rub = ROUND(gross_weight_g * ${newUnitCost}, 2),
            updated_at = ${nowIso}
        WHERE ingredient_id = ${ingredientId}
      `);

      // 3.2. Пересчитываем итоговую себестоимость полуфабрикатов и cost_per_100g
      for (const sId of affectedSubRecipeIds) {
        tx.run(sql`
          UPDATE sub_recipes
          SET computed_cost_rub = (
                SELECT ROUND(COALESCE(SUM(computed_cost_rub), 0), 2)
                FROM sub_recipe_items
                WHERE sub_recipe_items.sub_recipe_id = ${sId}
              ),
              cost_per_100g_rub = (
                SELECT ROUND((COALESCE(SUM(computed_cost_rub), 0) / output_net_weight_g) * 100, 2)
                FROM sub_recipe_items
                WHERE sub_recipe_items.sub_recipe_id = ${sId}
              ),
              updated_at = ${nowIso}
          WHERE id = ${sId}
        `);
      }
    }

    // 4. Обновляем компоненты десертов (и прямое сырье, и слои полуфабрикатов)
    // 4.1. Прямые ингредиенты в dessert_components
    tx.run(sql`
      UPDATE dessert_components
      SET computed_cost_rub = ROUND(quantity_g_or_units * ${newUnitCost}, 2),
          updated_at = ${nowIso}
      WHERE ingredient_id = ${ingredientId}
    `);

    // 4.2. Слои полуфабрикатов в dessert_components
    if (affectedSubRecipeIds.length > 0) {
      for (const sId of affectedSubRecipeIds) {
        tx.run(sql`
          UPDATE dessert_components
          SET computed_cost_rub = (
                SELECT ROUND((sr.cost_per_100g_rub / 100.0) * dessert_components.quantity_g_or_units, 2)
                FROM sub_recipes sr
                WHERE sr.id = ${sId}
              ),
              updated_at = ${nowIso}
          WHERE sub_recipe_id = ${sId}
        `);
      }
    }

    // 5. Находим все десерты, затронутые напрямую или через полуфабрикаты
    const affectedDessertRows = tx.all<{ id: string; oldCost: number }>(sql`
      SELECT DISTINCT d.id, d.calculated_cost_price_rub as oldCost
      FROM desserts d
      JOIN dessert_components dc ON dc.dessert_id = d.id
      WHERE dc.ingredient_id = ${ingredientId}
         OR dc.sub_recipe_id IN (
              SELECT sub_recipe_id FROM sub_recipe_items WHERE ingredient_id = ${ingredientId}
            )
    `);

    let maxDeltaRub = 0;

    for (const d of affectedDessertRows) {
      // Суммируем актуальную стоимость слоев сырья
      const compSumRow = tx.get<{ totalCost: number }>(sql`
        SELECT ROUND(COALESCE(SUM(computed_cost_rub), 0), 2) as totalCost
        FROM dessert_components
        WHERE dessert_id = ${d.id}
      `);

      const rawIngredientsCost = compSumRow?.totalCost ?? 0;

      // Получаем неизменяемые параметры десерта (упаковка, труд, overhead, наценка, налог)
      const currentD = tx
        .select({
          packagingCostRub: desserts.packagingCostRub,
          customDecorCostRub: desserts.customDecorCostRub,
          laborCostRub: desserts.laborCostRub,
          overheadCostRub: desserts.overheadCostRub,
          targetMarginPercent: desserts.targetMarginPercent,
          taxRatePercent: desserts.taxRatePercent,
          baseWeightKg: desserts.baseWeightKg,
        })
        .from(desserts)
        .where(eq(desserts.id, d.id))
        .get();

      if (currentD) {
        const fullPrimeCost = Number(
          (
            rawIngredientsCost +
            currentD.packagingCostRub +
            currentD.customDecorCostRub +
            currentD.laborCostRub +
            currentD.overheadCostRub
          ).toFixed(2),
        );

        const recommendedRetailPrice = calculateRecommendedSellingPrice(
          fullPrimeCost,
          currentD.targetMarginPercent,
          currentD.taxRatePercent,
        );

        const baseWeight = currentD.baseWeightKg > 0 ? currentD.baseWeightKg : 1.0;
        const pricePerKg = Number((recommendedRetailPrice / baseWeight).toFixed(2));
        const taxRatio = currentD.taxRatePercent / 100;
        const taxAmount = Number((recommendedRetailPrice * taxRatio).toFixed(2));
        const netProfit = Number((recommendedRetailPrice - fullPrimeCost - taxAmount).toFixed(2));
        const pocketIncome = Number((currentD.laborCostRub + netProfit).toFixed(2));

        const delta = Math.abs(fullPrimeCost - d.oldCost);
        if (delta > maxDeltaRub) {
          maxDeltaRub = delta;
        }

        // Записываем обновленные показатели десерта с сохранением предыдущей себестоимости
        tx.update(desserts)
          .set({
            previousCostPriceRub: d.oldCost,
            calculatedCostPriceRub: fullPrimeCost,
            recommendedSellingPriceRub: recommendedRetailPrice,
            sellingPricePerKgRub: pricePerKg,
            netProfitRub: netProfit,
            pocketIncomeRub: pocketIncome,
            lastRepricedAt: nowIso,
            updatedAt: nowIso,
          })
          .where(eq(desserts.id, d.id))
          .run();
      }
    }

    // 6. ЗАЩИТА ЗАКАЗОВ (Order Price Protection Guard):
    // Таблица `orders` строго НЕ обновляется! Согласованные суммы и слепки цен неприкосновенны.

    return {
      ingredientId,
      ingredientName: targetIng.name,
      oldPackagePriceRub,
      newPackagePriceRub,
      oldUnitCost,
      newUnitCost,
      unitDelta,
      updatedSubRecipesCount: affectedSubRecipeIds.length,
      updatedDessertsCount: affectedDessertRows.length,
      maxDeltaRub: Number(maxDeltaRub.toFixed(2)),
      executionTimeMs: Date.now() - startTime,
    };
  });
}

/**
 * Вычисляет влияние продуктовой инфляции на конкретный заказ без изменения его цен (Order Price Protection Guard).
 */
export function calculateOrderInflationImpact(
  database: AppDatabase,
  orderId: string,
): OrderInflationImpact | null {
  const orderRow = database.select().from(orders).where(eq(orders.id, orderId)).get();

  if (!orderRow) return null;

  let currentCalculatedCost = orderRow.costPriceSnapshotRub;

  if (orderRow.dessertId) {
    const dessertRow = database
      .select({ calculatedCostPriceRub: desserts.calculatedCostPriceRub })
      .from(desserts)
      .where(eq(desserts.id, orderRow.dessertId))
      .get();

    if (dessertRow) {
      currentCalculatedCost = dessertRow.calculatedCostPriceRub;
    }
  }

  const inflationDeltaRub = Number(
    (currentCalculatedCost - orderRow.costPriceSnapshotRub).toFixed(2),
  );

  const originalNetProfitRub = Number(
    (orderRow.agreedPriceRub - orderRow.costPriceSnapshotRub).toFixed(2),
  );

  const adjustedNetProfitRub = Number((orderRow.agreedPriceRub - currentCalculatedCost).toFixed(2));

  return {
    orderId: orderRow.id,
    orderNumber: orderRow.orderNumber,
    clientName: orderRow.clientName,
    dessertId: orderRow.dessertId,
    agreedPriceRub: orderRow.agreedPriceRub,
    costPriceSnapshotRub: orderRow.costPriceSnapshotRub,
    currentCalculatedCostRub: currentCalculatedCost,
    inflationDeltaRub,
    originalNetProfitRub,
    adjustedNetProfitRub,
  };
}
