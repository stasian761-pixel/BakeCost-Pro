# Table `ingredients` (Pantry Raw Material & Packaging Catalog)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **RDBMS:** Expo SQLite + Drizzle ORM (100% schema compatibility with PostgreSQL)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-023: Raw Material Catalog and Unit Cost Auto-Calculation](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog.md)  
> * [F-024: Pantry Inflation Monitor & Cascading Dessert Repricing](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-024-pantry-inflation-cascade-repricing.md)  
> * [F-025: Ingredient Dependency Matrix Inspector](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-025-ingredient-dependency-matrix-inspector.md)  
> * [F-026: Fast Swipe Actions and Soft Archiving](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-026-pantry-swipe-actions-archiving.md)  
> * [F-027: Free Pantry Quota (20 Items) and PRO Paywall Trigger](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-027-pantry-quota-pro-paywall-trigger.md)  
> * [F-031: Safety Stock Management and Shortage Alerts](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-031-ingredient-safety-stock-alerts.md)  
> * [F-032: Database Integrity Protection and Archiving Guard](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-032-ingredient-archiving-integrity-guard.md)  

---

## 1. Table Purpose
Table `ingredients` forms the warehouse foundation of the application («Кладовая»). It stores purchased culinary raw materials, confectionery packaging, and consumable supplies with automated unit cost calculation (`cost_per_unit`), price inflation alerts ($\ge 10\%$ increase over 14 days), safety stock thresholds, and recipe integrity protection via soft archiving (`is_archived`).

---

## 2. Table Schema (DDL)

| Column | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Ingredient owner (FK `users.id`) |
| `name` | `TEXT` | `text()` | NO | - | Item title (e.g. «Творожный сыр Cremette») |
| `category` | `TEXT` | `text()` | NO | `'other'` | Category: `dairy`, `chocolate`, `flours_sugars`, `purees`, `packaging`, `decor`, `other` |
| `is_custom` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `1` | Custom raw material flag (0 = pre-seeded 2026 stock, free quota exempt; 1 = user created) |
| `package_weight_or_quantity` | `REAL` | `real()` | NO | - | Package weight or quantity from store receipt (800 g, 1000 ml, 10 pcs) |
| `package_price_rub` | `REAL` | `real()` | NO | - | Purchase price per package (480.00 ₽) |
| `cost_per_unit` | `REAL` | `real()` | NO | - | Unit cost price: $\text{price} / \text{weight}$ (0.6000 ₽/g, 14.0000 ₽/pc) |
| `unit_type` | `TEXT` | `text()` | NO | `'g'` | Unit type: `g` (grams), `ml` (milliliters), `pcs` (pieces), `m` (meters) |
| `piece_weight_g` | `REAL` | `real()` | YES | `NULL` | Piece weight in grams (e.g. 55.0 g for C0 egg when `unit_type = 'pcs'`) |
| `safety_stock_threshold` | `REAL` | `real()` | YES | `NULL` | Minimum kitchen safety stock threshold |
| `current_stock_qty` | `REAL` | `real()` | YES | `NULL` | Actual current stock on hand |
| `has_price_warning` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Rapid price inflation warning flag ($\ge 10\%$) |
| `price_warning_delta_pct` | `REAL` | `real()` | YES | `NULL` | Price inflation percentage delta from previous purchase ($\Delta\%$) |
| `is_archived` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Soft archive flag (Soft Delete) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last price/size modification timestamp (ISO-8601 UTC) |
| `deleted_at` | `TEXT` | `text()` | YES | `NULL` | Permanent deletion timestamp |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';

