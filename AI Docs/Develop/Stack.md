# Technology Stack: «BakeCost Pro» (Android / iOS)

> **Status:** ✅ Approved and Confirmed  
> **Updated:** September 2026  
> **Target Platforms:** Parallel cross-platform development for **Android** (RuStore / Google Play) and **iOS** (App Store)  
> **Development Format:** Solo Vibe-Coding (1.5–2 hours per day)  
> **Core Architectural Pattern:** **Offline-First + Cloud S3 Backup** (100% instant zero-latency kitchen operation + bulletproof backup with zero baseline server costs $0/month)  

---

## 1. Architectural Concept and Topology Diagram

The application is structured around local on-device execution for all computations. The pastry chef's smartphone is the sole authoritative primary source of truth. Disaster recovery backups and cross-device synchronization leverage S3-compatible object storage and serverless edge functions (Cloudflare Workers + R2).

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                           BakeCost Pro Mobile Client                             │
│                      React Native (Expo SDK 52+) + TypeScript                    │
├─────────────────────────────────────────┬────────────────────────────────────────┤
│           Interface & Navigation        │          Specialized Modules           │
│ • Expo Router v4 (file-based routing)   │ • On-Device Receipt OCR (expo-text-ext)│
│ • NativeWind v4 (Tailwind CSS)          │ • Fuzzy Catalog Search (fuse.js)       │
│ • Lucide Icons + Reanimated + Gestures  │ • Voice Assistant (STT / TTS)          │
│ • High-Speed Flag Cache (MMKV)          │ • Vector SBP QR Code (react-native-svg)│
│ • Kitchen UI (Keep-Awake, timers)       │ • Estimate Generator (view-shot+share) │
│ • Order Deadlines & Dates (dayjs)       │ • Financial Reporting (write-excel-file│
├─────────────────────────────────────────┼────────────────────────────────────────┤
│          Local Engine (Offline)         │          Security & Storage            │
│ • Expo SQLite (WAL Mode + FTS5 search)  │ • Hardware Enclave: expo-secure-store  │
│ • Drizzle ORM (TypeSafe schemas)        │ • Multi-Auth: expo-auth-session        │
│ • Zustand (reactive calculators)        │ • Media: expo-image + manipulator      │
│ • 0 ms cascading repricing latency      │ • Files: expo-file-system + doc-picker │
└────────────────────┬────────────────────┴───────────────────┬────────────────────┘
                     │                                        │
                     ▼                                        ▼
       ┌───────────────────────────┐            ┌────────────────────────────┐
       │   Local Backup Pipeline   │            │   Serverless Cloud ($0/mo) │
       ├───────────────────────────┤            ├────────────────────────────┤
       │ 1. SQLite VACUUM INTO     │   HTTPS    │ • Cloudflare Workers (API) │
       │ 2. Streaming gzip (pako)  │◄──────────►│ • Cloudflare R2 Storage    │
       │ 3. Client AES-256-GCM     │  Pre-Signed│ • Encrypted Snapshots      │
       │ 4. Local .db.gz archive   │    URL     │ • Serverless Key Vault     │
       └───────────────────────────┘            └────────────────────────────┘
```

---

## 2. Baseline Technology Stack

| Layer | Technology | Version / Specification | Purpose and Rationale |
| :--- | :--- | :--- | :--- |
| **Framework** | **React Native (Expo SDK 52+)** | SDK 52+ (New Architecture / Bridgeless) | Single unified codebase for Android and iOS. EAS Build support (cloud iOS compilation without local Mac hardware at inception). |
| **Language** | **TypeScript** | 5.x (strict mode) | Strict type safety for confectionery domain models: gram weights, recipe shrinkage losses, food costs, taxes (NPD 4%/6%). |
| **Navigation** | **Expo Router** | v4+ | File-system based routing (comparable to Next.js App Router). Clean structure for tab bars, modals, and nested route stacks. |
| **Navigation Primitives** | `react-native-safe-area-context` + `react-native-screens` | ~5.0.0 / ~4.4.0 | Mandatory peer dependencies for `expo-router` v4 and Serene UI notch/insets layout. |
| **Styling** | **NativeWind v4** | Tailwind CSS v3/v4 | Rapid development of adaptive mobile layouts with large touch targets (`>= 48dp`) designed for kitchen environments. |
| **Local Database** | **Expo SQLite** | WAL Mode (`journal_mode=WAL`) | Embedded database directly on device filesystem. 100% offline, zero network latency, **FTS5** virtual tables for search under $<15$ ms. |
| **ORM** | **Drizzle ORM** | TypeSafe ORM | Type-safe schema declarations, automated migration generation, lightweight bundle footprint, zero runtime overhead. |
| **State Management**| **Zustand** | Reactive selectors | Calculator state management (multi-tier dessert assembly, margin sliders, recipe gram weight steppers). |
| **Interactive Sliders** | `@react-native-community/slider` | ^4.5.x | **Critical:** Slider is no longer part of RN Core. Essential for margin simulator (20%–70%, [F-006](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-006-margin-tax-profit-simulator.md), [Task 08](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Tasks/task-08-composite-dessert-costing-engine.md)) and shrinkage losses ([F-004](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-004-culinary-loss-shrinkage-presets.md)). |
| **Fast Cache** | **react-native-mmkv** | High-performance KV store | Synchronous access ($<1$ ms) to onboarding flags (`onboarding_completed`), feature tutorial states, and Spotlight hints. |

---

## 3. Specialized Functional Modules

### 3.1. Messenger Estimate Compilation & Vector SBP QR Code
* **Libraries:** `react-native-view-shot` + `expo-sharing` + `react-native-qrcode-svg` + `react-native-svg` + `expo-clipboard` + `expo-media-library`.
* **Workflow:**
  1. App renders visual estimate component (dessert photo, title, weight $\pm 150$ g, retail price, 50% SBP deposit, due date).
  2. `react-native-qrcode-svg` produces a vector NSPK/SBP standard payment QR code with razor-sharp contours (300 DPI), readable by Russian mobile banking apps directly from the screen or saved graphic.
  3. `react-native-view-shot` compiles the component offscreen into a high-resolution PNG image ($1080 \times 1350$ px, 4:5 aspect ratio).
  4. `expo-sharing` triggers the native OS Share Sheet for transmission into **Max** messenger, Telegram, WhatsApp, VK.
  5. `expo-clipboard` copies a formatted text summary with emoji into the system clipboard with a single tap.
  6. `expo-media-library` saves the generated card directly to the device photo library under album «BakeCost».

---

### 3.2. Hands-Free Voice Culinary Assistant («Hands-Free Кухня»)
Critical operational feature when the baker's hands are dusted with flour, butter grease, or chocolate glaze.

* **Speech-to-Text (STT):**
  - Module: `expo-speech-recognition` (or `@react-native-voice/voice`).
  - Utilizes native iOS and Android on-device speech engines without incurring external API costs.
  - Robust recognition of spoken Russian amidst noisy background kitchen environments.
* **Text-to-Speech (TTS):**
  - Module: `expo-speech`.
  - Audibly recites calculation outcomes back to the baker (*«Себестоимость: одна тысяча четыреста рублей. Рекомендуемая цена: три тысячи шестьсот рублей»*).
* **Kitchen Command Parser:**
  - Lightweight client-side regex and keyword parser:
    - *«Добавь муку 250 грамм»* → appends item row into active recipe.
    - *«Форма 20 сантиметров»* → triggers instant mold scaling $K = (D_2 / D_1)^2$.
    - *«Сколько стоит торт»* → audible response stating computed price.
    - *«Таймер бисквита 35 минут»* → creates and arms background kitchen timer.

---

### 3.3. Autonomous On-Device Receipt OCR & Fuzzy Catalog Matcher
Express inventory updates from grocery paper receipts in seconds.

* **Camera and Image Capture:** `expo-camera` + `expo-image-picker`.
* **Optical Character Recognition (OCR):**
  - Module: **`expo-text-extractor`** (modern native Expo Module leveraging Expo Module API on New Architecture).
  - **Android:** Google ML Kit Text Recognition.
  - **iOS:** Apple Vision Framework (`VNRecognizeTextRequest`).
  - **Autonomy:** 100% On-Device processing in $\le 2$ seconds offline without uploading sensitive receipt data to external clouds.
* **Fuzzy Nomenclature Matching:**
  - Library: **`fuse.js`**.
  - Tokenized fuzzy search with weighted criteria (item name, category, package size, aliases).
  - Matches abbreviated grocery POS descriptions (*«МАСЛО СЛИВ ТРАДИЦ 82.5%»*) to internal Pantry entries (*«Сливочное масло 82.5%»*) with confidence scoring.
  - Processing speed across a catalog of 100–300 items: **$\le 2$ ms**.
  - Manual binding overrides cached in local SQLite table `receipt_aliases`.

---

### 3.4. Media Pipeline & Dessert Photo Gallery
* **Libraries:** `expo-image-picker` + `expo-image-manipulator` + `expo-image`.
* **Capabilities:**
  - Storage for 1 to 5 high-resolution product photos (exterior presentation, sliced layers, packaging).
  - Setting primary cover photo (`⭐ isCover`) in 1 tap.
  - On-device optimization: `expo-image-manipulator` compresses uploaded photos to JPEG (quality: 0.8, max dimension bounded to 1200 px, file weight $\le 350$ KB), preventing device storage bloat.
  - High-performance rendering via `expo-image` with hardware caching and blurhash placeholders.

---

### 3.5. Kitchen Ergonomics («Kitchen UI»), Timers, and Audio
* **Display Wake Lock:** `expo-keep-awake` — suppresses display dimming when calculator is active, voice assistant is listening, or baking timers are running.
* **Parallel Kitchen Timers:**
  - Global state managed in Zustand with absolute completion timestamp (`endTimestamp`).
  - Local push notifications scheduled via `expo-notifications` (alarms trigger even if the app is backgrounded or device is locked).
* **Audio Alerts:** **`expo-audio`** (official Expo SDK 52+ module) — high-volume looping playback for timer expiration alarm (`baking_timer.wav`) and audio chimes for voice input confirmation.
* **Haptics and Gestures:**
  - `expo-haptics` — physical tactile feedback on stepper clicks, margin slider adjustment, and destructive actions.
  - `react-native-gesture-handler` + `react-native-reanimated` — smooth swipe actions on ingredient rows (swipe left for quick price edit, swipe right to archive).
* **Icons:** `lucide-react-native` — lightweight vector icon set with generous touch targets $\ge 48 \times 48$ dp.

---

### 3.6. Cloud S3 Storage, Encrypted Backup & Local Export/Import
Detailed architectural specification: [offline-sync-s3-backup.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md).  
Elimination of expensive database servers in favor of lightweight S3 Object Storage + serverless Cloudflare Workers ($0/month).

* **S3 Providers:** Cloudflare R2 (10 GB free tier, Zero Egress Fees) or Selectel / Yandex S3.
* **Snapshot Backup Pipeline:**
  1. Atomic SQLite execution: `VACUUM INTO 'cache/temp_export.db'`.
  2. Stream compression into `.db.gz` using **`pako`** (pure JS, 100% compatible with Hermes engine).
  3. Client-side symmetric encryption via **AES-256-GCM** using WebCrypto (`crypto.subtle`) prior to network egress.
  4. Upload via single-use Pre-Signed PUT URL into S3 bucket.
* **Serverless Key Vault:**
  - Seamless recovery of encrypted database on a replacement phone (Android ⇄ iOS) via 6-digit confirmation code (Email / SMS OTP) without requiring memorization of 12-word seed phrases.
* **Local Manual Export and Import:**
  - `expo-document-picker` — selection of user-stored backup files (`bakecost.db.gz` or `.db`) from device file manager with SQLite header validation and safety creation of `emergency-pre-restore.db.gz` before replacing active database.
  - `expo-file-system` — sandbox directory management, database file size inspection, and cache pruning.
* **Automated Scheduled Background Night Sync (PRO):**
  - Modules: **`expo-background-fetch`** (~13.0.0) + **`expo-task-manager`** (~13.0.0).
  - Silent background execution during the 02:00–05:00 maintenance window, guarded by unmetered Wi-Fi and charger connectivity constraints ([F-086](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-086-scheduled-cloud-backup-pro-guard.md), [Task 18](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Tasks/task-18-cloud-s3-backup-and-disaster-recovery.md)).

---

### 3.7. Security and Multi-Authentication
* **Hardware Key Security:** **`expo-secure-store`** — isolated storage of session JWT tokens and database master encryption key $K_{db}$ inside native hardware security enclaves (iOS Keychain / Android KeyStore).
* **Authentication Providers:**
  - `expo-auth-session` / `expo-apple-authentication` — sign-in with VK ID, Yandex ID, Apple ID, and Google ID.
  - SMS OTP gateway for phone number authentication.
  - **Autonomous Guest Start:** immediate local database initialization without network access, with subsequent seamless account linking.

---

### 3.8. Financial Data Export (Tax Compliance & Audit)
* **Primary Format:** **`write-excel-file`** — client-side generation of native binary Excel spreadsheets (`.xlsx`) on-device:
  - Zero external dependencies (pure TypeScript);
  - Lightweight bundle size: ~30 KB (unlike legacy 1.5 MB SheetJS);
  - Formatted columns, cell widths, bold headers, currency formatting (₽), and dates;
  - Export of ingredient inventory and order registry including self-employed tax calculation (NPD 4%/6%) for reconciliation with the «Мой Налог» state application.
* **Alternative Format:** Optional export to UTF-8 BOM (`\uFEFF`) encoded `.csv` for instant opening in spreadsheet viewers without Cyrillic encoding corruption.
* **File Dispatch:** Document handoff to native OS `expo-sharing` dialog.

---

### 3.9. Calendar, Deadlines, and Customer Communication
* **Date Utilities:** **`dayjs`** (with `relativeTime`, `duration`, `calendar` plugins and `ru` locale):
  - Dual-mode order calendar (7x5 month grid and deadline chronological timeline);
  - Countdown timer calculation to order handover;
  - Customer recurring event anniversary radar (7/14/21/30 day lead windows) and birthday age calculation.
* **Direct Communication:** **`expo-linking`** — launch native phone calls (`tel:`) and direct chat opening in Max, WhatsApp, and Telegram with a single tap.

---

### 3.10. Cross-Platform Monetization (Android + iOS)
* **Android (Russian Market):** `react-native-rustore-billing` (subscription processing via SBP and Russian domestic bank cards).
* **iOS / Android (Global):** `react-native-iap` or facade via **RevenueCat** managing App Store and Google Play subscriptions.
* **Architectural Facade:** Unified `SubscriptionService` encapsulating Free and PRO feature gating logic.

---

## 4. Comparative Summary of Architectural Decisions

| Domain | Selected Decision | Strategic Advantage for Solo Development |
| :--- | :--- | :--- |
| **Framework** | React Native (Expo SDK 52+) | Unified codebase for Android and iOS; cloud builds via EAS without local Mac. |
| **Local DB** | SQLite (WAL + FTS5) + Drizzle ORM | 0 ms latency, type-safe schema declarations, CRM full-text search in $<15$ ms. |
| **State Management**| Zustand + react-native-mmkv | Reactive calculator state + synchronous KV flag cache in $<1$ ms. |
| **Receipt Scanning** | `expo-text-extractor` + `fuse.js` | 100% On-Device OCR with zero external API fees + fuzzy ingredient matching. |
| **Client Estimate**| ViewShot (PNG) + SBP QR (SVG) | Razor-sharp 300 DPI vector payment QR code and native Share Sheet export. |
| **Control Interface**| Voice Commands (STT + TTS) | Unique USP: pastry chef operates recipes and scales with flour-dusted hands. |
| **Kitchen & Sound** | `expo-keep-awake` + `expo-audio` | Screen stays awake beside oven, high-volume timer completion alarms. |
| **Media Gallery** | `expo-image` + `expo-image-manipulator` | Automatic JPEG downscaling to 1200px ($\le 350$ KB) preventing device bloat. |
| **Cloud Backup** | Cloudflare R2 + Workers + `pako` | $0 baseline infrastructure cost, gzip archives, client-side AES-256-GCM. |
| **Key Vault & Auth**| `expo-secure-store` + Key Vault | Hardware security isolation, easy restore via Email/SMS OTP without seed phrases. |
| **Data Export** | `write-excel-file` | Clean `.xlsx` generation with styles and NPD taxes (only 30 KB library weight). |
| **Monetization** | RuStore Billing (RU) + Store IAP (iOS) | Complete coverage of Russian payments via SBP and global users via App Store. |

---

## 5. Complete Dependency Manifest (Package Manifest)

```json
{
  "dependencies": {
    "expo": "^52.0.0",
    "expo-router": "~4.0.0",
    "react-native-safe-area-context": "~5.0.0",
    "react-native-screens": "~4.4.0",
    "expo-status-bar": "~2.0.0",
    "expo-constants": "~17.0.0",
    "react": "18.3.1",
    "react-native": "0.76.x",
    "typescript": "^5.3.0",
    
    "expo-sqlite": "~15.0.0",
    "drizzle-orm": "^0.36.0",
    "zustand": "^5.0.0",
    "react-native-mmkv": "^3.1.0",
    
    "nativewind": "^4.0.1",
    "tailwindcss": "^3.4.0",
    "lucide-react-native": "^0.460.0",
    "react-native-reanimated": "~3.16.0",
    "react-native-gesture-handler": "~2.20.0",
    "@react-native-community/slider": "^4.5.5",
    
    "expo-camera": "~16.0.0",
    "expo-text-extractor": "^1.0.0",
    "fuse.js": "^7.0.0",
    
    "react-native-view-shot": "^3.8.0",
    "react-native-svg": "15.8.0",
    "react-native-qrcode-svg": "^6.3.0",
    "expo-sharing": "~13.0.0",
    "expo-clipboard": "~7.0.0",
    
    "expo-image-picker": "~16.0.0",
    "expo-image-manipulator": "~13.0.0",
    "expo-image": "~2.0.0",
    "expo-media-library": "~17.0.0",
    
    "expo-keep-awake": "~14.0.0",
    "expo-notifications": "~0.29.0",
    "expo-audio": "~0.3.0",
    "expo-haptics": "~14.0.0",
    
    "expo-speech-recognition": "^1.0.0",
    "expo-speech": "~13.0.0",
    
    "pako": "^2.1.0",
    "expo-crypto": "~14.0.0",
    "expo-file-system": "~18.0.0",
    "expo-document-picker": "~13.0.0",
    "expo-secure-store": "~14.0.0",
    "expo-auth-session": "~6.0.0",
    "expo-apple-authentication": "~7.0.0",
    "expo-background-fetch": "~13.0.0",
    "expo-task-manager": "~13.0.0",
    
    "write-excel-file": "^1.5.0",
    "dayjs": "^1.11.0",
    "expo-linking": "~7.0.0",
    
    "react-native-rustore-billing": "^0.2.0",
    "react-native-iap": "^12.16.0"
  },
  "devDependencies": {
    "drizzle-kit": "^0.28.0",
    "@types/pako": "^2.0.3"
  }
}
```
