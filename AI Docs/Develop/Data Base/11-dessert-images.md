# Table `dessert_images` (Dessert Media Gallery)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-014: Dessert Media Gallery and Cover Management](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-014-dessert-media-gallery.md)  
> * [F-054: Local ViewShot PNG Graphic Quote Rendering and Max Sharing](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-054-quote-viewshot-png-max-share.md)  

---

## 1. Table Purpose
The `dessert_images` table stores references to optimized local photographs of the pastry product (1 to 5 images: overall decoration appearance, filling layers cut-away cross section, packaging). It allows one-tap designation of the primary cover photo (`is_cover = 1`), displayed in the catalog showcase and embedded into customer Max quotes.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Photo owner (FK `users.id`) |
| `dessert_id` | `TEXT` | `text().references(() => desserts.id)` | NO | - | Associated dessert (FK `desserts.id`) |
| `file_uri` | `TEXT` | `text()` | NO | - | Relative local URI to compressed JPEG in sandbox storage |
| `file_size_bytes` | `INTEGER` | `integer()` | YES | `NULL` | File size (bytes, ceiling limit $\le 350$ KB) |
| `width` | `INTEGER` | `integer()` | YES | `1200` | Image width after post-processing (pixels) |
| `height` | `INTEGER` | `integer()` | YES | `1200` | Image height after post-processing (pixels) |
| `is_cover` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Primary cover flag |
| `sort_order` | `INTEGER` | `integer()` | NO | `0` | Order position in horizontal gallery carousel |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Photo upload timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Metadata update timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, integer, index, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';
import { desserts } from './09-desserts';

export const dessertImages = sqliteTable(
  'dessert_images',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    dessertId: text('dessert_id')
      .notNull()
      .references(() => desserts.id, { onDelete: 'cascade' }),
    fileUri: text('file_uri').notNull(),
    fileSizeBytes: integer('file_size_bytes'),
    width: integer('width').default(1200),
    height: integer('height').default(1200),
    isCover: integer('is_cover', { mode: 'boolean' }).notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    checkMaxFileSize: check(
      'check_dessert_image_file_size',
      sql`${table.fileSizeBytes} IS NULL OR ${table.fileSizeBytes} <= 358400`
    ),
    dessertSortIdx: index('idx_dessert_images_dessert').on(table.dessertId, table.sortOrder),
    dessertCoverIdx: index('idx_dessert_images_is_cover').on(table.dessertId, table.isCover),
    userIdIdx: index('idx_dessert_images_user_id').on(table.userId),
  })
);
```

---

## 4. Indexes
* `idx_dessert_images_dessert` — composite index on `(dessert_id, sort_order)` for ordered carousel querying.
* `idx_dessert_images_is_cover` — composite index on `(dessert_id, is_cover)` for instantaneous retrieval of the main cover image during catalog rendering.
* `idx_dessert_images_user_id` — index on `user_id` to prevent Full Table Scans when removing a user account.

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)
* `dessert_id` → `desserts.id` (`ON DELETE CASCADE`)

---

## 6. Notes and Architectural Decisions
* **Automated Image Compression:** Prior to DB insertion, the `expo-image-manipulator` module compresses photos to JPEG at quality 0.8 with a max bounding dimension of 1200 px. The check constraint `CHECK (file_size_bytes <= 358400)` ($\le 350$ KB) is enforced. This ensures that 50 desserts with 3 photos each consume less than 45 MB of device storage.
* **Relative File URIs:** The `file_uri` column stores relative file paths (e.g. `dessert_images/uuid.jpg`), not absolute filesystem sandbox paths. On iOS, the sandbox UUID changes upon app updates or reinstallation, so path resolution is performed dynamically at runtime: `FileSystem.documentDirectory + file_uri`.
* **Cascading Cleanup:** Deleting a dessert triggers cascading deletion of `dessert_images` records, followed by a background worker purging physical image files from `FileSystem.documentDirectory + 'dessert_images/'`.
