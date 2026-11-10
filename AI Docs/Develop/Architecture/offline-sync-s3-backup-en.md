# Offline-First Data Architecture, Cloud S3 Backup, and Serverless Key Vault

> **Status:** ✅ Approved  
> **Updated:** September 2026  
> **Section:** Develop / Architecture  
> **Target Platforms:** Android (Expo SQLite) / iOS (Expo SQLite)  
> **Related Screens:** [Screen 7.2 (Cloud Backup & S3)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen-en.md), [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)  
> **Related Features:** [F-085 (Instant Backup)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup-en.md), [F-086 (Auto Backup)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-086-scheduled-cloud-backup-pro-guard-en.md), [F-087 (Rollback & Undo)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard-en.md), [F-088 (Local Export)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-088-offline-local-db-export-document-picker-restore-en.md), [F-089 (Encryption & Vault)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-089-zero-knowledge-encryption-hardware-key-security-en.md)

---

## 1. Introduction and Architectural Goals

The **BakeCost Pro** data architecture adheres strictly to the **Zero-Backend / Serverless Offline-First** paradigm.

### Key Requirements:
1. **100% Offline Autonomy & 0 ms Latency:** All recipe calculation, inventory deduction, and order processing operations execute locally via embedded SQLite (Expo SQLite + Drizzle ORM). The application operates flawlessly in basement workshops and cold rooms without internet.
2. **Zero Server Maintenance Cost ($0/mo):** Eliminates permanent VPS/dedicated database instances (PostgreSQL/MySQL). Cloud sync and authentication utilize **Cloudflare Workers (Free Tier: 100,000 req/day)** and **Cloudflare R2 Object Storage (Free Tier: 10 GB, Zero Egress Fees)**.
3. **Zero-Friction Key Recovery:** Cloud databases are protected by **AES-256-GCM** encryption. To eliminate the 85% data loss rate caused by bakers losing 12-word mnemonic seed phrases, master key recovery is managed through a Serverless Key Vault verified by Email / SMS OTP.
4. **Child & Accidental Click Guard (Hold-to-Confirm & Pre-Restore Snapshot):** Any database rollback mandates a 3-second continuous press with progressive haptic feedback. Prior to restoring, an atomic `emergency-pre-restore.db.gz` snapshot is created, exposing a 1-tap Undo Rollback banner retained for 7 days.
5. **Data Ownership:** Manual local file exports are generated as standard unencrypted gzip SQLite archives (`.db.gz`), openable in third-party tools (*DB Browser for SQLite*), guaranteeing total platform independence.

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Client ["BakeCost Pro Mobile Client (Expo SDK 52)"]
        UI["UI / Screen 7.2 (Zustand)"]
        SQLite["Local SQLite DB (WAL Mode)"]
        Vacuum["VACUUM INTO temp.db statement"]
        Gzip["Streaming Compression pako / gzip"]
        Crypto["Client-Side WebCrypto AES-256-GCM"]
        Keychain["Hardware Enclave: iOS Keychain / Android KeyStore"]
        DocPicker["expo-document-picker / expo-sharing"]
    end

    subgraph Edge ["Serverless Cloudflare Layer ($0/mo)"]
        WorkerRouter["Cloudflare Worker API Gateway"]
        AuthModule["JWT / Token Verification"]
        S3Signer["S3 Pre-Signed PUT/GET Generator"]
        VaultService["Serverless Key Vault (KV Storage + HSM Wrap)"]
        EmailGateway["Resend API / SMS OTP Gateway"]
    end

    subgraph Storage ["S3 Object Storage"]
        R2["Cloudflare R2 Bucket (Zero Egress Fee)"]
        SnapshotFiles["Encrypted Snapshots: snapshots/UID/YYYY-MM-DD_HH-mm-ss.enc"]
    end

    %% Flow connections
    UI -->|Trigger Backup| SQLite
    SQLite -->|Atomic Dump| Vacuum
    Vacuum -->|Stream Bytes| Gzip
    Keychain -.->|Master Key K_db| Crypto
    Gzip -->|Plain Byte Stream| Crypto
    Crypto -->|Encrypted Binary Blob| UI

    UI -->|Request Pre-Signed URL| WorkerRouter
    WorkerRouter --> AuthModule
    AuthModule --> S3Signer
    S3Signer -->|Pre-Signed URL| UI

    UI -->|Direct HTTP PUT Blob| R2
    R2 --> SnapshotFiles

    %% Key Recovery
    UI <-->|Request / Verify OTP| WorkerRouter
    WorkerRouter <--> VaultService
    VaultService <-->|Dispatch 6-digit OTP| EmailGateway

    %% Local Export
    Gzip -->|Unencrypted .db.gz| DocPicker
