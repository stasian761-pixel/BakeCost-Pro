# Security Requirements V1 MVP: «BakeCost Pro»

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platform:** Android Mobile App (React Native / Expo SDK 52+, RuStore / Direct APK)  
> **Related Documents:**  
> * 📄 [V1 MVP Technical Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [Database Schema Registry: Develop/Data Base/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/README.md)  
> * 📄 [Concept & Mathematical Model: Marketing/Idea/idea-concept.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Idea/idea-concept.md)  
> * 📄 [Core Features Registry: Features/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md)  
> * 📄 [V1 MVP Screens Map: Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md)  

---

## 1. V1 MVP Security Architecture Manifesto

In the initial release of **BakeCost Pro (V1 MVP)**, an uncompromising paradigm is enforced: **100% Offline-First / Zero-Backend**.

The application is deliberately stripped of remote server infrastructure:
* **0 Business-Data Network Calls:** No Node.js/Go backend servers, no cloud PostgreSQL databases, and zero external APIs handling recipes, prices, or client records. (The sole optional exception for the closed alpha build is the non-blocking key-control pulse in `beta-access-service.ts` when `EXPO_PUBLIC_BETA_ACCESS_URL` is configured, transmitting strictly `{ key, deviceId, appVersion, stats: { dessertsCount, ordersCount, lastActiveAt } }` with zero PII).
* **0 Passwords & Remote Sessions:** The pastry chef does not sign up, enters no email or SMS OTPs, and creates no passwords. Cold boot is instantaneous ($<800$ ms).
* **0 Ad & Analytics Trackers:** No third-party tracking SDKs (Firebase, Yandex Metrica, Google Analytics, ad networks) degrading device performance or collecting telemetries.
* **100% Data Sovereignty:** All commercial secrets (formulations, ingredient prime costs, suppliers, client logs) remain exclusively within the device's isolated application sandbox.

### Threat Model for V1 MVP:
1. **Local SQLite Database Loss or Corruption:** Power failures, abrupt battery depletion during baking, schema corruption during migrations.
2. **Malicious Payload Injection via Manual Backup Import:** Attempts to restore malformed or altered JSON backup files.
3. **Home Address Leakage via Confectionery Photos:** Customer quotes inadvertently exposing GPS coordinates of home kitchens embedded in camera EXIF metadata.
4. **Commercial Secrets Exposure to Clients:** Accidental leakage of raw ingredient costs, baking shrinkage loss factors, and net margins on customer-facing quote cards or WhatsApp messages.
5. **QR Code Spoofing & SBP Account Errors:** Generation of invalid payment QR codes or incorrect bank/phone requisites for 50% booking deposits.
6. **Accidental Kitchen Destructive Actions:** Inadvertent touch inputs from wet hands, flour, or gloves deleting recipes or resetting the database.

---

## 2. Local Storage Security (Expo SQLite)

```mermaid
flowchart TD
    subgraph Sandbox ["App Sandbox"]
        subgraph Storage ["FileSystem.documentDirectory"]
            DB["SQLite DB: bakecost.db"]
            Photos["Photos Folder: dessert_photos/"]
            Snapshots["Crash Snapshots: emergency-backup.json"]
        end
        subgraph Engine ["Drizzle ORM Engine"]
            Pragma["PRAGMA foreign_keys = ON;"]
            Params["100% Parameterized SQL Queries"]
            Tx["ACID Recalculation Transactions"]
        end
    end

    Engine --> Storage
    Pragma --> DB
    Params --> DB
    Tx --> DB
```

### 2.1. Android Sandbox Isolation
* The database file `bakecost.db` resides strictly within private application storage:
  `${FileSystem.documentDirectory}SQLite/bakecost.db` (path `data/data/<package_name>/files/`).
* Other installed Android applications cannot access the database file at the OS level due to Linux DAC permissions.

### 2.2. Mandatory Foreign Key Enforcement
In mobile SQLite, foreign key constraints are disabled by default. To preserve referential integrity, every connection opened via `openDatabaseAsync(...)` **must immediately execute:**
```sql
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
```
This prevents orphaned records across `sub_recipe_items`, `dessert_components`, and `orders` when referenced items are deleted.

### 2.3. SQL Injection Defense
* All database interactions are executed strictly through **Drizzle ORM** with type-safe schemas.
* Raw string concatenations such as `db.execAsync("SELECT ... WHERE name = '" + input + "'")` are prohibited.
* All user inputs are sanitized through standard prepared statements and parameterized query tags.

### 2.4. Transactional Atomicity of Cascading Recalculation
Updating ingredient purchase prices in «Кладовая» triggers a cascading recalculation across dependent sub-recipes and finished desserts.
* The entire cascade is executed within a single ACID transaction:
  ```typescript
  await db.transaction(async (tx) => {
    // 1. Update ingredient unit cost
    // 2. Recalculate sub_recipes costs
    // 3. Recalculate desserts cost prices
  });
  ```
* If device power drops during recalculation, SQLite triggers an automatic `ROLLBACK` to the consistent pre-transaction state.

---

## 3. Backup Import & Export Security (JSON Backup & Restore)

In V1 MVP, backups are created as local JSON dumps via `expo-file-system` and exported via the native system sharing sheet `expo-sharing` (to Telegram "Saved Messages", WhatsApp, or cloud drives).

```mermaid
sequenceDiagram
    autonumber
    participant User as Pastry Chef
    participant UI as Settings Screen
    participant Validator as Zod Schema Validator
    participant FS as File System
    participant DB as SQLite DB

    User->>UI: Select bakecost-backup.json
    UI->>FS: Read file content
    UI->>Validator: Validate JSON against strict Zod schema
    alt Invalid Schema or Corrupted File
        Validator-->>UI: Error: malformed data structure
        UI-->>User: Alert «Некорректный файл бэкапа» (aborted)
    else Schema Fully Valid
        UI->>FS: Create emergency-backup.json snapshot
        UI->>DB: BEGIN TRANSACTION (Purge + Bulk Insert)
        alt Database Write Error
            DB-->>UI: Transaction Error
            UI->>DB: ROLLBACK
            UI->>FS: Restore from emergency-backup.json
            UI-->>User: Alert «Сбой импорта, данные сохранены»
        else Successful Write
            UI->>DB: COMMIT
            UI-->>User: Success «База восстановлена»
        end
    end
```

### 3.1. Zod Schema Validation
Before writing data to SQLite, incoming JSON backups must pass strict runtime validation:
```typescript
import { z } from "zod";

export const BackupSchema = z.object({
  version: z.number().int().min(1),
  exported_at: z.string().datetime(),
  bakery_settings: z.array(BakerySettingsSchema),
  ingredients: z.array(IngredientSchema),
  sub_recipes: z.array(SubRecipeSchema),
  sub_recipe_items: z.array(SubRecipeItemSchema),
  desserts: z.array(DessertSchema),
  dessert_components: z.array(DessertComponentSchema),
  orders: z.array(OrderSchema),
});
```
If the payload contains unrecognized keys, invalid data types, or injected scripts, the import aborts prior to opening the database transaction.

### 3.2. Path Traversal Mitigation
* Export and import paths are restricted strictly to `${FileSystem.documentDirectory}`.
* Filenames are sanitized; relative traversal characters `../`, shell metacharacters, and absolute system paths are rejected.

### 3.3. Safety Pre-Restore Snapshot
* Prior to replacing existing tables, the app automatically generates an emergency local snapshot:
  `${FileSystem.documentDirectory}emergency-pre-restore-backup.json`.
* If any step fails during import, the app automatically restores the pre-restore state.

---

## 4. Media File Security & Pastry Chef Privacy

### 4.1. Mandatory EXIF and GPS Sanitization
* **Vulnerability:** Chefs photograph baked goods at home. Raw photos taken with mobile cameras embed GPS coordinates in EXIF tags. Sharing quote cards with customers could expose the baker's residential address.
* **Remediation:** When selecting images via `expo-image-picker`, images are sanitized and re-encoded using `expo-image-manipulator`:
  ```typescript
  import * as ImageManipulator from "expo-image-manipulator";

  export async function sanitizeDessertPhoto(sourceUri: string): Promise<string> {
    const result = await ImageManipulator.manipulateAsync(
      sourceUri,
      [{ resize: { width: 1200 } }], // max width 1200px
      {
        compress: 0.8,
        format: ImageManipulator.SaveFormat.JPEG, // re-encoding strips EXIF metadata
      }
    );
    return result.uri;
  }
  ```
* Re-encoding to standard JPEG strips all embedded GPS coordinates and camera hardware identifiers.

### 4.2. File Format Whitelist & Memory Bounds
* Allowed image MIME types: strictly `image/jpeg` and `image/png`.
* Maximum source file size: 5 MB.
* Maximum stored image footprint in sandbox: $\le 350$ KB. This prevents Out Of Memory (OOM) crashes on entry-level devices with 2–3 GB RAM.

---

## 5. Commercial Trade Secret & Customer Privacy Protection (152-FZ)

### 5.1. Strict Isolation of Commercial Secrets in Quotes
BakeCost Pro calculates internal economic variables that **must never be disclosed to end customers**:
* Raw purchase prices for cream cheese, butter, and chocolate;
* Culinary loss percentages (10% bake shrinkage, 12% trimming);
* Pastry chef hourly labor wage rate;
* Exact packaging bundle cost (280 ₽);
* Net profit margin (30%–70%).

```mermaid
flowchart TD
    subgraph Engine ["Internal Calculator (Confidential)"]
        RawCost["Ingredient Cost"]
        Losses["Losses: 10% Bake, 12% Trim"]
        Packaging["Packaging 280 ₽"]
        Labor["Labor: 3.5 h × 400 ₽/h"]
        Margin["Margin 50%"]
    end

    subgraph Filter ["Data Isolation Layer (TypeScript Public DTO)"]
        PublicModel["DessertPublicQuoteDTO\n• Product Title\n• Agreed Weight (±150 g)\n• Fixed Retail Price\n• 50% Deposit Amount\n• Due Date & Time\n• SBP QR Code"]
    end

    subgraph Output ["Public Output"]
        PNG["PNG Quote Card (react-native-view-shot)"]
        WA["WhatsApp / Telegram Message Copy"]
    end

    Engine -.->|STRICTLY FORBIDDEN| Filter
    Filter --> PNG
    Filter --> WA
```

* **Architectural Boundary:** The rendering component (`QuoteCardView`) and messaging templates accept only the isolated DTO `DessertPublicQuoteDTO`. Prime costs, labor wages, and margins are excluded from the interface.

### 5.2. Customer Data Confidentiality (152-FZ Compliance)
* The orders registry (`orders`) maintains client names and phone numbers.
* Records are stored exclusively in the smartphone's local SQLite database.
* The application makes **zero network calls**. Customer records cannot be leaked to third parties or remote cloud servers.

---

## 6. Payment QR Code Security (Hybrid Mode: SBP & GOST)

The payment QR feature ([VF-010](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)) supports hybrid QR code generation for 50% booking deposits:

1. **Mode 1 (Default): Native SBP QR (NSPK c2c / c2b):**
   - The baker's phone number is validated with regex: `^\+7[0-9]{10}$`.
   - The bank member identifier is checked against NSPK SBP participant registries.
   - Generates standardized SBP URI payloads (`sbp://pay?...` / `https://qr.nspk.ru/...`).
2. **Mode 2 (Optional): Bank Account QR (GOST R 56042-2014 / ST00012):**
   - For sole proprietors and self-employed bakers using business bank accounts.
   - Field validation: `PersonalAcc` (exactly 20 digits), `BIC` (exactly 9 digits), `Name` (up to 160 characters).
   - Injection mitigation: sanitizing the delimiter `|` and applying `encodeURIComponent` to prevent parameter tampering.
3. **Deterministic Deposit Rounding:** The deposit amount is locked to 50% of the agreed cake price with standard whole-ruble rounding.
4. **Vector Rendering:** Rendered via `react-native-qrcode-svg` to eliminate compression artifacts and guarantee reliable scanning across Russian banking apps.

---

## 7. Kitchen Safety Ergonomics («Kitchen Guard»)

Working in kitchen environments involves messy hands, gloves, and screen smudges:
* **UI Debouncing:** 500 ms debounce applied to save, recalculate, and reset buttons to prevent duplicate triggers.
* **Two-Step Confirmation for Destructive Actions:** Deleting a dessert, recipe, or resetting the database requires modal confirmation with explicit impact warnings.
* **Haptic Feedback (`expo-haptics`):** Destructive actions trigger a distinct haptic pattern `Haptics.notificationAsync(NotificationFeedbackType.Warning)`.
* **Oversized Touch Targets:** Interactive controls measure $\ge 48 \times 48$ dp (core actions $\ge 56 \times 56$ dp) to prevent accidental mis-taps.

---

## 8. Factory Reset Procedure

To reset the application to its clean state (e.g. transferring the phone or starting fresh):
1. Close the active SQLite connection.
2. Remove files:
   - `${FileSystem.documentDirectory}SQLite/bakecost.db`
   - `${FileSystem.documentDirectory}SQLite/bakecost.db-wal`
   - `${FileSystem.documentDirectory}SQLite/bakecost.db-shm`
3. Recursively purge the photo directory `${FileSystem.documentDirectory}dessert_photos/`.
4. Delete temporary cache snapshots.
5. Re-initialize a fresh database with standard defaults (10% bake shrinkage, 12% trim, 280 ₽ packaging).

---

## 9. Security Checklist Matrix (Web vs. Offline-First NFR)

| Web Security Checklist Item | V1 MVP Status | Architectural Rationale / Implementation |
| :--- | :---: | :--- |
| **Password Hashing** | **N/A** | Zero-Auth architecture. No passwords or logins. |
| **Session Strategy & TTL** | **N/A** | No remote sessions. PRO license status is verified locally via `expo-secure-store` / MMKV. |
| **One-Time Token TTL (OTP)** | **N/A** | Remote OTP registration omitted. |
| **Row-Level Data Isolation** | **Enforced** | Physical isolation enforced by Android OS sandbox (Linux UID/GID). |
| **API Rate Limiting** | **N/A** | No remote API. Hardware-level 300 ms UI debounce enforced on the client. |
| **Security Headers (CSP, HSTS)** | **N/A** | Native mobile runtime without WebViews or web rendering. |
| **Webhook Signature Verification** | **N/A** | No incoming webhooks; digital signatures for purchases validated via RuStore SDK. |
