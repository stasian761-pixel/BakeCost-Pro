# Table `sub_recipe_items` (Sub-Recipe Ingredients Composition V1 MVP)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM  
> **Section:** Develop / Data Base (V1 MVP)  
> **Linked Features:**  
> * [VF-03: 1-Click Cascading Cost Recalculation](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)  
> * [VF-04: Built-in Loss Presets (Bake Shrinkage & Trimming)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md)  

---

## 1. Table Purpose
The `sub_recipe_items` table links raw ingredients (`ingredients`) to sub-recipes (`sub_recipes`). It records the quantity of each raw ingredient used (in grams, milliliters, or piece count for eggs) and facilitates instant prime cost recalculation of the formulation batch.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text()` | NO | `'local_user'` | User profile identifier (for seamless cloud migration) |
| `sub_recipe_id` | `TEXT` | `text().references(() => sub_recipes.id)` | NO | - | Sub-recipe foreign key (`sub_recipes.id`) |
| `ingredient_id` | `TEXT` | `text().references(() => ingredients.id)` | NO | - | Raw ingredient foreign key (`ingredients.id`) |
| `item_order` | `INTEGER` | `integer()` | NO | `1` | Technological sequence / mixing stage order (1, 2, 3...) |
| `gross_weight_g`| `REAL` | `real()` | NO | - | Raw gross quantity (g, ml, or pcs when unit_type = 'pcs') |
| `computed_cost_rub` | `REAL` | `real()` | NO | - | Calculated line item cost (rounded to 2 decimals, ₽, CHECK >= 0) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Record creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last weight modification / recalculation timestamp |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { subRecipes } from './03-sub-recipes';
import { ingredients } from './02-ingredients';

export const subRecipeItems = sqliteTable(
  'sub_recipe_items',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().default('local_user'),
    subRecipeId: text('sub_recipe_id')
      .notNull()
      .references(() => subRecipes.id, { onDelete: 'cascade' }),
    ingredientId: text('ingredient_id')
      .notNull()
      .references(() => ingredients.id, { onDelete: 'restrict' }),
    itemOrder: integer('item_order').notNull().default(1),
    grossWeightG: real('gross_weight_g').notNull(),
    computedCostRub: real('computed_cost_rub').notNull(),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    checkWeight: check('check_v1_sub_recipe_item_weight', sql`${table.grossWeightG} > 0`),
    checkCost: check('check_v1_sub_recipe_item_cost', sql`${table.computedCostRub} >= 0`),
    subRecipeOrderIdx: index('idx_v1_sub_recipe_items_recipe_order').on(
      table.subRecipeId,
      table.itemOrder
    ),
    ingredientIdx: index('idx_v1_sub_recipe_items_ing').on(table.ingredientId),
  })
);
```

---

## 4. Indexes
* `idx_v1_sub_recipe_items_recipe_order` — composite B-Tree index on `(sub_recipe_id, item_order)` for ordered retrieval of recipe formulation steps and instant loading of sub-recipe cards by `sub_recipe_id`.
* `idx_v1_sub_recipe_items_ing` — on `ingredient_id` for instant cascading lookup of all affected recipes when ingredient prices change in «Кладовая».

---

## 5. Relationships (Foreign Keys)
* `sub_recipe_id` → `sub_recipes.id` (`ON DELETE CASCADE`)
* `ingredient_id` → `ingredients.id` (`ON DELETE RESTRICT`)

---

## 6. Engineering Decisions & Rationale
* **Flexibility for Multi-Stage Addition (`item_order`):** In professional confectionery, the same ingredient is frequently introduced in separate stages (e.g. *50 g sugar whipped into egg whites* and *50 g sugar creamed with yolks*). Eliminating the rigid `UNIQUE(sub_recipe_id, ingredient_id)` constraint in favor of `(sub_recipe_id, item_order)` mirrors genuine culinary practices.
* **Polymorphic Measurement Units (`gross_weight_g`):** Stores raw gross quantity: grams for `unit_type = 'g'`, milliliters for `'ml'`, and piece count (e.g. `3.0` pcs of eggs) for `'pcs'`.
  > [!WARNING]
  > Never execute a direct SQL query `SUM(gross_weight_g)` to calculate batch raw mass! For piece-based ingredients, calculating raw mass requires multiplying piece counts by `piece_weight_g`:
  $$M_{\text{raw\_item}} = \begin{cases} \text{gross\_weight\_g} \times \text{coalesce}(piece\_weight\_g, 55.0), & \text{if } unit\_type = 'pcs' \\ \text{gross\_weight\_g}, & \text{if } unit\_type \in \{'g', 'ml'\} \end{cases}$$
* **Non-Zero Weight Validation:** Constraint `CHECK (gross_weight_g > 0)` prevents invalid inputs.
* **Ultra-Fast Cascading Lookups:** Indexed lookups via `idx_v1_sub_recipe_items_ing` execute in under 5 ms in SQLite.
