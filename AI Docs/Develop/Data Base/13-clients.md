# Table `clients` (Confectionery CRM and Customer Directory)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-043: In-Order Quick Client Picker and Personal Allergen Guard](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md)  
> * [F-063: SQLite FTS5 Intelligent Full-Text Search and CRM Filters](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-063-clients-smart-search-filter-sorting.md)  
> * [F-065: Client LTV Calculation, Loyalty Tiering, and Allergen Monitor](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-065-client-ltv-loyalty-tier-allergen-guard.md)  
> * [F-066: One-Tap Omnichannel Client Comms and Max Integration](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-066-one-tap-client-comms-max-integration.md)  
> * [F-068: Medical Allergen Safety Passport](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-068-medical-allergen-safety-passport.md)  
> * [F-069: Gastronomic Taste Preferences and Taboos Dossier](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-069-gastronomic-taste-preferences-dossier.md)  
> * [F-072: Client Contact Entry Form and CIS Phone Mask](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-072-client-contact-form-unsaved-guard.md)  
> * [F-074: Default Delivery Address Profile and Courier Notes](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-074-default-delivery-address-courier-notes.md)  

---

## 1. Table Purpose
The `clients` table serves as the foundation of the confectionery CRM. It stores customer contact details (adaptive E.164 international format for Russia and CIS, Max and Telegram usernames), loyalty segments (`new`, `regular`, `vip`, `corporate`), personal discounts, family medical allergen passport, taste preferences/taboos, structured default delivery address, and aggregated LTV financial metrics (cumulative revenue and completed order count).

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Customer directory owner (FK `users.id`) |
| `full_name` | `TEXT` | `text()` | NO | - | Full name or client nickname («Елена Смирнова») |
| `phone` | `TEXT` | `text()` | YES | `NULL` | Phone in E.164 format (`+7913XXXXXXX`, Nullable for social network leads) |
| `max_messenger_id` | `TEXT` | `text()` | YES | `NULL` | Max messenger profile identifier |
| `telegram_username` | `TEXT` | `text()` | YES | `NULL` | Telegram handle (`@elena_baker`) |
| `loyalty_tier` | `TEXT` | `text()` | NO | `'new'` | Tier segment: `new`, `regular`, `vip`, `corporate` |
| `personal_discount_pct`| `REAL` | `real()` | NO | `0.0` | Client personal discount rate (%, CHECK 0..100) |
| `allergens_dossier_json`| `TEXT` | `text()` | YES | `'[]'` | Allergen safety dossier: `["орехи", "мед", "клубника"]` |
| `taste_preferences_text`| `TEXT` | `text()` | YES | `NULL` | Preferred fillings («обожает соленую карамель») |
| `taste_dislikes_text` | `TEXT` | `text()` | YES | `NULL` | Gastronomic taboos («меньше сахара, без мастики») |
| `default_delivery_address_json` | `TEXT` | `text()` | YES | `NULL` | Address JSON: `{ street, house, apt, floor, courier_notes }` |
| `total_orders_count` | `INTEGER` | `integer()` | NO | `0` | Count of completed orders (CHECK >= 0) |
| `total_spent_ltv_rub` | `REAL` | `real()` | NO | `0.0` | Customer Lifetime Value LTV (gross revenue, ₽, CHECK >= 0) |
| `outstanding_debt_rub` | `REAL` | `real()` | NO | `0.0` | Unsettled accounts receivable debt (₽, CHECK >= 0, F-042) |
| `notes` | `TEXT` | `text()` | YES | `NULL` | Pastry chef private notes |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Client registration timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Client data update timestamp (ISO-8601 UTC) |
| `deleted_at` | `TEXT` | `text()` | YES | `NULL` | Soft deletion timestamp |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, uniqueIndex, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';

export const clients = sqliteTable(
  'clients',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fullName: text('full_name').notNull(),
    phone: text('phone'),
    maxMessengerId: text('max_messenger_id'),
    telegramUsername: text('telegram_username'),
    loyaltyTier: text('loyalty_tier', { enum: ['new', 'regular', 'vip', 'corporate'] })
      .notNull()
      .default('new'),
    personalDiscountPct: real('personal_discount_pct').notNull().default(0.0),
    allergensDossierJson: text('allergens_dossier_json').default('[]'),
    tastePreferencesText: text('taste_preferences_text'),
    tasteDislikesText: text('taste_dislikes_text'),
    defaultDeliveryAddressJson: text('default_delivery_address_json'),
    totalOrdersCount: integer('total_orders_count').notNull().default(0),
    totalSpentLtvRub: real('total_spent_ltv_rub').notNull().default(0.0),
    outstandingDebtRub: real('outstanding_debt_rub').notNull().default(0.0),
    notes: text('notes'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    userPhoneIdx: uniqueIndex('idx_clients_user_phone')
      .on(table.userId, table.phone)
      .where(sql`phone IS NOT NULL AND deleted_at IS NULL`),
    userLoyaltyIdx: index('idx_clients_user_loyalty').on(table.userId, table.loyaltyTier),
    userNameIdx: index('idx_clients_user_name').on(table.userId, table.fullName),
    checkDiscount: check(
      'check_clients_discount',
      sql`${table.personalDiscountPct} >= 0.0 AND ${table.personalDiscountPct} <= 100.0`
    ),
    checkTotalOrders: check('check_clients_total_orders', sql`${table.totalOrdersCount} >= 0`),
    checkTotalSpent: check('check_clients_total_spent', sql`${table.totalSpentLtvRub} >= 0`),
    checkDebt: check('check_clients_debt', sql`${table.outstandingDebtRub} >= 0`),
  })
);
```

---

## 4. Indexes and FTS5
* `idx_clients_user_phone` — composite partial unique index on `(user_id, phone)` with condition `WHERE phone IS NOT NULL AND deleted_at IS NULL`. Prevents collision upon recreating a contact previously soft-deleted, and accommodates phone-less clients (e.g. leads originating purely from Telegram or Max).
* `idx_clients_user_loyalty` — composite index on `(user_id, loyalty_tier)` for CRM segment filtering (e.g. VIP clients).
* `idx_clients_user_name` — composite index on `(user_id, full_name)` for alphabetical sorting.

### SQLite FTS5 Full-Text Search and Synchronization Triggers:
To achieve client search latency under $<15$ ms, a virtual table and 3 data synchronization triggers are established.

> **Drizzle ORM Architecture Note:** SQLite FTS5 virtual tables (`CREATE VIRTUAL TABLE`) and triggers are not supported by Drizzle ORM SQLite core declarative syntax and are deployed via raw SQL migration files (`raw SQL migration` executed via `db.execAsync(...)` in Expo SQLite).

```sql
-- 1. FTS5 Virtual Table
CREATE VIRTUAL TABLE clients_fts USING fts5(
  client_id UNINDEXED,
  user_id UNINDEXED,
  full_name,
  phone,
  allergens_text,
  taste_preferences_text,
  notes,
  tokenize = 'unicode61'
);

