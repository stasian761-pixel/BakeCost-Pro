# Technical Stack & Architecture V1 MVP: «BakeCost Pro»

> **Status:** Approved Technical Stack for V1 MVP (Synchronized with complete feature registry VF-01—VF-12)  
> **Date:** September 2026 (Functional Revision: added sliders, SVG/QR, file system, photos, and deep links)  
> **Section:** Develop / Stack  
> **Architecture Goal:** 100% stability on budget Android devices, zero server overhead, instantaneous cold boot (<800 ms), and absolute data persistence for pastry chefs in offline environments.

---

## 1. V1 MVP Architectural Manifesto

Market research demonstrated: **pastry chefs abandon existing software primarily due to instability rather than missing features** (loss of BakeMaster databases during server outages, ad freezing, data loss under spotty kitchen Wi-Fi).

For V1 MVP, 4 immutable architectural principles are enforced:
1. **100% Offline-First:** Database lives strictly locally on the smartphone (`SQLite`). Zero blocking network requests. The application must function reliably in basement kitchens, rural locations, or Airplane mode.
2. **Zero-Friction Auth (No Registration):** No SMS OTP, passwords, captchas, or confirmation emails. The user downloads the app ➔ taps the icon ➔ calculates their first cake cost within 800 ms.
3. **Zero-Ad Tolerance (0% Ads):** No banner ads, interstitial video ads, or third-party trackers consuming device memory.
4. **Kitchen Ergonomics:** Oversized touch targets ($\ge 48$ dp, core actions $\ge 56$ dp), high contrast, Always-On display wake lock (`expo-keep-awake`), and tactile feedback (`expo-haptics`).

---

## 2. Complete Dependency & Library Stack Matrix

```mermaid
flowchart TD
    subgraph UI_Layer ["User Interface (UI & Hardware)"]
        RN["React Native / Expo SDK 52+"]
        ROUTER["Expo Router v4 (File-based)"]
        SAFEAREA["Safe Area Context + Screens (Navigation Engine)"]
        TAILWIND["NativeWind v4 (Tailwind CSS)"]
        ANIM["Reanimated ~3.16 (Styles & Smooth Transitions)"]
        ICONS["lucide-react-native (Kitchen Icons)"]
        SLIDER["@react-native-community/slider (1%–20% shrinkage, margin)"]
        HW["expo-keep-awake + expo-haptics + status-bar"]
    end

    subgraph Core_Services ["Core Services & Calculation Engine"]
        ZUSTAND["Zustand (Reactive Costing State)"]
        DATES["dayjs / ru (Orders Chronology)"]
        LINKS["expo-linking (Direct Dialing & WhatsApp)"]
    end

    subgraph Media_Export ["Quote Generation & Media"]
        SVG["react-native-svg + react-native-qrcode-svg (SBP QR)"]
        VIEWSHOT["react-native-view-shot (Render 4:5 PNG)"]
        IMG["expo-image-picker + expo-image (Dessert Photos)"]
        SHARE["expo-sharing + expo-file-system (Share to Messengers)"]
    end

    subgraph Storage_Layer ["Local Persistence (100% Offline-First)"]
        SQLITE["Expo SQLite (WAL Mode + Transactions)"]
        DRIZZLE["Drizzle ORM (Type-safe Queries & Migrations)"]
        BACKUP["expo-file-system (JSON Export to Files)"]
    end

    UI_Layer --> Core_Services
    Core_Services --> Storage_Layer
    UI_Layer --> Media_Export
    Media_Export --> Storage_Layer
```

### Detailed Specification of Stack Packages:

