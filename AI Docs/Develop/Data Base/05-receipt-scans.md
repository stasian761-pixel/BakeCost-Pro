# Table `receipt_scans` (Receipt Scanning Queue and OCR Results)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-008: AI On-Device Receipt OCR Scanner and Batch Price Entry](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md)  
> * [F-034: Basket Inflation Analytics](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-034-basket-inflation-analytics.md)  
> * [F-035: Batch Receipt Cascade Repricing Transaction](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-035-batch-receipt-cascade-repricing.md)  
> * [F-037: Asynchronous Background Receipt Queue and Quick Snap](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-037-async-receipt-queue.md)  

---

## 1. Table Purpose
The `receipt_scans` table manages the asynchronous processing queue of captured retail receipt photographs. It tracks the receipt processing lifecycle (`pending` ➔ `processing` ➔ `done` / `failed`), stores the raw text extracted by the on-device neural network, the structured JSON representation of parsed line items, total receipt amount, and basket inflation indicators.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Receipt owner (FK `users.id`) |
| `image_uri` | `TEXT` | `text()` | NO | - | Local URI to compressed receipt photo in sandbox storage |
| `status` | `TEXT` | `text()` | NO | `'pending'` | Queue status: `pending`, `processing`, `done`, `failed` |
| `error_message` | `TEXT` | `text()` | YES | `NULL` | Error details on recognition failure (blurred image) |
| `raw_text` | `TEXT` | `text()` | YES | `NULL` | Full raw text extracted by ML Kit / Vision Framework |
| `recognized_items_json` | `TEXT` | `text()` | YES | `'[]'` | JSON array of parsed items: `[{ raw_title, price, qty }]` |
| `total_receipt_amount_rub` | `REAL` | `real()` | YES | `NULL` | Total fiscal receipt amount (₽) |
| `basket_inflation_delta_rub`| `REAL` | `real()` | YES | `0.0` | Basket cost difference compared to historical purchases (₽) |
| `basket_inflation_pct` | `REAL` | `real()` | YES | `0.0` | Receipt inflationary shift percentage ($\pm\%$) |
| `model_version` | `TEXT` | `text()` | NO | `'mlkit-text-v1'` | On-Device OCR model version (AI audit requirement) |
| `processing_ms` | `INTEGER` | `integer()` | YES | `NULL` | Optical character recognition latency (milliseconds) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Capture timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Completion or manual edit timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';

export const receiptScans = sqliteTable(
  'receipt_scans',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    imageUri: text('image_uri').notNull(),
    status: text('status', { enum: ['pending', 'processing', 'done', 'failed'] })
      .notNull()
      .default('pending'),
    errorMessage: text('error_message'),
    rawText: text('raw_text'),
    recognizedItemsJson: text('recognized_items_json').default('[]'),
    totalReceiptAmountRub: real('total_receipt_amount_rub'),
    basketInflationDeltaRub: real('basket_inflation_delta_rub').default(0.0),
    basketInflationPct: real('basket_inflation_pct').default(0.0),
    modelVersion: text('model_version').notNull().default('mlkit-text-v1'),
    processingMs: integer('processing_ms'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    userStatusIdx: index('idx_receipt_scans_user_status').on(table.userId, table.status),
    createdAtIdx: index('idx_receipt_scans_created_at').on(table.userId, table.createdAt),
  })
);
```

---

## 4. Indexes
* `idx_receipt_scans_user_status` — composite index on `(user_id, status)` for filtering pending or in-progress receipts in the Main Dashboard widget.
* `idx_receipt_scans_created_at` — composite index on `(user_id, created_at DESC)` for rendering the recent purchase feed.

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)

**Incoming references:**
* `ingredient_price_history.receipt_scan_id` → `receipt_scans.id` (`ON DELETE SET NULL`)

---

## 6. Notes and Architectural Decisions
* **Asynchronous Queue State Machine:** Supports standardized statuses `pending` / `processing` / `done` / `failed`. A confectioner standing in a hypermarket parking lot can capture 3 receipts in 6 seconds; the application enqueues them with `pending` status and processes them sequentially in a background worker without blocking the UI.
* **On-Device Security:** Recognition is performed via `expo-text-extractor` directly on the mobile hardware. Receipt images are never uploaded to third-party cloud servers, safeguarding the confectioner's commercial trade secrets.
