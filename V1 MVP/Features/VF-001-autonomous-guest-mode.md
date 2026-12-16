# VF-001: Autonomous Guest Start (Zero-Auth & Local SQLite Init)

> **Status:** Approved for V1 MVP  
> **Date:** September 2026  
> **Section:** Features / Core Runtime  
> **Implementation Screen:** [daily-operations-dashboard-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)  
> **Traceability from AI Docs:** F-001 (Zero-Friction Onboarding), [Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Stack.md)  

---

## 1. Concept & Value Proposition (VKP and IFR)

* **Market Problem:** According to [market-signals-validation.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Marketing/Market%20search/market-signals-validation.md), up to 68% of home-based pastry chefs abandon specialized apps (BakeMaster, CakeCalc) during mandatory registration: waiting for SMS OTPs, email confirmation, or setting passwords. In a busy kitchen with flour on hands, this barrier is insurmountable.
* **Ideal Final Result (IFR):** The application downloads, launches in $<800$ ms, and is immediately ready to calculate costs. The user is pre-authorized locally as «Шеф-кондитер». No remote servers required, zero personal data transfer (100% compliant with Russian 152-FZ out of the box).

---

## 2. User Story

> **As a** home baker who downloaded the app during preparation or right before order handover,  
> **I want to** immediately price a cake without creating an account, logins, or SMS verification,  
> **So that** I can calculate order costs in under 60 seconds without smudging my screen with cream while trying to recall a password.

---

## 3. Architecture & Implementation

### 3.1. Cold Boot Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User as Pastry Chef
    participant App as Expo Root App
    participant Storage as SQLite (bakecost.db)
    participant Drizzle as Drizzle Migrations
    participant Seed as VF-002 Seed Engine
    participant UI as Screen 1: Dashboard

    User->>App: Tap app icon
    App->>Storage: openDatabaseSync('bakecost.db')
    App->>Storage: PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
    App->>Drizzle: PRAGMA user_version check
    alt First Launch (user_version == 0)
        Drizzle->>Storage: Apply DDL migrations
        Storage-->>Drizzle: OK (Tables created)
        App->>Seed: Seed baseline ingredient inventory
        Seed->>Storage: INSERT 30 items (Autumn 2026 prices, is_custom = 0)
        App->>Storage: PRAGMA user_version = 1
    end
    App->>UI: Mount Dashboard screen (< 800 ms)
    UI-->>User: Display 0 orders, seeded pantry ready
