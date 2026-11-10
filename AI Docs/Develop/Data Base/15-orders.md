# Table `orders` (Commercial Orders Ledger)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-038: Dual-Mode Production Calendar and Workload Control](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-038-orders-dual-calendar-workload.md)  
> * [F-039: Multi-Stage Pastry Lifecycle Tracker and Status Stepper](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-039-multi-stage-order-status-stepper.md)  
> * [F-040: Dynamic Handover Deadline Alerts and Countdown](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-040-handover-deadline-urgency-alerts.md)  
> * [F-042: SBP Deposit Tracking and Handover Final Settlement](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-042-sbp-deposit-handover-settlement.md)  
> * [F-045: Custom Decor, Inscription, and Extras Configurator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-045-custom-decor-inscription-configurator.md)  
> * [F-046: Order Draft Lifecycle, Validation, and Atomic Booking Commit](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-046-order-draft-validation-atomic-commit.md)  
> * [F-047: Order to Max Quote Compiler Bridge](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-047-order-to-max-quote-compiler-bridge.md)  

---

## 1. Table Purpose
The `orders` table manages commercial transactions of the pastry business. It stores order parameters, precise fulfillment delivery deadline (`due_date`), production cycle stage (8 pastry workflow statuses), frozen financial snapshots of cost price and selling price at the time of agreement, 50% SBP advance payment status, customized cake inscription, and handover logistics.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122, 36 chars with hyphens) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Order owner (FK `users.id`) |
| `order_number` | `TEXT` | `text()` | NO | - | Customer-facing order number (`#1042`) |
| `client_id` | `TEXT` | `text().references(() => clients.id)` | NO | - | CRM Client (FK `clients.id`) |
| `client_name` | `TEXT` | `text()` | YES | `NULL` | Frozen client name snapshot (cache/migration from V1 MVP) |
| `client_phone` | `TEXT` | `text()` | YES | `NULL` | Frozen client phone snapshot (cache/migration from V1 MVP) |
| `dessert_id` | `TEXT` | `text().references(() => desserts.id)` | YES | `NULL` | Main ordered dessert (FK `desserts.id`, NULL for multi-item orders) |
| `dessert_title_snapshot` | `TEXT` | `text()` | YES | `NULL` | Frozen dessert title snapshot (preserved upon catalog deletion) |
| `due_date` | `TEXT` | `text()` | NO | - | Handover deadline date and time (ISO-8601) |
| `status` | `TEXT` | `text()` | NO | `'inquiry'` | Status: `inquiry`, `confirmed`, `baking`, `stabilization`, `decorating`, `ready`, `delivered`, `cancelled` |
| `agreed_price_rub` | `REAL` | `real()` | NO | - | Agreed total price snapshot (rounded to 2 decimal places, ₽) |
| `cost_price_snapshot_rub` | `REAL` | `real()` | NO | - | Total cost price snapshot at time of booking (₽) |
| `calculated_margin_rub` | `REAL` | `real()` | NO | - | Projected net profit on order (₽) |
| `cake_weight_kg` | `REAL` | `real()` | YES | `NULL` | Agreed cake weight (kg, NULL for non-cake orders) |
| `weight_buffer_g` | `REAL` | `real()` | NO | `150.0` | Handcrafted weight tolerance buffer ($\pm$ g) |
| `custom_decor_cost_rub` | `REAL` | `real()` | NO | `0.0` | Custom decor add-on cost (₽) |
| `inscription_text` | `TEXT` | `text()` | YES | `NULL` | Greeting inscription text (limit 40 chars) |
| `decor_notes` | `TEXT` | `text()` | YES | `NULL` | Styling and decoration notes |
| `delivery_type` | `TEXT` | `text()` | NO | `'pickup'` | Handover type: `pickup` (самовывоз) or `courier` (доставка) |
| `delivery_cost_rub` | `REAL` | `real()` | NO | `0.0` | Delivery fee paid by client (₽) |
| `delivery_address_text` | `TEXT` | `text()` | YES | `NULL` | Delivery address for courier |
| `deposit_required_rub` | `REAL` | `real()` | NO | - | Required deposit (typically 50% of total, rounded to 2 decimals, ₽, CHECK >= 0) |
| `deposit_paid_rub` | `REAL` | `real()` | NO | `0.0` | Actually received deposit (₽, CHECK >= 0) |
| `is_deposit_paid` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Deposit paid flag (locks date slot) |
| `deposit_paid_at` | `TEXT` | `text()` | YES | `NULL` | Deposit payment timestamp |
| `final_payment_rub` | `REAL` | `real()` | NO | `0.0` | Final settlement balance upon handover (₽, CHECK >= 0) |
| `is_fully_paid` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Order fully settled flag (VF-011, F-042) |
| `settled_at` | `TEXT` | `text()` | YES | `NULL` | Final settlement timestamp upon handover (F-042) |
| `payment_method` | `TEXT` | `text()` | NO | `'sbp'` | Payment method: `sbp`, `cash`, `card_transfer` |
| `cancellation_reason` | `TEXT` | `text()` | YES | `NULL` | Cancellation reason |
| `quote_image_uri` | `TEXT` | `text()` | YES | `NULL` | Local URI to generated graphic quote |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Order placement timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last status modification timestamp (ISO-8601 UTC) |
| `deleted_at` | `TEXT` | `text()` | YES | `NULL` | Soft deletion timestamp |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, uniqueIndex, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';
import { clients } from './13-clients';
import { desserts } from './09-desserts';