```

---

## 3. Atomic Snapshot Creation Pipeline

### 3.1. Resolving SQLite WAL Lockups: `VACUUM INTO`
During active kitchen operation, SQLite functions in `PRAGMA journal_mode=WAL;`. Directly copying `bakecost.db` corrupts files or misses active writes residing in `bakecost.db-wal` and `bakecost.db-shm`.

**Solution:** Invoking SQLite's native statement:
```sql
VACUUM INTO '/var/mobile/.../cache/backup_temp.db';
```
> [!NOTE]
> `VACUUM INTO` in SQLite's C-library requires a raw POSIX filesystem path (without the `file://` scheme prefix). When obtaining paths via Expo `FileSystem.cacheDirectory`, ensure the `file://` prefix is stripped.

*Benefits:*
- Atomically produces a defragmented monolithic database file without locking UI threads or background writes.
- Flushes and consolidates WAL journal changes into the destination file.
- Decreases storage footprint through automatic page defragmentation.

### 3.2. Packing & Client-Side Encryption Algorithm

```typescript
// 1. Atomic extraction (strip file:// for native SQLite path)
const nativeTempPath = tempDbPath.replace(/^file:\/\//, '');
await db.run(sql`VACUUM INTO ${nativeTempPath}`);

// 2. Gzip compression (reduces size by 70-80%)
const dbBytes = await FileSystem.readAsStringAsync(tempDbPath, { encoding: 'base64' });
const compressed = pako.gzip(Uint8Array.from(atob(dbBytes), c => c.charCodeAt(0)));

// 3. AES-256-GCM Encryption
const iv = crypto.getRandomValues(new Uint8Array(12)); // 96-bit unique IV
const masterKey = await SecureStore.getItemAsync('bakecost_master_key');
const cryptoKey = await crypto.subtle.importKey(
  'raw',
  hexToBuffer(masterKey),
  { name: 'AES-GCM' },
  false,
  ['encrypt']
);

const cipherBuffer = await crypto.subtle.encrypt(
  { name: 'AES-GCM', iv, tagLength: 128 },
  cryptoKey,
  compressed
);

// Final Payload: [12-byte IV] + [Ciphertext with 16-byte GCM Auth Tag]
const finalPayload = new Uint8Array(iv.length + cipherBuffer.byteLength);
finalPayload.set(iv, 0);
finalPayload.set(new Uint8Array(cipherBuffer), iv.length);
```

### 3.3. Direct Cloudflare R2 Upload via Pre-Signed URL
The client never holds permanent S3 API keys.
1. The app issues an authorized request to Cloudflare Worker:
   `POST /api/backup/presigned-url` with user JWT.
2. Worker verifies token and generates a short-lived (15-min TTL) `PUT` Pre-Signed URL.
3. The app streams `finalPayload` directly into R2 over HTTP/3:
   `PUT https://<account-id>.r2.cloudflarestorage.com/bakecost-backups/snapshots/...`

---

## 4. Serverless Key Vault & Device Migration

### 4.1. The Device Migration Challenge
- **Challenge:** When moving to a new phone (Android $\rightarrow$ iOS) or recovering from a lost handset, the local master key $K_{db}$ in Secure Enclave/KeyStore is lost. Demanding users back up 12-word seed phrases leads to severe data loss.
- **Solution:** Cloudflare Worker Key Vault. During initial master key generation, the client encrypts $K_{db}$ under a server master secret (Wrapped Key Envelope) and stores it in Cloudflare Workers KV bound to a verified email or phone number.

### 4.2. OTP Verification & Key Retrieval Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Baker as Baker (New iPhone)
    participant App as BakeCost Pro App
    participant Worker as Cloudflare Worker (Key Vault)
    participant Resend as Email / SMS Gateway (Resend)
    participant KV as Cloudflare Workers KV

    Baker->>App: Taps "Restore from Cloud"
    App->>Worker: POST /api/vault/request-otp { destination: "maria@pastry.ru" }
    Worker->>Worker: Generates 6-digit OTP (5 min TTL)
    Worker->>KV: Stores hashed OTP: SHA-256(OTP + Salt)
    Worker->>Resend: Dispatches verification email
    Resend-->>Baker: Email: "Your BakeCost Pro code is: 482 915"
    Baker->>App: Inputs 482915 in 6-digit input
    App->>Worker: POST /api/vault/verify-otp { destination, code: "482915" }
    Worker->>KV: Checks hash and attempts limit (max 5)
    Worker->>KV: Retrieves encrypted Wrapped Key
    Worker->>Worker: Unwraps key using Worker master secret
    Worker-->>App: Returns K_db over secure TLS 1.3
    App->>App: Stores K_db in iOS Keychain
    App->>App: Downloads S3 snapshot, decrypts via AES-256-GCM and applies DB
    App-->>Baker: ✅ "Database restored successfully!"