-- 2. Client Insertion Trigger (only active records indexed)
CREATE TRIGGER clients_fts_ai AFTER INSERT ON clients BEGIN
  INSERT INTO clients_fts(client_id, user_id, full_name, phone, allergens_text, taste_preferences_text, notes)
  SELECT new.id, new.user_id, new.full_name, new.phone, coalesce(new.allergens_dossier_json, ''), new.taste_preferences_text, new.notes
  WHERE new.deleted_at IS NULL;
END;

-- 3. Physical Deletion Trigger
CREATE TRIGGER clients_fts_ad AFTER DELETE ON clients BEGIN
  DELETE FROM clients_fts WHERE client_id = old.id;
END;

-- 4. Client Update Trigger (automatically excluding soft-deleted records)
CREATE TRIGGER clients_fts_au AFTER UPDATE ON clients BEGIN
  DELETE FROM clients_fts WHERE client_id = old.id;
  INSERT INTO clients_fts(client_id, user_id, full_name, phone, allergens_text, taste_preferences_text, notes)
  SELECT new.id, new.user_id, new.full_name, new.phone, coalesce(new.allergens_dossier_json, ''), new.taste_preferences_text, new.notes
  WHERE new.deleted_at IS NULL;
END;
```

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)

**Incoming references:**
* `client_milestones.client_id` → `clients.id` (`ON DELETE CASCADE`)
* `orders.client_id` → `clients.id` (`ON DELETE RESTRICT`)

---

## 6. Notes and Architectural Decisions
* **Phone Input UX (Static `+` Prefix):** In the mobile contact form, the `+` character is anchored as a static prefix (Prefix Adornment). The confectioner directly dials country codes: `7` (Russia, Kazakhstan), `8` (auto-converted to `+7`), `375` (Belarus), or `998` (Uzbekistan). This eliminates double-plus typographical errors.
* **Why FTS5 Search Sanitization is Implemented in TypeScript (Application Layer):**
  1. *FTS5 Crash Prevention:* In SQLite FTS5 syntax, the `+` character is reserved as a phrase concatenator. A query like `MATCH '+7913...'` triggers a fatal `fts5: syntax error near "+"` exception.
  2. *Cross-Regional Search (7 / 8 / Country Code):* Users may enter phone numbers starting with "8" (`8913...`), "7" (`7913...`), or omit country prefixes entirely (`913...`). The TypeScript sanitizer function cleans special characters and constructs a safe query before passing it to SQL:
  ```typescript
  export function buildClientFtsQuery(rawInput: string): string {
    const trimmed = rawInput.trim();
    if (!trimmed) return '';
    const digitsOnly = trimmed.replace(/\D/g, '');
    if (digitsOnly.length >= 3 && /^[0-9+() -]+$/.test(trimmed)) {
      if (digitsOnly.startsWith('8') && digitsOnly.length > 1) {
        const rest = digitsOnly.slice(1);
        return `(phone : "7${rest}*" OR phone : "8${rest}*" OR phone : "${digitsOnly}*")`;
      }
      if (digitsOnly.startsWith('7') && digitsOnly.length > 1) {
        const rest = digitsOnly.slice(1);
        return `(phone : "7${rest}*" OR phone : "8${rest}*" OR phone : "${digitsOnly}*")`;
      }
      return `phone : "${digitsOnly}*"`;
    }
    const safeText = trimmed.replace(/["*+^:()]/g, ' ').trim();
    return `"${safeText}"*`;
  }
  ```
  This ensures instantaneous search (< 15 ms) without query parsing errors and with complete support for Russian and CIS numbering conventions.
* **Allergen Guard in Orders:** If a client's `allergens_dossier_json` contains «арахис», and the confectioner selects «Сникерс», the system immediately triggers a high-visibility red banner: *«Внимание: У клиента аллергия на арахис! Проверьте состав рецепта»*.
* **Automated FTS5 Synchronization:** SQLite triggers guarantee the FTS5 index remains fully synchronous, eliminating any need for manual CRM re-indexing. Upon soft deletion (`deleted_at IS NOT NULL`), trigger `clients_fts_au` removes the record from search results.
* **Integrity Protection via `ON DELETE RESTRICT`:** Any client associated with at least one historical order in the database cannot be physically purged. Only soft deletion / archiving (`deleted_at`) is permitted, safeguarding complete order history and receivable records.
