# Security Requirements: «BakeCost Pro» (Full Ecosystem)

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platforms:** Cross-platform mobile app Android (RuStore / Google Play) and iOS (App Store) + Serverless Edge (Cloudflare Workers / R2)  
> **Related Documents:**  
> * 📄 [Technology Stack: Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [Cloud Backup Architecture: Develop/Architecture/offline-sync-s3-backup.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)  
> * 📄 [Database Schema: Develop/Data Base/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/README.md)  
> * 📄 [Product Concept: Marketing/Idea/idea-concept.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Idea/idea-concept.md)  
> * 📄 [Voice Kitchen Assistant: Features/voice-kitchen-assistant.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/voice-kitchen-assistant.md)  
> * 📄 [Application Screens Map: Screens/Readme.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md)  

---

## 1. Architectural Context and Threat Model

Unlike traditional web applications featuring a centralized backend database, the **BakeCost Pro** architecture relies on the **Zero-Backend / Offline-First + Encrypted Cloud S3 Backup** pattern. The pastry chef's smartphone serves as the primary and single trusted source of truth.

### Security Component Stack:
* **Client:** React Native (Expo SDK 52+, New Architecture) + TypeScript strict.
* **Local Database:** Expo SQLite (WAL Mode + FTS5) + Drizzle ORM.
* **Hardware Cryptography:** `expo-secure-store` (Android KeyStore / iOS Keychain).
* **Serverless Edge Gateway ($0/mo):** Cloudflare Workers (TypeScript) + Serverless Key Vault.
* **Object Storage:** Cloudflare R2 Storage (S3-compatible, Zero Egress Fees).
* **On-Device Modules:** Google ML Kit Text Recognition / Apple Vision (`expo-text-extractor`), On-Device STT/TTS (`expo-speech-recognition`, `expo-speech`).

### Threat Model:
1. **Physical Device Compromise:** Unauthorized physical access to an unlocked smartphone in a kitchen workspace.
2. **Cloud S3 Storage Breach:** Leakage of backup objects from storage buckets must never disclose proprietary recipes or client records (Zero-Knowledge client encryption).
3. **Leakage of Commercial Trade Secrets:** Disclosure of raw ingredient costs, recipe batch ratios, or pastry chef margin percentages to customers when sharing quotes.
4. **Personal Data Breach (152-FZ / GDPR):** Customer names, phone numbers, and delivery addresses.
5. **Geolocation Leakage via Dessert Photos:** Publishing cake photographs containing embedded EXIF/GPS metadata pointing to the confectioner's home kitchen address.
6. **Payment Credentials Hijacking (QR-Hijacking):** Tampering with SBP banking details in the generated deposit QR code.
7. **Unauthorized Serverless API Access:** Brute-force attacks against OTPs, DoS, and IDOR attacks targeting Pre-Signed URLs.

---

## 2. Authentication and Key Management

```mermaid
flowchart TD
    subgraph Client ["Mobile Client (Expo SDK 52)"]
        Guest["Autonomous Guest Login (Offline)"]
        OAuth["Multi-Login: Apple ID, VK ID, Yandex ID, Google ID"]
        SecureStore["Hardware Enclave: expo-secure-store\n(iOS Keychain / Android KeyStore)"]
        MasterKey["Database Encryption Master Key K_db (AES-256)"]
        Tokens["JWT Access Token (15 min) + Refresh Token (30 days)"]
    end

    subgraph Edge ["Cloudflare Workers Edge ($0/mo)"]
        AuthWorker["Auth Gateway (JWT / OAuth Validation)"]
        Vault["Serverless Key Vault (KV Storage + HSM Wrap)"]
        OTP["OTP Generator (Email Resend / MailChannels, 0 ₽)"]
    end

    Guest -->|Local DB Initialization| SecureStore
    SecureStore -->|Client Generation| MasterKey
    OAuth -->|Exchange Code for Token| AuthWorker
    AuthWorker -->|Session Issuance| Tokens
    Tokens --> SecureStore
    MasterKey -.->|Encrypted Backup Export| Vault
    OTP -.->|Verification Code for Restore| Vault
```

### 2.1. Local Guest Mode (Zero-Friction Offline Auth)
* On first launch, the application **requires no registration, password entry, or SMS verification**.
* The local SQLite database initializes instantaneously ($<800$ ms).
* A unique local cryptographic device identifier `local_user_uuid` is generated via WebCrypto: `crypto.randomUUID()`.
* The database encryption master key $K_{db}$ is generated on-device using a cryptographically secure PRNG (`crypto.getRandomValues(new Uint8Array(32))`) and stored strictly within the hardware-backed `expo-secure-store`.

### 2.2. Multi-Authentication and Cloud Profile
* Connecting a cloud profile (for synchronization and switching devices):
  - **iOS:** Apple ID (`expo-apple-authentication`).
  - **Android / Cross-platform:** VK ID, Yandex ID, Google ID (`expo-auth-session`).
* Exchanging OAuth authorization codes for user sessions takes place on the Cloudflare Workers edge gateway.
* Storing passwords in the cloud is eliminated (Passwordless architecture).

### 2.3. Sessions and Access Tokens
* **Access Token (JWT):**
  - Signed using **EdDSA (Ed25519)** or **RS256** on Cloudflare Workers.
  - Contains claims: `sub` (user UID), `role` (Free / PRO), `exp`, `iat`.
  - Time-To-Live (TTL): **15 minutes**.
* **Refresh Token:**
  - Cryptographically random string: `crypto.randomBytes(32).toString('hex')`.
  - Time-To-Live (TTL): **30 days** with rolling extension on active sessions.
  - Stored inside `expo-secure-store`.
  - When logging out on a device, the Refresh Token is invalidated immediately in Cloudflare KV.

### 2.4. One-Time Passwords (OTP) for Serverless Key Vault
To restore the master key $K_{db}$ when migrating data to a new smartphone without mnemonic seed phrases, a 6-digit OTP is used:
* **Delivery Channel:** Strictly **Email** via the zero-cost serverless gateway **Cloudflare MailChannels / Resend API** (0 ₽ SMS overhead).
* **Generation:** Cryptographically secure 6 digits via `crypto.getRandomValues`.
* **Storage:** Cloudflare KV with flag `used: false`.
* **TTL:** Strictly **10 minutes**.
* **Rate Limits:** **Maximum 3 failed attempts**, after which the token is invalidated.
* **Single Use:** Upon successful validation, the token is marked used immediately (`used: true`) and purged.

---

## 3. Cryptography and Local Data Protection

### 3.1. Expo SQLite Local Database Protection
1. **Directory Isolation:** The database file `bakecost.db` is stored inside the application sandbox: `${FileSystem.documentDirectory}SQLite/bakecost.db`. Access by other apps without root privileges is blocked by the operating system.
2. **Relational Integrity Activation:**
   ```sql
   PRAGMA foreign_keys = ON;
   PRAGMA journal_mode = WAL;
   PRAGMA synchronous = NORMAL;
   ```
3. **SQL Injection Protection:** 100% of queries are compiled through Drizzle ORM using parameterized statements. Direct concatenation of user input into raw SQL strings is strictly prohibited.

### 3.2. Client-Side Database Snapshot Encryption Before S3 Upload (Zero-Knowledge)
Cloudflare R2 receives only an encrypted binary blob. The cloud server has zero access to recipe formulations or financial calculations.

```typescript
// Database snapshot encryption algorithm specification:
// 1. Atomic database copy creation: VACUUM INTO temp.db
// 2. Gzip compression via pako
// 3. AES-256-GCM encryption via WebCrypto

async function encryptDatabaseSnapshot(
  gzipBuffer: Uint8Array,
  masterKey: CryptoKey
): Promise<{ encryptedBlob: Uint8Array; iv: Uint8Array }> {
  // Unique 12-byte (96-bit) initialization vector per backup
  const iv = crypto.getRandomValues(new Uint8Array(12));
  
  const encrypted = await crypto.subtle.encrypt(
    {
      name: "AES-256-GCM",
      iv: iv,
      tagLength: 128, // 128-bit authentication tag (tamper-proofing)
    },
    masterKey,
    gzipBuffer
  );

  return {
    encryptedBlob: new Uint8Array(encrypted),
    iv: iv,
  };
}
```

### 3.3. Manual Database Import Protection (Pre-Restore Guard)
When manually importing a `.db` or `.db.gz` file via `expo-document-picker`:
1. **Magic Bytes Validation:** Inspection of the initial 16 bytes. Strict verification of SQLite header: string `SQLite format 3\000` (hex: `53 51 4c 69 74 65 20 66 6f 72 6d 61 74 20 33 00`) or gzip magic bytes (`1F 8B`).
2. **Path Traversal Protection:** The file path is cleaned using regular expressions, stripping `../` sequences and absolute root paths.
3. **Automatic Safety Snapshot (Undo Rollback):** Prior to replacing the active database, a local fallback snapshot `emergency-pre-restore.db.gz` is created automatically.
4. **Accidental Action Prevention:** The restore screen enforces a **3-second Hold-to-Confirm** button press with progressive haptic feedback via `expo-haptics`.

---

## 4. Cloud Storage Protection (Cloudflare R2) and Edge API

```mermaid
sequenceDiagram
    autonumber
    participant App as BakeCost Pro Client
    participant Worker as Cloudflare Worker API
    participant R2 as Cloudflare R2 Bucket

    App->>Worker: POST /api/backup/upload-url (JWT Bearer)
    Note over Worker: Validate JWT: sub = UID, exp, role
    Note over Worker: Check rate limit: 1 backup per 5 min
    Worker->>Worker: Generate S3 Pre-Signed PUT URL<br/>Path: snapshots/{UID}/{timestamp}.enc<br/>TTL: 15 minutes
    Worker-->>App: { uploadUrl, key, expiresAt }
    App->>R2: PUT /snapshots/{UID}/{timestamp}.enc (Encrypted Blob)
    Note over R2: Direct streaming to bucket (Zero Egress Fee)
    R2-->>App: 200 OK (ETag)
    App->>Worker: POST /api/backup/commit { key, size, checksum }
    Worker-->>App: { status: "committed" }
```

### 4.1. S3 Bucket Privacy
* The Cloudflare R2 bucket is configured as **strictly private**.
* Public HTTP access is disabled (No Public Bucket Access).
* The client application **never receives master S3 credentials (AWS_ACCESS_KEY_ID / SECRET)**. Access is granted solely via short-lived, single-use Pre-Signed URLs.

### 4.2. Path Isolation and IDOR Prevention
* Pre-Signed URLs are generated strictly following the path template:
  `snapshots/${session.user.id}/${snapshotTimestamp}.enc`
* The Pre-Signed URL request verifies that:
  `session.user.id === requested_path.user_id`. A client cannot request a read or write URL for another user's snapshot.

### 4.3. File Upload Constraints and Limits
* **Maximum Database Snapshot Size:** 15 MB (sufficient for 50,000+ recipes and orders). Requests exceeding `content-length > 15MB` are rejected by the gateway prior to generating a Pre-Signed URL.
* **Format Whitelist:** Strictly `.enc` (AES-GCM binary encrypted snapshot).

---

## 5. Media Asset and Pastry Chef Geolocation Protection

Confectioners often photograph cakes at home using mobile cameras and upload them to construct catalogs and client quotes.

### 5.1. Mandatory EXIF / GPS Metadata Scrubbing
* **Threat:** Modern smartphones record accurate GPS coordinates within EXIF image headers (the confectioner's home residential address). Generating PNG quotes and sharing them via messaging apps risks publishing these coordinates.
* **Requirement:** Every photo acquired via `expo-image-picker` must be processed through the `expo-image-manipulator` pipeline:
  ```typescript
  // Metadata scrubbing and hardware compression
  const sanitizedImage = await ImageManipulator.manipulateAsync(
    pickerResult.assets[0].uri,
    [{ resize: { width: 1200 } }], // width bound
    { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
  );
  // Expo manipulator strips all EXIF/GPS geotags
  ```
* Storage of optimized photos: local folder `${FileSystem.documentDirectory}dessert_photos/`.
* File size ceiling: $\le 350$ KB per photo.

---

## 6. Privacy of On-Device AI / ML Technologies

The application fundamentally avoids transmitting audio streams or receipt photographs to external cloud services (such as OpenAI Whisper, Yandex SpeechKit, or external OCR APIs).

### 6.1. Voice Assistant «Hands-Free Кухня»
* **STT (Speech-to-Text):** The `expo-speech-recognition` module leverages native offline OS speech engines (Android SpeechRecognizer / Apple SFSpeechRecognizer).
* Audio streams are processed entirely within device RAM and **are never written to disk or transmitted across the network**.
* Parsing voice commands (*«Добавь масло 200 грамм»*) is performed by a local deterministic regex parser on JavaScript Hermes.

### 6.2. On-Device Receipt OCR
* **Library:** `expo-text-extractor` powered by Google ML Kit Text Recognition (Android) and Apple Vision Framework (iOS).
* 100% processing on device silicon without requiring internet connectivity.
* **Sanitization of Recognized Text:** Financial credentials on retail receipts (customer payment card numbers, fiscal data, cashier names) are never persisted to the database. Only parsed commercial line items (item name, weight, price) are stored in `receipt_scans`.

---

## 7. Trade Secret and SBP Payment Security

### 7.1. Trade Secret Isolation During Client Quote Generation
The calculator interface manages confidential financial metrics:
* Raw ingredient purchase prices;
* Baking shrinkage (10%) and trimming loss (12%);
* Confectioner hourly labor rate (e.g. 400 ₽/hour);
* Kitchen oven depreciation;
* Net margin percentage (30%–70%).

```mermaid
flowchart LR
    subgraph Private ["Internal Financial Engine (Private)"]
        Cost["Raw Ingredients + Shrinkage + Packaging + Labor"]
        Margin["Pastry Chef Margin %"]
    end

    subgraph DTO ["Sanitized Public DTO"]
        CleanData["Dessert Title\nAgreed Weight (±150 g)\nOrder Final Price\n50% Deposit Amount\nHandover Date & Time\nVector SBP QR"]
    end

    subgraph Export ["Public Export (Messengers)"]
        PNG["PNG Card (view-shot)"]
        Text["Text Template (Max/WA/TG)"]
    end

    Private -.->|FILTERING: Cost and margin stripped| DTO
    DTO --> Export
```

* **Requirement:** The quote rendering component (`react-native-view-shot`) and messenger text generator accept a **strictly isolated Public DTO**. Passing cost objects into the rendering component is prohibited at the TypeScript type level.

### 7.2. Payment QR Code Protection (Hybrid SBP & GOST Modes)
The deposit payment QR code generator ([F-011](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow.md)) supports two operation modes:
1. **SBP NSPK Mode (Default, c2c / c2b):**
   * Strict phone number validation: `^\+7[0-9]{10}$`.
   * SBP participating bank identifier validation against the official NSPK whitelist.
   * Deposit amount validation: rigid locking (50% of agreed dessert total).
   * Special character injection protection: parameter URL encoding when assembling `sbp://` / `qr.nspk.ru` URLs.
2. **Bank Account Mode (GOST R 56042-2014 / ST00012):**
   * Optional for confectioners registered as sole proprietors (ИП) or self-employed with business bank accounts.
   * Validation of 20-digit settlement account numbers and 9-digit BIK routing codes.
   * Escaping delimiter pipes `|` to guard against parameter injection.

### 7.3. Subscription Purchase Verification (In-App Purchases)
* **Android (Russia):** `react-native-rustore-billing` — cryptographic verification of purchase receipt signatures via a Cloudflare Worker edge function using the RuStore public RSA key.
* **iOS / Global:** Verification of Apple StoreKit receipts via RevenueCat SDK integrated with server-side App Store Server API v2.
* Local tampering protection: subscription state is signed cryptographically within the session token.

---

## 8. Rate Limiting and Serverless API Security

The Cloudflare Workers edge gateway enforces strict Rate Limiting keyed by IP and `user_id`. When limits are exceeded, HTTP **429 Too Many Requests** is returned along with a `Retry-After` header.

| Endpoint | Limit | Time Window | Key |
| :--- | :---: | :---: | :--- |
| **Key Vault OTP Request** | 3 requests | 15 minutes | `IP + user_id` |
| **OTP Verification** | 3 attempts | 10 minutes | `user_id` |
| **S3 Pre-Signed PUT URL Generation** | 12 requests | 1 hour | `user_id` |
| **S3 Pre-Signed GET URL Request** | 20 requests | 1 hour | `user_id` |
| **Session Token Refresh** | 10 requests | 1 hour | `user_id` |

---

### 8.1. Serverless API Security Headers
All responses from the Cloudflare Workers edge gateway include standard security headers:
* `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` (enforced TLS 1.3);
* `X-Content-Type-Options: nosniff` (MIME-sniffing prevention);
* `X-Frame-Options: DENY` (Clickjacking mitigation);
* `Referrer-Policy: strict-origin-when-cross-origin`;
* `Access-Control-Allow-Methods: GET, POST, OPTIONS`;
* `Access-Control-Allow-Headers: Authorization, Content-Type`.

---

## 9. Webhooks and External Service Integrations

Inbound webhooks from RuStore Billing, YooKassa, and RevenueCat are processed by the edge gateway:
1. **HMAC Signature Verification:** Prior to parsing request bodies, the gateway computes an HMAC-SHA256 digest of the raw request payload (`rawBody`) using the webhook secret key and compares it against signature headers (`X-Signature` / `Digest`).
2. **Replay Attack Mitigation:** Verifying webhook timestamps (`timestamp` within a 5-minute threshold) and deduplicating events by `event_id` in Cloudflare KV.
3. Requests with invalid signatures are rejected immediately with HTTP **400 Bad Request** without explanatory error details.

---

## 10. Secrets and Environment Management

* No secret keys in mobile source code or committed `.env` files.
* Client build credentials and variables are injected via **Expo EAS Secrets** (encrypted at the EAS CLI tier).
* Edge gateway secrets on Cloudflare Workers are configured via the Cloudflare dashboard or `wrangler secret put`:
  - `JWT_SIGNING_PRIVATE_KEY` (Ed25519 PEM)
  - `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`
  - `RUSTORE_PUBLIC_KEY`
  - `REVENUECAT_WEBHOOK_SECRET`
  - `RESEND_API_KEY` (for recovery Email OTPs)
* Environment separation: isolated storage buckets and API credentials for `staging` and `production`.

---

## 11. Personal Data Protection (152-FZ & GDPR) and Data Erasure

### 11.1. Localization and Zero-Knowledge Architecture (152-FZ)
1. All customer personal data handled by the confectioner (full names, phone numbers, delivery addresses, allergen profiles) is stored **strictly on the user's mobile device within the Russian Federation** in local SQLite.
2. Cloudflare R2 receives exclusively an anonymized binary blob encrypted on-device via AES-256-GCM.
3. **No Keys on Server:** The decryption master key $K_{db}$ is generated on-device and stored within the hardware enclave `expo-secure-store`. Without the key, cloud backup blobs represent pseudorandom noise and cannot identify data subjects.
4. All terms of data handling are codified in public terms and privacy policies upon app store publication.
5. The application avoids third-party tracking libraries (Firebase, Google Analytics), eliminating uncontrolled data leaks.

### 11.2. Complete Data Deletion Procedure ("Right to Be Forgotten")
When the user triggers the in-app «Удалить аккаунт и все данные» action:
1. **On-Client (Immediate):**
   - Physical deletion of SQLite files: `bakecost.db`, `bakecost.db-wal`, `bakecost.db-shm`.
   - Purging dessert photograph directories.
   - Clearing `expo-secure-store` (master key $K_{db}$ and session tokens are destroyed).
   - Resetting all flags in `react-native-mmkv`.
2. **In Cloudflare Cloud (Within 60 Seconds):**
   - Purging all user snapshot objects in R2: `snapshots/${userId}/*`.
   - Purging user keys in Serverless Key Vault.
   - Invalidating all active Refresh Tokens in KV.
3. **Fiscal Record Retention:** Financial records regarding subscription purchases (payment ID, amount, timestamp, tax status) are archived in an isolated table for 5 years per Russian fiscal requirements (54-FZ and Tax Code), while personal user identifiers are completely severed (`user_id -> NULL`).

---

## 12. Security Checklist Compliance Matrix

| Web Checklist Requirement | Target Architecture Status | Implementation in BakeCost Pro |
| :--- | :---: | :--- |
| **Password Hashing** | **N/A** | Passwordless architecture: OAuth 2.0 (Apple, VK, Yandex) + recovery OTP. No user passwords stored. |
| **Session Storage Strategy** | **Implemented** | JWT Access Token (15 min, Ed25519) + Refresh Token (30 days in `expo-secure-store` / KeyStore) + Cloudflare KV. |
| **One-Time Token TTL** | **Implemented** | 6-digit Email OTP (10 min, max 3 attempts); Pre-Signed URLs for Cloudflare R2 (15 min). |
| **Row-Level Data Isolation** | **Implemented** | Client: OS sandbox. Cloud: R2 path isolation `snapshots/${user_id}/` validated against JWT claim `sub == requested_user_id`. |
| **API Rate Limiting** | **Implemented** | Cloudflare Workers Rate Limiting: OTP (3 per 15 min), S3 PUT (12 per hour), Refresh (10 per hour). |
| **Security Headers** | **Implemented** | HSTS (max-age 1 year), nosniff, DENY frame-options, strict-origin referrers across all Edge Worker responses. |
| **Webhook Signature Verification** | **Implemented** | HMAC-SHA256 signature validation of raw request bodies from RuStore, YooKassa, and RevenueCat with replay prevention. |
