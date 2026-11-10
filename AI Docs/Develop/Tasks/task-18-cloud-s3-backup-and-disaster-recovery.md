# Task 18: Cloud S3 Backup, Encryption, and Disaster Recovery

> **Status:** 🛠️ Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Target Platform:** React Native (Expo SDK 52+) / TypeScript / Cloudflare Workers & R2 / WebCrypto AES-256-GCM  
> **Target Screens:** [Screen 7.2: Cloud Backup & Restore](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md), [Screen 7.1: Bakery Settings](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> **Related Specifications:**  
> * [F-083: SQLite Storage Metrics & Integrity Inspector](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-083-sqlite-storage-metrics-integrity-inspector.md)  
> * [F-085: Instant Cloud S3 Backup](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md)  
> * [F-086: Scheduled Cloud Backup PRO Guard](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-086-scheduled-cloud-backup-pro-guard.md)  
> * [F-087: Cloud Snapshots Rollback & Pre-Restore Guard](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md)  
> * [F-088: Offline Local DB Export & Document Picker Restore](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-088-offline-local-db-export-document-picker-restore.md)  
> * [F-089: Zero-Knowledge Encryption Hardware Key Security](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-089-zero-knowledge-encryption-hardware-key-security.md)  
> * [offline-sync-s3-backup.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)  
> **Purpose:** Production engineering specification for client-side encrypted S3 cloud backups (Cloudflare R2), automated background night archiving, 5-snapshot rollback history with emergency recovery fallback, offline SQLite document import/export, and PRAGMA integrity inspection.

---

## 1. Executive Summary & Objective

In bespoke confectionery, client order history, ingredient inflation logs, and proprietary tech cards represent years of intellectual property and financial solvency. A smartphone dropped into boiling caramel or boiling syrup can wipe out the pastry chef's entire business. However, bakers refuse complex seed-phrase blockchain mechanics or server subscriptions that erode their margins.

**Core Objectives of Task 18:**
1. **Serverless S3 Backup Architecture ($0/month) ([F-085](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md), [Screen 7.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)):**
   - Zero-Backend design utilizing **Cloudflare Workers** (100,000 req/day free tier) and **Cloudflare R2 Object Storage** (10 GB free tier, zero egress fees).
   - Pre-Signed S3 `PUT` / `GET` URL generation via Cloudflare Workers API.
2. **Deterministic 4-Stage Snapshot Pipeline:**
   - `VACUUM INTO 'temp_dump.db'` ➔ Streaming gzip compression via `pako` ➔ Client-side AES-256-GCM authenticated encryption ➔ Pre-Signed URL upload to R2 bucket.
3. **Scheduled Automated Night Backup (PRO Feature) ([F-086](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-086-scheduled-cloud-backup-pro-guard.md)):**
   - Background execution via `expo-background-fetch` / `expo-task-manager` between 02:00 and 05:00 AM.
   - Guarded by battery charging state and Wi-Fi connection constraints to preserve mobile data and battery life.
4. **Disaster Recovery & 5-Snapshot History with Rollback Guard ([F-087](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md)):**
   - R2 bucket maintains rolling window of last 5 cloud snapshots.
   - Biometric authentication (FaceID/Fingerprint) or PIN required before database overwrite.
   - Mandated atomic creation of `emergency-pre-restore.db.gz` on local disk prior to wiping active database, with a 7-day 1-tap Undo banner.
5. **Offline Local Export & File Picker Restore ([F-088](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-088-offline-local-db-export-document-picker-restore.md)):**
   - Direct export of unencrypted `.db.gz` file to filesystem via `expo-sharing` (compatible with *DB Browser for SQLite*).
   - Restore via `expo-document-picker` with header magic bytes verification (`SQLite format 3\0`).
6. **SQLite Storage Inspector & Optimization ([F-083](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-083-sqlite-storage-metrics-integrity-inspector.md)):**
   - Disk footprint breakdown: database file, WAL file, cached receipt scans, export images.
   - Maintenance utility running `PRAGMA integrity_check` and `VACUUM` defragmentation.

---

## 2. Architecture & Pipeline Design

### 2.1. End-to-End Backup & Encryption Pipeline

```mermaid
flowchart LR
    A["Active SQLite DB<br/>(WAL Mode)"] -->|"VACUUM INTO"| B["Consistent Dump<br/>dump.db"]
    B -->|"pako.gzip()"| C["Compressed Archive<br/>dump.db.gz (-75%)"]
    C -->|"WebCrypto AES-256-GCM"| D["Encrypted Payload<br/>dump.db.gz.enc"]
    D -->|"PUT Pre-Signed URL"| E["Cloudflare R2<br/>S3 Bucket"]
```

### 2.2. Pre-Restore Safety Guard Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Chef as Pastry Chef
    participant UI as Screen 7.2 UI
    participant Bio as Local Biometrics
    participant Disk as Local Storage
    participant DB as SQLite Engine
    participant R2 as Cloudflare R2 Cloud

    Chef->>UI: Taps "Восстановить снапшот от 10.10.2026"
    UI->>Bio: Request Biometric / PIN Auth
    Bio-->>UI: Authentication Success
    UI->>Chef: Hold-to-Confirm (3 seconds progress bar)
    Chef->>UI: Confirms 3-sec continuous press
    Note over UI,Disk: EMERGENCY SAFETY STEP
    UI->>DB: VACUUM INTO emergency-pre-restore.db
    UI->>Disk: Compress to emergency-pre-restore.db.gz
    UI->>R2: Fetch Encrypted Snapshot & Decrypt
    UI->>DB: Close DB Connections & Replace file
    UI->>DB: Run PRAGMA integrity_check
    UI-->>Chef: App Reloaded + Toast: "База восстановлена! Доступен откат 7 дней"
```

### 2.3. Encryption & Backup Pipeline Implementation ([F-085](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md), [F-089](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-089-zero-knowledge-encryption-hardware-key-security.md))

```typescript
// src/features/backup/services/BackupEngineService.ts
import * as FileSystem from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import { db } from '@/shared/db';
import { sql } from 'drizzle-orm';
import pako from 'pako';

const ENCRYPTION_KEY_ALIAS = 'bakecost_master_encryption_key';

export class BackupEngineService {
  /**
   * Retrieves or initializes hardware-backed AES-256-GCM Master Key
   */
  static async getOrCreateMasterKey(): Promise<CryptoKey> {
    let keyHex = await SecureStore.getItemAsync(ENCRYPTION_KEY_ALIAS);
    if (!keyHex) {
      const rawBytes = new Uint8Array(32); // 256 bits
      crypto.getRandomValues(rawBytes);
      keyHex = Array.from(rawBytes).map(b => b.toString(16).padStart(2, '0')).join('');
      await SecureStore.setItemAsync(ENCRYPTION_KEY_ALIAS, keyHex, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    }

    const keyBytes = new Uint8Array(keyHex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
    return await crypto.subtle.importKey(
      'raw',
      keyBytes,
      { name: 'AES-GCM' },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Complete Snapshot Pipeline: VACUUM INTO -> gzip -> AES-256-GCM
   */
  static async generateEncryptedSnapshot(): Promise<{
    encryptedBlob: ArrayBuffer;
    iv: Uint8Array;
    originalSizeBytes: number;
    compressedSizeBytes: number;
  }> {
    const tempDumpPath = `${FileSystem.documentDirectory}temp_vacuum_dump.db`;

    // 1. Ensure clean temp target
    const fileInfo = await FileSystem.getInfoAsync(tempDumpPath);
    if (fileInfo.exists) {
      await FileSystem.deleteAsync(tempDumpPath);
    }

    // 2. Consistent atomic dump of WAL SQLite database
    await db.run(sql`VACUUM INTO ${tempDumpPath}`);

    // 3. Read raw database binary bytes
    const base64Data = await FileSystem.readAsStringAsync(tempDumpPath, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const rawBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
    const originalSizeBytes = rawBytes.length;

    // 4. Stream gzip compression (typically reduces SQLite size by 70-80%)
    const compressedBytes = pako.gzip(rawBytes, { level: 9 });
    const compressedSizeBytes = compressedBytes.length;

    // 5. Encrypt with AES-256-GCM
    const masterKey = await this.getOrCreateMasterKey();
    const iv = new Uint8Array(12); // 96-bit standard IV
    crypto.getRandomValues(iv);

    const encryptedBlob = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      masterKey,
      compressedBytes
    );

    // 6. Cleanup temporary vacuum dump
    await FileSystem.deleteAsync(tempDumpPath, { idempotent: true });

    return { encryptedBlob, iv, originalSizeBytes, compressedSizeBytes };
  }

  /**
   * Decrypt and decompress an incoming snapshot blob
   */
  static async decryptAndDecompressSnapshot(
    encryptedData: ArrayBuffer,
    iv: Uint8Array
  ): Promise<Uint8Array> {
    const masterKey = await this.getOrCreateMasterKey();
    const decryptedCompressedBytes = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      masterKey,
      encryptedData
    );

    // Decompress gzip bytes back to raw SQLite database
    return pako.ungzip(new Uint8Array(decryptedCompressedBytes));
  }
}
```

### 2.4. Local Document Picker SQLite Signature Validator ([F-088](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-088-offline-local-db-export-document-picker-restore.md))

```typescript
// src/features/backup/services/LocalRestoreService.ts
export class LocalRestoreService {
  private static SQLITE_HEADER = 'SQLite format 3\0';

  /**
   * Validates that decompressed bytes match standard SQLite 3 binary header
   */
  static validateSqliteHeader(bytes: Uint8Array): boolean {
    if (bytes.length < 16) return false;
    const headerString = String.fromCharCode(...bytes.slice(0, 16));
    return headerString === this.SQLITE_HEADER;
  }
}
```

### 2.5. Storage Inspector & Integrity Maintenance ([F-083](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-083-sqlite-storage-metrics-integrity-inspector.md))

```typescript
// src/features/backup/services/StorageInspectorService.ts
import * as FileSystem from 'expo-file-system';
import { db } from '@/shared/db';
import { sql } from 'drizzle-orm';

export interface StorageMetrics {
  databaseFileSizeBytes: number;
  walFileSizeBytes: number;
  totalStorageBytes: number;
  isIntegrityOk: boolean;
}

export class StorageInspectorService {
  static async inspectStorage(): Promise<StorageMetrics> {
    const dbPath = `${FileSystem.documentDirectory}SQLite/bakecost.db`;
    const walPath = `${FileSystem.documentDirectory}SQLite/bakecost.db-wal`;

    const dbInfo = await FileSystem.getInfoAsync(dbPath);
    const walInfo = await FileSystem.getInfoAsync(walPath);

    const dbSize = dbInfo.exists ? (dbInfo.size ?? 0) : 0;
    const walSize = walInfo.exists ? (walInfo.size ?? 0) : 0;

    // Execute SQLite integrity check
    let isIntegrityOk = false;
    try {
      const result: any = await db.all(sql`PRAGMA integrity_check`);
      isIntegrityOk = result?.[0]?.integrity_check === 'ok';
    } catch {
      isIntegrityOk = false;
    }

    return {
      databaseFileSizeBytes: dbSize,
      walFileSizeBytes: walSize,
      totalStorageBytes: dbSize + walSize,
      isIntegrityOk,
    };
  }

  static async optimizeDatabase(): Promise<void> {
    await db.run(sql`PRAGMA wal_checkpoint(TRUNCATE)`);
    await db.run(sql`VACUUM`);
  }
}
```

---

## 3. Step-by-Step Implementation Guide

### Step 1: Cloudflare Worker API Gateway Setup
1. Configure Cloudflare Worker endpoint handling authentication:
   - Route `POST /api/backup/upload-url`: validates user auth token and issues pre-signed S3 `PUT` URL for target path `snapshots/{userId}/{timestamp}.enc`.
   - Route `GET /api/backup/snapshots`: queries R2 bucket metadata and returns array of latest 5 snapshots with timestamps and byte sizes.
   - Route `POST /api/backup/download-url`: generates pre-signed S3 `GET` URL for selected snapshot key.

### Step 2: Instant Manual Cloud Backup UI ([Screen 7.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md), [F-085](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md))
1. In `CloudBackupScreen.tsx`, render primary CTA button `[ ☁️ Создать облачную копию сейчас ]`.
2. When pressed:
   - Display progress bar with stages: *«1. Фиксация снимка БД»* ➔ *«2. Сжатие gzip»* ➔ *«3. Шифрование AES-256»* ➔ *«4. Загрузка в облако»*.
   - Call `BackupEngineService.generateEncryptedSnapshot()`.
   - Upload via `fetch(preSignedPutUrl, { method: 'PUT', body: encryptedBlob })`.
   - Show success card: *«Копия сохранена! Размер 142 КБ (исходная БД 850 КБ)»*.

### Step 3: Scheduled Night Background Backup ([F-086](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-086-scheduled-cloud-backup-pro-guard.md))
1. Register background task via `TaskManager.defineTask('BACKGROUND_NIGHT_BACKUP', async () => { ... })`.
2. Verify user has active `PRO` subscription license.
3. Check system conditions via `expo-battery` and `expo-network`:
   - Only execute if battery level $> 50\%$ or device is plugged in to charger.
   - Only execute over Wi-Fi connection (prevent cellular data charges).
4. Run snapshot creation and upload quietly; post local notification upon completion: *«Резервная копия успешно создана в 03:15»*.

### Step 4: 5-Snapshot History Rollback & Emergency Undo Guard ([F-087](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md))
1. Render list of last 5 available cloud snapshots with timestamps and sizes.
2. Tapping any snapshot triggers modal:
   - Prompts biometric verification via `expo-local-authentication`.
   - Mandates continuous 3-second hold on confirmation button: `[ Удерживайте 3 сек для восстановления ]`.
3. Before overwriting the database file:
   - System creates local backup file `emergency-pre-restore.db.gz`.
   - Decrypts incoming snapshot and overwrites SQLite file.
   - Validates `PRAGMA integrity_check`.
4. Renders top banner: *«База восстановлена. Если это была ошибка, нажмите [ Отменить откат ] в течение 7 дней»*.

### Step 5: Local File Export & DocumentPicker Restore ([F-088](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-088-offline-local-db-export-document-picker-restore.md))
1. Action `[ 📥 Экспортировать локальный файл (.db.gz) ]`:
   - Dumps database and compresses via `pako.gzip()`.
   - Opens native sharing sheet via `Sharing.shareAsync()`.
2. Action `[ 📤 Восстановить из локального файла ]`:
   - Launches `DocumentPicker.getDocumentAsync({ type: '*/*' })`.
   - Reads selected archive, decompresses, and runs `LocalRestoreService.validateSqliteHeader()`.
   - Rejects corrupt or invalid non-SQLite files with warning modal.

### Step 6: SQLite Storage Metrics & Defragmentation ([F-083](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-083-sqlite-storage-metrics-integrity-inspector.md))
1. Embed storage inspector widget into [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md).
2. Display storage meters: Database size, WAL size, Integrity health status.
3. Action `[ 🧹 Очистить и оптимизировать БД ]`: runs `StorageInspectorService.optimizeDatabase()`.

---

## 4. Edge Cases & Resilience

1. **Mid-Upload Connection Drop:** If network drops during S3 PUT, client file remains intact on local disk; upload fails gracefully with retry button without corrupting cloud snapshot history.
2. **Corrupted Snapshot File:** If cloud blob fails decryption (auth tag mismatch) or decompression, current active database is never touched.
3. **App Crash During Restore:** The `emergency-pre-restore.db.gz` file exists on disk independently of the main database file; app bootstrap checks integrity on startup and recovers if database file is 0 bytes.
4. **Hardware Key Loss on Device Migration:** Cloudflare Key Vault provides email/SMS OTP authentication fallback to restore the AES-256 master key on new devices.

---

## 5. Acceptance Criteria & Definition of Done (DoD)

### Acceptance Criteria
- [ ] **AC-18.1:** Snapshot generation successfully runs `VACUUM INTO`, gzip compression, and AES-256-GCM encryption.
- [ ] **AC-18.2:** Gzip compression reduces standard database dump size by $\ge 65\%$.
- [ ] **AC-18.3:** Pre-signed S3 upload to Cloudflare R2 executes without CORS or permission errors.
- [ ] **AC-18.4:** Scheduled night backup executes only when device is charging and connected to Wi-Fi.
- [ ] **AC-18.5:** Restoring a snapshot requires biometric authentication and 3-second hold-to-confirm.
- [ ] **AC-18.6:** Emergency snapshot `emergency-pre-restore.db.gz` is created atomically before database replacement.
- [ ] **AC-18.7:** DocumentPicker rejects files lacking valid SQLite 3 magic header bytes.
- [ ] **AC-18.8:** Database optimization performs `PRAGMA wal_checkpoint(TRUNCATE)` and `VACUUM` successfully.

### Definition of Done (DoD)
- Unit tests verify encryption/decryption round-trip fidelity with sample database binaries.
- Disaster recovery tested under simulated power cut and database corruption scenarios.
- All network interactions use SSL/TLS with zero plain-text credential leaks.
- Strict adherence to TypeScript typing and documentation standards.
