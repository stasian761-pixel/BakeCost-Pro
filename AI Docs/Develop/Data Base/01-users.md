# Table `users` (Pastry Chef User Accounts)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **RDBMS:** Expo SQLite + Drizzle ORM (100% schema compatibility with PostgreSQL)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-001: Multi-Auth and Guest Mode](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode.md)  
> * [F-090: Subscription Tier Matrix Configurator](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-090-subscription-tier-matrix-configurator.md)  
> * [F-096: Cross-Device Subscription Restore](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-096-cross-device-subscription-restore.md)  

---

## 1. Table Purpose
Table `users` stores the local pastry chef profile on-device, multi-authentication parameters (Zero-Auth guest start, SMS OTP, VK ID, Yandex ID, Apple/Google ID), and active BakeCost PRO subscription status. It serves as the root tenant isolation key (`user_id`) for all application domain data during cloud synchronization and disaster recovery backups.

---

## 2. Table Schema (DDL)

| Column | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `auth_provider` | `TEXT` | `text()` | NO | `'guest'` | Identity provider: `guest`, `sms`, `vk`, `yandex`, `apple`, `google` |
| `auth_provider_id` | `TEXT` | `text()` | YES | `NULL` | External user identifier from auth provider |
| `phone` | `TEXT` | `text()` | YES | `NULL` | Phone number in E.164 international format (`+79XXXXXXXXX`) |
| `email` | `TEXT` | `text()` | YES | `NULL` | User email address |
| `display_name` | `TEXT` | `text()` | NO | `'Кондитер'` | User display name or brand handle |
| `avatar_uri` | `TEXT` | `text()` | YES | `NULL` | Local device URI or remote URL for avatar image |
| `subscription_tier` | `TEXT` | `text()` | NO | `'free'` | Plan tier: `free` (starter) or `pro` (paid) |
| `subscription_expires_at` | `TEXT` | `text()` | YES | `NULL` | Expiration date of PRO subscription (ISO-8601 UTC) |
| `is_guest` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `1` | Flag indicating autonomous guest mode without registration |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Record creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last modification timestamp (ISO-8601 UTC) |
| `deleted_at` | `TEXT` | `text()` | YES | `NULL` | Soft delete timestamp |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const users = sqliteTable(
  'users',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    authProvider: text('auth_provider', { enum: ['guest', 'sms', 'vk', 'yandex', 'apple', 'google'] })
      .notNull()
      .default('guest'),
    authProviderId: text('auth_provider_id'),
    phone: text('phone'),
    email: text('email'),
    displayName: text('display_name').notNull().default('Кондитер'),
    avatarUri: text('avatar_uri'),
    subscriptionTier: text('subscription_tier', { enum: ['free', 'pro'] }).notNull().default('free'),
    subscriptionExpiresAt: text('subscription_expires_at'),
    isGuest: integer('is_guest', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    phoneIdx: index('idx_users_phone').on(table.phone),
    providerIdx: index('idx_users_provider').on(table.authProvider, table.authProviderId),
  })
);
```

---

## 4. Indexes
* `idx_users_phone` — index on `phone` for rapid lookups and contact verification.
* `idx_users_provider` — composite index on `(auth_provider, auth_provider_id)` for OAuth reconciliation.

---

## 5. Foreign Key Relations
* `users` is the root entity in the local database and holds no outgoing foreign keys.
* All other application tables reference `users.id` with `ON DELETE CASCADE`.

---

## 6. Architectural Notes & Design Decisions
* **Zero-Auth Initialization:** On initial app launch, a single local `users` record is seeded with `is_guest = 1` and `subscription_tier = 'free'`. Cold launch executes in $<800$ ms with zero network calls.
* **Seamless Account Linking:** When the user subsequently links an identity via VK ID or SMS, the guest record updates in-place (`is_guest = 0`, filling `phone` and `auth_provider_id`), preserving all previously created recipes, inventories, and orders without complex migrations.
