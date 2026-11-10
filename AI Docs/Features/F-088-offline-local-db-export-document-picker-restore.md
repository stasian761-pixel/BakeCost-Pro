# [F-088] «Автономный ручной экспорт базы в системный Share Sheet и импорт из файла через DocumentPicker» (Offline Local DB Export & DocumentPicker Restore Bridge)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.2 (S3 Cloud Backup & Restore Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)  
> **Target Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 7.1 (Bakery Settings & Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 1.1 (Daily Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Equips confectioners with a 100% free, offline, unthrottled capability to export physical SQLite database archives (`bakecost.db.gz`) into the native OS Share Sheet (Telegram, AirDrop, Email, file manager) and restore databases from any local file via DocumentPicker with format signature validation and pre-restore emergency snapshots.

---

## Flow

**Trigger 1 (Export):** Baker taps `[ 📤 Экспортировать файл bakecost.db.gz ]` on [Screen 7.2].  
**Trigger 2 (Import):** Baker taps `[ 📥 Восстановить из локального файла .db ]` on [Screen 7.2].

**Happy Path 1 (Local database export):**
1. **User:** taps `[ 📤 Экспортировать файл bakecost.db.gz ]`.
2. **System:** triggers haptic feedback `Haptics.impactAsync(Light)` and generates a consistent snapshot:
   * Executes `VACUUM INTO 'cache/temp_export.db'`;
   * Compresses into standard archive `bakecost-backup-YYYY-MM-DD-HHmm.db.gz` (standard gzip without hardware KeyStore locks, fully readable by standard desktop SQLite tools).
3. **System:** opens the native OS Share Sheet via `Sharing.shareAsync()`:
   * iOS: Native Share Sheet (AirDrop, Save to Files, Telegram, WhatsApp, Notes);
   * Android: Intent Chooser (Google Drive, Telegram Saved Messages, Bluetooth, file system).
4. **User:** picks their desired destination (e.g. sends to Telegram Saved Messages).
5. **System:** removes temporary cache files once the share sheet closes and displays toast *"Database backup successfully exported"*.

**Happy Path 2 (Import and restoration from file):**
1. **User:** taps `[ 📥 Восстановить из локального файла .db ]`.
2. **System:** activates the native file explorer via `DocumentPicker.getDocumentAsync({ type: ['*/*'], copyToCacheDirectory: true })`.
3. **User:** selects an existing backup archive (e.g., `bakecost-backup-2026-09-20.db.gz` or uncompressed `bakecost.db`).
4. **System:**
   * Unpacks Gzip stream (if compressed) and inspects the first 16 bytes of the file header;
   * Validates SQLite magic signature: `SQLite format 3\000`;
   * Runs diagnostic `PRAGMA quick_check`.
5. **System:** displays a safety confirmation modal:
   * *"Verified file: SQLite database (size 4.6 MB, modified: Sep 20, 2026). Active database will be replaced"*;
   * Explains: *"System will save an emergency snapshot of your current database prior to substitution"*;
   * Buttons: `[ Отмена ]` and `[ ⚠️ Восстановить базу ]`.
6. **User:** taps `[ ⚠️ Восстановить базу ]`.
7. **System:**
   * Writes local safety snapshot `emergency-pre-restore.db.gz`;
   * Closes active SQLite connection pool, swaps in `bakecost.db`, removes stale WAL/SHM artifacts;
   * Re-opens SQLite pool and invalidates Zustand in-memory state;
   * Navigates to [Daily Dashboard 1.1] with `Success` haptic feedback and toast *"Database successfully restored from file"*.

**Error Paths:**
- Baker cancels file picker $\rightarrow$ System: cleanly exits without throwing alerts.
- Selected file is corrupted or unsupported format (PDF, TXT, foreign DB) $\rightarrow$ System: header signature check fails, import aborts immediately, displays modal: *"Selected file is not a valid BakeCost Pro database (SQLite format 3 signature missing)"*.
- Gzip stream decompression error $\rightarrow$ System: shows toast *"Corrupted or invalid compressed archive"*, active database remains completely untouched.
- Insufficient disk space for extraction $\rightarrow$ System: cancels pipeline with alert *"Low storage space on device"*.

**Post-conditions:**
- On export: archive file handed over to external OS storage/apps.
- On import: active SQLite database substituted with validated file, local emergency recovery snapshot persisted.

---

## Preconditions
- Screen 7.2 is active.
- Device permissions granted for document browsing and file sharing.
- Operation requires ZERO network connectivity and NO active PRO subscription.

---

## Acceptance Criteria
- [ ] **AC-1 (100% Free & Offline Functionality):** Export and import operate without Internet connection and are permanently accessible on the Free tier.
- [ ] **AC-2 (Universal Archive Format):** Exported archive `bakecost-backup-*.db.gz` is a standard gzip SQLite file, readable by desktop tools (DB Browser for SQLite, DBeaver) after decompression.
- [ ] **AC-3 (Strict SQLite Signature Verification):** System verifies the first 16 bytes match `SQLite format 3\000` before altering any application files.
- [ ] **AC-4 (Mandatory Pre-Restore Snapshot):** File import cannot begin before `emergency-pre-restore.db.gz` is committed to local disk storage.
- [ ] **AC-5 (Cache Clean-up):** Temporary cache duplicates created by `DocumentPicker` are pruned after completion or cancellation.
- [ ] **AC-6 (Kitchen UI Touch Targets):** Export and import buttons provide touch dimensions $\ge 48 \times 48$ dp with clear visual differentiation.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/cloud-backup-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
- Block 4: Manual File Export & Import (Offline / Free):
  - Container: `mt-6 p-4 rounded-2xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700`.
  - Header: `text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3`.
  - Export Button: `w-full h-12 rounded-xl bg-neutral-100 dark:bg-neutral-700 active:bg-neutral-200 text-neutral-800 dark:text-neutral-100 font-semibold text-sm flex-row items-center justify-center gap-2 mb-2.5`.
  - Import Button: `w-full h-12 rounded-xl border border-neutral-300 dark:border-neutral-600 active:bg-neutral-50 dark:active:bg-neutral-700/50 text-neutral-700 dark:text-neutral-200 font-semibold text-sm flex-row items-center justify-center gap-2`.

---

## Data Contract

```typescript
// Request parameters for local export
export interface ExportLocalDbRequest {
  compressWithGzip: boolean;          // true
  includeTimestampInFilename: boolean;// true
}

// Local export result DTO
export interface ExportLocalDbResponse {
  success: boolean;
  exportedFilePath: string;           // "cache/bakecost-backup-2026-09-29.db.gz"
  fileSizeBytes: number;              // 491520
}

// Validation response for imported file
export interface ImportedFileValidationResult {
  isValidSqlite: boolean;
  isGzipped: boolean;
  fileSizeBytes: number;
  detectedAppVersion?: string;
  errorMessage?: string;
}

// Request to execute file restoration
export interface ExecuteFileRestoreRequest {
  sourceFilePath: string;
  createEmergencySnapshot: boolean;   // true
}
```

---

## Out of Scope
- Automated S3 cloud background backups — detailed in [F-086].
- Cloud AES-256 KeyStore encryption — detailed in [F-089].

---

## Technical Notes
- Native export via `expo-sharing`:
  ```typescript
  await Sharing.shareAsync(localGzipPath, {
    mimeType: 'application/gzip',
    dialogTitle: 'Save BakeCost Pro Database Backup',
    UTI: 'org.gnu.gnu-zip-archive' // required for iOS file association
  });
  ```
- File picker via `expo-document-picker`:
  ```typescript
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/octet-stream', 'application/x-sqlite3', 'application/gzip', '*/*'],
    copyToCacheDirectory: true
  });
  ```
- SQLite magic bytes verification: `Buffer.from(bytes).toString('utf-8', 0, 15) === 'SQLite format 3'`.

---

## Related
- [`[F-085] Instant Encrypted S3 Cloud Database Backup Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md)
- [`[F-087] Cloud Snapshots History Rollback & Safety Pre-Restore Snapshot`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md)
- [Screen 7.2 (S3 Cloud Backup & Restore Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
- [Screen 7.1 (Bakery Settings & Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
