# [F-085] «Моментальный зашифрованный бэкап базы SQLite в облако S3/R2» (Instant Encrypted S3 Cloud Database Backup Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.2 (S3 Cloud Backup & Restore Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)  
> **Target Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 7.1 (Bakery Settings & Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 1.1 (Daily Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)

---

## Intent
Enables confectioners to trigger a 1-tap, non-blocking snapshot of the active SQLite database, compress it with Gzip, encrypt it via AES-256-GCM, and upload it to secure S3/Cloudflare R2 cloud storage to eliminate any risk of losing commercial recipes and client records.

---

## Flow

**Trigger:** Baker taps the `[ ☁️ Создать резервную копию сейчас ]` button on [Screen 7.2].

**Happy Path:**
1. **User:** taps `[ ☁️ Создать резервную копию сейчас ]`.
2. **System:** disables duplicate taps, triggers `Haptics.impactAsync(Light)`, and renders a step-by-step progress state:
   * Step 1/4: *"Creating SQLite database snapshot..."* (`VACUUM INTO 'cache/temp_backup.db'`);
   * Step 2/4: *"Compressing archive with Gzip..."* (compressing from ~4.8 MB down to ~480 KB);
   * Step 3/4: *"Encrypting payload with AES-256..."* (symmetric encryption with randomized IV);
   * Step 4/4: *"Uploading to BakeCost Cloud..."* (direct HTTP PUT via Pre-Signed S3 URL).
3. **System:** validates the server-side SHA-256 checksum against the uploaded payload.
4. **System:** registers the new recovery point in the snapshot history ledger and updates the health card to `✅ DATA PROTECTED` with timestamp *"Today, [ время ]"*.
5. **System:** purges temporary files from the app cache directory and fires a success haptic notification `Haptics.notificationAsync(Success)`.

**Error Paths:**
- No Internet Connection $\rightarrow$ System: halts at the upload step, shows toast *"No Internet connection. Local data is intact, cloud backup was not completed"*, returns button to active state.
- Network Timeout during S3 Upload $\rightarrow$ System: attempts up to 2 retries with exponential backoff; if still failing, shows toast *"Cloud storage temporarily unavailable. Please retry in a few moments"*.
- Insufficient Local Disk Space for temp snapshot ($< 20$ MB) $\rightarrow$ System: blocks operation prior to `VACUUM INTO`, displays alert *"Low device storage. Free up disk space to create a backup"*.
- SHA-256 Checksum Mismatch post-upload $\rightarrow$ System: marks uploaded blob for deletion in the bucket, displays alert *"Backup integrity verification failed. Please try again"*.
- Expired Cloud Session Token $\rightarrow$ System: attempts silent refresh via Refresh Token; if revoked, shows re-authentication modal.

**Post-conditions:**
- Compressed and encrypted archive `bakecost.db.gz.enc` stored in user's isolated S3/R2 prefix.
- Recovery point prepended to snapshot history with `[ Latest ]` badge.
- `lastBackupTimestamp` updated in bakery settings; indicators on Dashboard [1.1] and Settings [7.1] turn green.

---

## Preconditions
- User is on [Screen 7.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md).
- SQLite database is mounted and healthy.
- Active network connection (Wi-Fi or cellular).
- User has an authenticated account (phone/ID) with an assigned S3 user prefix.

---

## Acceptance Criteria
- [ ] **AC-1 (Non-Blocking Snapshot Generation):** SQLite snapshotting via `VACUUM INTO` and compression execute in a background worker without freezing the UI or locking read queries.
- [ ] **AC-2 (Granular Step Feedback):** The action button or overlay clearly reflects the active operation phase (*"Compressing..."*, *"Encrypting..."*, *"Uploading..."*).
- [ ] **AC-3 (Debounce & Double-Tap Guard):** During execution, the button is disabled and displays a spinning indicator.
- [ ] **AC-4 (SHA-256 Integrity Verification):** Client computes a SHA-256 digest of the encrypted payload and compares it with the S3 ETag / checksum response header.
- [ ] **AC-5 (Zero Leftover Temp Files):** Intermediate artifacts (`temp_backup.db`, `temp_backup.db.gz.enc`) are removed from cache upon success or on any failure branch.
- [ ] **AC-6 (Reactive UI Refresh):** Upon completion, the data security card instantly transitions to green with *"Today, [current time]"*.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/cloud-backup-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
- Backup Action Button:
  - Normal state: `w-full h-14 rounded-2xl bg-primary-600 active:bg-primary-700 flex-row items-center justify-center gap-2 text-white font-bold text-base shadow-sm mt-3`.
  - Loading state: `opacity-80 bg-primary-700 pointer-events-none` with activity indicator and active step text.
- Security Health Banner:
  - Fresh backup: background `bg-emerald-50 dark:bg-emerald-950/30`, border `border-emerald-200 dark:border-emerald-800`, badge `✅ DATA PROTECTED`.
  - Timestamp and size shown in crisp typography `text-sm font-semibold`.

---

## Data Contract

```typescript
// Request to initiate manual cloud backup
export interface CreateCloudBackupRequest {
  triggerType: 'manual_user_action';
  appVersion: string;                 // "1.2.0"
  clientTimestamp: string;            // ISO 8601
}

// Snapshot metadata payload
export interface BackupSnapshotMetadata {
  recipesCount: number;               // 18
  subRecipesCount: number;            // 14
  ingredientsCount: number;           // 45
  ordersCount: number;                // 12
  clientsCount: number;               // 38
}

// Success response DTO
export interface CreateCloudBackupResponse {
  snapshotId: string;                 // UUID
  cloudFileKey: string;               // "backups/{user_id}/2026-09-29-110000.db.gz.enc"
  uploadedAt: string;                 // ISO 8601
  uncompressedSizeBytes: number;      // 5033164 (4.8 MB)
  compressedSizeBytes: number;        // 491520 (480 KB)
  sha256Checksum: string;             // "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  metadata: BackupSnapshotMetadata;
  status: 'success' | 'failed';
}
```

---

## Out of Scope
- Automated background night scheduling — handled in [F-086].
- Snapshot rollback, downloading, and state hydration — handled in [F-087].
- Unencrypted manual local file export to device memory — handled in [F-088].

---

## Technical Notes
- Atomic snapshot creation is executed via:
  ```sql
  VACUUM INTO 'FileSystem.cacheDirectory + /temp_backup.db';
  ```
- Gzip stream compression is handled via `pako` or native binary stream bridge.
- Direct-to-storage upload bypasses API servers using temporary Pre-Signed S3 URLs generated with restrictive write permissions.

---

## Related
- [`[F-086] Automated Nightly Cloud Backup & Network Conditions Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-086-scheduled-cloud-backup-pro-guard.md)
- [`[F-087] Cloud Snapshots History Rollback & Safety Pre-Restore Snapshot`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md)
- [`[F-089] Zero-Knowledge End-to-End Encryption & Hardware Key Security`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-089-zero-knowledge-encryption-hardware-key-security.md)
- [Screen 7.2 (S3 Cloud Backup & Restore Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
- [Screen 7.1 (Bakery Settings & Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md) — Technology Stack Specification
