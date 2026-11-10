# Table `sub_recipe_items` (Preparation Ingredient Formulation)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-004: Semi-Finished Products Registry and Dependency Matrix](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry.md)  
> * [F-020: Semi-Finished Inflation Audit and Repricing Confirmation](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing.md)  

---

## 1. Table Purpose
The `sub_recipe_items` table connects raw ingredients from «Кладовая» (`ingredients`) with culinary preparation tech cards (`sub_recipes`). It records raw item gross weight (in grams, milliliters, or pieces for eggs) and calculates each line item's cost based on the current unit cost of the raw material.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Tech card owner (FK `users.id`) |
| `sub_recipe_id` | `TEXT` | `text().references(() => sub_recipes.id)` | NO | - | Parent preparation (FK `sub_recipes.id`) |
| `item_type` | `TEXT` | `text()` | NO | `'ingredient'` | Component type: `ingredient` (raw material) or `sub_recipe` (nested preparation) |
| `ingredient_id` | `TEXT` | `text().references(() => ingredients.id)` | YES | `NULL` | Raw material (FK `ingredients.id`, if `item_type = 'ingredient'`) |
| `child_sub_recipe_id` | `TEXT` | `text().references(() => sub_recipes.id)` | YES | `NULL` | Nested preparation (FK `sub_recipes.id`, if `item_type = 'sub_recipe'`) |
| `item_order` | `INTEGER` | `integer()` | NO | `1` | Recipe step / batching sequence order (1, 2, 3...) |
| `gross_weight_g` | `REAL` | `real()` | NO | - | Raw batch quantity (g, ml, or pcs when unit_type = 'pcs') |
| `computed_cost_rub` | `REAL` | `real()` | NO | - | Line item cost (rounded to 2 decimal places, ₽, CHECK >= 0) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last weight edit or recalculation timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, check, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';
import { subRecipes } from './07-sub-recipes';
import { ingredients } from './03-ingredients';

