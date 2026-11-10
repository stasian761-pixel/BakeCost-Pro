# Table `orders` (Chronological Orders Calendar V1 MVP)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM  
> **Section:** Develop / Data Base (V1 MVP)  
> **Linked Features:**  
> * [VF-07: Handcrafted Weight Buffer (±150 g)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md)  
> * [VF-09: Offline Graphic Quote Generator Max (PNG)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)  
> * [VF-10: Dynamic SBP QR Code Deposit Generator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)  
> * [VF-11: Chronological Orders Deadline Calendar](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md)  

---

## 1. Table Purpose
The `orders` table manages commercial pastry orders in V1 MVP. It maintains delivery dates and times (`due_date`), client contact information, optional references to showcase catalog items (`dessert_id`), SBP 50% booking deposit status, and frozen historical snapshots of prime cost (`cost_price_snapshot_rub`) and final agreed price (`agreed_price_rub`).

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary key UUID v4 (RFC 4122, 36 characters with hyphens) |
| `user_id` | `TEXT` | `text()` | NO | `'local_user'` | User profile identifier (for seamless cloud migration) |
| `order_number` | `TEXT` | `text()` | NO | - | Order identifier (`#1001`) |
| `client_name` | `TEXT` | `text()` | NO | - | Client name («Елена (WhatsApp)») |
| `client_phone` | `TEXT` | `text()` | YES | `NULL` | Client phone number (`+7913XXXXXXX`, optional for messenger leads) |
| `dessert_id` | `TEXT` | `text().references(() => desserts.id)` | YES | `NULL` | Associated catalog dessert (FK `desserts.id`, NULL for bespoke orders) |
| `dessert_title_snapshot` | `TEXT` | `text()` | YES | `NULL` | Frozen dessert name snapshot (preserved if catalog item is deleted) |
| `cake_weight_kg` | `REAL` | `real()` | YES | `NULL` | Agreed cake weight (kg, for calendar workload tracking) |
| `due_date` | `TEXT` | `text()` | NO | - | Delivery deadline timestamp (ISO-8601) |
| `agreed_price_rub` | `REAL` | `real()` | NO | - | Frozen agreed order total (rounded to 2 decimals, ₽, CHECK >= 0) |
| `cost_price_snapshot_rub` | `REAL` | `real()` | NO | - | Frozen prime cost snapshot (rounded to 2 decimals, ₽, CHECK >= 0) |
| `deposit_required_rub` | `REAL` | `real()` | NO | - | Required deposit amount (50% of quote, 2 decimals, ₽, CHECK >= 0, alias: deposit_rub) |
| `deposit_paid_rub` | `REAL` | `real()` | NO | `0.0` | Actually received deposit amount (₽, CHECK >= 0) |
| `is_deposit_paid` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Confirmation flag for SBP deposit receipt |
| `deposit_paid_at` | `TEXT` | `text()` | YES | `NULL` | Deposit payment timestamp |
| `final_payment_rub` | `REAL` | `real()` | NO | `0.0` | Remaining balance paid upon handover (₽, CHECK >= 0) |
| `is_fully_paid` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Order fully settled flag (VF-011) |
| `settled_at` | `TEXT` | `text()` | YES | `NULL` | Final settlement timestamp upon handover (alias: final_payment_paid_at) |
| `status` | `TEXT` | `text()` | NO | `'inquiry'` | Lifecycle status: `inquiry`, `confirmed`, `baking`, `stabilization`, `decorating`, `ready`, `delivered`, `cancelled` |
| `cancellation_reason` | `TEXT` | `text()` | YES | `NULL` | Cancellation reason notes (when status = 'cancelled') |
| `decor_notes` | `TEXT` | `text()` | YES | `NULL` | Decor requests, cake lettering, and customization notes |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Order intake timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Order update timestamp (ISO-8601 UTC) |
| `deleted_at` | `TEXT` | `text()` | YES | `NULL` | Soft deletion timestamp |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, uniqueIndex, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { desserts } from './05-desserts';