export const orders = sqliteTable(
  'orders',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    orderNumber: text('order_number').notNull(),
    clientId: text('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'restrict' }),
    clientName: text('client_name'),
    clientPhone: text('client_phone'),
    dessertId: text('dessert_id').references(() => desserts.id, { onDelete: 'set null' }),
    dessertTitleSnapshot: text('dessert_title_snapshot'),
    dueDate: text('due_date').notNull(),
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
    agreedPriceRub: real('agreed_price_rub').notNull(),
    costPriceSnapshotRub: real('cost_price_snapshot_rub').notNull(),
    calculatedMarginRub: real('calculated_margin_rub').notNull(),
    cakeWeightKg: real('cake_weight_kg'),
    weightBufferG: real('weight_buffer_g').notNull().default(150.0),
    customDecorCostRub: real('custom_decor_cost_rub').notNull().default(0.0),
    inscriptionText: text('inscription_text'),
    decorNotes: text('decor_notes'),
    deliveryType: text('delivery_type', { enum: ['pickup', 'courier'] })
      .notNull()
      .default('pickup'),
    deliveryCostRub: real('delivery_cost_rub').notNull().default(0.0),
    deliveryAddressText: text('delivery_address_text'),
    depositRequiredRub: real('deposit_required_rub').notNull(),
    depositPaidRub: real('deposit_paid_rub').notNull().default(0.0),
    isDepositPaid: integer('is_deposit_paid', { mode: 'boolean' }).notNull().default(false),
    depositPaidAt: text('deposit_paid_at'),
    finalPaymentRub: real('final_payment_rub').notNull().default(0.0),
    isFullyPaid: integer('is_fully_paid', { mode: 'boolean' }).notNull().default(false),
    settledAt: text('settled_at'),
    paymentMethod: text('payment_method', { enum: ['sbp', 'cash', 'card_transfer'] })
      .notNull()
      .default('sbp'),
    cancellationReason: text('cancellation_reason'),
    quoteImageUri: text('quote_image_uri'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    userOrderNumUnique: uniqueIndex('idx_orders_user_order_number')
      .on(table.userId, table.orderNumber)
      .where(sql`deleted_at IS NULL`),
    userDueDateIdx: index('idx_orders_user_due_date').on(table.userId, table.dueDate),
    userStatusIdx: index('idx_orders_user_status').on(table.userId, table.status),
    userCalendarIdx: index('idx_orders_user_status_due_date').on(table.userId, table.status, table.dueDate),
    clientIdIdx: index('idx_orders_client_id').on(table.clientId),
    dessertIdIdx: index('idx_orders_dessert_id').on(table.dessertId),
    clientUnpaidIdx: index('idx_orders_client_unpaid').on(table.clientId, table.isFullyPaid, table.status),
    checkAgreedPrice: check('check_orders_agreed_price', sql`${table.agreedPriceRub} >= 0`),
    checkCostPrice: check('check_orders_cost_price', sql`${table.costPriceSnapshotRub} >= 0`),
    checkDepositRequired: check('check_orders_deposit_required', sql`${table.depositRequiredRub} >= 0`),
    checkDepositPaid: check('check_orders_deposit_paid', sql`${table.depositPaidRub} >= 0`),
    checkFinalPayment: check('check_orders_final_payment', sql`${table.finalPaymentRub} >= 0`),
    checkCakeWeight: check(
      'check_orders_cake_weight',
      sql`${table.cakeWeightKg} IS NULL OR ${table.cakeWeightKg} > 0`
    ),
    checkWeightBuffer: check('check_orders_weight_buffer', sql`${table.weightBufferG} >= 0`),
    checkCustomDecor: check('check_orders_custom_decor', sql`${table.customDecorCostRub} >= 0`),
    checkDeliveryCost: check('check_orders_delivery_cost', sql`${table.deliveryCostRub} >= 0`),
  })
);
```

---

## 4. Indexes
* `idx_orders_user_order_number` — composite partial unique index on `(user_id, order_number)` with condition `WHERE deleted_at IS NULL` to prevent number collisions while supporting soft deletion.
* `idx_orders_user_due_date` — composite index on `(user_id, due_date ASC)` for calendar timeline rendering and deadline urgency calculations.
* `idx_orders_user_status` — composite index on `(user_id, status)` for fast calendar status chip filtering.
* `idx_orders_user_status_due_date` — composite covering index on `(user_id, status, due_date ASC)` for dual-mode calendar queries and stage filtering (< 10 ms).
* `idx_orders_client_id` — index on `client_id` for rendering purchase history in client profiles.
* `idx_orders_dessert_id` — index on `dessert_id` for verifying associated orders when attempting dessert deletion.
* `idx_orders_client_unpaid` — composite index on `(client_id, is_fully_paid, status)` for instantaneous calculation of customer accounts receivable debt (F-042).

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)
* `client_id` → `clients.id` (`ON DELETE RESTRICT`)
* `dessert_id` → `desserts.id` (`ON DELETE SET NULL`)

**Incoming references:**
* `order_items.order_id` → `orders.id` (`ON DELETE CASCADE`)

---

## 6. Notes and Architectural Decisions
* **Hybrid Order Items Architecture (`orders` + `order_items`) and Single Source of Truth:**
  1. *Quick Single Order (1 cake):* Fields `orders.dessert_id` and `cake_weight_kg` are populated directly. Child rows in `order_items` are not created. The confectioner creates the order in 1 click.
  2. *Complex, Multi-Item, or Piece Orders:* When adding 2+ items, cupcakes, toppers, or candles, **all line items without exception are created in the `order_items` table**, and `orders.dessert_id` is strictly reset to `NULL`. This eliminates duplication of line items and enforces a single source of truth.
  3. In both scenarios, the parent `orders` table records the consolidated financial totals (`agreed_price_rub`, `cost_price_snapshot_rub`, `calculated_margin_rub`).
* **Financial Precision (2 Decimal Places Rounding):**
  All finalized monetary values (`agreed_price_rub`, `cost_price_snapshot_rub`, `deposit_required_rub`, etc.) are strictly rounded in TypeScript models to 2 decimal places:
  $$\text{Amount} = \frac{\text{Math.round}(x \times 100)}{100}$$
  And wrapped in `ROUND(SUM(...), 2)` in SQL aggregations, eliminating IEEE 754 floating-point inaccuracies (e.g. `3499.9999999999995 ₽`).
* **Immutability of Historical Pricing:** The fields `agreed_price_rub` and `cost_price_snapshot_rub` are committed once when transition to `confirmed` occurs. If butter prices increase by 30% a month later, the recorded margin of the closed order remains unaffected.
* **8 Pastry Workflow Stages:**
  1. `inquiry` — предварительный запрос клиента / новая заявка;
  2. `confirmed` — задаток 50% получен по СБП, дата забронирована;
  3. `baking` — выпечка бисквитов и заготовок (за 2 дня до сдачи, D-2);
  4. `stabilization` — сборка и стабилизация начинки в кольце в холодильнике (за 1 день, D-1);
  5. `decorating` — финишное покрытие кремом, надпись и декор (в день сдачи, D-Day);
  6. `ready` — торт упакован в коробку, фото отправлено клиенту;
  7. `delivered` — вручен клиенту, остаток оплаты 50% получен, расчет закрыт;
  8. `cancelled` — заказ отменен с указанием причины.
