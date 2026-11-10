# Table `usage_events` (Event Audit of Quotas & Subscription Tiers V1 MVP)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM  
> **Section:** Develop / Data Base (V1 MVP)  
> **Linked Features:**  
> * [VF-01: Autonomous Guest Start (Zero-Auth)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md)  
> * [VF-02: Pre-seeded Market Price Database (Autumn 2026)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md)  
> * [VF-03: 1-Click Cascading Cost Recalculation](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)  

---

## 1. Table Purpose
The `usage_events` table implements stateless quota management in V1 MVP. It logs creation events for raw ingredients and finished desserts to enforce Free Starter plan boundaries (up to 20 pantry items, up to 5 catalog desserts) and records BakeCost PRO unlock milestones.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text()` | NO | `'local_user'` | User profile identifier (for seamless cloud migration) |
| `event_type` | `TEXT` | `text()` | NO | - | Event type: `pantry_item_created`, `sub_recipe_created`, `dessert_created`, `order_created`, `quote_shared`, `pro_subscription_activated` (alias: `pro_unlocked`) |
| `resource_id` | `TEXT` | `text()` | YES | `NULL` | Identifier of created entity (dessert_id, ingredient_id) |
| `metadata_json` | `TEXT` | `text()` | YES | `'{}'` | Additional JSON event payload (quota parameters) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Event logging timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const usageEvents = sqliteTable(
  'usage_events',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().default('local_user'),
    eventType: text('event_type').notNull(),
    resourceId: text('resource_id'),
    metadataJson: text('metadata_json').default('{}'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    userTypeDateIdx: index('idx_v1_usage_events_type_date').on(
      table.userId,
      table.eventType,
      table.createdAt
    ),
    resourceIdx: index('idx_v1_usage_events_resource').on(table.resourceId),
  })
);
```

---

## 4. Indexes
* `idx_v1_usage_events_type_date` — composite on `(user_id, event_type, created_at DESC)` for fast historical audit queries.
* `idx_v1_usage_events_resource` — on `resource_id` for end-to-end lifecycle tracking of an entity.

---

## 5. Relationships (Foreign Keys)
No outgoing foreign keys.

---

## 6. Engineering Decisions & Rationale
* **Free Tier Quota Enforcement (Free Starter):**
  Free tier limits (up to 20 pantry ingredients, up to 5 showcase desserts) are evaluated against active, non-archived database records:
  - `SELECT COUNT(*) FROM ingredients WHERE is_archived = 0 AND deleted_at IS NULL;` (threshold: $\le 20$)
  - `SELECT COUNT(*) FROM desserts WHERE is_archived = 0 AND deleted_at IS NULL;` (threshold: $\le 5$)
  Archiving or deleting an obsolete recipe frees up a slot in the catalog for a new dessert.
* **Immutable Append-Only Audit Log:** The `usage_events` table operates as an immutable event stream. Every creation event is recorded permanently, preventing counter desynchronization during device reboots or app crashes, while enabling accurate user engagement analytics.
