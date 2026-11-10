# [F-086] «Автоматический ночной облачный бэкап с контролем Wi-Fi / питания и защитой PRO» (Automated Scheduled Cloud Backup & Pro Guard)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.2 (S3 Cloud Backup & Restore Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)  
> **Target Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md), [Screen 7.1 (Bakery Settings & Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 1.1 (Daily Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Automates silent background replication of the bakery SQLite database into encrypted cloud storage on a custom schedule (daily at night or weekly), strictly enforcing network and power conditions (Wi-Fi and charging only), serving as a core value proposition of the BakeCost PRO subscription.

---

## Flow

**Trigger 1 (Configuration):** User toggles the `Scheduled Cloud Sync` switch or modifies schedule rules on [Screen 7.2].  
**Trigger 2 (Execution):** OS background execution daemon fires during the device maintenance window (02:00–05:00).

**Happy Path 1 (Enabling and configuring PRO schedule):**
1. **User:** taps `Scheduled Cloud Sync` switch.
2. **System:** checks subscription entitlements: `isProUser === true`.
3. **System:** toggles switch to `[ ВКЛ (●) ]` accompanied by a light haptic sensation `Haptics.selectionAsync()`.
4. **User:** selects cadence (`[ ● Раз в сутки (ночью) ]` or `[ Раз в неделю ]`) and checks constraints:
   * `[✓] Only over Wi-Fi network`;
   * `[✓] Only when connected to charger`.
5. **System:** persists settings into `CloudBackupConfig` table and schedules task registration with OS background worker (`expo-background-fetch` / `expo-task-manager`).

**Happy Path 2 (Background execution cycle):**
1. **System (OS Background Task):** wakes up during the overnight maintenance cycle.
2. **System:** validates preconditions:
   * Device is actively plugged into power (`Battery.getBatteryStateAsync() === BatteryState.CHARGING`);
   * Connected network interface is unmetered Wi-Fi (`Network.getNetworkStateAsync().type === NetworkStateType.WIFI`);
   * PRO subscription license remains valid.
3. **System:** invokes backup pipeline [F-085] silently:
   * Takes non-blocking SQLite snapshot `VACUUM INTO`;
   * Gzip stream compression and AES-256 encryption;
   * Direct pre-signed PUT upload to S3/R2 storage;
   * Validates SHA-256 digest and rotates snapshot FIFO list (max 5 records).
4. **System:** records `lastBackupTimestamp` and terminates background task with `BackgroundFetch.BackgroundFetchResult.NewData`.

**Error Paths:**
- Free-tier baker taps the auto-backup switch $\rightarrow$ System: switch remains `OFF`, blocks state change, and immediately presents modal [Screen 7.3 Paywall] explaining: *"Automated nightly cloud backup is an exclusive BakeCost PRO feature. Your recipes will be safeguarded in the cloud every night without lifting a finger"*.
- Device is running on battery during night trigger (with `requireCharging` flag active) $\rightarrow$ System: aborts execution immediately to protect battery lifespan.
- Wi-Fi disconnected during trigger (with `wifiOnly` flag active) $\rightarrow$ System: defers upload until next cycle, preventing cellular data usage.
- Cloud upload failure during execution $\rightarrow$ System: logs failed attempt and schedules retry on next opportunity; if backup age exceeds 3 days, Dashboard [1.1] surfaces an amber notice.

**Post-conditions:**
- Background worker registered and waiting in the OS job scheduler.
- Confectioner is fully protected against accidental device damage, loss, or theft.

---

## Preconditions
- Active BakeCost PRO subscription (`isProUser === true`).
- User profile is authenticated with an allocated S3 cloud partition.
- Device operating system permits background data refresh for BakeCost Pro.

---

## Acceptance Criteria
- [ ] **AC-1 (Paywall Guard for Free Tier):** If `isProUser === false`, the auto-backup block features a `⭐ PRO` badge; any tap on switches or radios redirects to [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md).
- [ ] **AC-2 (Strict Wi-Fi Enforcement):** When `wifiOnly === true`, background worker terminates prior to opening network connections if current interface is Cellular.
- [ ] **AC-3 (Strict Power Enforcement):** When `requireCharging === true`, background worker cancels if the battery status is discharging or unplugged.
- [ ] **AC-4 (Cadence Selection):** Supports mutual exclusivity between Daily (nightly window) and Weekly (Sunday night) schedules.
- [ ] **AC-5 (Atomic Configuration Persistence):** Switch and radio selections save to local database in $\le 50$ ms without requiring manual "Save" confirmations.
- [ ] **AC-6 (Kitchen UI Ergonomics):** All toggle hitboxes and radio rows comply with touch target dimensions $\ge 48 \times 48$ dp.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/cloud-backup-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
- Automatic Backup Container:
  - Layout: `mt-6 p-4 rounded-2xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700`.
  - Header with PRO indicator: `text-sm font-bold text-neutral-800 dark:text-neutral-100 flex-row items-center gap-1.5`. Amber gradient `⭐ PRO` chip.
  - Switch: Large native `Switch` component with high-contrast `primary-600` active fill.
  - Cadence selector: Horizontal segmented chip group `flex-1 h-12 rounded-xl border flex-row items-center justify-center font-medium text-sm`.
  - Condition checkboxes: Rows with generous tap height `min-h-[48px] flex-row items-center gap-3 py-2`.

---

## Data Contract

```typescript
// Scheduled backup configuration DTO
export interface ScheduledBackupConfigDTO {
  autoBackupEnabled: boolean;         // true / false
  scheduleFrequency: 'daily' | 'weekly'; // 'daily' or 'weekly'
  wifiOnly: boolean;                  // true
  requireCharging: boolean;           // true
  maxStoredSnapshots: number;         // 5 (FIFO ceiling)
  lastAutoRunTimestamp?: string;      // ISO 8601
  lastAutoRunStatus?: 'success' | 'skipped_no_wifi' | 'skipped_no_charging' | 'failed';
}

// Request to update backup schedule settings
export interface UpdateScheduledBackupConfigRequest {
  autoBackupEnabled?: boolean;
  scheduleFrequency?: 'daily' | 'weekly';
  wifiOnly?: boolean;
  requireCharging?: boolean;
}
```

---

## Out of Scope
- Snapshot compilation and AES encryption logic — managed by [F-085].
- Store subscription billing and payment processing — managed by [F-084] and [Screen 7.3].
- Offline local file export and import — managed by [F-088].

---

## Technical Notes
- Implemented via platform native task APIs:
  - iOS: `BGAppRefreshTask` using `expo-background-fetch`;
  - Android: `WorkManager` with `Constraints.Builder().setRequiredNetworkType(NetworkType.UNMETERED).setRequiresCharging(true)`.
- Background execution on iOS enforces a strict 30-second budget. Given the compact size of the compressed SQLite archive (~480 KB), the entire operation wraps up in under 3 seconds.

---

## Related
- [`[F-085] Instant Encrypted S3 Cloud Database Backup Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md)
- [`[F-084] Bakery Subscription Status & License Hub`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-084-bakery-subscription-status-license-hub.md)
- [Screen 7.2 (S3 Cloud Backup & Restore Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
- [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)
- [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md) — Technology Stack Specification
