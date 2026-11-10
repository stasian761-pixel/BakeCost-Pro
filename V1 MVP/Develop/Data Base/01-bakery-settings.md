# Table `bakery_settings` (Economic Settings and Payment Details V1 MVP)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026 (Unified naming: bakery_settings)  
> **DBMS:** Expo SQLite + Drizzle ORM  
> **Section:** Develop / Data Base (V1 MVP)  
> **Linked Features:**  
> * [VF-01: Autonomous Guest Start (Zero-Auth)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md)  
> * [VF-05: Standard Packaging Kit Preset (280 ₽)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md)  
> * [VF-06: Baker Net Profit Simulator («В карман»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md)  
> * [VF-10: Dynamic SBP QR Code Deposit Generator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)  
> * [VF-12: Kitchen Guard: Display Wake-Lock](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)  

---

## 1. Table Purpose
The `bakery_settings` table stores device-level bakery configuration parameters. In V1 MVP, it acts as a local singleton holding the baker's hourly labor rate (400 ₽/h), kitchen overhead percentage (5%), self-employed NPD tax (4%), fixed packaging kit cost (280 ₽), phone number and bank for SBP deposit transfers, and the Kitchen Guard screen wake-lock flag (`enable_keep_awake`).

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `'default'` | Primary key (fixed singleton `'default'` or UUID) |
| `user_id` | `TEXT` | `text()` | NO | `'local_user'` | User profile identifier (for seamless cloud migration) |
| `bakery_name` | `TEXT` | `text()` | NO | `'Моя Кондитерская'` | Bakery brand name |
| `labor_hourly_rate_rub` | `REAL` | `real()` | NO | `400.00` | Hourly labor rate (₽/hour, 2 decimal places) |
| `kitchen_overhead_percent` | `REAL` | `real()` | NO | `5.00` | Kitchen utility and depreciation rate (%, unified) |
| `default_tax_rate_percent` | `REAL` | `real()` | NO | `4.00` | NPD tax rate (4% B2C, 6% B2B, unified) |
| `default_margin_percent` | `REAL` | `real()` | NO | `50.00` | Default margin slider position (%) |
| `default_packaging_cost_rub`| `REAL` | `real()` | NO | `280.00` | Fixed packaging cost (cake board + box + ribbon + bag) |
| `sbp_phone` | `TEXT` | `text()` | YES | `NULL` | Baker phone number for SBP deposit transfers |
| `sbp_bank_name` | `TEXT` | `text()` | YES | `NULL` | Recipient bank name (Т-Банк, Сбер, ВТБ) |
| `sbp_recipient_name` | `TEXT` | `text()` | YES | `NULL` | Recipient full name (for GOST R 56042-2014) |
| `bank_account` | `TEXT` | `text()` | YES | `NULL` | Recipient bank account number (20 digits, GOST QR) |
| `bank_bic` | `TEXT` | `text()` | YES | `NULL` | Recipient bank BIC (9 digits, GOST QR) |
| `currency` | `TEXT` | `text()` | NO | `'RUB'` | Operating currency (₽) |
| `enable_keep_awake` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `1` | Kitchen Always-On display wake lock (unified) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Initial settings creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last settings update timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const bakerySettings = sqliteTable('bakery_settings', {
  id: text('id').primaryKey().default('default'),
  userId: text('user_id').notNull().default('local_user'),
  bakeryName: text('bakery_name').notNull().default('Моя Кондитерская'),
  laborHourlyRateRub: real('labor_hourly_rate_rub').notNull().default(400.0),
  kitchenOverheadPercent: real('kitchen_overhead_percent').notNull().default(5.0),
  defaultTaxRatePercent: real('default_tax_rate_percent').notNull().default(4.0),
  defaultMarginPercent: real('default_margin_percent').notNull().default(50.0),
  defaultPackagingCostRub: real('default_packaging_cost_rub').notNull().default(280.0),
  sbpPhone: text('sbp_phone'),
  sbpBankName: text('sbp_bank_name'),
  sbpRecipientName: text('sbp_recipient_name'),
  bankAccount: text('bank_account'),
  bankBic: text('bank_bic'),
  currency: text('currency').notNull().default('RUB'),
  enableKeepAwake: integer('enable_keep_awake', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});
```

---

## 4. Indexes
Not required in V1 MVP, as the table strictly contains a single singleton row for the active user.

---

## 5. Relationships (Foreign Keys)
No outgoing foreign keys in V1 MVP. Upon transitioning to the full target architecture, `user_id` references `users.id` (`ON DELETE CASCADE`).

---

## 6. Engineering Decisions & Rationale
* **100% Alignment with Target Architecture:** Employing `bakery_settings` and unified column names (`kitchen_overhead_percent`, `default_tax_rate_percent`, `enable_keep_awake`) avoids table renames and query refactoring when scaling to the full application version.
* **Default Singleton Creation:** On initial cold boot, an `INSERT OR IGNORE` command populates a record with `id = 'default'` and Russian market benchmark constants for Autumn 2026. The baker can immediately price a cake without mandatory initial setup.
* **Offline SBP / GOST QR Requisites (VF-010):** Fields `bank_account` (20 digits), `bank_bic` (9 digits), and `sbp_recipient_name` enable offline string generation according to GOST R 56042-2014 (`ST00012`) to collect 50% deposits without external banking API calls.
