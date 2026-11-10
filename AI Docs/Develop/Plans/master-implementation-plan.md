# Master Implementation Plan: BakeCost Pro Engineering Roadmap

> **Status:** 🏛️ Approved Master Architectural Blueprint  
> **Date:** October 2026  
> **Section:** Develop / Plans (AI Docs)  
> **Target Platform:** React Native (Expo SDK 52+) / TypeScript / Expo SQLite WAL / Cloudflare Workers & R2 / On-Device ML Kit / Voice Assistant  
> **Target Release Cadence:** v0.1 MVP ➔ v0.2 Financial Shield ➔ v0.3 Smart Automation ➔ v0.4 Network Effect ➔ v0.5 Ecosystem  
> **Related Documents:**  
> * 📄 [Technical Stack Specification: Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [Offline Sync & S3 Backup Architecture: Develop/Architecture/offline-sync-s3-backup.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)  
> * 📄 [Screens Master Specification: Screens/Readme.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md)  
> * 📄 [Task Features Backlog: Features/task-features.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/task-features.md)  
> * 📄 [VKP Evolution Patch Plan: Task new patch/advanced-vkp-features-patch-plan.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Task%20new%20patch/advanced-vkp-features-patch-plan.md)  
> **Purpose:** Master architectural roadmap, phase execution matrix, and dependency graph coordinating the complete development of BakeCost Pro across all 100 system features (F-001..F-100), 21 technical task work packages, and v0.2–v0.5 evolutionary releases.

---

## 1. Architectural Philosophy & Technology Stack

BakeCost Pro is constructed upon a high-performance **Offline-First + Serverless Cloud S3 Backup** architecture tailored specifically to pastry workshop environments:

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                           BakeCost Pro Mobile Client                             │
│                      React Native (Expo SDK 52+) + TypeScript                    │
├─────────────────────────────────────────┬────────────────────────────────────────┤
│           Interface & Navigation        │          Specialized Modules           │
│ • Expo Router v4 (file-based routing)   │ • On-Device Receipt OCR (expo-text-ext)│
│ • NativeWind v4 (Tailwind CSS)          │ • Fuzzy Catalog Search (fuse.js)       │
│ • Lucide Icons + Reanimated + Gestures  │ • Hands-Free Voice Assistant (STT/TTS) │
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

### Guiding Principles:
1. **Zero Latency (<16 ms UI, <1 ms Reads):** Local SQLite with WAL mode and `react-native-mmkv` ensure fluid 60 FPS performance without server latency.
2. **Zero Maintenance Cost ($0/month baseline):** Edge serverless architecture via Cloudflare Workers and Cloudflare R2 object storage with zero egress fees.
3. **Disaster-Resilient Data Ownership:** Local database exports (`.db.gz`) and client-side AES-256-GCM encrypted snapshots with atomic pre-restore safety nets.
4. **Kitchen Ergonomics (WCAG AA & Large Touch Targets):** Minimum $48 \times 48\text{ dp}$ buttons, high contrast for flour-dusted screens, `expo-keep-awake`, and audio-tactile haptic confirmations.

---

## 2. Complete 21-Task Master Registry (Work Breakdown Structure)

Every engineering work package is specified in an atomic task document located in [`AI Docs/Develop/Tasks/`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/):

| Task # | Task Document File | Core System Scope | Target Features Covered |
| :---: | :--- | :--- | :--- |
| **01** | [`task-01-core-architecture-and-infrastructure.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-01-core-architecture-and-infrastructure.md) | Expo SDK 52 runtime, Expo Router v4 navigation, MMKV hydration, Cloudflare R2 pre-signed gateway | F-085, F-086, F-087, F-088 |
| **02** | [`task-02-complete-database-schema-and-migrations.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-02-complete-database-schema-and-migrations.md) | Expo SQLite WAL setup, Drizzle ORM schema, 18 tables, relations, and migration pipeline | All Schema Models |
| **03** | [`task-03-security-key-vault-and-multi-auth.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-03-security-key-vault-and-multi-auth.md) | AES-256-GCM encryption, SecureStore hardware enclave, Apple/Google OAuth, Serverless Key Vault | F-089, Auth Flow |
| **04** | [`task-04-onboarding-wizard-and-guided-tour.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-04-onboarding-wizard-and-guided-tour.md) | First-run wizard, spotlight hints, interactive sandbox demo dessert, tutorial replay center | F-097, F-098, F-099, F-100 |
| **05** | [`task-05-pantry-inventory-and-cascading-repricing.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-05-pantry-inventory-and-cascading-repricing.md) | Pantry inventory tracking, price history ledger, 0 ms cascading repricing engine, inflation badges | F-018, F-019, F-020, F-021, F-022, F-023, F-024, F-025 |
| **06** | [`task-06-autonomous-receipt-ocr-and-fast-entry.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-06-autonomous-receipt-ocr-and-fast-entry.md) | On-device ML Kit OCR receipt scanner, fuzzy alias matching (fuse.js), async background OCR queue | F-026, F-027, F-035, F-036, F-037 |
| **07** | [`task-07-subrecipes-matrix-and-culinary-loss.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-07-subrecipes-matrix-and-culinary-loss.md) | Sub-recipes catalog, baking shrinkage ($\kappa_{\text{bake}}$), trimming loss ($\kappa_{\text{trim}}$), per-gram food costing | F-012, F-013, F-014, F-015, F-016, F-017 |
| **08** | [`task-08-composite-dessert-costing-engine.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-08-composite-dessert-costing-engine.md) | Multi-tier cake assembler, overhead allocation, packaging presets, margin slider, dual rate/kg pricing | F-028, F-029, F-030, F-031, F-032, F-033, F-034, TF-3 |
| **09** | [`task-09-dessert-media-gallery-and-flavor-storyteller.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-09-dessert-media-gallery-and-flavor-storyteller.md) | Multi-photo gallery, cover selection, on-device compression, flavor storyteller generator for Max | F-034, Dessert Media Hub |
| **10** | [`task-10-hands-free-voice-assistant.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-10-hands-free-voice-assistant.md) | Hands-Free Kitchen terminal, STT intent router, confectionery grammar parser, TTS feedback, Keep-Awake | F-048, F-049, F-050, F-051, F-052, F-081 |
| **11** | [`task-11-pan-scaler-and-smart-conversions.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-11-pan-scaler-and-smart-conversions.md) | Geometric pan scaler ($K = D_2^2/D_1^2$, square, rect), smart egg rounding, reverse ingredient scaler | F-058, F-059, F-060, F-061, F-062 |
| **12** | [`task-12-kitchen-ergonomics-and-parallel-timers.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-12-kitchen-ergonomics-and-parallel-timers.md) | Parallel kitchen timers, live notification activities, high-contrast kitchen mode, emergency undo bar | F-050, Kitchen Timers Patch |
| **13** | [`task-13-max-graphic-quote-generator.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-13-max-graphic-quote-generator.md) | Visual PNG estimate card rendering (`react-native-view-shot`), 4 themes, watermark guard, Max share | F-053, F-054, F-055, F-056, F-057 |
| **14** | [`task-14-sbp-deposit-and-logistics-engine.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-14-sbp-deposit-and-logistics-engine.md) | SBP payment details & dynamic QR payload, 50% deposit lock, courier climate handling protocols | F-009, F-010, F-011, F-042, TF-1, TF-2 |
| **15** | [`task-15-production-calendar-and-order-lifecycle.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-15-production-calendar-and-order-lifecycle.md) | Dual-mode calendar (Timeline/Month 7x5), 8-stage pastry stepper, countdown urgency, atomic draft commit | F-038, F-039, F-040, F-041, F-043..F-047 |
| **16** | [`task-16-client-crm-and-retention-radar.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-16-client-crm-and-retention-radar.md) | SQLite FTS5 client search, LTV ledger, Retention Radar (7/14/21/30d), CIS phone parser, deletion guard | F-063..F-067, F-070, F-072, F-073, F-077, F-078 |
| **17** | [`task-17-medical-allergen-passports-and-preferences.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-17-medical-allergen-passports-and-preferences.md) | 8-group medical allergen passport with blocking hazard interlocks, taste dossier, 1-tap repeat order | F-068, F-069, F-071, F-074, F-075, F-076 |
| **18** | [`task-18-cloud-s3-backup-and-disaster-recovery.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-18-cloud-s3-backup-and-disaster-recovery.md) | S3 Cloud backup (Cloudflare R2), gzip+AES-256 pipeline, scheduled PRO backup, 5 snapshots rollback | F-083, F-085, F-086, F-087, F-088, F-089 |
| **19** | [`task-19-financial-reporting-excel-csv-export.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-19-financial-reporting-excel-csv-export.md) | Client-side `.xlsx` & UTF-8 BOM `.csv` generator, self-employed tax reconciliation, bakery branding | F-079, F-080, F-082 |
| **20** | [`task-20-monetization-rustore-and-inapp-billing.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-20-monetization-rustore-and-inapp-billing.md) | BakeCost PRO paywall, RuStore In-App Billing (SBP/Mir Pay), hardware-locked trial, prorated upgrades | F-084, F-090, F-091, F-092..F-096 |
| **21** | [`task-21-vkp-evolution-patches-v02-v05.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-21-vkp-evolution-patches-v02-v05.md) | Evolutionary release plan (v0.2 Anti-Order & Envelopes, v0.3 Yield & FNS, v0.4 Community, v0.5 Ecosystem) | Expansion Roadmap |

---

## 3. Master Implementation Matrix (11 Chronological Phases)

```mermaid
flowchart TD
    P1["Phase 1: Foundation & DB (Tasks 01-03)"] --> P2["Phase 2: First-Run & Onboarding (Task 04)"]
    P1 --> P3["Phase 3: Pantry & ML Kit OCR (Tasks 05-06)"]
    P3 --> P4["Phase 4: Sub-Recipes & Losses (Task 07)"]
    P4 --> P5["Phase 5: Dessert Costing Engine (Task 08)"]
    P5 --> P6["Phase 6: Media & Max Quotes (Tasks 09, 13)"]
    P5 --> P7["Phase 7: Voice Assistant & Pan Scaler (Tasks 10-12)"]
    P5 --> P8["Phase 8: SBP Logistics & Calendar (Tasks 14-15)"]
    P8 --> P9["Phase 9: CRM & Allergen Passports (Tasks 16-17)"]
    P8 --> P10["Phase 10: Backup, Excel & Paywall (Tasks 18-20)"]
    P10 --> P11["Phase 11: VKP Evolutionary Expansion (Task 21)"]
```

### Phase 1: Core Architecture, Complete Schema & Zero-Cost Cloud Infrastructure
* **Focus:** Build bedrock foundation, file-based routing hierarchy, SQLite WAL engine, hardware encryption keys, and Cloudflare R2 backup gateway.
* **Work Packages:** [Task 01](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-01-core-architecture-and-infrastructure.md), [Task 02](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-02-complete-database-schema-and-migrations.md), [Task 03](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-03-security-key-vault-and-multi-auth.md).
* **System Features Covered:** F-001..F-008, F-089.
* **Deliverables:**
  - Expo SDK 52 project bootstrap with New Architecture enabled.
  - 18 Drizzle ORM table schemas with automated SQLite migrations.
  - Hardware enclave key management via `expo-secure-store`.
  - Cloudflare Worker pre-signed URL generator.

### Phase 2: First-Run Experience, Onboarding & Interactive Tutorial
* **Focus:** Seamless introduction to application concepts for craft confectioners without technical jargon.
* **Work Packages:** [Task 04](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-04-onboarding-wizard-and-guided-tour.md).
* **System Features Covered:** F-097, F-098, F-099, F-100.
* **Deliverables:**
  - 3-step setup wizard (Bakery title, initial currency, tax mode).
  - Spotlight walkthrough engine with highlighting overlays.
  - Pre-seeded sandbox dessert (*«Медовик с малиной»*) for immediate interactive calculation.

### Phase 3: Pantry Warehouse, Fast Inventory & On-Device OCR Engine
* **Focus:** Full control over raw materials, packaging stocks, purchase cost history, and receipt digitization.
* **Work Packages:** [Task 05](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-05-pantry-inventory-and-cascading-repricing.md), [Task 06](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-06-autonomous-receipt-ocr-and-fast-entry.md).
* **System Features Covered:** F-018..F-027, F-035..F-037.
* **Deliverables:**
  - Pantry catalog with inflation badges and unit price calculations.
  - 0 ms cascading repricing engine updating all connected recipes upon price edits.
  - On-Device Google ML Kit text recognition parsing Russian supermarket thermal receipts.
  - Fuzzy matching alias dictionary (`fuse.js`) resolving store abbreviations into pantry items.

### Phase 4: Confectionery Chemistry, Sub-Recipes Matrix & Culinary Loss
* **Focus:** Mathematical modeling of physical confectionery phenomena (sponge shrinkage, dome leveling, mousse freeze loss).
* **Work Packages:** [Task 07](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-07-subrecipes-matrix-and-culinary-loss.md).
* **System Features Covered:** F-012..F-017.
* **Deliverables:**
  - Sub-recipes matrix (sponges, compotes, ganaches, buttercreams).
  - Shrinkage loss factor $\kappa_{\text{bake}}$ and trimming loss $\kappa_{\text{trim}}$ calculations.
  - Accurate net output cost price per gram ($\text{Cost/g} = \text{Gross Cost} / \text{Net Weight}$).

### Phase 5: Composite Dessert Costing Engine & Reactive Financial Selectors
* **Focus:** Complete construction of modular custom cakes, tiered structures, packaging, labor fees, and margins.
* **Work Packages:** [Task 08](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-08-composite-dessert-costing-engine.md).
* **System Features Covered:** F-028..F-034, TF-3.
* **Deliverables:**
  - Dessert Calculator with multi-tier assembly.
  - Dynamic margin slider ($20\%..70\%$) and labor hours adder.
  - Dual pricing engine (Price per 1 kg vs Total Cake Price with $\pm 150\text{ g}$ buffer).
  - High-speed reactive Zustand store with memoized selectors.

### Phase 6: Media Gallery, Flavor Storytelling & Graphic Max Quote Generator
* **Focus:** Visual sales presentation of desserts and instant generation of branded quote images for messengers.
* **Work Packages:** [Task 09](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-09-dessert-media-gallery-and-flavor-storyteller.md), [Task 13](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-13-max-graphic-quote-generator.md).
* **System Features Covered:** F-034, F-053..F-057.
* **Deliverables:**
  - On-device compressed photo gallery with 1:1 framing.
  - Flavor storytelling copywriting generator for social channels.
  - Graphic estimate card generator rendering high-resolution PNGs via `react-native-view-shot`.
  - 4 design templates (Classic, Romantic, Modern Minimalist, Festive Dark).

### Phase 7: Hands-Free Kitchen Voice Assistant, Pan Scaler & Parallel Timers
* **Focus:** Ergonomics tailored for physical kitchen environments with sticky hands, boiling caramel, and oven deadlines.
* **Work Packages:** [Task 10](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-10-hands-free-voice-assistant.md), [Task 11](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-11-pan-scaler-and-smart-conversions.md), [Task 12](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-12-kitchen-ergonomics-and-parallel-timers.md).
* **System Features Covered:** F-048..F-052, F-058..F-062, F-081.
* **Deliverables:**
  - Voice terminal with Russian intent classifier (scaling, cost querying, timers).
  - Geometric pan scaler ($K = D_2^2 / D_1^2$) with egg rounding.
  - Parallel baking timers with sound alerts and background notifications.
  - Emergency 5-second undo touch bar on Screen 5.1.

### Phase 8: SBP Payment Flows, Handover Logistics & Production Calendar
* **Focus:** Commercial order fulfillment, logistics rules, Russian Fast Payment System details, and production scheduling.
* **Work Packages:** [Task 14](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-14-sbp-deposit-and-logistics-engine.md), [Task 15](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-15-production-calendar-and-order-lifecycle.md).
* **System Features Covered:** F-009..F-011, F-038..F-047, TF-1, TF-2.
* **Deliverables:**
  - SBP payment card with vector QR code generation.
  - Delivery mode configurator (Self-pickup vs Courier with air conditioning guidelines).
  - Dual-mode calendar (Timeline feed & 7x5 month view with refrigerator workload dots).
  - 8-stage confectionery lifecycle stepper from `inquiry` to `delivered`.
  - Atomic order draft transaction engine.

### Phase 9: Confectionery CRM, Medical Allergen Passports & Retention Radar
* **Focus:** Client retention, family anniversary radar, food safety allergy interlocks, and repeat orders.
* **Work Packages:** [Task 16](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-16-client-crm-and-retention-radar.md), [Task 17](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-17-medical-allergen-passports-and-preferences.md).
* **System Features Covered:** F-063..F-078.
* **Deliverables:**
  - SQLite FTS5 client directory with instant search under 15 ms.
  - Retention Radar scanning family milestones with 09:00 AM push alerts and auto age calculation.
  - 8-group medical allergen passport with blocking hazard interlocks.
  - Gastronomic taste profile dossier and swipeable repeat order clone flow.
  - CIS phone parser (E.164) and active order deletion guard.

### Phase 10: S3 Cloud Backup, Financial Reporting & In-App Monetization
* **Focus:** Data security, tax compliance reporting, and commercial monetization in Russia and globally.
* **Work Packages:** [Task 18](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-18-cloud-s3-backup-and-disaster-recovery.md), [Task 19](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-19-financial-reporting-excel-csv-export.md), [Task 20](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-20-monetization-rustore-and-inapp-billing.md).
* **System Features Covered:** F-079..F-088, F-090..F-096.
* **Deliverables:**
  - Serverless S3 Cloud Backup to Cloudflare R2 with AES-256-GCM encryption.
  - 5-snapshot rollback with biometric verification and `emergency-pre-restore.db.gz` safeguard.
  - Pure TypeScript `.xlsx` and UTF-8 BOM `.csv` exports with self-employed NPD (4%/6%) tax reconciliation.
  - BakeCost PRO paywall with RuStore Billing (SBP, Mir Pay) and hardware-bound 7-day trial.

### Phase 11: VKP Evolutionary Expansion Patches (v0.2 – v0.5)
* **Focus:** Margin defense heuristics, fiscal integration, collaborative recipe network, and B2B subsidized value arcs.
* **Work Packages:** [Task 21](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-21-vkp-evolution-patches-v02-v05.md).
* **System Features Covered:** Expansion Patches 2.1..5.2.
* **Deliverables:**
  - **Release v0.2:** «Анти-заказ» hourly rate heuristic (<350 ₽/h), «Конверты кондитера» sub-ledgers, order-driven pull procurement.
  - **Release v0.3:** Capacity yield pricing (+10%/+25%), background FNS/OFD receipt ingestion.
  - **Release v0.4:** Community Tech Cards with automatic local cost recalculation, crowdsourced regional price index.
  - **Release v0.5:** Localized group buying pools, retailer-subsidized PRO tier ($0/mo for active bakers).

---

## 4. Release Roadmap & Milestones

```mermaid
gantt
    title BakeCost Pro Multi-Release Roadmap
    dateFormat  YYYY-MM-DD
    section Release v0.1 MVP
    Core Architecture & SQLite (Tasks 01-03) :done, r1, 2026-10-01, 2026-10-05
    Pantry, OCR & Chemistry (Tasks 05-07)    :done, r2, 2026-10-05, 2026-10-10
    Dessert Costing & Quotes (Tasks 08-13)   :active, r3, 2026-10-10, 2026-10-18
    SBP, Calendar, CRM & Backup (Tasks 14-20):active, r4, 2026-10-18, 2026-10-28
    v0.1 Store Launch (RuStore & Play Store) :milestone, m1, 2026-10-31, 0d
    section Release v0.2
    Financial Shield & Envelopes (Task 21)   :r5, 2026-11-01, 2026-11-10
    Pull Shopping List from Calendar         :r6, 2026-11-10, 2026-11-18
    section Release v0.3
    Holiday Yield Pricing Engine             :r7, 2026-11-20, 2026-11-30
    FNS / OFD Background Receipt Ingestion    :r8, 2026-12-01, 2026-12-15
    section Release v0.4
    Community Tech Cards Open Library        :r9, 2027-01-10, 2027-01-30
    Regional Raw Material Price Index        :r10, 2027-02-01, 2027-02-20
    section Release v0.5
    Localized Group Buying Pools             :r11, 2027-03-01, 2027-03-25
    B2B Retailer-Subsidized PRO Integration  :r12, 2027-04-01, 2027-04-30
```

---

## 5. Architectural Quality Standards & Definition of Done (DoD)

To guarantee uncompromised reliability across all releases, every implemented task must satisfy the following strict criteria:

### 1. Performance & Zero Latency Benchmarks
- All UI transitions and interactions must render at **60 FPS ($\le 16\text{ ms}$)** on mid-range Android devices (Snapdragon 680 / Helio G99).
- SQLite read queries executed with indexed lookups must resolve in **$< 15\text{ ms}$** across catalogs containing 1,000+ items.
- Cascading repricing across 50 dependent dessert recipes must execute synchronously in **$< 5\text{ ms}$**.

### 2. Offline-First Resilience
- 100% of calculation, catalog editing, CRM search, order booking, and report generation features must operate with airplane mode active.
- Network operations (Cloudflare R2 backup, SBP token validation) must fail gracefully with offline queues and non-blocking retry mechanisms.

### 3. Food Safety & Financial Interlocks
- Any allergen conflict between client medical records and recipe ingredients must trigger a blocking modal dialog that cannot be bypassed without explicit double-confirmation.
- Active orders cannot be deleted without completing or canceling them first.
- Pre-restore snapshot `emergency-pre-restore.db.gz` must be verified on disk before any database restoration operation commences.

### 4. Code Quality & Test Coverage
- Strict TypeScript (`"strict": true`, zero `any` types in domain models).
- Unit test coverage exceeding **$90\%$** across calculation engines (`PanScaler`, `LossCalculator`, `PricingEngine`, `AllergenGuard`, `AntiOrderService`).
- All screen layouts tested in both Light and High-Contrast Kitchen Dark modes.
