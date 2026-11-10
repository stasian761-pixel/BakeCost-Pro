# Screen 7.2. Cloud S3 Backup & Restore

> **Status:** Approved (Specification & UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens (Section 7: Settings, Backup & Monetization)  
> **Expo Router Route:** `app/backup/index.tsx` (Stack Screen)  
> **Purpose:** Database backup creation, automation, and disaster recovery manager for the pastry business. Provides absolute protection against loss of intellectual property and business records (dessert costing formulas, pantry purchase prices, client CRM data with allergies and birthdays) during smartphone failure, loss, or OS migration (Android ➔ iOS). Built upon a Local-First SQLite architecture utilizing gzip compression, AES-256 end-to-end encryption, and serverless synchronization to secure S3-compatible cloud storage (Cloudflare R2 / AWS S3).

---

## 1. Business Context & Problem Statement

* **Catastrophic Cost of Data Loss:** Home bakers invest hundreds of hours tuning recipe formulations, tracking shrinkage and waste coefficients, recording supplier receipt prices, and compiling client anniversary dates. Phone damage or theft without a backup results in the total collapse of digital operations and lost customer history.
* **Local-First Reliability Without Dedicated Servers:** Traditional relational database backends (PostgreSQL/Supabase) demand continuous internet connectivity — often unavailable in basement commercial kitchens — and introduce recurring hosting expenses. BakeCost Pro executes entirely on a local SQLite engine; Screen 7.2 creates lightweight encrypted database snapshots (`bakecost.db.gz` compressed to $300$–$600$ KB) without continuous CPU drain.
* **Frictionless Cross-Ecosystem Migration (Android ⇄ iOS):** Bakers can operate on an affordable Android tablet in the kitchen and seamlessly restore live records onto a personal iPhone via cloud backup, bypassing walled-garden restrictions between Google Drive and Apple iCloud.
* **Primary BakeCost PRO Conversion Driver:** Automated nightly cloud backup schedules and access to a rolling history of 5 cloud snapshots provide a compelling incentive for bakers to subscribe to BakeCost PRO. Meanwhile, manual local file backup to device storage or messaging apps remains permanently free.

---

### 2. Kitchen UI Ergonomics & Restore Safety

* **Protection Against Accidental Rollback & Child Misclicks:**
  - **Two-Factor Rollback Guard (Hold-to-Confirm / Biometric Authentication):** The rollback action button requires holding down for 3 continuous seconds with progressive radial feedback or authenticating via biometrics (FaceID / Fingerprint) / system PIN. This eliminates accidental resets by children or stray touch events from flour-dusted hands in the kitchen.
  - **Automated Safety Pre-Restore Snapshot (`emergency-pre-restore.db.gz`):** Before replacing the active SQLite database with an older cloud or local version, the system atomically captures an emergency snapshot of the current state.
  - **Instant 1-Tap Undo Rollback Banner:** If a rollback is triggered mistakenly, a high-visibility sticky banner appears at the top: *«Database rolled back to Sep 21. Pre-restore data preserved. Mistake? [ ↩️ Undo Rollback & Revert ]»*. Furthermore, the emergency snapshot remains accessible in the history ledger for 7 days.
* **Separation of Protection Paradigms (Open Local Export vs Encrypted Cloud Vault):**
  - **Manual Local File Export (`.db.gz`):** Generated in open, unencrypted format (standard Gzip SQLite without KeyStore locks). Bakers can transfer this file to a PC, open it in *DB Browser for SQLite*, inspect recipes, or forward it to an accountant — granting 100% data ownership.
  - **Cloud S3/R2 Backup:** Strictly encrypted with symmetric AES-256-GCM.
* **Resilient Key Recovery for Device Migration (Email / SMS OTP):**
  - Zero reliance on complex 12-word recovery phrases that home bakers inevitably misplace. The encryption key is protected inside a serverless enclave (Cloudflare Worker Key Vault) and securely retrieved on a new phone (Android ⇄ iOS) by verifying a 6-digit OTP code sent via Email or SMS.
* **Unambiguous Data Health Status:**
  - Green banner `✅ Data Fully Protected` (backup created $<24$ hours ago);
  - Amber banner `⚠️ Backup Stale` (last backup $>3$ days old);
  - Red banner `🚨 No Backup Found` (no cloud or local backup on record).
* **High-Contrast Action Targets $\ge 48 \times 48$ dp:** Large «Back Up Database Now» trigger with animated multi-stage progress feedback (*«Optimizing SQLite... Compressing gzip... Encrypting AES-256... Uploading to S3... Verified»*).

---

## 3. ASCII-схема интерфейса (Wireframe)

```
┌──────────────────────────────────────────────────┐
│ [ ✕ Назад ]      Резервное копирование      [ ℹ️ ]│
├──────────────────────────────────────────────────┤
│ ↩️ СЛУЧАЙНЫЙ ОТКАТ? (ПЛАВАЮЩИЙ БАННЕР БЕЗОПАСНОСТИ)│
│ ┌──────────────────────────────────────────────┐ │
│ │ ⚠️ База была откачена к копии от 21 сен.     │ │
│ │ Снимок до отката (сегодня, 14:32) сохранен.  │ │
│ │ [ ↩️ Отменить откат и вернуть все назад ]    │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ 🛡 СТАТУС БЕЗОПАСНОСТИ ДАННЫХ                    │
│ ┌──────────────────────────────────────────────┐ │
│ │  ✅ ДАННЫЕ В БЕЗОПАСНОСТИ                    │ │
│ │  Последний бэкап: Сегодня, 14:30 (480 КБ)    │ │
│ │  Локальная база: 4.8 МБ (18 рецептов, CRM)   │ │
│ │  Хранилище: BakeCost Cloud (S3/R2, AES-256)  │ │
│ └──────────────────────────────────────────────┘ │
│ [ ☁️ Создать резервную копию сейчас ]            │
├──────────────────────────────────────────────────┤
│ ⚙️ АВТОМАТИЧЕСКИЙ ОБЛАЧНЫЙ БЭКАП   ⭐ PRO        │
│ Регулярное сохранение в облако:       [ ВКЛ  (●)]│
│ Частота создания копий:                          │
│ [● Раз в сутки (ночью) ]  [ Раз в неделю ]       │
│ Условия передачи данных:                         │
│ [✓] Только при подключении к сети Wi-Fi          │
│ [✓] Только при подключении к зарядному устройству│
├──────────────────────────────────────────────────┤
│ 🕒 ИСТОРИЯ ТОЧЕК ВОССТАНОВЛЕНИЯ (SNAPSHOTS)      │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🛡 СТРАХОВОЧНЫЙ СНИМОК ПЕРЕД ОТКАТОМ         │ │
│ │ Сегодня, 14:32 (4.8 МБ) • 18 десертов, 12 зак│ │
│ │              [ ↩️ Восстановить снимок в 1 клик]│ │
│ ├──────────────────────────────────────────────┤ │
│ │ ☁️ 22 сен 2026, 14:30  (480 КБ)  [Актуальная]│ │
│ │ 18 десертов, 45 продуктов, 12 заказов        │ │
│ ├──────────────────────────────────────────────┤ │
│ │ ☁️ 21 сен 2026, 23:00  (475 КБ)              │ │
│ │ 18 десертов, 44 продукта, 11 заказов         │ │
│ │               [ 📥 Откатить (Удерживайте 3с)]│ │
│ ├──────────────────────────────────────────────┤ │
│ │ ☁️ 18 сен 2026, 19:15  (450 КБ)              │ │
│ │ 17 десертов, 43 продукта, 10 заказов         │ │
│ │               [ 📥 Откатить (Удерживайте 3с)]│ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ 📁 РУЧНОЙ ЭКСПОРТ И ИМПОРТ ФАЙЛОВ (ОФЛАЙН/FREE)  │
│ [ 📤 Экспортировать открытый файл bakecost.db.gz]│
│ [ 📥 Восстановить из локального файла .db ]      │
│ ℹ️ Файл открывается на ПК в DB Browser for SQLite│
├──────────────────────────────────────────────────┤
│ 🔒 ШИФРОВАНИЕ И ВОССТАНОВЛЕНИЕ ДОСТУПА           │
│ Все бэкапы в облаке зашифрованы AES-256-GCM.     │
│ Резервный канал: maria@pastry.ru / +7 (999) ...  │
│ При смене телефона ключ восстанавливается через  │
│ проверочный код по Email или СМС без потерь.    │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component & Section Specifications

### 4.1. Navigation Header
* **`[ ✕ Назад ]`:** Returns to [Screen 7.1 (Bakery Settings & Profile Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md).
* **Header Title:** *«Cloud S3 Backup»*.
* **`[ ℹ️ ]`:** Opens an informational modal explaining cross-device migration, open SQLite export, and encryption practices.

### 4.2. Section 1: Security Health & Instant Cloud Backup
* **Data Health Card:**
  - Shield icon indicating dynamic status (`✅ Data Protected`, `⚠️ Backup Stale`, `🚨 No Backup`);
  - Timestamp of most recent cloud sync (*«Today, 14:30»*);
  - Compressed archive size (*480 KB*);
  - Real-time local SQLite file footprint (*4.8 MB*) and entity count (18 dessert recipes, 45 raw ingredients, 12 orders, 8 clients);
  - Cloud storage target (*BakeCost Cloudflare R2, AES-256 encrypted*).
* **Primary Button `[ ☁️ Создать резервную копию сейчас ]`:**
  - Triggers the complete backup pipeline:
    1. Executes SQLite `VACUUM INTO` to produce a clean, consistent snapshot without locking UI threads;
    2. Compresses file via Gzip (8:1–10:1 ratio);
    3. Encrypts payload with client-side AES-256-GCM;
    4. Uploads to S3/R2 bucket via a time-limited Pre-Signed URL;
    5. Computes and registers SHA-256 checksum in cloud metadata.
  - Accompanied by haptic confirmation and an animated checkmark upon completion.

### 4.3. Section 2: Automated Cloud Backup Schedule (PRO Feature)
* **Toggle `Scheduled Cloud Sync`:**
  - Unlocked when `isProUser === true`;
  - When on the Free tier, displays a gold lock badge ⭐; clicking opens [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-73-bakecost-pro-subscription-paywall).
* **Frequency Selection:**
  - `[● Daily (Nightly) ]` (triggered during 02:00–05:00 window via OS Background Fetch during charging);
  - `[ Weekly ]` (Sunday night execution).
* **Power & Data Constraints:**
  - `[✓] Back up over Wi-Fi only`;
  - `[✓] Only when connected to charger`.

### 4.4. Section 3: Recovery Snapshots History & Rollback Safety
Maintains a rolling historical stack of the last 5 cloud backups (FIFO rotation):
* **Protection Against Accidental / Child Clicks:**
  - The `[ 📥 Откатить ]` action requires a continuous 3-second press with radial animation or biometric authentication (FaceID/Fingerprint). Accidental single taps cannot overwrite data!
* **Rollback & Restore Workflow:**
  1. Baker holds `[ 📥 Откатить ]` for 3 seconds;
  2. A confirmation modal warns: *«Current database will be replaced with backup from Sep 21, 2026. A safety copy of today's database will be saved first»*;
  3. System **automatically generates local emergency snapshot** `emergency-pre-restore.db.gz`;
  4. Upon confirmation, the target archive is swapped into place, and stores refresh reactively.
* **Undo Rollback Mechanism:**
  - Immediately following rollback, a sticky banner appears: *«Database rolled back to Sep 21. Pre-restore data preserved. Mistake? [ ↩️ Undo Rollback & Revert ]»*.
  - Tapping undo instantaneously swaps back to `emergency-pre-restore.db.gz` offline.
  - Snapshot row persists in the history list for 7 days.

### 4.5. Section 4: Manual File Export & Import (Offline / Free)
Unrestricted access for all bakers:
* **`[ 📤 Экспорт открытого архива bakecost.db.gz ]`:** Generates an unencrypted local archive and activates the native OS Share Sheet (AirDrop, Save to Files, Telegram/WhatsApp, Email).
  * *Open Data Ownership:* Archive opens seamlessly on PC in *DB Browser for SQLite* for free reporting, desktop review, or accountant handoff.
* **`[ 📥 Restore from Local .db File ]`:** Launches system file browser (DocumentPicker) to select and validate a local SQLite backup file with SQLite magic header verification.

### 4.6. Section 5: End-to-End Encryption & Key Recovery Vault (Email / SMS)
* **Serverless Key Recovery Vault (Cloudflare Worker Key Vault):**
  - Cloud S3 payloads are encrypted with AES-256-GCM;
  - To prevent catastrophic password loss when switching devices (Android ⇄ iOS), the master key is wrapped and preserved in a serverless vault bound to the baker's verified Email or phone number;
  - When setting up a new phone, entering a 6-digit OTP code sent via Email or SMS restores the key into the new device Keychain/KeyStore in seconds. Zero lost keys!

---

## 5. TypeScript Data Model (`CloudBackupState`)

```typescript
export interface BackupSnapshotItem {
  snapshotId: string;                 // Snapshot UUID
  cloudFileKey: string;               // "backups/{user_id}/2026-09-22-143000.db.gz.enc"
  createdAt: string;                  // ISO 8601
  fileSizeBytes: number;              // 491520 (480 KB)
  sha256Checksum: string;             // "a8f3...5e12"
  isLatest: boolean;                  // true
  metadata: {
    appVersion: string;               // "1.2.0"
    recipesCount: number;             // 18
    ingredientsCount: number;         // 45
    ordersCount: number;              // 12
    clientsCount: number;             // 8
  };
}

export interface EmergencyPreRestoreSnapshot {
  snapshotPath: string;               // "Backups/emergency-pre-restore.db.gz"
  capturedAt: string;                 // ISO 8601
  localDbSizeBytes: number;           // 5033164 (4.8 MB)
  recipesCount: number;               // 18
  ordersCount: number;                // 12
  isAvailableForUndo: boolean;        // true for 7 days post-rollback
}

export interface CloudBackupConfig {
  autoBackupEnabled: boolean;         // true (PRO tier)
  scheduleFrequency: 'daily' | 'weekly';
  wifiOnly: boolean;                  // true
  requireCharging: boolean;           // true
  maxStoredSnapshots: number;         // 5
}

export interface CloudBackupState {
  status: 'synced' | 'pending' | 'uploading' | 'restoring' | 'error';
  lastBackupTimestamp?: string;       // ISO 8601
  lastErrorDetails?: string;          // null or error message
  localDbSizeBytes: number;           // 5033164 (4.8 MB)
  
  // Schedule settings
  config: CloudBackupConfig;
  
  // Snapshot history
  snapshotsHistory: BackupSnapshotItem[];
  
  // Undo rollback guard
  emergencySnapshot?: EmergencyPreRestoreSnapshot;
  isUndoBannerVisible: boolean;       // true immediately following rollback
  
  // Key recovery channel (Server-Assisted Key Vault)
  recoveryEmail?: string;             // "maria@pastry.ru"
  recoveryPhone?: string;             // "+7 (999) 123-45-67"
  
  // Subscription tier
  isProUser: boolean;                 // true
}
```

---

## 6. Inter-Screen Routing Map (Expo Router)

```mermaid
flowchart TD
    BACKUP["[7.2] S3 Cloud Backup Hub<br/>(app/backup/index.tsx)"]
    
    %% Inbound Transitions
    SETTINGS["[7.1] Bakery Settings & Profile<br/>('Configure S3 Cloud Backup')"] --> BACKUP
    DASHBOARD_ALERT["[1.1] Daily Dashboard<br/>(Предупреждение: «Резервная копия не создавалась более 7 дней»)"] -.-> BACKUP
    
    %% Outbound Transitions
    BACKUP -->|[✕ Назад]| SETTINGS
    BACKUP -->|Toggle Auto-Backup on Free| PAYWALL["[7.3] PRO Paywall<br/>(app/(modals)/paywall.tsx)"]
    BACKUP -->|Manual File Export| OS_SHARE["Native Share Sheet<br/>(Open .db.gz to Files, AirDrop, Telegram)"]
    BACKUP -->|Manual File Import| OS_FILE_PICKER["Native DocumentPicker<br/>(Local .db File)"]
    BACKUP -->|Execute Restore / Rollback| RESTART_APP["Hot SQLite Reload<br/>(Navigate to Dashboard 1.1)"]
    BACKUP -->|Undo Rollback Trigger| REVERT_APP["Instant Revert from emergency-pre-restore<br/>(Restores Pre-Rollback Database)"]
```

---

## 7. Acceptance Criteria

* **AC-1 (Non-Blocking Snapshot Generation):** Pressing `[ ☁️ Создать резервную копию сейчас ]` executes SQLite `VACUUM INTO` in a background worker without freezing the UI, providing visible status steps (compressing ➔ encrypting ➔ uploading ➔ SHA-256 verification).
* **AC-2 (PRO Automated Backup Gate):** The `Scheduled Cloud Sync` toggle is operational solely when `isProUser === true`. Free-tier bakers tapping the control are redirected to [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-73-bakecost-pro-subscription-paywall).
* **AC-3 (Safety Pre-Restore Snapshot):** Initiating an archive restore or local file import automatically creates a temporary recovery snapshot (`emergency-pre-restore.db.gz`), preventing irreversible data loss from user error.
* **AC-4 (Unrestricted Open Manual File Backup):** Local export produces an open, unencrypted gzip SQLite file, readable on desktop computers via *DB Browser for SQLite*. Available permanently without subscription or network.
* **AC-5 (Rolling Snapshot Management):** The cloud storage manager enforces a 5-snapshot FIFO rotation policy, storing and rendering metadata (counts of recipes, ingredients, and orders) for each point in time.
* **AC-6 (Kitchen UI Ergonomics):** All touchable elements, action buttons, and snapshot history rows meet or exceed touch target boundaries of $48 \times 48$ dp.
* **AC-7 (Hold-to-Confirm / Child Misclick Guard):** The `[ 📥 Откатить ]` action cannot be triggered by a single tap; it requires holding for 3 seconds with radial animation or biometric authentication.
* **AC-8 (1-Tap Undo Rollback Banner):** Following any rollback, a sticky banner with `[ ↩️ Undo Rollback ]` enables instantaneous offline restoration from `emergency-pre-restore.db.gz`. The snapshot remains available for 7 days.
* **AC-9 (Email / SMS OTP Key Recovery):** When moving to a new phone (Android ⇄ iOS), the cloud encryption key is restored by submitting a 6-digit OTP code received via Email or SMS, eliminating password loss risks.

---

## Features

- [`[F-083] Local SQLite Storage Metrics & Database Health Inspector`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-083-sqlite-storage-metrics-integrity-inspector.md) — Audits local database size, record counts, and monitors S3 cloud backup freshness.
- [`[F-085] Instant Encrypted S3 Cloud Database Backup Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md) — Non-blocking SQLite VACUUM INTO snapshot, Gzip compression, AES-256 encryption, and direct S3/R2 upload in 1 tap.
- [`[F-086] Automated Scheduled Cloud Backup & Pro Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-086-scheduled-cloud-backup-pro-guard.md) — Silent background overnight database replication constrained to Wi-Fi and charging, gated behind BakeCost PRO.
- [`[F-087] Cloud Snapshots History Rollback & Safety Pre-Restore Snapshot`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md) — Rolling 5-snapshot FIFO history ledger, hold-to-confirm child guard, and 1-tap undo rollback with pre-restore emergency snapshot.
- [`[F-088] Offline Local DB Export & DocumentPicker Restore Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-088-offline-local-db-export-document-picker-restore.md) — 100% free and offline open physical database export for desktop review (DB Browser for SQLite) and file restoration via DocumentPicker.
- [`[F-089] Zero-Knowledge End-to-End Encryption & Hardware Key Security`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-089-zero-knowledge-encryption-hardware-key-security.md) — Client-side AES-256-GCM protection with KeyStore isolation and resilient key recovery via Email / SMS OTP (Serverless Key Vault).


