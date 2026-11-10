# Table `dessert_components` (Dessert Layers & Composition V1 MVP)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026 (Synchronized: layer_order layers and direct raw ingredients)  
> **DBMS:** Expo SQLite + Drizzle ORM  
> **Section:** Develop / Data Base (V1 MVP)  
> **Linked Features:**  
> * [VF-03: 1-Click Cascading Cost Recalculation](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)  
> * [VF-08: Pan Scaler Ratio Engine (16 ➔ 22 cm)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md)  

---

## 1. Table Purpose
The `dessert_components` table implements the layer-by-layer structure of confectionery products. A dessert is assembled from sub-recipes (`sub_recipe_id`: sponge cakes, cream cheese frostings, fruit confits) and direct pantry ingredients (`ingredient_id`: fresh berries, chocolate drops, crushed nuts). The `layer_order` column enforces the precise culinary stacking sequence and allows reusing the same sponge cake or cream across multiple cake tiers.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text()` | NO | `'local_user'` | User profile identifier (for seamless cloud migration) |
| `dessert_id` | `TEXT` | `text().references(() => desserts.id)` | NO | - | Dessert foreign key (`desserts.id`) |
| `component_type` | `TEXT` | `text()` | NO | `'sub_recipe'` | Component type: `sub_recipe` (formulation) or `ingredient` (direct item) |
| `sub_recipe_id` | `TEXT` | `text().references(() => sub_recipes.id)` | YES | `NULL` | Sub-recipe reference (when type is `sub_recipe`) |
| `ingredient_id` | `TEXT` | `text().references(() => ingredients.id)` | YES | `NULL` | Raw ingredient reference (when type is `ingredient`) |
| `layer_order` | `INTEGER` | `integer()` | NO | `1` | Layer sequence order in assembly card (1, 2, 3...) |
| `quantity_g_or_units` | `REAL` | `real()` | NO | - | Layer mass in grams or unit quantity |
| `computed_cost_rub` | `REAL` | `real()` | NO | - | Layer cost (rounded to 2 decimals, ₽, CHECK >= 0) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Layer creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Layer update/rescaling timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, check, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { desserts } from './05-desserts';
import { subRecipes } from './03-sub-recipes';
import { ingredients } from './02-ingredients';

export const dessertComponents = sqliteTable(
  'dessert_components',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().default('local_user'),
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
    checkQuantity: check('check_v1_dessert_component_qty', sql`${table.quantityGOrUnits} > 0`),
    checkCost: check('check_v1_dessert_comp_cost', sql`${table.computedCostRub} >= 0`),
    checkPolymorphicRef: check(
      'check_v1_dessert_component_ref',
      sql`(${table.componentType} = 'sub_recipe' AND ${table.subRecipeId} IS NOT NULL AND ${table.ingredientId} IS NULL) OR
          (${table.componentType} = 'ingredient' AND ${table.ingredientId} IS NOT NULL AND ${table.subRecipeId} IS NULL)`
    ),
    uniqueLayerOrder: uniqueIndex('idx_v1_dessert_components_order_unique').on(
      table.dessertId,
      table.layerOrder
    ),
    subRecipeIdx: index('idx_v1_dessert_components_sub_recipe').on(table.subRecipeId),
    ingredientIdx: index('idx_v1_dessert_components_ingredient').on(table.ingredientId),
  })
);
```

---

## 4. Indexes
* `idx_v1_dessert_components_order_unique` — composite unique index on `(dessert_id, layer_order)` ensuring ordered layering without sequence collisions. Also serves as the primary B-Tree index for fetching recipe components by `dessert_id` (a redundant standalone index on `dessert_id` is intentionally omitted).
* `idx_v1_dessert_components_sub_recipe` — on `sub_recipe_id` for cascading recalculations when sub-recipe costs change.
* `idx_v1_dessert_components_ingredient` — on `ingredient_id` for cascading recalculations when raw ingredient prices change.

---

## 5. Relationships (Foreign Keys)
* `dessert_id` → `desserts.id` (`ON DELETE CASCADE`)
* `sub_recipe_id` → `sub_recipes.id` (`ON DELETE RESTRICT`)
* `ingredient_id` → `ingredients.id` (`ON DELETE RESTRICT`)

---

## 6. Engineering Decisions & Rationale
* **Elimination of Redundant Indexes:** The standalone index `idx_v1_dessert_components_dessert` was removed because SQLite's composite unique index `idx_v1_dessert_components_order_unique(dessert_id, layer_order)` fully fulfills prefix queries like `WHERE dessert_id = ?` without extra storage or CPU overhead.
* **Non-Zero Quantity Safeguard:** The constraint `CHECK (quantity_g_or_units > 0)` guards against zero or negative ingredient layers.
* **Flexible Layer Stacking (`layer_order`):** Eliminating the restrictive `UNIQUE(dessert_id, sub_recipe_id)` index enables repeating identical layers (Layer 1: Chiffon sponge 200 g, Layer 2: Frosting 250 g, Layer 3: Chiffon sponge 200 g) following real baking workflows.
* **Layer Reordering (Drag & Drop):** When rearranging layers in the UI, because `idx_v1_dessert_components_order_unique` is verified immediately, updates must occur in a single transaction using a temporary offset (e.g. `layer_order = -layer_order` on step one) to prevent `UNIQUE constraint failed` errors.
* **Hybrid Composition (Sub-recipes + Raw Ingredients):** Pastry chefs can attach both pre-made sub-recipes and direct ingredients (fresh raspberries, praline, chocolate pearls) without creating superficial intermediate sub-recipes.
* **Pan Scaler Ratio Engine (VF-08):** When scaling molds from 16 cm to 22 cm ($K = 22^2 / 16^2 = 1.89$), `quantity_g_or_units` across all layers is multiplied by $K$ within a single SQLite transaction.
* **Layer Mass Calculation for Piece-based Items (`piece_weight_g`):**
  When a direct piece-based ingredient is added (`component_type = 'ingredient'` and `unit_type = 'pcs'`), its contribution to total dessert mass $M_{\text{layer\_g}}$ is calculated as:
  $$M_{\text{layer\_g}} = \text{quantity\_g\_or\_units} \times \text{coalesce}(piece\_weight\_g, 55.0)$$
  For gram/milliliter ingredients: $M_{\text{layer\_g}} = \text{quantity\_g\_or\_units}$.
  For sub-recipes: $M_{\text{layer\_g}} = \text{quantity\_g\_or\_units}$ (grams of net sub-recipe output).
* **Financial Accuracy (2 Decimals):** The calculated cost of each layer `computed_cost_rub` is stored with standard 2-decimal financial rounding ($\text{ROUND}(..., 2)$).