| Category | Library / Package | Version | Required Features | Selection Rationale |
| :--- | :--- | :---: | :---: | :--- |
| **Base Platform** | `expo` / `react-native` | SDK 52+ / RN 0.76 | All features | Modern native engine with New Architecture and TurboModules. |
| **Routing Core** | `expo-router` | v4.x | [Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md) | File-based navigation, stable stack navigation without memory leaks. |
| **Navigation Primitives** | `react-native-safe-area-context` + `react-native-screens` | ~5.0.0 / ~4.4.0 | All screens | **Mandatory Peer Dependencies** for `expo-router` v4 and Serene UI notch/insets layout. |
| **Database** | `expo-sqlite` | ^15.x | [VF-001](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md), [VF-002](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md), [VF-003](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md) | Native local SQLite database, WAL mode (`journal_mode=WAL`), transactions $<35$ ms. |
| **ORM** | `drizzle-orm` | ^0.36.x | [VF-003](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md), [VF-011](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md) | Type-safe migrations and cascading updates without overhead. |
| **State Management** | `zustand` | ^5.x | [VF-003](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md), [VF-006](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md) | Lightweight reactive store. Instant UI re-render on ingredient price change. |
| **Styling & Animation** | `nativewind` + `tailwindcss` + `react-native-reanimated` | v4.x / 3.4 / ~3.16.0 | All screens | Rapid Kitchen UI markup, Frosted glass styles, and 60fps transitions on sliders/modals. |
| **Interactive Sliders** | `@react-native-community/slider` | ^4.5.x | [VF-004](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md), [VF-006](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md) | **Critical:** Slider is no longer part of RN Core. Essential for shrinkage (1%–20%), trim (1%–20%), and margin (30%–70%) sliders. |
| **Vector SBP QR** | `react-native-svg` + `react-native-qrcode-svg` | ^15.x / ^6.3.x | [VF-010](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md), [VF-009](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md) | Offline rendering of standardized NSPK / SBP QR code for 50% deposit. |
| **PNG Quote Rendering** | `react-native-view-shot` | ^4.0.x | [VF-009](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md) | Captures 1080x1350 px (4:5) quote card into raster PNG in $<280$ ms (Fabric compatible). |
| **Sharing & Files** | `expo-sharing` + `expo-file-system` | SDK 52 | [VF-009](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md) | Dispatches quotes directly to WhatsApp/Telegram and manages temp card files. |
| **Dessert Photos** | `expo-image-picker` + `expo-image` | SDK 52 | [VF-009](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md), [task-11](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-11-vf009-offline-max-png-quote-generator.md) | Selects cake photos from chef's gallery and embeds into client quote cards. |
| **Photo Optimization & EXIF** | `expo-image-manipulator` | SDK 52 (~13.0.0) | [VF-009](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md), [task-11](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-11-vf009-offline-max-png-quote-generator.md) | Strips EXIF metadata (GPS/hardware privacy) and downscales gallery photos (<= 1200 px) to prevent OOM errors. |
| **External Contacts** | `expo-linking` | SDK 52 | [VF-011](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md) | Quick dialing `tel:+7...` and deep-linking to `whatsapp://send?phone=...` in 1 tap. |
| **Kitchen Hardware & OS** | `expo-keep-awake` + `expo-haptics` + `expo-status-bar` + `expo-constants` | SDK 52 | [VF-012](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md) | Prevents screen timeout during cooking; tactile feedback; Serene status-bar styling. |
| **Voice Assistant (Zero-API)** | `@jamsch/expo-speech-recognition` + `expo-speech` | SDK 52 | [VF-013](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-013-kitchen-voice-command-assistant.md) | Free native OS speech recognition, Russian TTS replies, algorithmic parser + SQLite FTS5 semantic suggestions. |
| **Icons** | `lucide-react-native` | ^0.460.x | All screens | Native vector icons (scales, oven, box, timer, phone, WhatsApp). |
| **Date Manipulation** | `dayjs` | ^1.11.x | [VF-011](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md) | Lightweight Russian-localized date operations («24 сентября, Сегодня, 18:00»). |

---

## 3. SQLite Database Schema (Updated DDL Specification)

The database schema is synchronized with the registry [V1 MVP Develop/Data Base](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/README.md) (`desserts`, `sub_recipes`, `sub_recipe_items`, `dessert_components`, `orders`, `bakery_settings`, `usage_events`):

