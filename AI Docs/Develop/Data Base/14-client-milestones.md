# Table `client_milestones` (Client Family Calendar Milestones)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-064: Upcoming Milestones Retention Radar and Repeat Sales](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md)  
> * [F-070: Family Calendar Dossier and 1-Tap Tailored Max Promo Pitch](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-070-milestones-tailored-max-promo-pitch.md)  
> * [F-077: Dynamic Family Date Builder and Age Calculation Engine](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-077-family-milestones-dynamic-builder-age-engine.md)  

---

## 1. Table Purpose
The `client_milestones` table implements the core of client retention (Retention Radar). It stores annually recurring family celebrations of clients (children's and spouses' birthdays, wedding anniversaries). This enables the pastry app to display morning notifications 14–21 days ahead of events and generate personalized offers for the Max messenger with automatic birthday age calculations.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Database owner (FK `users.id`) |
| `client_id` | `TEXT` | `text().references(() => clients.id)` | NO | - | Customer (FK `clients.id`) |
| `title` | `TEXT` | `text()` | NO | - | Event title («День рождения дочки Софии») |
| `event_day` | `INTEGER` | `integer()` | NO | - | Day of month (1..31) |
| `event_month` | `INTEGER` | `integer()` | NO | - | Event month (1..12) |
| `event_year` | `INTEGER` | `integer()` | YES | `NULL` | Birth year (for automated age calculation) |
| `kinship_relation` | `TEXT` | `text()` | NO | `'child'` | Relationship: `self`, `child`, `spouse`, `parent`, `friend`, `other` |
| `reminder_days_before` | `INTEGER` | `integer()` | NO | `14` | Days prior to trigger radar alert (7, 14, 21, 30) |
| `notes` | `TEXT` | `text()` | YES | `NULL` | Gift preferences («любит единорогов и клубнику») |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Event creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Event edit timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';
import { clients } from './13-clients';

export const clientMilestones = sqliteTable(
  'client_milestones',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    clientId: text('client_id')
      .notNull()
      .references(() => clients.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    eventDay: integer('event_day').notNull(),
    eventMonth: integer('event_month').notNull(),
    eventYear: integer('event_year'),
    kinshipRelation: text('kinship_relation', {
      enum: ['self', 'child', 'spouse', 'parent', 'friend', 'other'],
    })
      .notNull()
      .default('child'),
    reminderDaysBefore: integer('reminder_days_before').notNull().default(14),
    notes: text('notes'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    monthDayIdx: index('idx_milestones_month_day').on(table.userId, table.eventMonth, table.eventDay),
    clientIdIdx: index('idx_milestones_client_id').on(table.clientId),
  })
);
```

---

## 4. Indexes
* `idx_milestones_month_day` — composite index on `(user_id, event_month, event_day)` for high-speed local querying of current and upcoming month celebrants on the Main Dashboard.
* `idx_milestones_client_id` — index on `client_id` for displaying milestones list within client cards.

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)
* `client_id` → `clients.id` (`ON DELETE CASCADE`)

---

## 6. Notes and Architectural Decisions
* **Annual Cyclical Logic:** Storing `event_day` and `event_month` as separate integers (rather than a fixed ISO date string `2026-05-14`) allows SQLite to query upcoming events in a 14-day rolling window through straightforward logic without requiring yearly milestone recreation.
* **Cascading Deletion:** When a client is deleted, all associated family milestones are purged automatically (`ON DELETE CASCADE`).
