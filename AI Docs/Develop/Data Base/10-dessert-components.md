# Table `dessert_components` (Multi-Component Dessert Formulation)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-005: Multi-Component Costing Engine](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine.md)  
> * [F-060: Pan Scaler Recipe-to-Cost End-to-End Context Sync](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-060-pan-scaler-recipe-cost-sync.md)  

---

## 1. Table Purpose
The `dessert_components` table implements the hierarchical formulation structure of pastry products. A dessert is constructed as a composite: some layers come from semi-finished preparations (`sub_recipe_id`: sponges, creams, soakings), while other components are added directly from «Кладовая» (`ingredient_id`: decorative nuts, chocolate chips, fresh berries).

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Dessert owner (FK `users.id`) |
| `dessert_id` | `TEXT` | `text().references(() => desserts.id)` | NO | - | Dessert (FK `desserts.id`) |
| `component_type` | `TEXT` | `text()` | NO | `'sub_recipe'` | Row type: `sub_recipe` (preparation) or `ingredient` (direct raw material) |
| `sub_recipe_id` | `TEXT` | `text().references(() => sub_recipes.id)` | YES | `NULL` | Semi-finished product reference (if type is `sub_recipe`) |
| `ingredient_id` | `TEXT` | `text().references(() => ingredients.id)` | YES | `NULL` | Raw material reference (if type is `ingredient`) |
| `layer_order` | `INTEGER` | `integer()` | NO | `1` | Layer sequence order in assembly tech card (1, 2, 3...) |
| `quantity_g_or_units` | `REAL` | `real()` | NO | - | Layer mass in grams or piece count |
| `computed_cost_rub` | `REAL` | `real()` | NO | - | Current calculated layer cost (₽, CHECK >= 0) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Component insertion timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last weight or price recalculation timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, check, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';
import { desserts } from './09-desserts';
import { subRecipes } from './07-sub-recipes';
import { ingredients } from './03-ingredients';

export const dessertComponents = sqliteTable(
  'dessert_components',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    dessertId: text('dessert_id')
      .notNull()
      .references(() => desserts.id, { onDelete: 'cascade' }),
    componentType: text('component_type', { enum: ['sub_recipe', 'ingredient'] })
      .notNull()
      .default('sub_recipe'),
    subRecipeId: text('sub_recipe_id').references(() => subRecipes.id, {
      onDelete: 'restrict',
    }),
    ingredientId: text('ingredient_id').references(() => ingredients.id, {
      onDelete: 'restrict',
    }),
    layerOrder: integer('layer_order').notNull().default(1),
    quantityGOrUnits: real('quantity_g_or_units').notNull(),
    computedCostRub: real('computed_cost_rub').notNull(),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    checkQuantity: check('check_dessert_component_qty', sql`${table.quantityGOrUnits} > 0`),
    checkCost: check('check_dessert_comp_cost', sql`${table.computedCostRub} >= 0`),
    checkPolymorphicRef: check(
      'check_dessert_component_ref',
      sql`(${table.componentType} = 'sub_recipe' AND ${table.subRecipeId} IS NOT NULL AND ${table.ingredientId} IS NULL) OR
          (${table.componentType} = 'ingredient' AND ${table.ingredientId} IS NOT NULL AND ${table.subRecipeId} IS NULL)`
    ),
    uniqueLayerOrder: uniqueIndex('idx_dessert_components_order_unique').on(
      table.dessertId,
      table.layerOrder
    ),
    userIdIdx: index('idx_dessert_components_user_id').on(table.userId),
    subRecipeIdx: index('idx_dessert_components_sub_recipe').on(table.subRecipeId),
    ingredientIdx: index('idx_dessert_components_ingredient').on(table.ingredientId),
  })
);
```

---

## 4. Indexes
* `idx_dessert_components_order_unique` — composite unique index on `(dessert_id, layer_order)` to prevent layer numbering collisions and enable high-speed recipe retrieval by `dessert_id`.
* `idx_dessert_components_user_id` — index on `user_id` to prevent Full Table Scans upon user deletion and maintain multi-tenant data isolation.
* `idx_dessert_components_sub_recipe` — index on `sub_recipe_id` for cascading dessert recalculation when preparation costs change.
* `idx_dessert_components_ingredient` — index on `ingredient_id` for cascading recalculations when direct raw material costs change.

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)
* `dessert_id` → `desserts.id` (`ON DELETE CASCADE`)
* `sub_recipe_id` → `sub_recipes.id` (`ON DELETE RESTRICT`)
* `ingredient_id` → `ingredients.id` (`ON DELETE RESTRICT`)

---

## 6. Notes and Architectural Decisions
* **Quantity Bounds Guard:** The constraint `CHECK (quantity_g_or_units > 0)` ensures physical validity of layer weight or unit counts.
* **Hybrid Layer Formulation and CHECK Validation:** The polymorphic relationship (`sub_recipe_id` OR `ingredient_id`) with discriminator `component_type` is strictly enforced at the DDL level via a `CHECK` constraint. It is impossible to insert an orphaned component or link both an ingredient and a sub-recipe simultaneously.
* **Layer Reordering (Drag & Drop):** When rearranging layer positions in the UI, because of the immediate uniqueness constraint on `idx_dessert_components_order_unique`, reordering runs inside a transaction using a temporary sign flip (`layer_order = -layer_order` during phase 1) to eliminate `UNIQUE constraint failed` errors.
* **End-to-End Pan Scaler Scaling:** When changing cake diameter from 16 to 22 cm, the surface area scaling multiplier $K=(22/16)^2=1.89$ scales the `quantity_g_or_units` field across all `dessert_components` rows in an atomic SQLite transaction in $<15$ ms.
* **Layer Mass Calculation for Piece Ingredients (`piece_weight_g`):**
  When a piece-measured item is added directly as a dessert layer (`component_type = 'ingredient'` and `unit_type = 'pcs'`), its contribution to the finished dessert weight $M_{\text{layer\_g}}$ is calculated as:
  $$M_{\text{layer\_g}} = \text{quantity\_g\_or\_units} \times \text{coalesce}(piece\_weight\_g, 55.0)$$
  For weight/volume ingredients: $M_{\text{layer\_g}} = \text{quantity\_g\_or\_units}$.
  For preparations (`sub_recipe`): $M_{\text{layer\_g}} = \text{quantity\_g\_or\_units}$ (mass of finished preparation in grams).
* **Financial Precision:** Each layer's cost `computed_cost_rub` is stored rounded to 2 decimal places ($\text{ROUND}(..., 2)$).
