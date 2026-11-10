# Performance Requirements V1 MVP: «BakeCost Pro»

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platform:** Android Mobile App (React Native / Expo SDK 52+, New Architecture)  
> **Related Documents:**  
> * 📄 [V1 MVP Technical Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [V1 MVP Database Schema: Develop/Data Base/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/README.md)  
> * 📄 [Concept & Mathematical Model: Marketing/Idea/idea-concept.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Idea/idea-concept.md)  
> * 📄 [Security Requirements: security.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/security.md)  

---

## 1. Architectural Context & Device Profile

The **BakeCost Pro (V1 MVP)** mobile app is engineered to operate on pastry chefs' personal Android devices. In real-world bakery environments, chefs frequently utilize entry-level hardware (2–3 GB RAM, quad-core MediaTek/Unisoc/Snapdragon 400 series processors) alongside concurrent chat apps, kitchen timers, and streaming audio.

### Performance Imperatives:
* **Zero Network Latency:** Absolute absence of remote HTTP/API requests eliminates all network-induced stalls.
* **Instant Cold Boot:** A chef by the oven or cake turntable must never wait more than 1 second for the app to open.
* **Sub-frame Recalculation:** Modifying butter or cream prices must trigger a complete catalog recalculation faster than a single animation frame (16.6 ms).

---

## 2. Latency Budget & Computation Benchmarks

```mermaid
flowchart LR
    A["Cold Start\n< 800 ms"] --> B["Open Calculator\n< 100 ms"]
    B --> C["Cascading Recalculation\n< 35 ms"]
    C --> D["PNG Quote Render\n< 280 ms"]
    D --> E["SBP QR Generation\n< 50 ms"]
```

| Operation / Scenario | Target Latency | Max Allowable (P99) | Optimization Technique |
| :--- | :---: | :---: | :--- |
| **Cold Start** | $\le 650$ ms | $800$ ms | Hermes JS engine, background thread SQLite initialization, deferred non-critical view loading |
| **Warm / Resume** | $\le 150$ ms | $200$ ms | State preserved in Zustand memory, immediate restoration via React Navigation |
| **Cascading Catalog Recalculation ([VF-003](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md))** | $\le 20$ ms | $35$ ms | In-memory synchronous Expo SQLite transaction, memoized Zustand selectors, delta computations |
| **Pan Scaler Mold Rescaling ([VF-008](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md))** | $\le 2$ ms | $5$ ms | Local mathematical evaluation $K = D_2^2 / D_1^2$ without touching disk storage |
| **Margin & Tax Simulation ([VF-006](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md))** | $\le 1$ ms | $3$ ms | Native `@react-native-community/slider` with 16 ms re-render throttle (60 FPS) |
| **PNG Raster Quote Generation ([VF-009](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md))** | $\le 180$ ms | $280$ ms | Hardware-accelerated capture via `react-native-view-shot` at fixed $1080 \times 1350$ px |
| **Vector SBP QR Generation ([VF-010](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md))** | $\le 25$ ms | $50$ ms | Vector rendering via `react-native-qrcode-svg` with zero remote calls |
| **Pantry Catalog Search** | $\le 10$ ms | $15$ ms | Indexed SQL queries on `name` and `category` sorted natively in SQLite |
| **JSON Local Backup Export / Import** | $\le 100$ ms | $200$ ms (Timeout: $5.0$ s) | Single-stream batch read/write, Zod validation; 5-second safety timeout on filesystem errors |
| **RuStore Billing SDK Invocation** | $\le 1.5$ s | $3.0$ s (Timeout: $10.0$ s) | Async native SDK calls without blocking JS thread; 10s timeout triggers offline fallback |

---

## 3. UI Performance & Frame Rates (FPS)

1. **Frame Rate:**
   * Sustained **60 FPS** across all primary screens (frame render time $\le 16.6$ ms).
   * 90/120 Hz display support without animation stutter.
2. **List Virtualization (Catalog & Pantry):**
   * Ingredient and order lists implemented using virtualized lists (`FlatList` / `FlashList`) with fixed `getItemLayout` and `windowSize = 5`.
   * Initial render of 100 ingredients: $\le 80$ ms.
3. **Touch Interaction Response:**
   * Latency from physical touch to visual ripple/scale feedback: $\le 30$ ms.
   * Tactile haptic feedback via `expo-haptics`: vibration trigger latency $\le 20$ ms.

---

## 4. RAM Footprint & Memory Management

```mermaid
flowchart TD
    subgraph RAM ["RAM Allocation Budget ($\le 120$ MB)"]
        Hermes["Hermes JS Engine + Runtime: 25–35 MB"]
        SQLite["SQLite WAL Cache & Drizzle: 15–20 MB"]
        UI["UI Tree & React Virtual DOM: 20–25 MB"]
        Media["Image Cache (expo-image): 20–30 MB"]
        Headroom["Peak Burst Headroom (ViewShot): 15–20 MB"]
    end
```

* **Idle RAM Consumption:** $\le 65$ MB.
* **Peak RAM Consumption:** $\le 120$ MB (during high-res PNG quote rendering in `react-native-view-shot`).
* **Out Of Memory (OOM) Protection:**
  * Raw camera photos compressed via `expo-image-manipulator` to 1200 px max width ($\le 350$ KB) upon import.
  * Rasterization buffers are forcibly purged immediately after dispatch via `expo-sharing`.
  * Zero memory leaks in Zustand store via strict subscriber cleanup upon component unmount.

---

## 5. SQLite Database Performance (WAL Mode)

1. **Journaling & Cache Configuration:**
   ```sql
   PRAGMA journal_mode = WAL;
   PRAGMA synchronous = NORMAL;
   PRAGMA cache_size = -2000; -- 2 MB memory cache
   PRAGMA temp_store = MEMORY;
   ```
2. **Transaction Benchmarks:**
   * Primary key point lookups: $\le 1.5$ ms.
   * Multi-ingredient recipe joins (`JOIN sub_recipe_items`): $\le 6$ ms.
   * Atomic cascading recalculation across 50 finished desserts: $\le 35$ ms.
3. **Key Performance Indexes:**
   * `CREATE INDEX idx_sub_recipe_items_recipe ON sub_recipe_items(sub_recipe_id);`
   * `CREATE INDEX idx_dessert_components_dessert ON dessert_components(dessert_id);`
   * `CREATE INDEX idx_orders_due_date ON orders(due_date);`

---

## 6. Battery Efficiency

* **Background Services:** **Zero Background Services** in V1 MVP. When the app is minimized, CPU usage drops to $0\%$.
* **Keep-Awake Management ([VF-012](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)):**
   * Screen wake lock (`activateKeepAwakeAsync`) is restricted **only** to active cooking screens (Dessert Calculator, Pan Scaler).
   * Navigating to Settings or backgrounding the app immediately releases the wake lock (`deactivateKeepAwake`).
* **Battery Consumption:** $\le 3–5\%$ battery drain per 1 hour of continuous active kitchen usage with screen on.

---

## 7. Storage Footprint

| Component | Target Size |
| :--- | :---: |
| **Installation APK Size (RuStore / Direct)** | $\le 35$ MB |
| **Uncompressed Application in `data/app`** | $\le 65$ MB |
| **Clean SQLite Database `bakecost.db` (30 seed items)** | $\le 150$ KB |
| **Database Size with 100 Desserts & 300 Orders** | $\le 2.5$ MB |
| **Local Dessert Photos (50 optimized images)** | $\le 18$ MB |