export const ingredients = sqliteTable(
  'ingredients',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    category: text('category', {
      enum: ['dairy', 'chocolate', 'flours_sugars', 'purees', 'packaging', 'decor', 'other'],
    })
      .notNull()
      .default('other'),
    isCustom: integer('is_custom', { mode: 'boolean' }).notNull().default(true),
    packageWeightOrQuantity: real('package_weight_or_quantity').notNull(),
    packagePriceRub: real('package_price_rub').notNull(),
    costPerUnit: real('cost_per_unit').notNull(),
    unitType: text('unit_type', { enum: ['g', 'ml', 'pcs', 'm'] })
      .notNull()
      .default('g'),
    pieceWeightG: real('piece_weight_g'),
    safetyStockThreshold: real('safety_stock_threshold'),
    currentStockQty: real('current_stock_qty'),
    hasPriceWarning: integer('has_price_warning', { mode: 'boolean' }).notNull().default(false),
    priceWarningDeltaPct: real('price_warning_delta_pct'),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    checkQty: check('check_ingredient_qty', sql`${table.packageWeightOrQuantity} > 0`),
    checkPrice: check('check_ingredient_price', sql`${table.packagePriceRub} >= 0`),
    checkPieceWeight: check(
      'check_ingredient_piece_weight',
      sql`${table.pieceWeightG} IS NULL OR ${table.pieceWeightG} > 0`
    ),
    userNameUniqueIdx: index('idx_ingredients_user_name_unique')
      .on(table.userId, table.name)
      .where(sql`deleted_at IS NULL AND is_archived = 0`),
    userIdIdx: index('idx_ingredients_user_id').on(table.userId),
    categoryIdx: index('idx_ingredients_category').on(table.userId, table.category, table.isArchived),
    isArchivedIdx: index('idx_ingredients_is_archived').on(table.userId, table.isArchived),
    priceWarningIdx: index('idx_ingredients_price_warning').on(table.userId, table.hasPriceWarning),
  })
);
```

---

## 4. Indexes
* `idx_ingredients_user_name_unique` — partial unique index on `(user_id, name) WHERE deleted_at IS NULL AND is_archived = 0` preventing duplicate ingredient titles.
* `idx_ingredients_user_id` — on `user_id` for tenant data isolation.
* `idx_ingredients_category` — composite on `(user_id, category, is_archived)` for filtering pantry categories.
* `idx_ingredients_is_archived` — on `(user_id, is_archived)` to hide archived stock from active pickers.
* `idx_ingredients_price_warning` — on `(user_id, has_price_warning)` for rapid inflation banner querying.

---

## 5. Foreign Key Relations
* `user_id` → `users.id` (`ON DELETE CASCADE`)

**Incoming References:**
* `sub_recipe_items.ingredient_id` → `ingredients.id` (`ON DELETE RESTRICT`)
* `dessert_components.ingredient_id` → `ingredients.id` (`ON DELETE RESTRICT`)
* `ingredient_price_history.ingredient_id` → `ingredients.id` (`ON DELETE CASCADE`)
* `receipt_aliases.ingredient_id` → `ingredients.id` (`ON DELETE CASCADE`)

---

## 6. Architectural Notes & Design Decisions
* **`cost_per_unit` Precision:** Unit cost is stored as `REAL` with 4 decimal digits of precision (e.g. sugar at 75 ₽ per 1 kg has `cost_per_unit = 0.0750` ₽/g). This prevents monetary erosion on micro-doses (15 g sugar, 3 g pectin).
* **Piece-to-Gram Conversion (`piece_weight_g`):** For piece items (Category C0 eggs — 55 g, C1 — 48 g, vanilla pods — 3 g), unit weight in grams is recorded. When computing total raw batter mass $M_{\text{raw\_total}}$, piece quantities are multiplied by `piece_weight_g`, avoiding erroneous mixing of grams with pieces (3 eggs produce 165 g batter mass, not 3 g).
* **Division-by-Zero Defense:** `CHECK (package_weight_or_quantity > 0)` prevents `NaN` in `cost_per_unit = package_price_rub / package_weight_or_quantity`, while `CHECK (package_price_rub >= 0)` ensures non-negative pricing.
* **Integrity Protection via `ON DELETE RESTRICT`:** If an ingredient is referenced in any sub-recipe or finished dessert tech card, hard deletion is blocked by the SQLite engine. Only soft archiving (`is_archived = 1`) is allowed, preserving historical food costs.
* **Free Tier Quota:** Active food ingredients (`category != 'packaging' AND is_archived = 0`) are capped at 20 records on the Free plan. Packaging items are exempt from limits.
