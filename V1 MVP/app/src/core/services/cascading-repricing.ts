import type { AppDatabase } from '@/core/database/client';
import { desserts, ingredients, orders, subRecipeItems } from '@/core/database/schema';
import dayjs from 'dayjs';
import { eq, sql } from 'drizzle-orm';
import {
  type OrderInflationImpact,
  calculateRecommendedSellingPrice,
  computeDessertFinancials,
  computeOrderInflationImpactFromValues,
  roundCurrency,
  roundUnitCost,
} from './pricing-math';
import { bumpVoiceCacheEpoch } from './voice-cache-bus';

export { calculateRecommendedSellingPrice, type OrderInflationImpact };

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
  signedMaxDeltaRub: number;
  executionTimeMs: number;
}

/**
 * Предпросмотр влияния изменения цены сырья на связанные рецепты и торты (VF-003).
 */
export interface IngredientCascadeImpact {
  subRecipesCount: number;
  dessertsCount: number;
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
    const newUnitCost = roundUnitCost(newPackagePriceRub / targetIng.packageWeightOrQuantity);
    const unitDelta = roundUnitCost(newUnitCost - oldUnitCost);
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
        signedMaxDeltaRub: 0,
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

      // 3.2. Пересчитываем итоговую себестоимость всех затронутых полуфабрикатов одним набором SQL
      tx.run(sql`
        UPDATE sub_recipes
        SET computed_cost_rub = (
              SELECT ROUND(COALESCE(SUM(sri.computed_cost_rub), 0), 2)
              FROM sub_recipe_items sri
              WHERE sri.sub_recipe_id = sub_recipes.id
            ),
            cost_per_100g_rub = (
              SELECT ROUND((COALESCE(SUM(sri.computed_cost_rub), 0) / sub_recipes.output_net_weight_g) * 100, 2)
              FROM sub_recipe_items sri
              WHERE sri.sub_recipe_id = sub_recipes.id
            ),
            updated_at = ${nowIso}
        WHERE id IN (
          SELECT DISTINCT sub_recipe_id
          FROM sub_recipe_items
          WHERE ingredient_id = ${ingredientId}
        )
      `);
    }

    // 4. Обновляем компоненты десертов (и прямое сырье, и слои полуфабрикатов)
    // 4.1. Прямые ингредиенты в dessert_components
    tx.run(sql`
      UPDATE dessert_components
      SET computed_cost_rub = ROUND(quantity_g_or_units * ${newUnitCost}, 2),
          updated_at = ${nowIso}
      WHERE ingredient_id = ${ingredientId}
    `);

    // 4.2. Слои полуфабрикатов в dessert_components (единым набором SQL)
    if (affectedSubRecipeIds.length > 0) {
      tx.run(sql`
        UPDATE dessert_components
        SET computed_cost_rub = (
              SELECT ROUND((sr.cost_per_100g_rub / 100.0) * dessert_components.quantity_g_or_units, 2)
              FROM sub_recipes sr
              WHERE sr.id = dessert_components.sub_recipe_id
            ),
            updated_at = ${nowIso}
        WHERE sub_recipe_id IN (
          SELECT DISTINCT sub_recipe_id
          FROM sub_recipe_items
          WHERE ingredient_id = ${ingredientId}
        )
      `);
    }

    // 5. Находим все затронутые десерты (напрямую или через полуфабрикаты) одним запросом вместе с суммой сырья
    const affectedDessertRows = tx.all<{
      id: string;
      oldCost: number;
      packagingCostRub?: number;
      customDecorCostRub?: number;
      laborCostRub?: number;
      overheadCostRub?: number;
      targetMarginPercent?: number;
      taxRatePercent?: number;
      baseWeightKg?: number;
      rawIngredientsCost?: number;
    }>(sql`
      SELECT
        d.id as id,
        d.calculated_cost_price_rub as oldCost,
        d.packaging_cost_rub as packagingCostRub,
        d.custom_decor_cost_rub as customDecorCostRub,
        d.labor_cost_rub as laborCostRub,
        d.overhead_cost_rub as overheadCostRub,
        d.target_margin_percent as targetMarginPercent,
        d.tax_rate_percent as taxRatePercent,
        d.base_weight_kg as baseWeightKg,
        ROUND(COALESCE((
          SELECT SUM(dc2.computed_cost_rub)
          FROM dessert_components dc2
          WHERE dc2.dessert_id = d.id
        ), 0), 2) as rawIngredientsCost
      FROM desserts d
      WHERE d.is_archived = 0
        AND d.deleted_at IS NULL
        AND EXISTS (
          SELECT 1 FROM dessert_components dc
          WHERE dc.dessert_id = d.id
            AND (dc.ingredient_id = ${ingredientId}
              OR dc.sub_recipe_id IN (
                SELECT sub_recipe_id FROM sub_recipe_items WHERE ingredient_id = ${ingredientId}
              ))
        )
    `);

    let maxDeltaRub = 0;
    let signedMaxDeltaRub = 0;

    interface PendingDessertUpdate {
      id: string;
      previousCostPriceRub: number;
      calculatedCostPriceRub: number;
      recommendedSellingPriceRub: number;
      sellingPricePerKgRub: number;
      netProfitRub: number;
      pocketIncomeRub: number;
    }

    const pendingUpdates: PendingDessertUpdate[] = [];

    for (const d of affectedDessertRows) {
      let rawIngredientsCost = d.rawIngredientsCost;
      let dessertParams:
        | {
            packagingCostRub: number;
            customDecorCostRub: number;
            laborCostRub: number;
            overheadCostRub: number;
            targetMarginPercent: number;
            taxRatePercent: number;
            baseWeightKg: number;
          }
        | undefined;

      if (d.packagingCostRub !== undefined && rawIngredientsCost !== undefined) {
        dessertParams = {
          packagingCostRub: d.packagingCostRub,
          customDecorCostRub: d.customDecorCostRub ?? 0,
          laborCostRub: d.laborCostRub ?? 0,
          overheadCostRub: d.overheadCostRub ?? 0,
          targetMarginPercent: d.targetMarginPercent ?? 50,
          taxRatePercent: d.taxRatePercent ?? 4,
          baseWeightKg: d.baseWeightKg ?? 1,
        };
      } else {
        const compSumRow = tx.get<{ totalCost: number }>(sql`
          SELECT ROUND(COALESCE(SUM(computed_cost_rub), 0), 2) as totalCost
          FROM dessert_components
          WHERE dessert_id = ${d.id}
        `);
        rawIngredientsCost = compSumRow?.totalCost ?? 0;

        dessertParams = tx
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
      }

      if (dessertParams) {
        const financials = computeDessertFinancials({
          rawIngredientsCostRub: rawIngredientsCost,
          packagingCostRub: dessertParams.packagingCostRub,
          customDecorCostRub: dessertParams.customDecorCostRub,
          laborCostRub: dessertParams.laborCostRub,
          overheadCostRub: dessertParams.overheadCostRub,
          targetMarginPercent: dessertParams.targetMarginPercent,
          taxRatePercent: dessertParams.taxRatePercent,
          baseWeightKg: dessertParams.baseWeightKg,
        });

        const signedDelta = roundCurrency(financials.calculatedCostPriceRub - d.oldCost);
        const absDelta = Math.abs(signedDelta);
        if (absDelta > maxDeltaRub) {
          maxDeltaRub = absDelta;
          signedMaxDeltaRub = signedDelta;
        }

        pendingUpdates.push({
          id: d.id,
          previousCostPriceRub: d.oldCost,
          calculatedCostPriceRub: financials.calculatedCostPriceRub,
          recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
          sellingPricePerKgRub: financials.sellingPricePerKgRub,
          netProfitRub: financials.netProfitRub,
          pocketIncomeRub: financials.pocketIncomeRub,
        });
      }
    }

    if (pendingUpdates.length === 1) {
      const u = pendingUpdates[0];
      tx.update(desserts)
        .set({
          previousCostPriceRub: u.previousCostPriceRub,
          calculatedCostPriceRub: u.calculatedCostPriceRub,
          recommendedSellingPriceRub: u.recommendedSellingPriceRub,
          sellingPricePerKgRub: u.sellingPricePerKgRub,
          netProfitRub: u.netProfitRub,
          pocketIncomeRub: u.pocketIncomeRub,
          lastRepricedAt: nowIso,
          updatedAt: nowIso,
        })
        .where(eq(desserts.id, u.id))
        .run();
    } else if (pendingUpdates.length > 1) {
      const CHUNK_SIZE = 35;
      for (let i = 0; i < pendingUpdates.length; i += CHUNK_SIZE) {
        const chunk = pendingUpdates.slice(i, i + CHUNK_SIZE);
        const idsClause = sql.join(
          chunk.map((u) => sql`${u.id}`),
          sql`, `,
        );
        const prevCases = sql.join(
          chunk.map((u) => sql`WHEN ${u.id} THEN ${u.previousCostPriceRub}`),
          sql` `,
        );
        const calcCases = sql.join(
          chunk.map((u) => sql`WHEN ${u.id} THEN ${u.calculatedCostPriceRub}`),
          sql` `,
        );
        const recCases = sql.join(
          chunk.map((u) => sql`WHEN ${u.id} THEN ${u.recommendedSellingPriceRub}`),
          sql` `,
        );
        const kgCases = sql.join(
          chunk.map((u) => sql`WHEN ${u.id} THEN ${u.sellingPricePerKgRub}`),
          sql` `,
        );
        const profitCases = sql.join(
          chunk.map((u) => sql`WHEN ${u.id} THEN ${u.netProfitRub}`),
          sql` `,
        );
        const pocketCases = sql.join(
          chunk.map((u) => sql`WHEN ${u.id} THEN ${u.pocketIncomeRub}`),
          sql` `,
        );

        tx.run(sql`
          UPDATE desserts
          SET previous_cost_price_rub = CASE id ${prevCases} END,
              calculated_cost_price_rub = CASE id ${calcCases} END,
              recommended_selling_price_rub = CASE id ${recCases} END,
              selling_price_per_kg_rub = CASE id ${kgCases} END,
              net_profit_rub = CASE id ${profitCases} END,
              pocket_income_rub = CASE id ${pocketCases} END,
              last_repriced_at = ${nowIso},
              updated_at = ${nowIso}
          WHERE id IN (${idsClause})
        `);
      }
    }

    // 6. ЗАЩИТА ЗАКАЗОВ (Order Price Protection Guard):
    // Таблица `orders` строго НЕ обновляется! Согласованные суммы и слепки цен неприкосновенны.

    bumpVoiceCacheEpoch(database);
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
      maxDeltaRub: roundCurrency(maxDeltaRub),
      signedMaxDeltaRub: roundCurrency(signedMaxDeltaRub),
      executionTimeMs: Date.now() - startTime,
    };
  });
}

