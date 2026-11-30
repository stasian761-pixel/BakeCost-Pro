import { createRequire } from 'node:module';
import { beforeEach, describe, expect, it } from 'vitest';

import { DDL_STATEMENTS } from '../migrator';
import * as schema from '../schema';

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

describe('SQLite & Drizzle Schema Integrity (Task 02)', () => {
  let db: SqliteDatabaseSync;

  beforeEach(() => {
    db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');
    for (const statement of DDL_STATEMENTS) {
      db.exec(statement);
    }
  });

  describe('AC-1 & AC-2: Schema Structure and 8 Tables Creation', () => {
    it('экспортирует все 8 Drizzle-схем таблиц V1 MVP', () => {
      expect(schema.bakerySettings).toBeDefined();
      expect(schema.ingredients).toBeDefined();
      expect(schema.subRecipes).toBeDefined();
      expect(schema.subRecipeItems).toBeDefined();
      expect(schema.desserts).toBeDefined();
      expect(schema.dessertComponents).toBeDefined();
      expect(schema.orders).toBeDefined();
      expect(schema.usageEvents).toBeDefined();
    });

    it('создает все 8 реляционных таблиц в базе данных', () => {
      const rows = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name ASC",
        )
        .all() as readonly { name: string }[];

      const tableNames = rows.map((r) => r.name);
      expect(tableNames).toEqual([
        'bakery_settings',
        'dessert_components',
        'desserts',
        'ingredients',
        'orders',
        'sub_recipe_items',
        'sub_recipes',
        'usage_events',
      ]);
    });

    it('подтверждает активность PRAGMA foreign_keys = ON', () => {
      const result = db.prepare('PRAGMA foreign_keys;').get() as { foreign_keys: number };
      expect(result.foreign_keys).toBe(1);
    });
  });

  describe('AC-3: Уникальность порядка слоев десерта (layer_order)', () => {
    it('запрещает создание дублирующих порядковых номеров слоев в одном десерте', () => {
      // Создаем ингредиент, десерт и полуфабрикат
      db.prepare(
        "INSERT INTO ingredients (id, name, package_weight_or_quantity, package_price_rub, cost_per_unit) VALUES ('ing-1', 'Масло', 180, 240, 1.33)",
      ).run();
      db.prepare(
        "INSERT INTO sub_recipes (id, name, output_net_weight_g, computed_cost_rub, cost_per_100g_rub) VALUES ('sub-1', 'Бисквит', 500, 250, 50)",
      ).run();
      db.prepare(
        "INSERT INTO desserts (id, name, base_weight_kg, calculated_cost_price_rub, recommended_selling_price_rub, selling_price_per_kg_rub, net_profit_rub, pocket_income_rub) VALUES ('des-1', 'Торт 1', 2.0, 1000, 2500, 1250, 1500, 2500)",
      ).run();

      // Слой 1
      db.prepare(
        "INSERT INTO dessert_components (id, dessert_id, component_type, sub_recipe_id, layer_order, quantity_g_or_units, computed_cost_rub) VALUES ('comp-1', 'des-1', 'sub_recipe', 'sub-1', 1, 500, 250)",
      ).run();

      // Повтор слоя 1 для того же десерта должен выбросить ошибку UNIQUE
      expect(() => {
        db.prepare(
          "INSERT INTO dessert_components (id, dessert_id, component_type, sub_recipe_id, layer_order, quantity_g_or_units, computed_cost_rub) VALUES ('comp-2', 'des-1', 'sub_recipe', 'sub-1', 1, 500, 250)",
        ).run();
      }).toThrow(/UNIQUE constraint failed/);

      // Слой 2 для того же десерта создается успешно
      expect(() => {
        db.prepare(
          "INSERT INTO dessert_components (id, dessert_id, component_type, sub_recipe_id, layer_order, quantity_g_or_units, computed_cost_rub) VALUES ('comp-2', 'des-1', 'sub_recipe', 'sub-1', 2, 500, 250)",
        ).run();
      }).not.toThrow();
    });
  });

  describe('AC-4: Каскадное удаление (CASCADE) и защита от удаления (RESTRICT)', () => {
    it('блокирует удаление сырья при наличии связей через ON DELETE RESTRICT', () => {
      db.prepare(
        "INSERT INTO ingredients (id, name, package_weight_or_quantity, package_price_rub, cost_per_unit) VALUES ('ing-flour', 'Мука', 1000, 80, 0.08)",
      ).run();
      db.prepare(
        "INSERT INTO sub_recipes (id, name, output_net_weight_g, computed_cost_rub, cost_per_100g_rub) VALUES ('sub-sponge', 'Шифон', 500, 150, 30)",
      ).run();
      db.prepare(
        "INSERT INTO sub_recipe_items (id, sub_recipe_id, ingredient_id, gross_weight_g, computed_cost_rub) VALUES ('sri-1', 'sub-sponge', 'ing-flour', 200, 16)",
      ).run();

      expect(() => {
        db.prepare("DELETE FROM ingredients WHERE id = 'ing-flour'").run();
      }).toThrow(/FOREIGN KEY constraint failed/);
    });

    it('автоматически удаляет sub_recipe_items при удалении sub_recipe через CASCADE', () => {
      db.prepare(
        "INSERT INTO ingredients (id, name, package_weight_or_quantity, package_price_rub, cost_per_unit) VALUES ('ing-sugar', 'Сахар', 1000, 70, 0.07)",
      ).run();
      db.prepare(
        "INSERT INTO sub_recipes (id, name, output_net_weight_g, computed_cost_rub, cost_per_100g_rub) VALUES ('sub-caramel', 'Карамель', 300, 100, 33.3)",
      ).run();
      db.prepare(
        "INSERT INTO sub_recipe_items (id, sub_recipe_id, ingredient_id, gross_weight_g, computed_cost_rub) VALUES ('sri-2', 'sub-caramel', 'ing-sugar', 150, 10.5)",
      ).run();

      db.prepare("DELETE FROM sub_recipes WHERE id = 'sub-caramel'").run();

      const items = db
        .prepare(
          "SELECT count(*) as count FROM sub_recipe_items WHERE sub_recipe_id = 'sub-caramel'",
        )
        .get() as { count: number };
      expect(items.count).toBe(0);
    });

    it('автоматически удаляет dessert_components при удалении десерта через CASCADE', () => {
      db.prepare(
        "INSERT INTO desserts (id, name, base_weight_kg, calculated_cost_price_rub, recommended_selling_price_rub, selling_price_per_kg_rub, net_profit_rub, pocket_income_rub) VALUES ('des-del', 'На удаление', 1.5, 800, 2000, 1333, 1200, 2000)",
      ).run();
      db.prepare(
        "INSERT INTO ingredients (id, name, package_weight_or_quantity, package_price_rub, cost_per_unit) VALUES ('ing-berry', 'Клубника', 500, 300, 0.6)",
      ).run();
      db.prepare(
        "INSERT INTO dessert_components (id, dessert_id, component_type, ingredient_id, layer_order, quantity_g_or_units, computed_cost_rub) VALUES ('comp-direct', 'des-del', 'ingredient', 'ing-berry', 1, 150, 90)",
      ).run();

      db.prepare("DELETE FROM desserts WHERE id = 'des-del'").run();

      const comps = db
        .prepare("SELECT count(*) as count FROM dessert_components WHERE dessert_id = 'des-del'")
        .get() as { count: number };
      expect(comps.count).toBe(0);
    });
  });

  describe('Валидация CHECK-ограничений (Data Integrity Constraints)', () => {
    it('запрещает неположительный вес упаковки в ingredients', () => {
      expect(() => {
        db.prepare(
          "INSERT INTO ingredients (id, name, package_weight_or_quantity, package_price_rub, cost_per_unit) VALUES ('ing-bad-weight', 'Тест', 0, 100, 1)",
        ).run();
      }).toThrow(/CHECK constraint failed: check_v1_ingredient_qty/);
    });

    it('запрещает отрицательную цену пачки в ingredients', () => {
      expect(() => {
        db.prepare(
          "INSERT INTO ingredients (id, name, package_weight_or_quantity, package_price_rub, cost_per_unit) VALUES ('ing-bad-price', 'Тест', 100, -50, 1)",
        ).run();
      }).toThrow(/CHECK constraint failed: check_v1_ingredient_price/);
    });

    it('проверяет геометрическую форму десерта (круг/квадрат/прямоугольник)', () => {
      // Прямоугольник без длины должен упасть
      expect(() => {
        db.prepare(
          "INSERT INTO desserts (id, name, shape_type, base_width_cm, base_weight_kg, calculated_cost_price_rub, recommended_selling_price_rub, selling_price_per_kg_rub, net_profit_rub, pocket_income_rub) VALUES ('des-geom-bad', 'Рулет', 'rectangle', 15, 1.0, 500, 1200, 1200, 700, 1200)",
        ).run();
      }).toThrow(/CHECK constraint failed: check_v1_dessert_geometry/);

      // Корректный прямоугольник с шириной и длиной проходит
      expect(() => {
        db.prepare(
          "INSERT INTO desserts (id, name, shape_type, base_width_cm, base_length_cm, base_weight_kg, calculated_cost_price_rub, recommended_selling_price_rub, selling_price_per_kg_rub, net_profit_rub, pocket_income_rub) VALUES ('des-geom-ok', 'Рулет', 'rectangle', 15, 25, 1.0, 500, 1200, 1200, 700, 1200)",
        ).run();
      }).not.toThrow();
    });

    it('валидирует поле actual_weight_kg в orders (VF-007)', () => {
      // Корректная вставка с actual_weight_kg
      db.prepare(
        "INSERT INTO orders (id, order_number, client_name, due_date, agreed_price_rub, cost_price_snapshot_rub, deposit_required_rub, deposit_paid_rub, final_payment_rub, cake_weight_kg, actual_weight_kg) VALUES ('ord-actual-ok', '#2001', 'Ольга', '2026-11-20T12:00:00.000Z', 4000, 1500, 2000, 2000, 2000, 2.0, 2.12)",
      ).run();

      const inserted = db
        .prepare("SELECT actual_weight_kg FROM orders WHERE id = 'ord-actual-ok'")
        .get() as { actual_weight_kg: number };
      expect(inserted.actual_weight_kg).toBe(2.12);

      // Запрещает неположительный actual_weight_kg
      expect(() => {
        db.prepare(
          "INSERT INTO orders (id, order_number, client_name, due_date, agreed_price_rub, cost_price_snapshot_rub, deposit_required_rub, actual_weight_kg) VALUES ('ord-actual-bad', '#2002', 'Петр', '2026-11-20T12:00:00.000Z', 4000, 1500, 2000, 0)",
        ).run();
      }).toThrow(/CHECK constraint failed: check_v1_orders_actual_weight/);
    });

    it('проверяет полиморфную ссылку в dessert_components (ровно один источник)', () => {
      db.prepare(
        "INSERT INTO desserts (id, name, base_weight_kg, calculated_cost_price_rub, recommended_selling_price_rub, selling_price_per_kg_rub, net_profit_rub, pocket_income_rub) VALUES ('des-poly', 'Торт', 1.0, 500, 1200, 1200, 700, 1200)",
      ).run();
      db.prepare(
        "INSERT INTO ingredients (id, name, package_weight_or_quantity, package_price_rub, cost_per_unit) VALUES ('ing-poly', 'Орехи', 100, 200, 2)",
      ).run();
      db.prepare(
        "INSERT INTO sub_recipes (id, name, output_net_weight_g, computed_cost_rub, cost_per_100g_rub) VALUES ('sub-poly', 'Пралине', 100, 250, 250)",
      ).run();

      // Ошибка: указаны оба sub_recipe_id и ingredient_id
      expect(() => {
        db.prepare(
          "INSERT INTO dessert_components (id, dessert_id, component_type, sub_recipe_id, ingredient_id, layer_order, quantity_g_or_units, computed_cost_rub) VALUES ('poly-bad', 'des-poly', 'sub_recipe', 'sub-poly', 'ing-poly', 1, 50, 100)",
        ).run();
      }).toThrow(/CHECK constraint failed: check_v1_dessert_component_ref/);

      // Ошибка: не указан ни один источник
      expect(() => {
        db.prepare(
          "INSERT INTO dessert_components (id, dessert_id, component_type, layer_order, quantity_g_or_units, computed_cost_rub) VALUES ('poly-empty', 'des-poly', 'sub_recipe', 1, 50, 100)",
        ).run();
      }).toThrow(/CHECK constraint failed: check_v1_dessert_component_ref/);
    });
  });

  describe('AC-6: Singleton bakery_settings', () => {
    it('успешно вставляет дефолтные настройки кондитерской', () => {
      db.prepare(
        "INSERT INTO bakery_settings (id, bakery_name, labor_hourly_rate_rub, default_tax_rate_percent, default_packaging_cost_rub, default_margin_percent) VALUES ('default', 'Моя Кондитерская', 400.0, 4.0, 280.0, 50.0)",
      ).run();

      const settings = db.prepare("SELECT * FROM bakery_settings WHERE id = 'default'").get() as {
        id: string;
        bakery_name: string;
        labor_hourly_rate_rub: number;
        default_tax_rate_percent: number;
        default_packaging_cost_rub: number;
        default_margin_percent: number;
      };

      expect(settings).toBeDefined();
      expect(settings.id).toBe('default');
      expect(settings.labor_hourly_rate_rub).toBe(400.0);
      expect(settings.default_tax_rate_percent).toBe(4.0);
      expect(settings.default_packaging_cost_rub).toBe(280.0);
      expect(settings.default_margin_percent).toBe(50.0);
    });
  });
});
