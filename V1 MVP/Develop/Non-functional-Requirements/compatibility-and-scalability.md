# Compatibility & Scalability Requirements V1 MVP: «BakeCost Pro»

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platform:** Android Mobile Operating System (API 26..35)  
> **Related Documents:**  
> * 📄 [V1 MVP Technical Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [V1 MVP Database Schema: Develop/Data Base/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/README.md)  
> * 📄 [Migration Bridge to Target DB: AI Docs/Develop/Data Base/README.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/README.md)  

---

## 1. Architectural Context

The **BakeCost Pro (V1 MVP)** app targets maximum accessibility across Russian home pastry chefs. The device fleet is heterogeneous: from modern Xiaomi/Samsung flagships to older devices manufactured between 2018–2020 used dedicatedly as "kitchen bench phones".

---

## 2. Android Operating System Compatibility Matrix

```mermaid
flowchart LR
    Min["Minimum Version:\nAndroid 8.0 (API 26 - Oreo)"] --> Target["Target Version:\nAndroid 14 (API 34)"]
    Target --> Max["Future Version:\nAndroid 15+ (API 35)"]
```

| Parameter | Standard / Threshold | Rationale |
| :--- | :---: | :--- |
| **Minimum OS Version (minSdkVersion)** | **Android 8.0 (API 26)** | Covers $>97.8\%$ of active Android smartphones across Russia and CIS |
| **Target OS Version (targetSdkVersion)** | **Android 14 (API 34)** | Complies with RuStore and Google Play Console publishing guidelines |
| **Hardware Architectures (ABI)** | `arm64-v8a`, `armeabi-v7a`, `x86_64` | Full coverage for 64-bit and 32-bit ARM hardware chipsets |
| **JavaScript Runtime** | **Hermes Engine** | Ahead-of-time bytecode compilation, minimal memory footprint, $<800$ ms cold start |
| **Minimum Hardware Requirements** | RAM: $\ge 2$ GB, Flash: $\ge 100$ MB free, CPU: $\ge 1.4$ GHz (4 cores) | Runs smoothly on entry-level Redmi 9A, Samsung Galaxy A03, and equivalents |

---

## 3. Screen Form-Factor & Responsive Adaptation

1. **Screen Sizes & Resolution Ranges:**
   * Compact phones: screen diagonal $4.7" - 5.5"$ (HD $1280 \times 720$);
   * Modern standard smartphones: screen diagonal $6.0" - 6.8"$ (Full HD+ $2340 \times 1080$, $2400 \times 1080$);
   * Large devices & mini-tablets: screen diagonal $7.0" - 8.5"$ (WXGA / FHD).
2. **Pixel Density (Screen Density):**
   * Pixel-perfect icon and typography rendering via `lucide-react-native` across `hdpi`, `xhdpi`, `xxhdpi`, `xxxhdpi`.
3. **Screen Orientation:**
   * V1 MVP is strictly locked to **Portrait Only**.
   * *Rationale:* Prevents unintentional orientation flipping when placing the phone onto angled kitchen stands or handling with one hand.
4. **Safe Area Insets & Cutouts:**
   * Handled via `react-native-safe-area-context` for teardrop notches, punch-holes, dynamic islands, rounded display corners, and Android gesture navigation bars.

---

## 4. Data Scalability

Although V1 MVP is an offline mobile application, the database schema and list components are engineered for heavy commercial workloads:

```mermaid
flowchart TD
    subgraph Scale ["V1 MVP Catalog Scalability"]
        Ing["Up to 500 Pantry Ingredients"]
        Sub["Up to 200 Sub-Recipes"]
        Des["Up to 150 Finished Desserts"]
        Ord["Up to 2,000 Archived Orders"]
    end
    subgraph Perf ["Response Guarantees"]
        O1["Lookup Time: $O(1)$ or $O(\log N)$"]
        List["Virtualized Lists (FlatList / FlashList)"]
        NoJank["Zero UI Jitter (60 FPS)"]
    end
    Scale --> Perf
```

| Entity | Baseline V1 | Scalability Ceiling | Engine Performance Under Peak Load |
| :--- | :---: | :---: | :--- |
| **Pantry Ingredients** | 30 seed items | Up to **500** items | Search query via `idx_ingredients_user_name` $\le 10$ ms |
| **Sub-Recipe Cards** | 5 baseline | Up to **200** cards | Instant recalculation via memoized Zustand selectors |
| **Catalog Desserts** | Up to 5 (Free) / 25 (PRO) | Up to **150** desserts | Atomic cascading recalculation across entire catalog $\le 35$ ms |
| **Orders Ledger** | 10–20 active | Up to **2,000** orders | Virtualized calendar with month pagination, database file $\le 5$ MB |

---

## 5. Backward Compatibility & Migration Bridge to AI Docs Ecosystem

The V1 MVP architecture is designed as a **Strict Subset** of the target 18-table schema in [AI Docs/Develop/Data Base](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/README.md):

1. **Owner Identifier Column (`user_id`):**
   * All 8 tables in V1 MVP include `user_id DEFAULT 'local_user'`.
   * Future cloud sync will not require table recreation or SQL rewrites.
2. **Unified Column Names:**
   * Core calculated columns (`calculated_cost_price_rub`, `gross_weight_g`, `cost_per_100g_rub`, `labor_hourly_rate_rub`) share identical data types and naming conventions.
3. **Seamless Drizzle Migrations:**
   * Upgrading from V1 MVP to the full AI Docs version executes via an automated `drizzle-kit` migration:
     - Creates `users` profile;
     - Normalizes `(client_name, client_phone)` pairs from `orders` into the new `clients` table;
     - Retains 100% of existing user formulations without data loss.

---

## 6. Concurrency Management & Input Throttling

1. **Single Heavy Task Concurrency (Concurrency = 1):**
   * The client allows strictly **one heavy file or graphics task** at a time (view-shot PNG rendering, JSON dump export, backup import).
   * A modal loading overlay (`ActivityIndicator`) locks user interaction during execution, avoiding race conditions in SQLite.
2. **UI Touch Debounce:**
   * All calculation, save, and export action buttons feature a **300 ms** hardware debounce to filter accidental multi-tap events.

---

## 7. FinOps & Operating Costs (Cost per User)

* **Server Infrastructure Costs:** **0.00 ₽ / month** ($0 Backend).
* **Cost to Serve per Active User:** **0.00 ₽**.
* All computation and storage remain self-contained on the pastry chef's local smartphone hardware.