```

### 4.3. API Endpoints Specification

| Method | Endpoint | Description | Security |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/backup/presigned-url` | Issues time-limited Pre-Signed URL for `PUT` or `GET` | Bearer JWT, Rate Limit 30 req/min |
| `GET` | `/api/backup/snapshots` | Lists available snapshot metadata for user | Bearer JWT |
| `POST` | `/api/vault/register-key` | Binds encrypted master key to email/phone | Bearer JWT + 1-time OTP verification |
| `POST` | `/api/vault/request-otp` | Requests 6-digit OTP for key restoration | Rate Limit: 1 req per 60s per IP/account |
| `POST` | `/api/vault/verify-otp` | Verifies OTP and returns master key $K_{db}$ | Constraint: Max 5 failed attempts |

---

## 5. Accidental Rollback Guard (Hold-to-Confirm & Pre-Restore Guard)

### 5.1. Accidental Trigger Threats
In kitchen environments, wet fingers, touchscreen wipes, or children playing with the phone can trigger an accidental database rollback. Permanent loss of daily orders cannot be tolerated.

### 5.2. Two-Tier Safety Guard:
1. **Hold-to-Confirm (3 Seconds) with Haptic Feedback:**
   - The rollback button `[ 📥 Rollback ]` requires continuous 3000 ms pressure.
   - A radial SVG progress ring visually animates around the button (`strokeDashoffset`).
   - Every 500 ms, the device emits a tactile tick `Haptics.impactAsync(Light)`, concluding at 3000 ms with `Haptics.notificationAsync(Success)`.
   - Releasing early (e.g. at 2.9s) instantly cancels the operation and resets progress.
2. **Atomic Pre-Restore Snapshot (`emergency-pre-restore.db.gz`):**
   - Prior to overwriting `bakecost.db`, the app automatically clones current state into:
     `${FileSystem.documentDirectory}/snapshots/emergency-pre-restore.db.gz`.
   - A sticky undo banner appears:
     *"Database rolled back to version from [Date]. Mistake? [ ↩️ Undo Rollback ]"*.
   - Both banner and backup snapshot are preserved for **7 days**.

---

## 6. Cloud S3 vs Local Export Matrix

| Parameter | Cloud S3 / R2 Backups | Local File Export |
| :--- | :--- | :--- |
| **File Format** | `.enc` (binary encrypted container) | `.db.gz` / `.sqlite` (open standard) |
| **Encryption** | **AES-256-GCM** (Zero-Knowledge client-side) | **None** (Explicit data ownership requirement) |
| **Decryption Key** | Hardware $K_{db}$ + Serverless Vault OTP | Not required |
| **Primary Use Case** | Automated schedule, device recovery | Manual backup, inspection in *DB Browser for SQLite* |
| **Target Destination**| Cloudflare R2 Object Storage | Local Files / Downloads / iCloud Drive / SD |
| **Integrity Check** | GCM Auth Tag | Gzip CRC32 header |

---

## 7. Cost Analysis & Free Tier Scaling ($0/mo)

| Component | Tier | Free Allowance | Expected Usage for 5,000 Bakers | Monthly Cost |
| :--- | :--- | :--- | :--- | :--- |
| **Cloudflare Workers** | Free Plan | 100,000 req / day | ~15,000 req / day | **$0.00** |
| **Cloudflare R2** | Free Plan | 10 GB storage, 10M read ops | ~8 GB (avg 1.5 MB DB, 5 snapshots/user) | **$0.00** |
| **Egress Bandwidth** | Cloudflare R2 | Unlimited free egress | ~15 GB / month | **$0.00** |
| **Resend Email API** | Free Plan | 3,000 emails / month (100/day) | ~40 emails / day (signups + migrations) | **$0.00** |
| **TOTAL:** | — | — | — | **$0.00 / month** |
