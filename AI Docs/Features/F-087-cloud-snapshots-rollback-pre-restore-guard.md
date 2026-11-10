# [F-087] «Журнал облачных точек восстановления, ротация FIFO и безопасный откат с защитным пред-снимком» (Cloud Snapshots History Rollback & Safety Pre-Restore Snapshot)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.2 (S3 Cloud Backup & Restore Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)  
> **Target Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 1.1 (Daily Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 7.1 (Bakery Settings & Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)

---

## Intent
Provides confectioners with a visual rolling history of the last 5 cloud database snapshots (under FIFO rotation), prevents accidental child resets via Hold-to-Confirm / Biometric gates, and enables instantaneous 1-Tap Undo Rollback using an on-device safety pre-restore snapshot.

---

## Flow

**Trigger 1 (Rollback to Snapshot):** User presses and holds the `[ 📥 Откатить ]` action button for 3 seconds on [Screen 7.2].  
**Trigger 2 (Undo Mistaken Rollback):** User taps `[ ↩️ Отменить откат и вернуть все назад ]` in the sticky safety banner or within the pre-restore ledger row.

**Happy Path 1 (Safe rollback with child/misclick guard):**
1. **User:** scrolls to Block 3 "Recovery Snapshots History" and presses `[ 📥 Откатить ]` beside an archived copy (e.g., *"Sep 21, 2026, 23:00"*).
2. **System:** triggers a 3-second radial "Hold to Confirm" animation accompanied by incremental haptic pulses `Haptics.impactAsync(Medium)`. (Releasing earlier cancels the trigger, safely blocking child misclicks).
3. **System:** prompts biometric verification (FaceID / Fingerprint) or presents safety modal:
   * Alert text: *"Warning: Your active database will be replaced with data from Sep 21, 2026, 23:00"*;
   * Displays snapshot contents: *18 desserts, 44 pantry goods, 11 orders*;
   * Explains safety guard: *"Before rolling back, the system will save an emergency local snapshot. You can undo this action at any time"*;
   * Buttons: `[ Отмена ]` and `[ ⚠️ Подтвердить откат ]`.
4. **User:** confirms action.
5. **System:**
   * Step 1: Atomically saves local safety snapshot `emergency-pre-restore.db.gz` into the internal backup directory;
   * Step 2: Downloads target encrypted archive from S3 via temporary Pre-Signed GET URL;
   * Step 3: Verifies SHA-256 payload integrity checksum;
   * Step 4: Decrypts archive via AES-256-GCM and unpacks Gzip stream;
   * Step 5: Closes active SQLite connection pool, replaces `bakecost.db`, executes `PRAGMA integrity_check`;
   * Step 6: Invalidates all Zustand memory caches and selectors.
6. **System:** triggers success haptics `Haptics.notificationAsync(Success)` and displays the sticky banner: *«Database rolled back to Sep 21. [ ↩️ Отменить откат и вернуть все назад ]»*.

**Happy Path 2 (Instantaneous 1-Tap Undo Rollback):**
1. **User:** discovers that the database was rolled back accidentally.
2. **User:** taps `[ ↩️ Отменить откат и вернуть все назад ]` in the sticky banner or top row of the recovery ledger.
3. **System:** without requiring network access, immediately restores `emergency-pre-restore.db.gz` back into `bakecost.db`.
4. **System:** flushes WAL journals, resets Zustand state, and confirms: *"✅ Rollback successfully reversed! Database restored to pre-rollback state"*. All current recipes and orders are 100% recovered.

**Error Paths:**
- User releases button before 3 seconds $\rightarrow$ System: resets animation, cancels action.
- User taps `[ Отмена ]` $\rightarrow$ System: modal dismisses, active database unaffected.
- Network dropped during S3 download $\rightarrow$ System: cancels restore pipeline prior to file swap, displays toast *"Failed to download backup archive from cloud. Please check network connection"*, active database unaffected.
- SHA-256 Checksum Mismatch $\rightarrow$ System: discards damaged file, alerts *"Cloud backup integrity verification failed. Please select an alternate recovery point"*.
- Decryption Failure $\rightarrow$ System: halts pipeline, keeps active database intact.
- SQLite Hot-Swap Failure $\rightarrow$ System: automatically restores from freshly generated `emergency-pre-restore.db.gz`, preventing data corruption.

**Post-conditions:**
- SQLite database contains consistent target records.
- Local fallback snapshot `emergency-pre-restore.db.gz` persisted and accessible for 7 days.
- User is protected against accidental resets.

---

## Preconditions
- At least one historical snapshot available in cloud history.
- Baker authenticated with cloud service.
- Device has at least $30$ MB available internal storage.

---

## Acceptance Criteria
- [ ] **AC-1 (FIFO 5-Snapshot Rolling Retention):** Exactly 5 cloud snapshots are retained. Creation of a 6th snapshot automatically deletes the oldest entry in S3 and local metadata.
- [ ] **AC-2 (Informative Snapshot Rows):** Each history card renders creation date, time, archive size, counts of desserts, ingredients, and orders. The latest snapshot bears a `[ Current ]` tag without a rollback trigger.
- [ ] **AC-3 (Hold-to-Confirm Child Guard):** Single taps on `[ 📥 Откатить ]` are ignored. Activation requires a 3-second continuous press with progressive radial animation or biometric authentication.
- [ ] **AC-4 (Mandatory Pre-Restore Snapshot):** Under no circumstance does database replacement begin before `emergency-pre-restore.db.gz` is committed to local disk storage.
- [ ] **AC-5 (1-Tap Undo Rollback):** Following any rollback, a sticky banner with `[ ↩️ Undo Rollback ]` enables instantaneous offline restoration from `emergency-pre-restore.db.gz`.
- [ ] **AC-6 (7-Day Emergency Snapshot Retention):** The pre-restore snapshot remains accessible in the ledger for 7 days post-rollback.
- [ ] **AC-7 (Atomic Substitution & Zustand Flush):** Database swap is atomic via file rename, and all in-memory Zustand caches are flushed.
- [ ] **AC-8 (Kitchen UI Touch Targets):** Rollback and undo buttons adhere to touch dimensions $\ge 48 \times 48$ dp.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/cloud-backup-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
- Sticky Undo Rollback Banner:
  - Layout: `bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 p-4 rounded-2xl mb-4 shadow-sm`.
  - Copy: `text-sm font-semibold text-amber-900 dark:text-amber-200`.
  - Button: `h-12 w-full mt-2 rounded-xl bg-amber-600 active:bg-amber-700 text-white font-bold text-sm flex-row items-center justify-center gap-2`.
- Hold-to-Confirm Trigger:
  - Circular SVG progress fill over 3000 ms with progressive haptic feedback.
- Pre-Restore Snapshot Card:
  - Header row in history: `p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 flex-row items-center justify-between`.

---

## Data Contract

```typescript
// Snapshot ledger entry DTO
export interface BackupSnapshotItemDTO {
  snapshotId: string;                 // Snapshot UUID
  cloudFileKey: string;               // "backups/{user_id}/2026-09-22-143000.db.gz.enc"
  createdAt: string;                  // ISO 8601
  fileSizeBytes: number;              // 491520 (480 KB)
  sha256Checksum: string;             // "a8f3...5e12"
  isLatest: boolean;                  // true for topmost active snapshot
  metadata: {
    appVersion: string;               // "1.2.0"
    recipesCount: number;             // 18
    ingredientsCount: number;         // 45
    ordersCount: number;              // 12
    clientsCount: number;             // 38
  };
}

// Emergency pre-restore snapshot DTO
export interface EmergencyPreRestoreSnapshotDTO {
  snapshotPath: string;               // "Backups/emergency-pre-restore.db.gz"
  capturedAt: string;                 // ISO 8601
  fileSizeBytes: number;              // 5033164 (4.8 MB)
  recipesCount: number;               // 18
  ordersCount: number;                // 12
  isAvailableForUndo: boolean;        // true
}

// Request to execute snapshot rollback
export interface RollbackSnapshotRequest {
  snapshotId: string;
  holdConfirmationVerified: boolean;  // true (3 seconds held)
  createEmergencySnapshot: boolean;   // true
}

// Request to undo rollback
export interface UndoRollbackRequest {
  emergencySnapshotPath: string;
}

// Result DTO for rollback/undo action
export interface RollbackOperationResult {
  success: boolean;
  activeDatabaseTimestamp: string;
  undoBannerVisible: boolean;
  databaseIntegrityStatus: 'ok' | 'corrupted';
}
```

---

## Out of Scope
- Snapshot upload and encryption generation — covered in [F-085].
- Unrestricted local offline file restore — covered in [F-088].
- Serverless key recovery vault — covered in [F-089].

---

## Technical Notes
- Procedure for safe SQLite database hot swap in Expo SQLite:
  1. Invoke `db.closeAsync()`;
  2. Swap target file `FileSystem.documentDirectory + 'SQLite/bakecost.db'`;
  3. Clean up associated WAL artifacts `bakecost.db-wal` and `bakecost.db-shm`;
  4. Re-open connection `SQLite.openDatabaseAsync('bakecost.db')`;
  5. Run sanity diagnostic `PRAGMA quick_check`.
- Emergency fallback snapshot is recorded at `FileSystem.documentDirectory + 'Backups/emergency-pre-restore.db.gz'`.

---

## Related
- [`[F-085] Instant Encrypted S3 Cloud Database Backup Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md)
- [`[F-088] Offline Local DB Export & DocumentPicker Restore Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-088-offline-local-db-export-document-picker-restore.md)
- [Screen 7.2 (S3 Cloud Backup & Restore Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
- [Screen 1.1 (Daily Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)
