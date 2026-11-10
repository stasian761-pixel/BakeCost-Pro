# Table `ingredient_price_history` (Raw Material Purchase History Ledger)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-029: Chronological Purchase Ledger and Supplier Inflation Audit](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-029-ingredient-price-history-ledger.md)  
> * [F-030: Inflationary Impact Preview and Cascading Recalculation](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-030-ingredient-cascading-impact-repricing.md)  
> * [F-035: Batch Receipt Cascade Repricing Transaction](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-035-batch-receipt-cascade-repricing.md)  

---

## 1. Table Purpose
The `ingredient_price_history` table represents an immutable chronological ledger of raw material purchases made by the confectioner. It records each purchase (receipt price, packaging size, unit cost, store or supplier name) and calculates the percentage of inflationary shift ($\Delta\%$) compared to the previous purchase price.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Record owner (FK `users.id`) |
| `ingredient_id` | `TEXT` | `text().references(() => ingredients.id)` | NO | - | Related ingredient (FK `ingredients.id`) |
| `purchase_date` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Purchase timestamp (ISO-8601 UTC) |
| `package_price_rub` | `REAL` | `real()` | NO | - | Actual package purchase price from receipt (₽) |
| `package_weight_or_quantity` | `REAL` | `real()` | NO | - | Package weight/quantity at purchase (g/ml/pcs) |
| `cost_per_unit` | `REAL` | `real()` | NO | - | Unit cost at time of purchase (₽/unit) |
| `supplier_name` | `TEXT` | `text()` | YES | `NULL` | Store or wholesale supplier name («Метро», «Ашан») |
| `receipt_scan_id` | `TEXT` | `text().references(() => receipt_scans.id)` | YES | `NULL` | Reference to recognized receipt from OCR (optional) |
| `inflation_delta_pct` | `REAL` | `real()` | YES | `0.0` | Price dynamics vs. previous purchase ($\pm\%$) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Record creation timestamp in DB (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';
import { ingredients } from './03-ingredients';
import { receiptScans } from './05-receipt-scans';

export const ingredientPriceHistory = sqliteTable(
  'ingredient_price_history',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    ingredientId: text('ingredient_id')
      .notNull()
      .references(() => ingredients.id, { onDelete: 'cascade' }),
    purchaseDate: text('purchase_date').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    packagePriceRub: real('package_price_rub').notNull(),
    packageWeightOrQuantity: real('package_weight_or_quantity').notNull(),
    costPerUnit: real('cost_per_unit').notNull(),
    supplierName: text('supplier_name'),
    receiptScanId: text('receipt_scan_id').references(() => receiptScans.id, {
      onDelete: 'set null',
    }),
    inflationDeltaPct: real('inflation_delta_pct').default(0.0),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    ingredientDateIdx: index('idx_price_history_ingredient_date').on(table.ingredientId, table.purchaseDate),
    userIdIdx: index('idx_price_history_user_id').on(table.userId),
    receiptScanIdx: index('idx_price_history_receipt_scan_id').on(table.receiptScanId),
  })
);
```

---

## 4. Indexes
* `idx_price_history_ingredient_date` — composite index on `(ingredient_id, purchase_date DESC)` for instantaneous price trend timeline generation in the ingredient card.
* `idx_price_history_user_id` — index on `user_id` for querying monthly expense analytics.
* `idx_price_history_receipt_scan_id` — index on `receipt_scan_id` to prevent Full Table Scan when deleting or detaching a receipt scan (`ON DELETE SET NULL`).

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)
* `ingredient_id` → `ingredients.id` (`ON DELETE CASCADE`)
* `receipt_scan_id` → `receipt_scans.id` (`ON DELETE SET NULL`)

---

## 6. Notes and Architectural Decisions
* **Inflation Audit Without Mutation:** Records in `ingredient_price_history` are created following the Append-Only principle. Upon any butter price update in «Кладовая», the former price is archived into history, powering the price surge chart across suppliers.
* **Protection Against One-Time Discounts:** If a confectioner buys chocolate with a 40% promotional yellow-tag discount, the system issues a warning in the card modal: *«Это разовая промо-акция? Обновить базовую себестоимость десертов или записать только в историю покупок?»*.
