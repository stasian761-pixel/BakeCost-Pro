# Table `order_items` (Composite Order Line Items Specification)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-044: Dessert Selector, Filling Synchronization, and Portion Calculator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-044-in-order-dessert-selector-portion-calc.md)  
> * [F-045: Custom Decor, Inscription, and Extras Configurator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-045-custom-decor-inscription-configurator.md)  
> * [F-046: Order Draft Lifecycle, Validation, and Atomic Booking Commit](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-046-order-draft-validation-atomic-commit.md)  

---

## 1. Table Purpose
The `order_items` table extends basic orders by enabling multi-item orders and paid accessories. In real pastry practice, an order often consists not only of a primary cake, but also a box of cupcakes (12 pcs), an acrylic topper («С юбилеем!»), sparklers, or candle bundles.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Order owner (FK `users.id`) |
| `order_id` | `TEXT` | `text().references(() => orders.id)` | NO | - | Parent order (FK `orders.id`) |
| `dessert_id` | `TEXT` | `text().references(() => desserts.id)` | YES | `NULL` | Finished dessert reference (if item comes from catalog) |
| `item_title` | `TEXT` | `text()` | NO | - | Item title («Капкейки шоколадные с карамелью») |
| `quantity` | `INTEGER` | `integer()` | NO | `1` | Quantity ordered (CHECK > 0) |
| `cost_price_snapshot_rub` | `REAL` | `real()` | NO | `0` | Frozen unit cost price at time of addition (₽, CHECK >= 0) |
| `unit_price_rub` | `REAL` | `real()` | NO | - | Agreed unit selling price (₽, CHECK >= 0) |
| `total_price_rub` | `REAL` | `real()` | NO | - | Line item total: $\text{quantity} \times \text{unit price}$ (₽, CHECK >= 0) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Row creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Row modification timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';
import { orders } from './15-orders';
import { desserts } from './09-desserts';

export const orderItems = sqliteTable(
  'order_items',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    dessertId: text('dessert_id').references(() => desserts.id, {
      onDelete: 'set null',
    }),
    itemTitle: text('item_title').notNull(),
    quantity: integer('quantity').notNull().default(1),
    costPriceSnapshotRub: real('cost_price_snapshot_rub').notNull().default(0),
    unitPriceRub: real('unit_price_rub').notNull(),
    totalPriceRub: real('total_price_rub').notNull(),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    orderIdIdx: index('idx_order_items_order_id').on(table.orderId),
    dessertIdIdx: index('idx_order_items_dessert_id').on(table.dessertId),
    userIdIdx: index('idx_order_items_user_id').on(table.userId),
    checkQuantity: check('check_order_items_quantity', sql`${table.quantity} > 0`),
    checkCostPrice: check('check_order_items_cost_price', sql`${table.costPriceSnapshotRub} >= 0`),
    checkUnitPrice: check('check_order_items_unit_price', sql`${table.unitPriceRub} >= 0`),
    checkTotalPrice: check('check_order_items_total_price', sql`${table.totalPriceRub} >= 0`),
  })
);
```

---

## 4. Indexes
* `idx_order_items_order_id` — index on `order_id` for instantaneous retrieval of order itemization when viewing order details.
* `idx_order_items_dessert_id` — index on `dessert_id` to prevent Full Table Scans when modifying or deleting desserts.
* `idx_order_items_user_id` — index on `user_id` for user tenant isolation.

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)
* `order_id` → `orders.id` (`ON DELETE CASCADE`)
* `dessert_id` → `desserts.id` (`ON DELETE SET NULL`)

---

## 6. Notes and Architectural Decisions
* **Unrestricted Custom Extras:** The `dessert_id` field is nullable. When a pastry chef adds standard candy boxes, toppers, or candles not cataloged as standalone recipes, the item is inserted with `item_title` and `unit_price_rub` without rigid catalog binding.
* **Cascading Deletion:** When a parent order is deleted, all child order items are automatically removed (`ON DELETE CASCADE`).
