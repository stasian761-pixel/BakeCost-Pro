# Table `receipt_aliases` (POS Nomenclature Synonym Cache)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-008: AI On-Device Receipt OCR Scanner and Batch Price Entry](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md)  
> * [F-036: Fuzzy Receipt Nomenclature Matching and Manual Binding](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-036-fuzzy-receipt-matching-binding.md)  

---

## 1. Table Purpose
The `receipt_aliases` table acts as a local dictionary of synonyms and training cache for the fuzzy matching algorithm (`fuse.js`). Cash registers of different retail chains print shortened descriptions (e.g. *«МАСЛ СЛИВ 82.5% БРЕСТ-ЛИТ 180Г»* or *«СЫР КРЕМЕТТЕ ТВОРОЖ 800Г»*). Upon manual confirmation of the matching ingredient in «Кладовая», the association is recorded in `receipt_aliases`, allowing subsequent receipt scans to achieve 100% recognition confidence automatically.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Synonym owner (FK `users.id`) |
| `raw_title` | `TEXT` | `text()` | NO | - | Normalized receipt item string (Upper Case) |
| `ingredient_id` | `TEXT` | `text().references(() => ingredients.id)` | NO | - | Bound ingredient in «Кладовая» (FK `ingredients.id`) |
| `confidence_score` | `REAL` | `real()` | NO | `1.0` | Matching confidence weight (from 0.0 to 1.0) |
| `usage_count` | `INTEGER` | `integer()` | NO | `1` | Counter of successful synonym reuse events |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Initial binding timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last confectioner confirmation timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';
import { ingredients } from './03-ingredients';

export const receiptAliases = sqliteTable(
  'receipt_aliases',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    rawTitle: text('raw_title').notNull(),
    ingredientId: text('ingredient_id')
      .notNull()
      .references(() => ingredients.id, { onDelete: 'cascade' }),
    confidenceScore: real('confidence_score').notNull().default(1.0),
    usageCount: integer('usage_count').notNull().default(1),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    rawTitleIdx: uniqueIndex('idx_receipt_aliases_raw_title').on(table.userId, table.rawTitle),
    ingredientIdx: index('idx_receipt_aliases_ingredient').on(table.ingredientId),
  })
);
```

---

## 4. Indexes
* `idx_receipt_aliases_raw_title` — composite unique index on `(user_id, raw_title)` to prevent duplicates across multiple scans and ensure $\le 1$ ms exact match lookups prior to invoking `fuse.js`.
* `idx_receipt_aliases_ingredient` — index on `ingredient_id` for cascading cleanup of synonyms when an ingredient is removed.

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)
* `ingredient_id` → `ingredients.id` (`ON DELETE CASCADE`)

---

## 6. Notes and Architectural Decisions
* **Two-Stage Matching Architecture:**
  1. *Stage 1 (Exact Index):* Exact match search in `receipt_aliases`. If found, `usage_count` is incremented and the item is matched instantly.
  2. *Stage 2 (Fuzzy Search):* If no exact match is found, `fuse.js` fuzzy matching is executed across item tokens and categories. If confidence is $\ge 85\%$, the candidate is suggested with a badge *«Предложено 85%»*, and tapping «Подтвердить» persists a new mapping in `receipt_aliases`.
