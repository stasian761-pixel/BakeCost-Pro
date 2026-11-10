# Table `ingredients` (Pantry Raw Materials Catalog V1 MVP)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM  
> **Section:** Develop / Data Base (V1 MVP)  
> **Linked Features:**  
> * [VF-02: Pre-seeded Market Price Database (Autumn 2026)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md)  
> * [VF-03: 1-Click Cascading Cost Recalculation](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)  

---

## 1. Table Purpose
The `ingredients` table stores the inventory of purchased ingredients and packaging items. On cold boot, it is seeded with 30 benchmark ingredients reflecting Russian market pricing for Autumn 2026 (Cremette cream cheese, 33% heavy cream, 82.5% butter, Callebaut 54% dark chocolate, NH pectin). It automatically computes unit cost per measurement unit (`cost_per_unit`) and enables instantaneous cascading recalculation across all recipes when package prices are modified.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text()` | NO | `'local_user'` | User profile identifier (for seamless cloud migration) |
| `name` | `TEXT` | `text()` | NO | - | Item name («Творожный сыр Cremette») |
| `package_weight_or_quantity` | `REAL` | `real()` | NO | - | Package weight/volume from purchase receipt (800 g, 1000 ml, 10 pcs) |
| `package_price_rub` | `REAL` | `real()` | NO | - | Package price from purchase receipt (480.00 ₽, 2 decimals) |
| `cost_per_unit` | `REAL` | `real()` | NO | - | Unit prime cost: $\text{price} / \text{package}$ (4 decimals: 0.6000 ₽/g, 14.0000 ₽/pcs) |
| `unit_type` | `TEXT` | `text()` | NO | `'g'` | Unit of measurement: `g` (grams), `ml` (milliliters), `pcs` (pieces), `m` (meters for ribbon) |
| `piece_weight_g` | `REAL` | `real()` | YES | `NULL` | Piece weight in grams (e.g. 55.0 g for C0 egg when `unit_type = 'pcs'`) |
| `category` | `TEXT` | `text()` | NO | `'other'` | Category: `dairy`, `chocolate`, `flours_sugars`, `purees`, `packaging`, `decor`, `other` |
| `is_custom` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `1` | Custom ingredient flag (0 = seeded benchmark 2026, does not consume Free quota; 1 = user created) |
| `is_archived` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Soft archive flag |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last price change timestamp |
| `deleted_at` | `TEXT` | `text()` | YES | `NULL` | Soft deletion timestamp |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const ingredients = sqliteTable(
  'ingredients',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().default('local_user'),
    name: text('name').notNull(),
    packageWeightOrQuantity: real('package_weight_or_quantity').notNull(),
    packagePriceRub: real('package_price_rub').notNull(),
    costPerUnit: real('cost_per_unit').notNull(),
    unitType: text('unit_type', { enum: ['g', 'ml', 'pcs', 'm'] })
      .notNull()
      .default('g'),
    pieceWeightG: real('piece_weight_g'),
    category: text('category', {
      enum: ['dairy', 'chocolate', 'flours_sugars', 'purees', 'packaging', 'decor', 'other'],
    })
      .notNull()
      .default('other'),
    isCustom: integer('is_custom', { mode: 'boolean' }).notNull().default(true),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    checkQty: check('check_v1_ingredient_qty', sql`${table.packageWeightOrQuantity} > 0`),
    checkPrice: check('check_v1_ingredient_price', sql`${table.packagePriceRub} >= 0`),
    checkPieceWeight: check(
      'check_v1_ingredient_piece_weight',
      sql`${table.pieceWeightG} IS NULL OR ${table.pieceWeightG} > 0`
    ),
    nameIdx: index('idx_v1_ingredients_name').on(table.userId, table.name),
    categoryIdx: index('idx_v1_ingredients_category').on(table.category, table.isArchived),
    isArchivedIdx: index('idx_v1_ingredients_is_archived').on(table.isArchived),
  })
);
```

---

## 4. Indexes
* `idx_v1_ingredients_name` — composite on `(user_id, name)` for sub-10ms ingredient search in «Кладовая».
* `idx_v1_ingredients_category` — composite on `(category, is_archived)` for instant category filtering.
* `idx_v1_ingredients_is_archived` — on `is_archived` to omit archived items.

---

## 5. Relationships (Foreign Keys)
* Incoming relationships:
  * `sub_recipe_items.ingredient_id` → `ingredients.id` (`ON DELETE RESTRICT`)
  * `dessert_components.ingredient_id` → `ingredients.id` (`ON DELETE RESTRICT`)

---

## 6. Engineering Decisions & Rationale
* **30 Seeded Benchmark Ingredients:** The database is pre-loaded with verified Autumn 2026 market prices, ensuring that a new user sees realistic dessert cost calculations immediately without tedious manual data entry.
* **Conversion from Pieces to Grams (`piece_weight_g`):** For piece-based ingredients (Grade C0 eggs — 55 g, C1 — 48 g), the piece weight is specified. When computing the total raw batch mass $M_{\text{raw\_total}}$, piece quantities are multiplied by `piece_weight_g`, preventing distortions when adding eggs to dry powders (e.g. 3 eggs contribute 165 g to the batter, rather than 3 g).
* **Zero-Division Protection:** The constraint `CHECK (package_weight_or_quantity > 0)` prevents `NaN` errors during `cost_per_unit = package_price_rub / package_weight_or_quantity` calculations, while `CHECK (package_price_rub >= 0)` enforces non-negative pricing.
* **Integrity Guard via `ON DELETE RESTRICT`:** Prevents accidental deletion of ingredients that are currently referenced in active recipes.