```

### 3.2. Local Profile Settings Table Specification

```sql
CREATE TABLE IF NOT EXISTS bakery_settings (
    id TEXT PRIMARY KEY DEFAULT 'local_master',
    master_name TEXT NOT NULL DEFAULT 'Шеф-кондитер',
    phone TEXT DEFAULT '',
    bank_name TEXT DEFAULT 'Сбербанк',
    sbp_phone TEXT DEFAULT '',
    default_margin_pct REAL NOT NULL DEFAULT 45.0,
    hourly_rate_rub REAL NOT NULL DEFAULT 600.0,
    npd_tax_enabled INTEGER NOT NULL DEFAULT 1, -- 1 = NPD tax payer (4%), 0 = disabled
    currency_symbol TEXT NOT NULL DEFAULT '₽',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
```

### 3.3. React Native Initialization (Expo SDK 52)

```typescript
// src/core/database/init.ts
import * as SQLite from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import migrations from '@/drizzle/migrations';
import { seedPantryAutumn2026 } from './seed-pantry';

export const expoDb = SQLite.openDatabaseSync('bakecost.db', {
  enableChangeListener: true,
});

export const db = drizzle(expoDb);

export async function bootstrapAppStorage(): Promise<void> {
  // Initialize high-performance SQLite PRAGMA parameters
  await expoDb.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA synchronous = NORMAL;
  `);

  const versionResult = await expoDb.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  const currentVersion = versionResult?.user_version ?? 0;

  if (currentVersion === 0) {
    // 1. Apply table migrations
    await migrate(db, migrations);

    // 2. Initialize local guest master profile in bakery_settings
    await expoDb.runAsync(`
      INSERT OR IGNORE INTO bakery_settings (id, master_name)
      VALUES ('local_master', 'Шеф-кондитер');
    `);

    // 3. Trigger baseline price seeding (VF-002, is_custom = 0)
    await seedPantryAutumn2026(db);

    // 4. Update schema version
    await expoDb.runAsync('PRAGMA user_version = 1;');
  }
}
```

---

## 4. Kitchen Ergonomics & UI Behavior

* **No Registration Screens or Splash Delays:** Zero splash ads or compulsory onboarding slides. Navigation lands immediately on [daily-operations-dashboard-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md).
* **Unrestricted Costing Access:** Recipe authoring, cost calculation, and quote exports are available immediately upon launch.
* **Data Loss Mitigation:** Local SQLite storage persists through app termination and OS reboots.
* **Closed Beta Access Protection (Chef Key, Device Binding, Pulse & Remote Revoke):**
  * Для предотвращения неконтролируемого распространения тестовой сборки («в массы») реализован шлюз персональных ключей шефа (15 индивидуальных ключей `CHEF-2026-01` .. `CHEF-2026-15` и мастер-ключ `BAKE-CHEF-PRO`).
  * **Привязка к устройству (`deviceId`):** при первой активации генерируется и сохраняется локальный UUID установки (без доступа к IMEI и ПДн).
  * **Анонимный пульс и удалённый отзыв (`revoked`):** если в конфигурации сборки задан `EXPO_PUBLIC_BETA_ACCESS_URL`, приложение фоново и неблокирующе (таймаут 4000 мс, только при наличии сети, без задержки холодного старта $<800$ мс) отправляет обезличенный отчёт `{ key, deviceId, appVersion, stats: { dessertsCount, ordersCount, lastActiveAt } }`. При ответе `revoked` или `device_mismatch` статус `isRevoked` сохраняется в локальной SQLite, блокируя дальнейший вход даже в авиарежиме. На экране блокировки `revoked` отсутствуют контакты организатора и кнопки переговоров — рецепты пользователя при этом остаются в целости в памяти устройства.
  * Срок действия тестовой копии: **строго 35 дней**.
  * За **5 дней** до окончания срока активируется ненавязчивый информационный баннер: *«Тестовый период закрытого бета-теста завершен. Спасибо за участие!»*.
  * По истечении 35 дней активируется блокирующий экран с благодарностью за тестирование.

---

## 5. Acceptance Criteria

1. **AC-1 (Cold Start):** Time from tapping the app icon to interactive UI readiness of the first screen is $\le 800$ ms on budget hardware (Android 11+, 3GB RAM).
2. **AC-2 (100% Offline):** Cold boot in "Airplane mode" without internet or cellular connectivity completes without network errors or modal popups.
3. **AC-3 (Default Profile Initialization):** Database contains a default record in `bakery_settings` (hourly rate 400-450 ₽/h, NPD tax 4%, margin 50%).
4. **AC-4 (Seeding Idempotency):** Subsequent app launches do not overwrite custom user edits in the pantry catalog.
5. **AC-5 (Beta Protection & Remote Revoke):** First launch prompts for Chef Key; valid key activates 35-day offline access bound to local `deviceId`; invalid key prevents unauthorized usage; optional background pulse (`EXPO_PUBLIC_BETA_ACCESS_URL`) reports strictly anonymous counts without blocking offline boot; remote `revoked` or `device_mismatch` persists local `isRevoked` lock screen without negotiation contacts; 5 days before expiration displays warning banner; at 35 days blocks app with expiration screen.

---

## 6. Related Entities

* **Initialization Screen:** [daily-operations-dashboard-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)
* **Dependency:** [VF-002-seed-pantry-database.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md)
* **Architecture Stack:** [Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Stack.md)
