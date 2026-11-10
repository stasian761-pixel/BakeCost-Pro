# Table `bakery_settings` (Bakery Economic & Operating Parameters)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **RDBMS:** Expo SQLite + Drizzle ORM (100% schema compatibility with PostgreSQL)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-002: Bakery Setup Wizard](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)  
> * [F-011: SBP Deposit Flow and Payment Gateway](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow.md)  
> * [F-012: Production Cost Presets and Labor Rate](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-012-production-cost-presets.md)  
> * [F-057: Quote Watermark Control & Brand Protection](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-057-quote-watermark-branding-guard.md)  

---

## 1. Table Purpose
Table `bakery_settings` stores global operational constants for the pastry chef: base hourly labor valuation, kitchen overhead percentage (oven electricity, water, planetary mixer amortization), self-employed tax rate (NPD 4%/6%), SBP banking details for generating deposit payment QR codes, and custom branding assets for client estimates.

---

## 2. Table Schema (DDL)

| Column | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Settings owner (FK `users.id`) |
| `bakery_name` | `TEXT` | `text()` | NO | `'Моя Кондитерская'` | Bakery brand name or studio handle |
| `labor_hourly_rate_rub` | `REAL` | `real()` | NO | `400.00` | Hourly manual labor rate (₽/hour) |
| `kitchen_overhead_percent` | `REAL` | `real()` | NO | `5.00` | Kitchen overhead (utilities, water, amortization, %) |
| `default_tax_rate_percent` | `REAL` | `real()` | NO | `4.00` | Self-employed NPD tax rate (4% B2C, 6% B2B) |
| `default_margin_percent` | `REAL` | `real()` | NO | `50.00` | Target profit margin on desserts (%) |
| `currency` | `TEXT` | `text()` | NO | `'RUB'` | Calculation currency (`RUB`, `KZT`, `BYN`) |
| `sbp_phone` | `TEXT` | `text()` | YES | `NULL` | SBP registered phone number (`+79XXXXXXXXX`) |
| `sbp_bank_name` | `TEXT` | `text()` | YES | `NULL` | Recipient bank name (Т-Банк, Сбер) |
| `sbp_recipient_name` | `TEXT` | `text()` | YES | `NULL` | Recipient name for customer payment verification |
| `bank_account` | `TEXT` | `text()` | YES | `NULL` | 20-digit bank settlement account (GOST R 56042-2014) |
| `bank_bic` | `TEXT` | `text()` | YES | `NULL` | 9-digit bank BIC code (GOST QR standard) |
| `default_packaging_preset_id` | `TEXT` | `text()` | YES | `NULL` | Reference to default packaging bundle |
| `default_packaging_cost_rub` | `REAL` | `real()` | NO | `280.00` | Base packaging cost (280 ₽, V1 MVP compatibility) |
| `max_daily_orders` | `INTEGER` | `integer()` | NO | `4` | Max refrigerator shelf capacity per day (cakes, F-080) |
| `max_daily_weight_kg` | `REAL` | `real()` | NO | `12.0` | Max aggregate baking production weight per day (kg, F-080) |
| `track_labor_hours_enabled` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Daily shift labor hours tracking toggle (F-080) |
| `max_daily_labor_hours` | `REAL` | `real()` | NO | `8.0` | Maximum manual shift hours limit (F-080) |
| `enable_keep_awake` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `1` | Screen wake lock enabled during kitchen work |
| `watermark_enabled` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `1` | BakeCost watermark displayed in Free tier |
| `personal_branding_text` | `TEXT` | `text()` | YES | `NULL` | Baker personal signature on quote card (PRO tier) |
| `personal_logo_uri` | `TEXT` | `text()` | YES | `NULL` | Local URI of baker's branding logo (PRO tier) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Record creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last modification timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';
import { packagingPresets } from './12-packaging-presets';

export const bakerySettings = sqliteTable(
  'bakery_settings',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    bakeryName: text('bakery_name').notNull().default('Моя Кондитерская'),
    laborHourlyRateRub: real('labor_hourly_rate_rub').notNull().default(400.0),
    kitchenOverheadPercent: real('kitchen_overhead_percent').notNull().default(5.0),
    defaultTaxRatePercent: real('default_tax_rate_percent').notNull().default(4.0),
    defaultMarginPercent: real('default_margin_percent').notNull().default(50.0),
    currency: text('currency').notNull().default('RUB'),
    sbpPhone: text('sbp_phone'),
    sbpBankName: text('sbp_bank_name'),
    sbpRecipientName: text('sbp_recipient_name'),
    bankAccount: text('bank_account'),
    bankBic: text('bank_bic'),
    defaultPackagingPresetId: text('default_packaging_preset_id').references(
      () => packagingPresets.id,
      { onDelete: 'set null' }
    ),
    defaultPackagingCostRub: real('default_packaging_cost_rub').notNull().default(280.0),
    maxDailyOrders: integer('max_daily_orders').notNull().default(4),
    maxDailyWeightKg: real('max_daily_weight_kg').notNull().default(12.0),
    trackLaborHoursEnabled: integer('track_labor_hours_enabled', { mode: 'boolean' })
      .notNull()
      .default(false),
    maxDailyLaborHours: real('max_daily_labor_hours').notNull().default(8.0),
    enableKeepAwake: integer('enable_keep_awake', { mode: 'boolean' }).notNull().default(true),
    watermarkEnabled: integer('watermark_enabled', { mode: 'boolean' }).notNull().default(true),
    personalBrandingText: text('personal_branding_text'),
    personalLogoUri: text('personal_logo_uri'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    userIdIdx: uniqueIndex('idx_bakery_settings_user_id').on(table.userId),
  })
);
```

---

## 4. Indexes
* `idx_bakery_settings_user_id` — unique index on `user_id` enforcing 1:1 relationship with user.

---

## 5. Foreign Key Relations
* `user_id` → `users.id` (`ON DELETE CASCADE`)
* `default_packaging_preset_id` → `packaging_presets.id` (`ON DELETE SET NULL`)

---

## 6. Architectural Notes & Design Decisions
* **Strict 1:1 Relation:** Exactly one settings record exists per pastry chef. Initialized during onboarding with Autumn 2026 industry benchmarks (400 ₽/h labor, 5% overhead, 4% NPD tax).
* **SBP & GOST QR Payload (F-011, VF-010):** Columns `bank_account`, `bank_bic`, `sbp_recipient_name`, `sbp_phone`, and `sbp_bank_name` drive `react-native-qrcode-svg` to compile valid GOST R 56042-2014 (`ST00012`) payload strings and deeplinks for fee-free customer deposits.
* **Production Capacity & Kitchen Limits (F-080):** Columns `max_daily_orders`, `max_daily_weight_kg`, `track_labor_hours_enabled`, and `max_daily_labor_hours` capture workshop boundaries powering the traffic-light workload indicators in the Orders Calendar (Screen 4.1).
