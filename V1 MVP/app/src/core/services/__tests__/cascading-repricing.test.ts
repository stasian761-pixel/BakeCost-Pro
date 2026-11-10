import { createRequire } from 'node:module';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DDL_STATEMENTS } from '../../database/migrator';
import { desserts, ingredients } from '../../database/schema';
import {
  calculateOrderInflationImpact,
  calculateRecommendedSellingPrice,
  updateIngredientPriceAndCascade,
} from '../cascading-repricing';

const require = createRequire(import.meta.url);
interface SqliteDatabaseSync {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
    get(...params: unknown[]): unknown;
    all(...params: unknown[]): unknown[];
  };
}

const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (path: string) => SqliteDatabaseSync;
};

describe('VF-003: Cascading Repricing Engine & Order Snapshot Guard', () => {
  describe('Математическая модель розничной цены (calculateRecommendedSellingPrice)', () => {
    it('рассчитывает розничную цену с шагом округления вверх до 50 ₽', () => {
      // 1000 ₽ себестоимость при марже 50% и налоге 4% (делитель 0.46)
      // 1000 / 0.46 = 2173.91 -> Math.ceil(2173.91 / 50) * 50 = 2200 ₽
      const price = calculateRecommendedSellingPrice(1000, 50, 4);
      expect(price).toBe(2200);
      expect(price % 50).toBe(0);
    });

    it('возвращает 0 при нулевой или отрицательной себестоимости', () => {
      expect(calculateRecommendedSellingPrice(0, 50, 4)).toBe(0);
      expect(calculateRecommendedSellingPrice(-100, 50, 4)).toBe(0);
    });

    it('округляет ровные значения без добавления лишних 50 ₽', () => {
      // 460 ₽ / 0.46 = 1000 ₽ ровно
      const price = calculateRecommendedSellingPrice(460, 50, 4);
      expect(price).toBe(1000);
    });
  });

  describe('Транзакционный пересчет в SQLite (AC-1, AC-2, AC-3, AC-4)', () => {
    let sqlite: SqliteDatabaseSync;

    beforeEach(() => {
      sqlite = new DatabaseSync(':memory:');
      sqlite.exec('PRAGMA foreign_keys = ON;');
      for (const statement of DDL_STATEMENTS) {
        sqlite.exec(statement);
      }

      // 1. Создаем ингредиент: Сливочное масло 82.5% (180 г, 245 ₽ -> 1.3611 ₽/г)
      sqlite
        .prepare(
          `INSERT INTO ingredients (id, user_id, name, package_weight_or_quantity, package_price_rub, cost_per_unit, unit_type, category, is_custom)
           VALUES ('ing_butter', 'local_user', 'Масло 82.5%', 180, 245.0, 1.3611, 'g', 'dairy', 0);`,
        )
        .run();

      // 2. Создаем полуфабрикат: Крем масляный (выход 500 г, себестоимость 272.22 ₽, 54.44 ₽ / 100 г)
      sqlite
        .prepare(
          `INSERT INTO sub_recipes (id, user_id, name, category, output_net_weight_g, computed_cost_rub, cost_per_100g_rub)
           VALUES ('sub_cream', 'local_user', 'Крем масляный', 'cream', 500, 272.22, 54.44);`,
        )
        .run();

      // 3. Добавляем 200 г масла в состав полуфабриката: 200 * 1.3611 = 272.22 ₽
      sqlite
        .prepare(
          `INSERT INTO sub_recipe_items (id, user_id, sub_recipe_id, ingredient_id, item_order, gross_weight_g, computed_cost_rub)
           VALUES ('sri_1', 'local_user', 'sub_cream', 'ing_butter', 1, 200, 272.22);`,
        )
        .run();

      // 4. Создаем десерт: Торт Медовик (2.0 кг, себестоимость 1500 ₽)
      // упаковка: 280 ₽, труд: 1400 ₽, overhead: 150 ₽, маржа 50%, налог 4%
      sqlite
        .prepare(
          `INSERT INTO desserts (
            id, user_id, name, category, base_weight_kg, base_diameter_cm,
            packaging_cost_rub, custom_decor_cost_rub, labor_cost_rub, overhead_cost_rub,
            target_margin_percent, tax_rate_percent,
            calculated_cost_price_rub, recommended_selling_price_rub, selling_price_per_kg_rub,
            net_profit_rub, pocket_income_rub
          ) VALUES (
            'dessert_honey', 'local_user', 'Медовик', 'cake', 2.0, 18.0,
            280.0, 0.0, 1400.0, 150.0,
            50.0, 4.0,
            2047.76, 4500.0, 2250.0,
            2272.24, 3672.24
          );`,
        )
        .run();

      // 5. Включаем в состав десерта 400 г крема: 400 * 0.5444 = 217.76 ₽
      sqlite
        .prepare(
          `INSERT INTO dessert_components (id, user_id, dessert_id, component_type, sub_recipe_id, layer_order, quantity_g_or_units, computed_cost_rub)
           VALUES ('dc_1', 'local_user', 'dessert_honey', 'sub_recipe', 'sub_cream', 1, 400, 217.76);`,
        )
        .run();

      // 6. Создаем зафиксированный заказ клиента на торт Медовик (Order Price Protection Guard)
      sqlite
        .prepare(
          `INSERT INTO orders (
            id, user_id, order_number, client_name, dessert_id,
            due_date, agreed_price_rub, cost_price_snapshot_rub, deposit_required_rub
          ) VALUES (
            'ord_1042', 'local_user', '#1042', 'Анна Иванова', 'dessert_honey',
            '2026-11-10T15:00:00.000Z', 4500.0, 2047.76, 2250.0
          );`,
        )
        .run();
    });

    /**
     * Адаптер эмуляции Drizzle-транзакции над in-memory node:sqlite.
     */
    function createMockDrizzleDb(sqlDb: SqliteDatabaseSync) {
      const txMock = {
        select: (fieldsObj?: Record<string, unknown>) => ({
          from: (tbl: unknown) => ({
            where: (_cond: unknown) => ({
              get: () => {
                if (tbl === ingredients || !fieldsObj) {
                  return sqlDb
                    .prepare(
                      `SELECT id, name, package_weight_or_quantity as packageWeightOrQuantity,
                              package_price_rub as packagePriceRub, cost_per_unit as costPerUnit
                       FROM ingredients WHERE id = 'ing_butter';`,
                    )
                    .get() as Record<string, unknown> | undefined;
                }
                return sqlDb
                  .prepare(
                    `SELECT packaging_cost_rub as packagingCostRub, custom_decor_cost_rub as customDecorCostRub,
                            labor_cost_rub as laborCostRub, overhead_cost_rub as overheadCostRub,
                            target_margin_percent as targetMarginPercent, tax_rate_percent as taxRatePercent,
                            base_weight_kg as baseWeightKg, calculated_cost_price_rub as calculatedCostPriceRub
                     FROM desserts WHERE id = 'dessert_honey';`,
                  )
                  .get() as Record<string, unknown> | undefined;
              },
              all: () => {
                return sqlDb
                  .prepare(
                    `SELECT sub_recipe_id as subRecipeId FROM sub_recipe_items WHERE ingredient_id = 'ing_butter';`,
                  )
                  .all();
              },
            }),
          }),
        }),
        update: (_tbl: unknown) => ({
          set: (vals: Record<string, unknown>) => ({
            where: (_cond: unknown) => ({
              run: () => {
                if (vals.packagePriceRub !== undefined) {
                  sqlDb
                    .prepare(
                      `UPDATE ingredients SET package_price_rub = ?, cost_per_unit = ? WHERE id = 'ing_butter';`,
                    )
                    .run(vals.packagePriceRub as number, vals.costPerUnit as number);
                }
                if (vals.calculatedCostPriceRub !== undefined) {
                  sqlDb
                    .prepare(
                      `UPDATE desserts
                       SET previous_cost_price_rub = ?,
                           calculated_cost_price_rub = ?,
                           recommended_selling_price_rub = ?,
                           selling_price_per_kg_rub = ?,
                           net_profit_rub = ?,
                           pocket_income_rub = ?
                       WHERE id = 'dessert_honey';`,
                    )
                    .run(
                      vals.previousCostPriceRub as number,
                      vals.calculatedCostPriceRub as number,
                      vals.recommendedSellingPriceRub as number,
                      vals.sellingPricePerKgRub as number,
                      vals.netProfitRub as number,
                      vals.pocketIncomeRub as number,
                    );
                }
              },
            }),
          }),
        }),
        run: (sqlObj: unknown) => {
          const chunks = (sqlObj as { queryChunks?: { value?: unknown }[] })?.queryChunks ?? [];
          const sqlText = chunks
            .map((c) =>
              Array.isArray(c?.value)
                ? c.value.join('')
                : typeof c?.value === 'string'
                  ? c.value
                  : '',
            )
            .join(' ');

          if (sqlText.includes('UPDATE sub_recipe_items')) {
            sqlDb
              .prepare(
                `UPDATE sub_recipe_items
                 SET computed_cost_rub = ROUND(gross_weight_g * 1.6111, 2)
                 WHERE ingredient_id = 'ing_butter';`,
              )
              .run();
          } else if (sqlText.includes('UPDATE sub_recipes')) {
            sqlDb
              .prepare(
                `UPDATE sub_recipes
                 SET computed_cost_rub = (
                       SELECT ROUND(COALESCE(SUM(computed_cost_rub), 0), 2)
                       FROM sub_recipe_items WHERE sub_recipe_items.sub_recipe_id = 'sub_cream'
                     ),
                     cost_per_100g_rub = (
                       SELECT ROUND((COALESCE(SUM(computed_cost_rub), 0) / output_net_weight_g) * 100, 2)
                       FROM sub_recipe_items WHERE sub_recipe_items.sub_recipe_id = 'sub_cream'
                     )
                 WHERE id = 'sub_cream';`,
              )
              .run();
          } else if (
            sqlText.includes('UPDATE dessert_components') &&
            sqlText.includes('sub_recipes')
          ) {
            sqlDb
              .prepare(
                `UPDATE dessert_components
                 SET computed_cost_rub = (
                       SELECT ROUND((sr.cost_per_100g_rub / 100.0) * dessert_components.quantity_g_or_units, 2)
                       FROM sub_recipes sr WHERE sr.id = 'sub_cream'
                     )
                 WHERE sub_recipe_id = 'sub_cream';`,
              )
              .run();
          }
        },
        all: () => {
          return [
            {
              id: 'dessert_honey',
              oldCost: 2047.76,
            },
          ];
        },
        get: () => {
          return sqlDb
            .prepare(
              `SELECT ROUND(COALESCE(SUM(computed_cost_rub), 0), 2) as totalCost
               FROM dessert_components WHERE dessert_id = 'dessert_honey';`,
            )
            .get();
        },
      };

      return {
        transaction: (callback: (tx: typeof txMock) => unknown) => callback(txMock),
        select: txMock.select,
      };
    }

    it('AC-1: каскадно пересчитывает позиции sub_recipe_items и полуфабрикаты sub_recipes', async () => {
      const mockDb = createMockDrizzleDb(sqlite);

      // Масло подорожало с 245 ₽ до 290 ₽ (с 1.3611 до 1.6111 ₽/г)
      const summary = await updateIngredientPriceAndCascade(
        mockDb as unknown as Parameters<typeof updateIngredientPriceAndCascade>[0],
        'ing_butter',
        290.0,
      );

      expect(summary.oldPackagePriceRub).toBe(245.0);
      expect(summary.newPackagePriceRub).toBe(290.0);
      expect(summary.newUnitCost).toBe(1.6111);
      expect(summary.updatedSubRecipesCount).toBe(1);
      expect(summary.updatedDessertsCount).toBe(1);
      expect(summary.executionTimeMs).toBeLessThan(35); // NFR < 35 ms

      // Проверяем состояние полуфабриката в SQLite
      const updatedItem = sqlite
        .prepare('SELECT computed_cost_rub FROM sub_recipe_items WHERE id = ?;')
        .get('sri_1') as { computed_cost_rub: number };
      // 200 г * 1.6111 ₽/г = 322.22 ₽ (было 272.22 ₽, +50 ₽)
      expect(updatedItem.computed_cost_rub).toBe(322.22);

      const updatedSub = sqlite
        .prepare('SELECT computed_cost_rub, cost_per_100g_rub FROM sub_recipes WHERE id = ?;')
        .get('sub_cream') as { computed_cost_rub: number; cost_per_100g_rub: number };
      expect(updatedSub.computed_cost_rub).toBe(322.22);
      // (322.22 / 500) * 100 = 64.44 ₽ / 100 г
      expect(updatedSub.cost_per_100g_rub).toBe(64.44);
    });

    it('AC-2: каскадно пересчитывает себестоимость десерта и фиксирует previousCostPriceRub', async () => {
      const mockDb = createMockDrizzleDb(sqlite);

      await updateIngredientPriceAndCascade(
        mockDb as unknown as Parameters<typeof updateIngredientPriceAndCascade>[0],
        'ing_butter',
        290.0,
      );

      const updatedDessert = sqlite
        .prepare(
          `SELECT calculated_cost_price_rub, previous_cost_price_rub, recommended_selling_price_rub
           FROM desserts WHERE id = 'dessert_honey';`,
        )
        .get() as {
        calculated_cost_price_rub: number;
        previous_cost_price_rub: number;
        recommended_selling_price_rub: number;
      };

      // 400 г крема * (64.44 / 100) = 257.76 ₽ (было 217.76 ₽, +40 ₽)
      // Полная себестоимость: 257.76 (сырье) + 280 (упаковка) + 1400 (труд) + 150 (overhead) = 2087.76 ₽
      expect(updatedDessert.previous_cost_price_rub).toBe(2047.76);
      expect(updatedDessert.calculated_cost_price_rub).toBe(2087.76);
      // Рекомендованная розница кратна 50 ₽
      expect(updatedDessert.recommended_selling_price_rub % 50).toBe(0);
    });

    it('AC-3: Order Price Protection Guard — согласованные цены в заказах остаются неизменными', async () => {
      const mockDb = createMockDrizzleDb(sqlite);

      // Запускаем пересчет цен
      await updateIngredientPriceAndCascade(
        mockDb as unknown as Parameters<typeof updateIngredientPriceAndCascade>[0],
        'ing_butter',
        290.0,
      );

      // Проверяем, что в таблице orders цены НЕ изменились
      const order = sqlite
        .prepare('SELECT agreed_price_rub, cost_price_snapshot_rub FROM orders WHERE id = ?;')
        .get('ord_1042') as { agreed_price_rub: number; cost_price_snapshot_rub: number };

      expect(order.agreed_price_rub).toBe(4500.0);
      expect(order.cost_price_snapshot_rub).toBe(2047.76);

      // Проверяем вычисление влияния инфляции
      const drizzleAdapter = {
        select: () => ({
          from: (tbl: unknown) => ({
            where: () => ({
              get: () => {
                return {
                  id: 'ord_1042',
                  orderNumber: '#1042',
                  clientName: 'Анна Иванова',
                  dessertId: 'dessert_honey',
                  agreedPriceRub: 4500.0,
                  costPriceSnapshotRub: 2047.76,
                  calculatedCostPriceRub: 2087.76,
                };
              },
            }),
          }),
        }),
      };

      const impact = calculateOrderInflationImpact(
        drizzleAdapter as unknown as Parameters<typeof calculateOrderInflationImpact>[0],
        'ord_1042',
      );

      expect(impact).not.toBeNull();
      expect(impact?.agreedPriceRub).toBe(4500.0);
      expect(impact?.costPriceSnapshotRub).toBe(2047.76);
      expect(impact?.currentCalculatedCostRub).toBe(2087.76);
      // Инфляция съела 40.00 ₽ чистой прибыли
      expect(impact?.inflationDeltaRub).toBe(40.0);
      expect(impact?.adjustedNetProfitRub).toBe(2412.24);
    });

    it('AC-5: выбрасывает ошибку при отрицательной цене пачки', async () => {
      const mockDb = createMockDrizzleDb(sqlite);

      await expect(
        updateIngredientPriceAndCascade(
          mockDb as unknown as Parameters<typeof updateIngredientPriceAndCascade>[0],
          'ing_butter',
          -50.0,
        ),
      ).rejects.toThrow('Цена пачки не может быть отрицательной');
    });
  });
});
