# Table `sub_recipes` (Semi-Finished Products and Intermediate Preparations Registry)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-004: Semi-Finished Products Registry and Dependency Matrix](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry.md)  
> * [F-018: Dessert Lifecycle, Save Flow Forks, and Archiving](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-018-dessert-lifecycle-save-flow.md)  
> * [F-020: Semi-Finished Inflation Audit and Repricing Confirmation](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing.md)  
> * [F-021: Variant Cloning and Adaptive Semi-Finished Duplication](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-021-subrecipe-cloning-variant-forking.md)  

---

## 1. Table Purpose
The `sub_recipes` table stores tech cards of culinary semi-finished products and preparations (sponge cakes, cream cheeses, fruit confits, salted caramels, crunchy layers). The core mathematical objective of this entity is accounting for hidden culinary losses: oven bake loss percentage (`bake_loss_pct`) and crust/dome trimming loss (`trim_loss_pct`), as well as calculating the unit cost per 100 g of the finished preparation.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122, 36 chars with hyphens) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Tech card owner (FK `users.id`) |
| `name` | `TEXT` | `text()` | NO | - | Preparation name («Шоколадный шифоновый бисквит») |
| `category` | `TEXT` | `text()` | NO | `'other'` | Category: `sponge`, `cream`, `confit`, `caramel`, `crunch`, `syrup`, `other` |
| `output_net_weight_g` | `REAL` | `real()` | NO | - | Actual net batch yield of finished preparation (grams) |
| `bake_loss_pct` | `REAL` | `real()` | NO | `0.0` | Oven baking loss: moisture evaporation (default 0.0%, preset 10% for `sponge`, CHECK 0..99.9%) |
| `trim_loss_pct` | `REAL` | `real()` | NO | `0.0` | Dome trimming and crumb leveling loss (default 0.0%, preset 12% for `sponge`, CHECK 0..99.9%) |
| `computed_cost_rub` | `REAL` | `real()` | NO | - | Calculated total batch cost (₽) |
| `cost_per_100g_rub` | `REAL` | `real()` | NO | - | Cost per 100 grams: $\text{total cost} / \text{yield} \times 100$ |
| `prep_time_minutes` | `INTEGER` | `integer()` | YES | `30` | Preparation cooking time (minutes) |
| `notes` | `TEXT` | `text()` | YES | `NULL` | Culinary nuances (baking temperature, cling film maturation) |
| `has_price_warning` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Warning flag indicating raw ingredient price surge |
| `is_archived` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Soft archive status (Soft Delete) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last cost recalculation timestamp (ISO-8601 UTC) |
| `deleted_at` | `TEXT` | `text()` | YES | `NULL` | Deletion timestamp |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';

export const subRecipes = sqliteTable(
  'sub_recipes',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    category: text('category', {
      enum: ['sponge', 'cream', 'confit', 'caramel', 'crunch', 'syrup', 'other'],
    })
      .notNull()
      .default('other'),
    outputNetWeightG: real('output_net_weight_g').notNull(),
    bakeLossPct: real('bake_loss_pct').notNull().default(0.0),
    trimLossPct: real('trim_loss_pct').notNull().default(0.0),
    computedCostRub: real('computed_cost_rub').notNull(),
    costPer100gRub: real('cost_per_100g_rub').notNull(),
    prepTimeMinutes: integer('prep_time_minutes').default(30),
    notes: text('notes'),
    hasPriceWarning: integer('has_price_warning', { mode: 'boolean' }).notNull().default(false),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    checkOutput: check('check_sub_recipe_output', sql`${table.outputNetWeightG} > 0`),
    checkLoss: check(
      'check_sub_recipe_loss',
      sql`${table.bakeLossPct} >= 0 AND ${table.bakeLossPct} < 100 AND ${table.trimLossPct} >= 0 AND ${table.trimLossPct} < 100`
    ),
    checkCost: check('check_sub_recipe_cost', sql`${table.computedCostRub} >= 0`),
    checkCostPer100g: check('check_sub_recipe_cost_per_100g', sql`${table.costPer100gRub} >= 0`),
    userCategoryIdx: index('idx_sub_recipes_user_category').on(table.userId, table.category, table.isArchived),
    userArchivedIdx: index('idx_sub_recipes_is_archived').on(table.userId, table.isArchived),
    userWarningIdx: index('idx_sub_recipes_warning').on(table.userId, table.hasPriceWarning),
  })
);
```

---

## 4. Indexes
* `idx_sub_recipes_user_category` — composite index on `(user_id, category, is_archived)` for instant category tab switching.
* `idx_sub_recipes_is_archived` — index on `(user_id, is_archived)` for filtering active preparations.
* `idx_sub_recipes_warning` — index on `(user_id, has_price_warning)` for immediate lookup of recipes requiring recalculation confirmation.

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)

**Incoming references:**
* `sub_recipe_items.sub_recipe_id` → `sub_recipes.id` (`ON DELETE CASCADE`)
* `dessert_components.sub_recipe_id` → `sub_recipes.id` (`ON DELETE RESTRICT`)

---

## 6. Notes and Architectural Decisions
* **Culinary Safety of Default Loss Values:** In the database schema, default loss values are set to `0.0%`. Presets for bake loss (10%) and dome trimming (12%) are applied in the UI exclusively when selecting category `category = 'sponge'`. This protects confectioners from calculation errors where unbaked creams, ganaches, and fruit confits inadvertently lost mass during calculations.
* **Division by Zero Protection:** The constraint `CHECK (output_net_weight_g > 0)` prevents division-by-zero errors when computing the cost per 100 g ($cost\_per\_100g\_rub$).
* **Culinary Math for Losses (Bake and Trim):**
  * Total raw batch weight is calculated accounting for individual piece weight (`piece_weight_g` for eggs):
    $$M_{\text{raw\_item}} = \begin{cases} \text{gross\_weight\_g} \times \text{coalesce}(piece\_weight\_g, 55.0), & \text{if } unit\_type = 'pcs' \\ \text{gross\_weight\_g}, & \text{if } unit\_type \in \{'g', 'ml'\} \end{cases}$$
    $$M_{\text{raw\_total}} = \sum M_{\text{raw\_item}, i}$$
  * Total batch cost of preparation:
    $$C_{total} = \sum computed\_cost\_rub_i$$
  * Finished preparation net yield (after oven bake loss and edge trimming):
    $$output\_net\_weight\_g = M_{raw\_total} \times \left(1 - \frac{bake\_loss\_pct}{100}\right) \times \left(1 - \frac{trim\_loss\_pct}{100}\right)$$
  * Cost per 100 g of finished preparation:
    $$cost\_per\_100g\_rub = \frac{C_{total}}{output\_net\_weight\_g} \times 100$$
  * *Elimination of Double-Counting Expenses:* The batch cost $C_{total}$ is the direct sum of raw ingredient costs. The unit price per 100 g increases naturally due to the reduced yield of the finished product ($output\_net\_weight\_g$), without artificially multiplying costs by loss factors a second time.
* **Integrity Protection with `ON DELETE RESTRICT`:** If a sponge cake is referenced by catalog desserts, physical deletion is prohibited. The user receives an informational dialog listing dependent desserts and offering to hide the recipe via soft archiving (`is_archived = true`).
