# Engineering Development Section (Develop): «BakeCost Pro» (V1 MVP)

> **Status:** ✅ Approved Core Technical Specification  
> **Updated:** October 2026  
> **Section:** Develop (V1 MVP)  
> **Target Platform:** Android (React Native / Expo SDK 52+, 100% Offline-First)  
> **Purpose:** Comprehensive engineering documentation suite for the V1 MVP initial production release: technology stack, local database schema, non-functional requirements (NFRs), and issue log.

---

## 1. V1 MVP Architectural Manifesto

The engineering perimeter of **V1 MVP** is designed for high-reliability, rapid launch execution (3–5 day assembly by AI agents):
1. **100% Offline-First:** Local SQLite database with zero backend infrastructure ($0/month) and zero network latency. Operates seamlessly in basement commercial kitchens without a SIM card.
2. **Zero-Auth:** Instant cold start under $<800$ ms without registration forms, SMS verification, or passwords.
3. **Kitchen First Ergonomics:** High-contrast touch targets ($\ge 48–56$ dp), Always-On display wake lock (`expo-keep-awake`), and heavy tactile haptics.
4. **Instant Reactive Cascade:** Full catalog re-costing in $<35$ ms whenever an ingredient price is updated in «Кладовая».

---

## 2. Develop Section Contents

| Item | Type | Link | Description & Purpose |
| :--- | :---: | :--- | :--- |
| **Stack.md** | 📄 File | [Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Stack.md) | Approved technical stack for V1 MVP: Expo SDK 52+, Drizzle ORM, Expo SQLite (WAL), Zustand, NativeWind v4, Keep-Awake, community sliders, view-shot PNG, SBP QR, expo-sharing, expo-image-manipulator, expo-linking. |
| **api** | 📁 Folder | [api/](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/api/README.md) | Local API facade: Drizzle SQLite queries, MAX PNG quote generator, and dynamic SBP QR generator. |
| **architecture** | 📁 Folder | [architecture/](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/architecture/README.md) | Core system architecture: Zero-Backend Offline-First manifesto, <800 ms cold start, <35 ms Zustand cascade. |
| **Data Base** | 📁 Folder | [Data Base/](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/README.md) | Relational local DB schema of 8 tables (`bakery_settings`, `ingredients`, `sub_recipes`, `desserts`, `orders`, etc.) with ER diagrams and Drizzle schemas. |
| **Issues** | 📁 Folder | [Issues/](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Issues/README.md) | Centralized hub for tracking, diagnosing, and prioritizing technical defects and bottlenecks in V1 MVP. |
| **Non-functional-Requirements** | 📁 Folder | [Non-functional-Requirements/](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Non-functional-Requirements/README.md) | Registry of 7 NFR specifications: Android sandbox data isolation, <800 ms cold start, WAL persistence, kitchen touch targets, and Android 8.0+ compatibility. |

---

## 3. Subdirectory Navigation Structure

```
F:\Идеи и MVP\V1 MVP\Develop/
├── README.md                           # This navigation index document
├── Stack.md                            # Technical stack and package dependencies for V1 MVP
├── api/                                # Local API services and facades
│   └── README.md                       # API registry
├── architecture/                       # System architecture and offline-first data flows
│   └── README.md                       # Architecture registry and Mermaid diagrams
├── Data Base/                          # SQLite database schema (8 entities)
│   ├── README.md                       # Master DB schema overview and ER diagram
│   ├── 01-bakery-settings.md           # Singleton for bakery & kitchen settings
│   ├── 02-ingredients.md               # Pantry inventory (30 seeded essentials)
│   ├── 03-sub-recipes.md               # Sub-recipes catalog (baking shrinkage & trimming)
│   ├── 04-sub-recipe-items.md          # Multi-stage recipe item formulations
│   ├── 05-desserts.md                  # Showcase of finished desserts
│   ├── 06-dessert-components.md        # Layer-by-layer dessert assembly
│   ├── 07-orders.md                    # Chronological orders ledger
│   └── 08-usage-events.md              # Free quota consumption tracker
├── Issues/                             # Issue and defect registry
│   └── README.md                       # Issue log for V1 MVP
└── Non-functional-Requirements/        # Non-Functional Requirements (NFR) specifications
    ├── README.md                       # Consolidated V1 MVP NFR registry
    ├── security.md                     # Security and Zero-Backend isolation
    ├── performance.md                  # Speed benchmarks (cold start <800 ms, cascade <35 ms)
    ├── reliability.md                  # SQLite WAL mode and ACID transaction integrity
    ├── data-constraints.md             # Free tier quotas (20 ingredients, 5 desserts) vs PRO
    ├── usability-and-ergonomics.md     # Kitchen ergonomics (touch >=48dp, Keep-Awake)
    ├── compatibility-and-scalability.md# Android 8.0+ support and bridge to AI Docs
    └── maintainability-and-observability.md # Ring-buffer crash logger and diagnostics
```
