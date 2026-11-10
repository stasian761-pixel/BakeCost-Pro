# Table `sub_recipes` (Sub-Recipes & Intermediate Formulations V1 MVP)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM  
> **Section:** Develop / Data Base (V1 MVP)  
> **Linked Features:**  
> * [VF-04: Built-in Loss Presets (Bake Shrinkage & Trimming)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md)  
> * [VF-03: 1-Click Cascading Cost Recalculation](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)  

---

## 1. Table Purpose
The `sub_recipes` table stores intermediate culinary formulations (sponge cakes, cream cheese frosting, soaking syrups, fruit confit). It automatically calculates hidden production losses incurred during baking (10% oven moisture loss) and dome trimming/leveling (12%), determining the true net output prime cost of the prepared batch.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary key UUID v4 (RFC 4122, 36 characters with hyphens) |
| `user_id` | `TEXT` | `text()` | NO | `'local_user'` | User profile identifier (for seamless cloud migration) |
| `name` | `TEXT` | `text()` | NO | - | Formulation name («Ванильный шифоновый бисквит») |
| `category` | `TEXT` | `text()` | NO | `'other'` | Category: `sponge`, `cream`, `confit`, `caramel`, `crunch`, `syrup`, `other` |
| `bake_loss_pct` | `REAL` | `real()` | NO | `0.0` | Oven moisture loss (0.0% base, 10% preset for `sponge`, CHECK 0..99.9%) |
| `trim_loss_pct` | `REAL` | `real()` | NO | `0.0` | Crust trimming and dome leveling loss (0.0% base, 12% preset for `sponge`, CHECK 0..99.9%) |
| `output_net_weight_g` | `REAL` | `real()` | NO | - | Actual net output weight of finished batch (g) |
| `computed_cost_rub` | `REAL` | `real()` | NO | - | Total batch prime cost including ingredients and culinary losses (rounded to 2 decimals, ₽) |
| `cost_per_100g_rub` | `REAL` | `real()` | NO | - | Net cost per 100 g: $\text{batch cost} / \text{net weight} \times 100$ (₽/100 g) |
| `is_archived` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Soft archive flag |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last recalculation timestamp (ISO-8601 UTC) |
| `deleted_at` | `TEXT` | `text()` | YES | `NULL` | Soft deletion timestamp |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const subRecipes = sqliteTable(
  'sub_recipes',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().default('local_user'),
    name: text('name').notNull(),
    category: text('category', {
      enum: ['sponge', 'cream', 'confit', 'caramel', 'crunch', 'syrup', 'other'],
    })
      .notNull()
      .default('other'),
    bakeLossPct: real('bake_loss_pct').notNull().default(0.0),
    trimLossPct: real('trim_loss_pct').notNull().default(0.0),
    outputNetWeightG: real('output_net_weight_g').notNull(),
    computedCostRub: real('computed_cost_rub').notNull(),
    costPer100gRub: real('cost_per_100g_rub').notNull(),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    checkOutput: check('check_v1_sub_recipe_output', sql`${table.outputNetWeightG} > 0`),
    checkLoss: check(
      'check_v1_sub_recipe_loss',
      sql`${table.bakeLossPct} >= 0 AND ${table.bakeLossPct} < 100 AND ${table.trimLossPct} >= 0 AND ${table.trimLossPct} < 100`
    ),
    checkCost: check('check_v1_sub_recipe_cost', sql`${table.computedCostRub} >= 0`),
    checkCostPer100g: check('check_v1_sub_recipe_cost_per_100g', sql`${table.costPer100gRub} >= 0`),
    categoryIdx: index('idx_v1_sub_recipes_category').on(table.category, table.isArchived),
    isArchivedIdx: index('idx_v1_sub_recipes_is_archived').on(table.isArchived),
  })
);
```

---

## 4. Indexes
* `idx_v1_sub_recipes_category` — composite on `(category, is_archived)` for quick filtering across formulation categories.
* `idx_v1_sub_recipes_is_archived` — on `is_archived` to query active sub-recipes for the dessert builder selector.

---

## 5. Relationships (Foreign Keys)
* Incoming relationships:
  * `sub_recipe_items.sub_recipe_id` → `sub_recipes.id` (`ON DELETE CASCADE`)
  * `dessert_components.sub_recipe_id` → `sub_recipes.id` (`ON DELETE RESTRICT`)

---

## 6. Engineering Decisions & Rationale
* **Safe Default Loss Percentages:** Default database loss percentages are strictly `0.0%`. Bake shrinkage (10%) and dome trimming (12%) presets are injected by the UI layer exclusively when `category = 'sponge'` is selected. This prevents catastrophic calculation errors where cream cheese frostings or confits erroneously deduct 22% of their mass.
* **Culinary Food Loss Formula (Aligned with VF-004):**
  1. In `sub_recipe_items`, the baker inputs the raw gross ingredient amounts per batch. The total raw batch mass $M_{\text{raw\_total}}$ accounts for individual piece weights (`piece_weight_g` for eggs):
     $$M_{\text{raw\_item}} = \begin{cases} \text{gross\_weight\_g} \times \text{coalesce}(piece\_weight\_g, 55.0), & \text{if } unit\_type = 'pcs' \\ \text{gross\_weight\_g}, & \text{if } unit\_type \in \{'g', 'ml'\} \end{cases}$$
     $$M_{\text{raw\_total}} = \sum M_{\text{raw\_item}}$$
  2. Batch prime cost `computed_cost_rub` is the direct sum of ingredient costs: $\sum computed\_cost\_rub_i$.
  3. The net output mass `output_net_weight_g` is reduced by baking moisture loss and crust leveling:
     $$\text{output\_net\_weight\_g} = M_{\text{raw\_total}} \times \left(1 - \frac{\text{bake\_loss\_pct}}{100}\right) \times \left(1 - \frac{\text{trim\_loss\_pct}}{100}\right)$$
  4. Prime cost per 100 g of finished sub-recipe:
     $$\text{cost\_per\_100g\_rub} = \frac{\text{computed\_cost\_rub}}{\text{output\_net\_weight\_g}} \times 100$$
  There is no redundant multiplication of ingredient costs by loss factors — the baker paid for the raw ingredient mass, and physical losses decrease usable output weight, mathematically elevating unit cost per gram.
* **Division-by-Zero Protection:** Constraint `CHECK (output_net_weight_g > 0)` prevents division-by-zero errors when computing cost per 100 g.
* **Client-Side ID Generation:** UUIDs are generated on the mobile client via `crypto.randomUUID()` prior to persistence.
