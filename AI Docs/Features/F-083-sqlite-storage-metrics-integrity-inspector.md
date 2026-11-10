# [F-083] «Аудит локальной базы данных SQLite и монитор целостности хранилища» (Local SQLite Storage Metrics & Database Health Inspector)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 7.2 (Cloud S3 Backup & Restore)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md), [Screen 1.1 (Daily Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Presents the pastry artisan with a transparent diagnostic assessment of their physical local SQLite database footprint (storage size in MB, tallies of recipes, sub-recipes, inventory items, and orders), validates recent S3 cloud backup timestamps, and executes non-blocking database integrity inspections with background vacuum optimization.

---

## Flow

**Trigger 1:** Opening [ Экран 7.1 ] (spawns background gathering of local database storage metrics).  
**Trigger 2:** Tapping on the "Local Database" card line to trigger an on-demand database integrity check.

**Happy Path 1 (Displaying Storage Footprint & Cloud Backup Status):**
1. **User:** scrolls [ Экран 7.1 ] to Section 8 "Data Storage, Cloud Backup & Export".
2. **System:** asynchronously inspects file size for `bakecost.db` and dispatches fast `COUNT(*)` queries across tables `recipes`, `sub_recipes`, `ingredients`, and `orders`.
3. **System:** renders aggregated status line:
   * `Local Database: 4.8 MB • 18 desserts • 45 pantry items • 12 orders`.
4. **System:** queries last S3 backup sync timestamp from settings, displaying fresh status:
   * `☁️ S3 Cloud Backup: Synced today, 14:30` (with a reassuring green checkmark).

**Happy Path 2 (Initiating On-Demand Database Health & Integrity Check):**
1. **User:** taps the "Local Database" information row.
2. **System:** displays a micro-spinner and triggers `PRAGMA integrity_check(1)` within a background SQLite worker.
3. **System:** upon verifying table integrity, executes a defragmentation check via `PRAGMA incremental_vacuum`.
4. **System:** delivers tactile confirmation `Haptics.notificationAsync(Success)` and updates disk savings: `✅ Database optimized (Reclaimed 420 KB)`.

**Error Paths:**
- SQLite integrity corruption detected (hardware flash memory fault during sudden battery shutdown) $\rightarrow$ System: `PRAGMA integrity_check` returns non-ok status $\rightarrow$ triggers critical alert modal: *«Database structure corruption detected. Recommended: Restore data from latest S3 backup»* routing to [Screen 7.2].
- Cloud backup has not been performed in over 7 days $\rightarrow$ System: tints cloud badge in warning amber: *«⚠️ S3 Backup: 8 days ago [ Создать копию сейчас ]»*.
- Device disk storage critically depleted ($< 50$ MB free space) $\rightarrow$ System: displays prominent danger banner: *«Device storage critically low. Free up space to ensure reliable database saves»*.

**Post-conditions:**
- Storage metrics cached in local state.
- Baker receives visual confidence that culinary records and client history remain secure.

---

## Preconditions
- SQLite database is mounted and operational.
- Screen 7.1 is active.

---

## Acceptance Criteria
- [ ] **AC-1 (Non-Blocking Storage Assessment):** Inspecting file size and counting database entities completes asynchronously in $\le 300$ ms without causing UI scroll frame drops.
- [ ] **AC-2 (Granular Entity Tallies):** Displays exact counts of active desserts, ingredients, sub-recipes, and commercial orders.
- [ ] **AC-3 (Backup Freshness Indicator):**
  - $\le 24$ hours: Green badge (*«Synced today...»*);
  - $2$–$6$ days: Neutral badge (*«Backup: 3 days ago»*);
  - $\ge 7$ days: Amber alert (*«⚠️ Backup overdue»*).
- [ ] **AC-4 (Integrity Check Pragma):** Tapping runs `PRAGMA integrity_check`, displaying confirmation upon zero structural errors.
- [ ] **AC-5 (Direct S3 Backup Navigation):** Tapping `[ ☁️ Configure S3 Cloud Backup ➔ ]` transitions the user directly to [Screen 7.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md).

---

## UI / UX Behavior
Screen: [AI Docs/Screens/bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- Section 8: Data Storage, Cloud Backup & Export (Block 4.8):
  - Card container: `mt-4 p-4 rounded-2xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-sm`.
  - Storage size row: `flex-row items-center justify-between py-2 border-b border-neutral-100 dark:border-neutral-700/60`.
  - Size metric label: `text-sm font-semibold text-neutral-800 dark:text-neutral-200`.
  - Entities breakdown: `text-xs text-neutral-500 dark:text-neutral-400 mt-0.5`.
  - Cloud backup badge: `flex-row items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 mt-2`.
  - Backup navigation button: `w-full h-12 rounded-xl bg-primary-600 text-white font-semibold text-sm flex-row items-center justify-center gap-2 mt-3`.

---

## Data Contract

```typescript
export interface DatabaseMetricsDTO {
  fileSizeBytes: number;              // 5033164 (4.8 MB)
  fileSizeFormatted: string;          // "4.8 MB"
  recipesCount: number;               // 18
  subRecipesCount: number;            // 14
  ingredientsCount: number;           // 45
  ordersCount: number;                // 12
  crmClientsCount: number;            // 38
  lastS3BackupDate?: string;          // "2026-09-28T14:30:00Z"
  backupFreshnessStatus: 'fresh' | 'stale' | 'missing';
}

export interface DatabaseIntegrityCheckResultDTO {
  isValid: boolean;
  statusMessage: string;              // "ok"
  bytesReclaimed: number;             // 430080 (420 KB)
  checkedAt: string;                  // ISO 8601
}
```

---

## Out of Scope
- Gzip compression, AES-256 encryption, and S3 multipart uploading — specified in [Screen 7.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md).
- Background night scheduling of automated backups — specified in [Screen 7.2].
- Spreadsheet export of ingredients to Excel/CSV — specified in [F-082].

---

## Technical Notes
- File size is queried through `expo-file-system` via `getInfoAsync(dbPath)`.
- Record tallies run in a consolidated single query:
  `SELECT (SELECT COUNT(*) FROM recipes) as r, (SELECT COUNT(*) FROM ingredients) as i, ...`.
- All `PRAGMA` operations run asynchronously to prevent blocking the JavaScript main thread.

---

## Related
- [`[F-082] Bakery Data Export Engine: Pantry Catalog & Orders Ledger to Excel/CSV`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-082-bakery-data-export-excel-csv.md)
- [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- [Screen 7.2 (Cloud S3 Backup & Restore)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