```mermaid
erDiagram
    INGREDIENTS ||--o{ SUB_RECIPE_ITEMS : "used in"
    SUB_RECIPES ||--|{ SUB_RECIPE_ITEMS : "composed of"
    SUB_RECIPES ||--o{ DESSERT_COMPONENTS : "included in"
    DESSERTS ||--|{ DESSERT_COMPONENTS : "assembled from"
    DESSERTS ||--o{ ORDERS : "ordered in"

    INGREDIENTS {
        text id PK
        text name "Творожный сыр Cremette"
        real package_weight_or_quantity "800.0"
        real package_price_rub "480.0"
        real cost_per_unit "0.6000"
        text unit_type "g / ml / pcs / m"
        text category "dairy / chocolate / packaging"
        text updated_at
    }

    SUB_RECIPES {
        text id PK
        text name "Шоколадный шифон"
        real bake_loss_pct "10.0 (slider 1..20%)"
        real trim_loss_pct "12.0 (slider 1..20%)"
        real output_net_weight_g "550.0"
        real computed_cost_rub "280.50"
        text updated_at
    }

    DESSERTS {
        text id PK
        text name "Торт Сникерс"
        text shape_type "round / square / rectangle"
        real base_diameter_cm "18.0"
        real base_width_cm "18.0"
        real base_length_cm "25.0"
        text packaging_preset_code "box_ribbon"
        real base_weight_kg "2.0"
        real packaging_cost_rub "280.0"
        real labor_hours "3.5"
        real target_margin_percent "50.0 (slider 30..70%)"
        real previous_cost_price_rub "1350.0 (previous cost)"
        real calculated_cost_price_rub "1420.50 (recalculated cost)"
        real recommended_selling_price_rub "3600.0"
        text last_repriced_at
        text updated_at
    }

    ORDERS {
        text id PK
        text order_number "#1042"
        text client_name "Елена (WhatsApp)"
        text client_phone "+7 913..."
        text dessert_id FK
        text dessert_title_snapshot "Торт Сникерс 2 кг"
        text due_date "2026-09-24T18:00:00.000Z"
        real agreed_price_rub "3960.0 (FROZEN)"
        real cost_price_snapshot_rub "1420.50 (COST SNAPSHOT)"
        real deposit_rub "2000.0"
        integer is_deposit_paid "1"
        integer is_fully_paid "0"
        real final_payment_rub "1960.0"
        text final_payment_paid_at
        text status "new / baking / ready / delivered"
        text created_at
    }
```

> [!IMPORTANT]
> **Mandatory Pragmas Initialization in Expo SQLite (WAL Mode & Foreign Keys):**
> Connection settings must be applied immediately upon opening the database and outside of any migration transaction:
> ```sql
> PRAGMA journal_mode = WAL;
> PRAGMA foreign_keys = ON;
> ```
> * `journal_mode = WAL;` — enables Write-Ahead Logging for high-concurrency read/write operations without locking the UI thread ($<35$ ms response).
> * `foreign_keys = ON;` — enforces relational constraints; without it, `ON DELETE RESTRICT` and cascading `CASCADE` operations are ignored by SQLite on mobile.

---

## 4. V1 MVP Explicit Boundaries (What is Intentionally Excluded)

1. **No Heavy Cloud Backend:** No Node.js/Go remote servers. The app functions autonomously on SQLite.
2. **No In-App Third-Party Payment Gateways:** Payments occur directly via chef's native SBP QR code. No 2.5% acquiring fees or fiscal receipt registration within BakeCost Pro in V1.
3. **No Voice Recognition in Noisy Kitchens:** Complex voice assistants with noise filtering are deferred to v0.2. V1 MVP utilizes highly reliable manual input with oversized NumPad keypads and smooth sliders.
4. **Cloud Backup:** Handled via `expo-file-system` as a local JSON database dump with 1-tap share to the chef's Telegram "Saved Messages".

---

## 5. Complete Dependency Manifest (V1 MVP package.json)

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

    "nativewind": "^4.0.1",
    "tailwindcss": "^3.4.0",
    "react-native-reanimated": "~3.16.0",
    "@react-native-community/slider": "^4.5.5",
    "lucide-react-native": "^0.460.0",

    "react-native-view-shot": "^4.0.3",
    "react-native-svg": "15.8.0",
    "react-native-qrcode-svg": "^6.3.14",
    "expo-sharing": "~13.0.0",
    "expo-file-system": "~18.0.0",
    "expo-image-picker": "~16.0.0",
    "expo-image-manipulator": "~13.0.0",
    "expo-image": "~2.0.0",

    "expo-keep-awake": "~14.0.0",
    "expo-haptics": "~14.0.0",
    "expo-linking": "~7.0.0",
    "dayjs": "^1.11.13"
  },
  "devDependencies": {
    "drizzle-kit": "^0.28.0",
    "@types/react": "~18.3.12"
  }
}
```