export const orders = sqliteTable(
  'orders',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().default('local_user'),
    orderNumber: text('order_number').notNull(),
    clientName: text('client_name').notNull(),
    clientPhone: text('client_phone'),
    dessertId: text('dessert_id').references(() => desserts.id, { onDelete: 'set null' }),
    dessertTitleSnapshot: text('dessert_title_snapshot'),
    cakeWeightKg: real('cake_weight_kg'),
    dueDate: text('due_date').notNull(),
    agreedPriceRub: real('agreed_price_rub').notNull(),
    costPriceSnapshotRub: real('cost_price_snapshot_rub').notNull(),
    depositRequiredRub: real('deposit_required_rub').notNull(),
    depositPaidRub: real('deposit_paid_rub').notNull().default(0.0),
    isDepositPaid: integer('is_deposit_paid', { mode: 'boolean' }).notNull().default(false),
    depositPaidAt: text('deposit_paid_at'),
    finalPaymentRub: real('final_payment_rub').notNull().default(0.0),
    isFullyPaid: integer('is_fully_paid', { mode: 'boolean' }).notNull().default(false),
    settledAt: text('settled_at'),
    status: text('status', {
      enum: [
        'inquiry',
        'confirmed',
        'baking',
        'stabilization',
        'decorating',
        'ready',
        'delivered',
        'cancelled',
      ],
    })
      .notNull()
      .default('inquiry'),
    cancellationReason: text('cancellation_reason'),
    decorNotes: text('decor_notes'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    userOrderNumUnique: uniqueIndex('idx_v1_orders_user_order_number')
      .on(table.userId, table.orderNumber)
      .where(sql`deleted_at IS NULL`),
    dueDateIdx: index('idx_v1_orders_due_date').on(table.dueDate),
    statusIdx: index('idx_v1_orders_status').on(table.status),
    dessertIdx: index('idx_v1_orders_dessert_id').on(table.dessertId),
    clientPhoneIdx: index('idx_v1_orders_client_phone').on(table.clientPhone),
    checkAgreedPrice: check('check_v1_orders_agreed_price', sql`${table.agreedPriceRub} >= 0`),
    checkCostPrice: check('check_v1_orders_cost_price', sql`${table.costPriceSnapshotRub} >= 0`),
    checkDepositRequired: check('check_v1_orders_deposit_required', sql`${table.depositRequiredRub} >= 0`),
    checkDepositPaid: check('check_v1_orders_deposit_paid', sql`${table.depositPaidRub} >= 0`),
    checkFinalPayment: check('check_v1_orders_final_payment', sql`${table.finalPaymentRub} >= 0`),
    checkCakeWeight: check(
      'check_v1_orders_cake_weight',
      sql`${table.cakeWeightKg} IS NULL OR ${table.cakeWeightKg} > 0`
    ),
  })
);
```

---

## 4. Indexes
* `idx_v1_orders_user_order_number` — partial unique composite index on `(user_id, order_number)` with condition `WHERE deleted_at IS NULL` to prevent active order number collisions with soft-deletion support.
* `idx_v1_orders_due_date` — on `due_date ASC` for chronological rendering of the calendar timeline.
* `idx_v1_orders_status` — on `status` for rapid status filtering (Active / Completed).
* `idx_v1_orders_dessert_id` — on `dessert_id` for fast order lookups by dessert.
* `idx_v1_orders_client_phone` — on `client_phone` for fast order history queries by client phone number (indexes non-NULL values).

---

## 5. Relationships (Foreign Keys)
* `dessert_id` → `desserts.id` (`ON DELETE SET NULL`)

---

## 6. Engineering Decisions & Rationale
* **Dessert Name Snapshot (`dessert_title_snapshot`):** When creating an order, the dessert title is copied into an immutable text column. If the baker later deletes the item from the catalog (`dessert_id` becomes `NULL`), historical orders retain the dessert name without data loss.
* **Optional Phone Number (`client_phone` Nullable):** Orders frequently originate in social media DMs (Instagram Direct, Telegram, WhatsApp), where clients communicate via handle and send deposits without sharing phone numbers. Allowing `NULL` prevents onboarding friction.
* **Agreed Cake Weight (`cake_weight_kg`):** Essential for the orders calendar (VF-011) and kitchen workload capacity planning. Allows bakers to monitor total cake kilograms due on any given day and account for the handcrafted weight buffer of $\pm 150$ g (VF-007). Left as `NULL` for unit-based non-cake orders.
* **Settlement Tracking Upon Handover (VF-011):** Fields `is_fully_paid`, `final_payment_rub`, and `settled_at` (alias: `final_payment_paid_at`) enable the calendar UI to display outstanding balances and record complete settlement upon delivery.
* **Custom Order Flexibility (Nullable `dessert_id`):** If a client orders a custom treat not featured in the catalog, the baker enters `client_name`, `agreed_price_rub`, and due date without creating a catalog item.
* **Financial Precision & CHECK Constraints:** All currency amounts (`agreed_price_rub`, `cost_price_snapshot_rub`, `deposit_required_rub`, `deposit_paid_rub`, `final_payment_rub`) are calculated with 2-decimal precision (`ROUND(..., 2)`). Constraints `CHECK (... >= 0)` prevent negative values.
* **Price Snapshot Freezing:** Accepting an order at 3,600 ₽ freezes `agreed_price_rub` and `cost_price_snapshot_rub`. If ingredient prices rise prior to delivery, profit metrics for booked orders remain accurate.
* **SBP QR Generation (VF-10):** The value `deposit_required_rub` and phone number from `bakery_settings` are consumed by `react-native-qrcode-svg` for vector QR code rendering on quote cards.
* **Cancellation Lifecycle (`cancelled`):** Orders can be marked as `cancelled` with reason stored in `cancellation_reason`, preserving lead drop-off analytics without deleting rows.
* **Target CRM Migration Bridge (AI Docs):** In V1 MVP, client contact info is stored in line strings (`client_name`, `client_phone`). When migrating to `AI Docs`, migration scripts aggregate unique phone numbers into the `clients` CRM table and populate `orders.client_id`.