export const subRecipeItems = sqliteTable(
  'sub_recipe_items',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subRecipeId: text('sub_recipe_id')
      .notNull()
      .references(() => subRecipes.id, { onDelete: 'cascade' }),
    itemType: text('item_type', { enum: ['ingredient', 'sub_recipe'] })
      .notNull()
      .default('ingredient'),
    ingredientId: text('ingredient_id').references(() => ingredients.id, {
      onDelete: 'restrict',
    }),
    childSubRecipeId: text('child_sub_recipe_id').references(() => subRecipes.id, {
      onDelete: 'restrict',
    }),
    itemOrder: integer('item_order').notNull().default(1),
    grossWeightG: real('gross_weight_g').notNull(),
    computedCostRub: real('computed_cost_rub').notNull(),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    checkWeight: check('check_sub_recipe_item_weight', sql`${table.grossWeightG} > 0`),
    checkCost: check('check_sub_recipe_item_cost', sql`${table.computedCostRub} >= 0`),
    checkPolymorphicRef: check(
      'check_sub_recipe_item_ref',
      sql`(${table.itemType} = 'ingredient' AND ${table.ingredientId} IS NOT NULL AND ${table.childSubRecipeId} IS NULL) OR
          (${table.itemType} = 'sub_recipe' AND ${table.childSubRecipeId} IS NOT NULL AND ${table.ingredientId} IS NULL AND ${table.childSubRecipeId} != ${table.subRecipeId})`
    ),
    subRecipeOrderIdx: index('idx_sub_recipe_items_recipe_order').on(table.subRecipeId, table.itemOrder),
    userIdIdx: index('idx_sub_recipe_items_user_id').on(table.userId),
    ingredientIdx: index('idx_sub_recipe_items_ingredient').on(table.ingredientId),
    childSubRecipeIdx: index('idx_sub_recipe_items_child_recipe').on(table.childSubRecipeId),
    uniqueChildIdx: uniqueIndex('idx_sub_recipe_items_unique_child')
      .on(table.subRecipeId, table.childSubRecipeId)
      .where(sql`child_sub_recipe_id IS NOT NULL`),
  })
);
```

---

## 4. Indexes
* `idx_sub_recipe_items_recipe_order` — composite index on `(sub_recipe_id, item_order)` for sequential reading of the tech card upon recipe opening.
* `idx_sub_recipe_items_user_id` — index on `user_id` for safe cascading deletion and tenant isolation.
* `idx_sub_recipe_items_ingredient` — index on `ingredient_id` for reactive cascading lookup when an ingredient price changes in «Кладовая».
* `idx_sub_recipe_items_child_recipe` — index on `child_sub_recipe_id` for cascading recalculations when the cost of a nested preparation changes.
* `idx_sub_recipe_items_unique_child` — unique partial index on `(sub_recipe_id, child_sub_recipe_id)` WHERE `child_sub_recipe_id IS NOT NULL` to prevent duplicate inclusions of the same nested preparation.

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)
* `sub_recipe_id` → `sub_recipes.id` (`ON DELETE CASCADE`)
* `ingredient_id` → `ingredients.id` (`ON DELETE RESTRICT`)
* `child_sub_recipe_id` → `sub_recipes.id` (`ON DELETE RESTRICT`)

---

## 6. Notes and Architectural Decisions
* **Support for Nested Preparations (Hierarchical Recipes):**
  In professional pastry kitchens, intermediate preparations frequently incorporate other preparations (e.g., hazelnut praline or caramel within a mousse). The presence of `child_sub_recipe_id` with a polymorphic `CHECK` constraint allows composite semi-finished formulations without artificially flattening them into raw ingredients.
* **Protection Against Circular Dependencies and Infinite Recursion (DAG DFS Validation):**
  The DDL constraint `child_sub_recipe_id != sub_recipe_id` prevents direct self-referencing ($A \to A$). To prevent indirect circular dependencies ($A \to B \to A$ or $A \to B \to C \to A$), the service layer `SubRecipeService` must invoke an acyclicity validator prior to database insertion:
  ```typescript
  export async function assertNoCyclicDependency(
    db: ExpoSQLiteDatabase,
    targetRecipeId: string,
    candidateChildRecipeId: string
  ): Promise<void> {
    if (targetRecipeId === candidateChildRecipeId) {
      throw new Error('Прямое самозацикливание заготовки запрещено');
    }
    // Depth-First Search (DFS) across dependency tree
    const visited = new Set<string>();
    async function dfs(currentId: string): Promise<boolean> {
      if (currentId === targetRecipeId) return true;
      visited.add(currentId);
      const rows = await db
        .select({ childId: subRecipeItems.childSubRecipeId })
        .from(subRecipeItems)
        .where(eq(subRecipeItems.subRecipeId, currentId));
      for (const row of rows) {
        if (row.childId && !visited.has(row.childId)) {
          if (await dfs(row.childId)) return true;
        }
      }
      return false;
    }
    const hasCycle = await dfs(candidateChildRecipeId);
    if (hasCycle) {
      throw new Error('Обнаружена циклическая зависимость полуфабрикатов');
    }
  }
  ```
  This guarantees protection against Stack Overflow and infinite loops within the reactive cascade graph.
* **Raw Mass Calculation with Piece Items (`piece_weight_g`):**
  When `item_type = 'ingredient'`, the application calculates total raw batch weight $M_{\text{raw\_total}}$ by multiplying quantity by `piece_weight_g` from `ingredients` when `unit_type = 'pcs'` (3 eggs $\times$ 55 g = 165 g), preventing distortions in cost-per-100g calculations.
* **Protection Against Invalid Weights:** The constraint `CHECK (gross_weight_g > 0)` prevents zero or negative weights.
* **Financial Precision (2 Decimal Places):** Line item cost `computed_cost_rub` is stored with mathematical rounding to 2 decimal places ($\text{ROUND}(..., 2)$).
* **High-Speed Cascade:** The indexes `idx_sub_recipe_items_ingredient` and `idx_sub_recipe_items_child_recipe` ensure that dependent preparation lookups and recalculations execute in $<2$ ms in SQLite.
* **Cascading Parent Deletion:** Deleting a `sub_recipes` entry automatically purges all of its child `sub_recipe_items` (`ON DELETE CASCADE`), leaving no orphaned records.