/**
 * Возвращает количество активных полуфабрикатов и десертов, которые будут затронуты
 * при изменении закупочной цены указанного ингредиента.
 */
export function getIngredientCascadeImpact(
  database: AppDatabase,
  ingredientId: string,
): IngredientCascadeImpact {
  const subRecipeRow = database.get<{ cnt: number }>(sql`
    SELECT COUNT(DISTINCT sri.sub_recipe_id) as cnt
    FROM sub_recipe_items sri
    JOIN sub_recipes sr ON sr.id = sri.sub_recipe_id
    WHERE sri.ingredient_id = ${ingredientId}
      AND sr.is_archived = 0
      AND sr.deleted_at IS NULL
  `);

  const dessertRow = database.get<{ cnt: number }>(sql`
    SELECT COUNT(DISTINCT d.id) as cnt
    FROM desserts d
    JOIN dessert_components dc ON dc.dessert_id = d.id
    WHERE (dc.ingredient_id = ${ingredientId}
       OR dc.sub_recipe_id IN (
            SELECT sri.sub_recipe_id
            FROM sub_recipe_items sri
            JOIN sub_recipes sr ON sr.id = sri.sub_recipe_id
            WHERE sri.ingredient_id = ${ingredientId}
              AND sr.is_archived = 0
              AND sr.deleted_at IS NULL
          ))
      AND d.is_archived = 0
      AND d.deleted_at IS NULL
  `);

  return {
    subRecipesCount: Number(subRecipeRow?.cnt ?? 0),
    dessertsCount: Number(dessertRow?.cnt ?? 0),
  };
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

  return computeOrderInflationImpactFromValues({
    orderId: orderRow.id,
    orderNumber: orderRow.orderNumber,
    clientName: orderRow.clientName,
    dessertId: orderRow.dessertId,
    agreedPriceRub: orderRow.agreedPriceRub,
    costPriceSnapshotRub: orderRow.costPriceSnapshotRub,
    currentCalculatedCostRub: currentCalculatedCost,
  });
}
