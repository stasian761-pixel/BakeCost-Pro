# Table `usage_events` (Quotas and Billing Event Log)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-027: Free Pantry Item Quota and PRO Paywall Trigger](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-027-pantry-quota-pro-paywall-trigger.md)  
> * [F-090: Subscription Tier Matrix Configurator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-090-subscription-tier-matrix-configurator.md)  
> * [F-092: PRO Subscription In-App Checkout Processing](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-092-subscription-inapp-checkout-processing.md)  

---

## 1. Table Purpose
The `usage_events` table implements the architectural principle: **«For billing and limits, create a dedicated events table (usage_events), not counters»**. Rather than maintaining mutable integer counters in the user table, each key user milestone (ingredient creation, dessert save, receipt scan, sharing watermark-free quote, PRO subscription payment in RuStore) is logged as an immutable, append-only event record.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Event owner (FK `users.id`) |
| `event_type` | `TEXT` | `text()` | NO | - | Event type identifier (see list below) |
| `resource_id` | `TEXT` | `text()` | YES | `NULL` | Created resource identifier (cake id, ingredient id) |
| `metadata_json` | `TEXT` | `text()` | YES | `'{}'` | Additional event context in JSON format |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Event capture timestamp (ISO-8601 UTC) |

### Event Types Catalog (`event_type`):
* `pantry_item_created` — raw ingredient added to «Кладовая» (checks 20-item free tier limit);
* `pantry_item_archived` — ingredient archived;
* `dessert_created` — new dessert saved in catalog showcase (checks 5-item free tier limit);
* `dessert_archived` — dessert archived;
* `ocr_scan_performed` — On-Device OCR receipt scan executed;
* `quote_shared` — customer Max PNG graphic card generated and shared;
* `pro_subscription_activated` — BakeCost PRO payment receipt validated in RuStore / App Store;
* `pro_subscription_cancelled` — subscription auto-renewal cancelled;
* `backup_uploaded` — encrypted SQLite snapshot successfully uploaded to S3 / Cloudflare R2.

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';

export const usageEvents = sqliteTable(
  'usage_events',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(),
    resourceId: text('resource_id'),
    metadataJson: text('metadata_json').default('{}'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    userTypeDateIdx: index('idx_usage_events_user_type_date').on(table.userId, table.eventType, table.createdAt),
    resourceIdx: index('idx_usage_events_resource').on(table.resourceId),
  })
);
```

---

## 4. Indexes
* `idx_usage_events_user_type_date` — composite index on `(user_id, event_type, created_at DESC)` for calculating quota consumption across billing intervals.
* `idx_usage_events_resource` — index on `resource_id` for end-to-end lifecycle auditing of entities.

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)

---

## 6. Notes and Architectural Decisions
* **Free Tier Quota Verification (F-027, Free Starter):**
  Free tier constraints (up to 20 pantry items in «Кладовая», up to 5 catalog desserts) are validated against **active unarchived records**:
  - `SELECT COUNT(*) FROM ingredients WHERE user_id = ? AND is_archived = 0 AND deleted_at IS NULL;` (threshold: $\le 20$)
  - `SELECT COUNT(*) FROM desserts WHERE user_id = ? AND is_archived = 0 AND deleted_at IS NULL;` (threshold: $\le 5$)
  Archiving or soft-deleting an inactive dessert or ingredient immediately releases a showcase slot for a new creation.
* **Immutable Append-Only Audit Log:** The `usage_events` table serves as an append-only audit trail. It prevents concurrency race conditions during limit verifications and acts as the definitive source of truth for support engineers during subscription restorations or device migration.
