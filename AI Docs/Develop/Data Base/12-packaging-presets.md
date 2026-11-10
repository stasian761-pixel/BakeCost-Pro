# Table `packaging_presets` (Packaging Bundles Library)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-005: Multi-Component Costing Engine](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine.md)  
> * [F-013: Packaging Bundle Preset Management](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets.md)  

---

## 1. Table Purpose
The `packaging_presets` table contains saved pastry packaging kits (container bundles). In real bakery operations, a pastry chef does not itemize each ribbon or sticker individually on every quote. Instead, a ready-made kit is selected in one click (e.g. *«Стандартный набор для бисквитного торта 2 кг»* for 280 ₽ or *«Бенто-бокс с ложкой и свечкой»* for 120 ₽).

---

## 2. Table Structure (DDL)

### 2.1. Table `packaging_presets` (Bundle Header)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Preset owner (FK `users.id`) |
| `name` | `TEXT` | `text()` | NO | - | Bundle name («Стандартный комплект торта 2 кг») |
| `items_breakdown_json` | `TEXT` | `text()` | NO | `'[]'` | Denormalized JSON read cache for fast UI rendering |
| `total_cost_rub` | `REAL` | `real()` | NO | `280.0` | Total packaging kit cost (₽, CHECK >= 0) |
| `is_default` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Default selection flag on dessert creation |
| `is_archived` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Soft archiving flag |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last cost or composition update (ISO-8601 UTC) |

### 2.2. Table `packaging_preset_items` (Normalized Bundle Composition)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `preset_id` | `TEXT` | `text().references(() => packaging_presets.id)` | NO | - | Packaging kit (FK `packaging_presets.id`) |
| `ingredient_id` | `TEXT` | `text().references(() => ingredients.id)` | YES | `NULL` | Inventory packaging item link (FK `ingredients.id`, ON DELETE RESTRICT) |
| `item_title` | `TEXT` | `text()` | NO | - | Packaging component title |
| `quantity` | `REAL` | `real()` | NO | `1.0` | Units of packaging in bundle (CHECK > 0) |
| `unit_cost_rub` | `REAL` | `real()` | NO | `0.0` | Cost per unit/meter (₽, CHECK >= 0) |
| `computed_cost_rub` | `REAL` | `real()` | NO | `0.0` | Total line cost (₽, CHECK >= 0) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Row creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Row modification timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';
import { ingredients } from './03-ingredients';

export const packagingPresets = sqliteTable(
  'packaging_presets',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    itemsBreakdownJson: text('items_breakdown_json').notNull().default('[]'),
    totalCostRub: real('total_cost_rub').notNull().default(280.0),
    isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    userIdIdx: index('idx_packaging_presets_user_id').on(table.userId),
    checkTotalCost: check('check_packaging_presets_total_cost', sql`${table.totalCostRub} >= 0`),
  })
);

export const packagingPresetItems = sqliteTable(
  'packaging_preset_items',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    presetId: text('preset_id')
      .notNull()
      .references(() => packagingPresets.id, { onDelete: 'cascade' }),
    ingredientId: text('ingredient_id').references(() => ingredients.id, {
      onDelete: 'restrict',
    }),
    itemTitle: text('item_title').notNull(),
    quantity: real('quantity').notNull().default(1.0),
    unitCostRub: real('unit_cost_rub').notNull().default(0.0),
    computedCostRub: real('computed_cost_rub').notNull().default(0.0),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    presetIdIdx: index('idx_packaging_preset_items_preset_id').on(table.presetId),
    ingredientIdIdx: index('idx_packaging_preset_items_ingredient_id').on(table.ingredientId),
    checkQuantity: check('check_packaging_preset_items_quantity', sql`${table.quantity} > 0`),
    checkUnitCost: check('check_packaging_preset_items_unit_cost', sql`${table.unitCostRub} >= 0`),
    checkComputedCost: check('check_packaging_preset_items_computed_cost', sql`${table.computedCostRub} >= 0`),
  })
);
```

---

## 4. Indexes
* `idx_packaging_presets_user_id` — index on `user_id` for querying available presets in the calculator modal.
* `idx_packaging_preset_items_preset_id` — index on `preset_id` for instant retrieval of bundle line items during editing.
* `idx_packaging_preset_items_ingredient_id` — index on `ingredient_id` for foreign key checks and preventing accidental deletion of inventory packaging items.

---

## 5. Foreign Keys
* `packaging_presets.user_id` → `users.id` (`ON DELETE CASCADE`)
* `packaging_preset_items.preset_id` → `packaging_presets.id` (`ON DELETE CASCADE`)
* `packaging_preset_items.ingredient_id` → `ingredients.id` (`ON DELETE RESTRICT`)

**Incoming references:**
* `bakery_settings.default_packaging_preset_id` → `packaging_presets.id` (`ON DELETE SET NULL`)
* `desserts.packaging_preset_id` → `packaging_presets.id` (`ON DELETE SET NULL`)

---

## 6. Notes and Architectural Decisions
* **Standard Pre-loaded Bundle (2026 Season):**
  ```json
  [
    { "ingredient_id": "uuid-ing-1", "title": "Усиленная влагостойкая подложка 3.2 мм (d=26 см)", "cost": 70.0, "quantity": 1 },
    { "ingredient_id": "uuid-ing-2", "title": "Коробка высокая с прозрачным окном (30x30x25 см)", "cost": 140.0, "quantity": 1 },
    { "ingredient_id": null, "title": "Сатиновая брендированная лента (2 м)", "cost": 25.0, "quantity": 1 },
    { "ingredient_id": null, "title": "Плотный крафтовый пакет с широким дном", "cost": 45.0, "quantity": 1 }
  ]
  ```
  Total: **280 ₽**. This default bundle eliminates the classic mistake of beginner pastry chefs who overlook incorporating 300–400 ₽ for packaging into every cake cost.
* **Normalization and Relational Integrity (`packaging_preset_items`):**
  1. The normalized child table `packaging_preset_items` with foreign key `ingredient_id REFERENCES ingredients(id) ON DELETE RESTRICT` guarantees that pantry packaging inventory items (box, cake board) linked to a bundle cannot be accidentally deleted from inventory without a warning.
  2. The `items_breakdown_json` field in the parent table `packaging_presets` acts purely as a Read-Only Cache. All creation, update, and deletion operations on bundle items occur strictly in the normalized `packaging_preset_items` table, after which the application synchronously recalculates `total_cost_rub` and rewrites the `items_breakdown_json` snapshot. Direct manual JSON modification bypassing rows is prohibited.
  3. When an inventory packaging price is updated in «Кладовая», a trigger or service recalculates `computed_cost_rub`, updates `total_cost_rub`, synchronizes `items_breakdown_json`, and cascades updates to related desserts (`desserts.packaging_cost_rub`).
