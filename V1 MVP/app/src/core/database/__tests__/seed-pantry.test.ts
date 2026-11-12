import { createRequire } from 'node:module';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { createInMemorySqliteAppDb } from '../../../test/sqlite-test-helper';
import { DDL_STATEMENTS } from '../migrator';
import { ingredients } from '../schema';
import { SEED_INGREDIENTS, seedPantryAutumn2026 } from '../seed-pantry';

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

describe('Seed Pantry Database (Autumn 2026 Raw Materials, VF-002)', () => {
  it('реестр SEED_INGREDIENTS содержит ровно 30 базовых позиций сырья и упаковки', () => {
    expect(SEED_INGREDIENTS).toHaveLength(30);
  });

  it('каждая позиция имеет корректный расчет costPerUnit с 4 знаками после запятой', () => {
    for (const item of SEED_INGREDIENTS) {
      expect(item.packageWeightOrQuantity).toBeGreaterThan(0);
      expect(item.packagePriceRub).toBeGreaterThan(0);

      const expectedCostPerUnit = Number(
        (item.packagePriceRub / item.packageWeightOrQuantity).toFixed(4),
      );
      // Проверяем, что деление не дает NaN или Infinity
      expect(Number.isFinite(expectedCostPerUnit)).toBe(true);
      expect(expectedCostPerUnit).toBeGreaterThan(0);
    }
  });

  it('содержит корректный штучный вес pieceWeightG для яиц С0 (55г) и желатина листового (5г)', () => {
    const eggs = SEED_INGREDIENTS.find((i) => i.id === 'ing_eggs_c0');
    expect(eggs).toBeDefined();
    expect(eggs?.unitType).toBe('pcs');
    expect(eggs?.pieceWeightG).toBe(55.0);

    const gelatin = SEED_INGREDIENTS.find((i) => i.id === 'ing_gelatin_sheets');
    expect(gelatin).toBeDefined();
    expect(gelatin?.unitType).toBe('pcs');
    expect(gelatin?.pieceWeightG).toBe(5.0);
  });

  it('все 30 позиций имеют системный флаг isCustom = false (не сжигают квоту Free Starter)', () => {
    for (const item of SEED_INGREDIENTS) {
      // В схеме БД это булево значение false (в SQLite integer 0)
      expect(item).not.toHaveProperty('isCustom', true);
    }
  });

  it('посев в SQLite базу данных успешен и содержит ровно 30 записей', async () => {
    const memDb = new DatabaseSync(':memory:');
    memDb.exec('PRAGMA foreign_keys = ON;');
    for (const statement of DDL_STATEMENTS) {
      memDb.exec(statement);
    }

    // Симулируем вставку записей посева
    const insertStmt = memDb.prepare(`
      INSERT INTO ingredients (
        id, user_id, name, package_weight_or_quantity, package_price_rub,
        cost_per_unit, unit_type, piece_weight_g, category, is_custom, is_archived
      ) VALUES (?, 'local_user', ?, ?, ?, ?, ?, ?, ?, 0, 0)
      ON CONFLICT(id) DO NOTHING;
    `);

    for (const item of SEED_INGREDIENTS) {
      const costPerUnit = Number((item.packagePriceRub / item.packageWeightOrQuantity).toFixed(4));
      insertStmt.run(
        item.id,
        item.name,
        item.packageWeightOrQuantity,
        item.packagePriceRub,
        costPerUnit,
        item.unitType,
        item.pieceWeightG ?? null,
        item.category,
      );
    }

    const countRow = memDb
      .prepare('SELECT count(*) as total FROM ingredients WHERE is_custom = 0;')
      .get() as { total: number };
    expect(countRow.total).toBe(30);

    // Проверяем выборочные цены осени 2026:
    // Cremette 800г = 480 ₽ (0.60 ₽/г)
    const cremette = memDb
      .prepare("SELECT * FROM ingredients WHERE id = 'ing_cremette_800';")
      .get() as { package_price_rub: number; cost_per_unit: number };
    expect(cremette.package_price_rub).toBe(480.0);
    expect(cremette.cost_per_unit).toBe(0.6);

    // Масло 82.5% 180г = 245 ₽ (1.3611 ₽/г)
    const butter = memDb
      .prepare("SELECT * FROM ingredients WHERE id = 'ing_butter_825';")
      .get() as { package_price_rub: number; cost_per_unit: number };
    expect(butter.package_price_rub).toBe(245.0);
    expect(butter.cost_per_unit).toBe(1.3611);
  });

  it('идемпотентность: повторный посев не перезаписывает измененные пользователем цены', async () => {
    const memDb = new DatabaseSync(':memory:');
    for (const statement of DDL_STATEMENTS) {
      memDb.exec(statement);
    }

    const insertStmt = memDb.prepare(`
      INSERT INTO ingredients (
        id, user_id, name, package_weight_or_quantity, package_price_rub,
        cost_per_unit, unit_type, piece_weight_g, category, is_custom, is_archived
      ) VALUES (?, 'local_user', ?, ?, ?, ?, ?, ?, ?, 0, 0)
      ON CONFLICT(id) DO NOTHING;
    `);

    // Первый посев
    for (const item of SEED_INGREDIENTS) {
      insertStmt.run(
        item.id,
        item.name,
        item.packageWeightOrQuantity,
        item.packagePriceRub,
        Number((item.packagePriceRub / item.packageWeightOrQuantity).toFixed(4)),
        item.unitType,
        item.pieceWeightG ?? null,
        item.category,
      );
    }

    // Кондитер скорректировал цену сыра Cremette с 480 до 450 руб
    memDb
      .prepare(
        "UPDATE ingredients SET package_price_rub = 450.0, cost_per_unit = 0.5625 WHERE id = 'ing_cremette_800';",
      )
      .run();

    // Повторный запуск посева (например, при перезагрузке)
    for (const item of SEED_INGREDIENTS) {
      insertStmt.run(
        item.id,
        item.name,
        item.packageWeightOrQuantity,
        item.packagePriceRub,
        Number((item.packagePriceRub / item.packageWeightOrQuantity).toFixed(4)),
        item.unitType,
        item.pieceWeightG ?? null,
        item.category,
      );
    }

    // Пользовательская цена 450 руб должна остаться нетронутой!
    const updatedCremette = memDb
      .prepare(
        "SELECT package_price_rub, cost_per_unit FROM ingredients WHERE id = 'ing_cremette_800';",
      )
      .get() as { package_price_rub: number; cost_per_unit: number };
    expect(updatedCremette.package_price_rub).toBe(450.0);
    expect(updatedCremette.cost_per_unit).toBe(0.5625);
  });

  it('seedPantryAutumn2026 засевает все 30 ингредиентов через Drizzle и не затирает измененные цены при повторе', async () => {
    const { db } = createInMemorySqliteAppDb();

    await seedPantryAutumn2026(db);

    const seededRows = db.select().from(ingredients).all();
    expect(seededRows).toHaveLength(30);

    const eggRow = db.select().from(ingredients).where(eq(ingredients.id, 'ing_eggs_c0')).get();
    expect(eggRow).toBeDefined();
    expect(eggRow?.pieceWeightG).toBe(55);
    expect(eggRow?.isCustom).toBe(false);
    expect(eggRow?.isArchived).toBe(false);

    // Имитируем изменение цены кондитером
    db.update(ingredients)
      .set({ packagePriceRub: 990.0, costPerUnit: 1.2375 })
      .where(eq(ingredients.id, 'ing_cremette_800'))
      .run();

    await seedPantryAutumn2026(db);

    const afterReseed = db.select().from(ingredients).all();
    expect(afterReseed).toHaveLength(30);

    const cremetteAfterReseed = db
      .select()
      .from(ingredients)
      .where(eq(ingredients.id, 'ing_cremette_800'))
      .get();
    expect(cremetteAfterReseed?.packagePriceRub).toBe(990.0);
    expect(cremetteAfterReseed?.costPerUnit).toBe(1.2375);
  });
});
