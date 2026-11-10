# Screen 3.3. Quick Batch Price Update ("Store Receipt")

> **Status:** Approved (Specification and UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Path:** `app/(modals)/quick-price-update.tsx` (Full-screen Modal)  
> **URL Parameters:** `?store=[store_name]` (optional store preset) or none  
> **Purpose:** High-speed batch entry of purchase prices covering 10–20 items at once after a wholesaler or baking supply shopping run. Replaces tedious one-by-one card editing with a streamlined tabular "Receipt" interface. Powers instant batch cascading cost recalculations across the bakery's entire dessert line in a single atomic SQLite transaction in a 100% offline environment.

---

## 1. Problem Statement & Business Value

* **The "15 Minutes Post-Shopping" Friction:** Returning from a wholesale trip (Metro C&C, regional food terminals, or confectionery markets), a baker holds a paper receipt with 10–15 line items (butter, heavy cream, curd cheese, cocoa, pectin, cake drums, boxes). Opening each individual ingredient card, tapping "Edit", typing prices, and returning 15 consecutive times is an exhausting chore that bakers postpone for weeks.
* **The Consequence of Postponed Pricing:** Cake costing in the app remains locked to prices from six months ago. The pastry chef celebrates strong order volumes, only to face an inexplicable cash flow deficit at month's end due to accumulated ingredient inflation.
* **The "One Screen, One Receipt" Fix:** Screen 3.3 models a virtual checkout slip. The baker snaps a receipt photo (or enters prices via continuous NumPad carousel) in 60 seconds. A single tap archives purchase logs and instantly recalculates costs and profit margins across all affected menu items.

---

## 2. Kitchen UI Ergonomics & Key Features

* **Continuous NumPad Carousel (`[ Далее ➔ ]`):**
  - Tapping the price field of the first item launches a custom numeric keypad.
  - A prominent **`[ Далее ➔ ]`** key advances input focus to the subsequent receipt row automatically, eliminating tedious manual taps between rows.
* **Smart "Items in Receipt" Batch Filter:**
  - Preloads items sorted by purchase frequency or previous transactions from the selected vendor;
  - Live query `[ 🔍 + Быстро добавить товар в чек вручную... ]` appends ingredients from the Pantry in 1 tap;
  - Items not purchased in this run can be dismissed via swipe or `✕` without affecting the main database.
* **Live Basket Inflation Metrics:**
  - Pinned footer continuously aggregates total receipt value (e.g. `4,880.00 ₽`) and basket inflation: `▲ +9.8% (+435.00 ₽ vs previous baseline)`.
* **Single-Tap Batch Transaction:**
  - Tapping `[ 💾 Применить чек и пересчитать (14 десертов) ]` triggers an atomic SQLite transaction in $\le 0.5$ seconds.

---

## 3. ASCII-схема интерфейса (Wireframe)

```
┌──────────────────────────────────────────────────┐
│ [ Отмена ]        Чек из магазина    [ Применить ]│
├──────────────────────────────────────────────────┤
│ 🏬 Магазин: [ Метро C&C ▾ ]  Дата: [ Сегодня ▾ ] │
├──────────────────────────────────────────────────┤
│ 📸 ON-DEVICE OCR-СКАНИРОВАНИЕ ЧЕКА               │
│ ┌──────────────────────────────────────────────┐ │
│ │ ⚡ Оцифруйте бумажный чек через камеру/галерею│ │
│ │  [ 📸 Снять чек ]         [ 🖼️ Из галереи ]   │ │
│ │  [ ✍️ Быстрый ввод ]     [ 📥 Очередь чеков ]│ │
│ └──────────────────────────────────────────────┘ │
│ ✨ Статус: Распознано 5 товаров (точность 96%)   │
├──────────────────────────────────────────────────┤
│ 🔍 [ + Быстро добавить товар в чек вручную... ]  │
├──────────────────────────────────────────────────┤
│ СПИСОК ПОЗИЦИЙ В ЧЕКЕ (5 товаров)                │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🧈 Сливочное масло 82.5% (450 г)        [✕]  │ │
│ │ 🤖 OCR: «МАСЛО СЛИВ 82.5% ЭКОМИЛК» [ ✏️ ]    │ │
│ │ Было: 343.00 ₽ (0.76 ₽/г)                    │ │
│ │ НОВАЯ ЦЕНА: [ 405.00 ₽ ✏️ ]   ▲ +18.0% 🔴    │ │
│ │ Удельная: 0.90 ₽/г • В 8 десертах            │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🧀 Сыр Cremette Hochland (800 г)        [✕]  │ │
│ │ 🤖 OCR: «СЫР ТВОРОЖ КРЕМЕТТЕ 800Г» [ ✏️ ]    │ │
│ │ Было: 490.00 ₽ (0.61 ₽/г)                    │ │
│ │ НОВАЯ ЦЕНА: [ 520.00 ₽ ✏️ ]   ▲ +6.1% 🟡     │ │
│ │ Удельная: 0.65 ₽/г • В 5 десертах            │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🥛 Сливки 33% Петмол (1000 мл)          [✕]  │ │
│ │ 🤖 OCR: «СЛИВКИ ПЕТМОЛ Д/ВЗБ 33% 1Л» [ ✏️ ]  │ │
│ │ Было: 395.00 ₽ (0.40 ₽/мл)                   │ │
│ │ НОВАЯ ЦЕНА: [ 395.00 ₽ ✏️ ]   — 0.0% ⚪      │ │
│ │ Удельная: 0.40 ₽/мл • В 9 десертах           │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🌾 Мука пшеничная в/с Макфа (2 кг)      [✕]  │ │
│ │ 🤖 OCR: «МУКА МАКФА ПШЕН В/С 2КГ» [ ✏️ ]     │ │
│ │ Было: 115.00 ₽ (0.058 ₽/г)                   │ │
│ │ НОВАЯ ЦЕНА: [ 110.00 ₽ ✏️ ]   ▼ -4.3% 🟢     │ │
│ │ Удельная: 0.055 ₽/г • В 11 десертах          │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🍫 Шоколад темный Callebaut 54.5% (2.5кг)[✕] │ │
│ │ 🤖 OCR: «КАЛЛЕТЫ ШОК ТЕМН 54.5% 2.5КГ» [ ✏️ ]│ │
│ │ Было: 3 150.00 ₽ (1.26 ₽/г)                  │ │
│ │ НОВАЯ ЦЕНА: [ 3 450.00 ₽ ✏️ ] ▲ +9.5% 🟡     │ │
│ │ Удельная: 1.38 ₽/г • В 4 десертах            │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ═══════════════ СВОДКА ЧЕКА ════════════════════ │
│ Позиций: 5 шт | Общая сумма: 4 880.00 ₽          │
│ Инфляция корзины: ▲ +9.8% (+435.00 ₽ к прошлому) │
│ Затронуто рецептур: 14 готовых тортов и заготовок│
│                                                  │
│ [ 💾 Применить чек и пересчитать 14 десертов ]   │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component Specification

### 4.1. Modal Header
* **`[ Отмена ]`:** Dismisses modal. If edits occurred, shows confirmation: *"Discard receipt changes? Entered amounts will not be saved"*.
* **Header Title:** *"Store Receipt"*.
* **`[ Применить ]` Button:** Mirror shortcut to sticky bottom action button.

### 4.2. Purchase Metadata Block
* **Wholesaler / Store Selector:**
  - Dropdown pre-populated with presets: `[ Metro C&C ]`, `[ Auchan ]`, `[ Food City ]`, `[ Baking Market ]`, `[ VkusVill ]`, `[ + Custom Store ]`.
* **Receipt Date:** Defaults to current date (`Today, 22.09.2026`). Tap opens date picker for retroactive receipt logging.

### 4.3. On-Device OCR Receipt Scanner Card
High-speed automated ingestion module positioned at the top of the modal (100% offline, privacy-first):
1. **`[ 📸 Снять чек ]` Button (Camera On-Device OCR):**
   - Launches camera viewfinder with document framing boundaries (`expo-camera`).
   - Local on-device OCR engine (ML Kit / Vision AI) parses text lines, item titles, package weights, and prices in $\le 2.5$ seconds.
   - Automatically filters out operational noise (VAT lines, loyalty barcodes, register numbers).
2. **`[ 🖼️ Из галереи ]` Button (Gallery Pick & OCR):**
   - Enables selecting a stored receipt photo or electronic bill screenshot from device media storage.
   - Runs identical local parsing and itemization algorithms offline.
3. **`[ 📥 Очередь чеков ]` Button (Async Queue Drawer):**
   - Accesses staged receipts captured on-the-go in 2 seconds ([F-037](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-037-async-receipt-queue.md)).
   - Ingests parsed lines into the review table in a single tap.
4. **`[ ✍️ Быстрый ввод ]` Button (NumPad Direct Batch Entry):**
   - Focuses the first item row immediately for rapid manual price updating via NumPad carousel ([F-033](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-033-numpad-carousel-batch-entry.md)) without taking photos (ideal for farmers' markets and cash purchases).
5. **Recognition Status & Inline OCR Text Correction:**
   - Shows matching outcome: *"✨ Status: 5 items recognized (96% confidence)"*.
   - Each row displays raw OCR text and fuzzy match confidence: `🤖 OCR: 98%` (or `✍️ Manual`).
   - Tapping the inline **`[ ✏️ ]`** pencil icon activates in-place editing of recognized line labels (e.g. correcting "CREMETE" to "Cremette") prior to committing.
   - If an item lacks a database counterpart, presents `[ ❓ Link to Pantry Item ]` ([F-036](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-036-fuzzy-receipt-matching-binding.md)).

### 4.4. Quick Search & Manual Item Addition
* **Input `[ + Добавить позицию вручную... ]`:**
  - Typing 2–3 letters displays an instant dropdown filtering the Pantry ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)).
  - Tapping a search result appends it immediately to the current receipt session.
  - If item does not exist, offers `[ + Create New Product ]`, routing to [Screen 3.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md).
* **Direct Batch Manual Price Entry without Receipts (NumPad Carousel):**
  - For farmers' market or cash purchases without receipts, bakers can enter prices in 20–30 seconds.
  - Tapping the price box activates the NumPad with an oversized **`[ Далее ➔ ]`** key that cycles directly through all rows without closing the keyboard.

### 4.5. Batch Table Rows
Engineered for lightning-fast numerical transcription:
1. **Name & Packaging:** Category emoji, product name, and standard package size (e.g. *"🧈 Pure Butter 82.5% (450 g)"*).
2. **OCR Parsing Badge with Inline Edit:** Raw detected label (e.g. *"BUTTER SWEET CREAM 82.5% 450G"*) with confidence percentage ($98\%$) and `[ ✏️ ]` edit trigger.
3. **Prior Benchmark:** Subdued baseline indicator (*Prior: 343.00 ₽ / 0.76 ₽/g*).
4. **New Price Field `[ 405.00 ₽ ✏️ ]`:**
   - Large touch button ($48 \times 48$ dp target).
   - Pre-populated via On-Device OCR, or editable manually via NumPad with `[ Далее ➔ ]`.
5. **Live Inflation Delta:**
   - Evaluated reactively: `▲ +18.0% 🔴` (alert red for $\ge +5\%$), `🟡` (moderate $+0.1–4.9\%$), `— 0.0% ⚪` (flat), `▼ -4.3% 🟢` (savings).
6. **Dependency Tag:** *"In 8 desserts"* — keeps the chef conscious of ingredient importance.
7. **Dismiss Row `[ ✕ ]`:** Excludes row from current receipt without deleting the ingredient from database.

### 4.6. Sticky Receipt Summary Footer
Fixed above OS navigation bar:
* **Aggregated Session Metrics:**
  - Total items purchased (`5 pcs`);
  - Total receipt expenditure: `4,880.00 ₽`;
  - **Basket Inflation:** `▲ +9.8% (+435.00 ₽ over baseline)`;
  - Affected Recipes Count: `14 finished cakes and batches`.
* **Primary CTA Button & Batch Confirmation Modal:**  
  `[ 💾 Commit Receipt & Recalculate 14 Desserts ]`  
  - If raw material prices increased compared to baseline, system displays a prompt modal:
    > *"Prices for 3 ingredients increased. Update prime cost for all 14 linked desserts right now?*  
    > *[ ⚡ Да, обновить всё ] / [ Позже ]"*
  - **Selecting `[ ⚡ Да, обновить всё ]` (Silent Auto-Reprice):** Runs an atomic SQLite transaction, cascade-updates prime cost and margins across all 14 desserts and sub-recipes, clears inflation warning flags (`hasPriceWarning = false`), and emits Haptic Success: *"Prices updated! 14 desserts recalculated in 0.3s"*.
  - **Selecting `[ Позже ]`:** Records new ingredient purchase prices in Pantry and appends price history, but retains current calculated recipe costs, tagging all 14 dependent items with `⚠️ Price Audit Needed` badge (`hasPriceWarning = true`) for subsequent review on [Screen 2.4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md) and batch resolution via [F-020](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing.md).

---

## 5. TypeScript Data Model (`QuickPriceUpdateSession`)

```typescript
export interface ReceiptItemDraft {
  ingredientId?: string;              // Pantry item UUID (null if unmatched)
  name: string;                       // "Pure Butter 82.5%"
  category: string;                   // 'dairy'
  packageSize: number;                // 450 (g, ml, pcs)
  unitType: 'gram' | 'ml' | 'piece' | 'meter';
  
  // OCR Metadata
  rawOcrTitle?: string;               // "BUTTER SWEET CREAM 82.5% 450G"
  ocrConfidencePercent?: number;      // 98 (%)
  matchType: 'exact' | 'fuzzy' | 'manual';
  
  previousPurchasePriceRub: number;   // 343.00
  previousUnitPriceRub: number;       // 0.7622
  
  newPurchasePriceRub: number;        // 405.00 (scanned or entered)
  newUnitPriceRub: number;            // 0.9000 (computed)
  
  priceChangePercent: number;         // +18.08 (%)
  isPriceChanged: boolean;            // true
  
  dependentRecipesCount: number;      // 8
}

export interface StoreReceiptSession {
  id: string;                         // Receipt session UUID
  storeName: string;                  // "Metro C&C"
  receiptDate: string;                // "2026-09-22"
  scanSource: 'manual' | 'ocr_camera' | 'ocr_gallery';
  
  items: ReceiptItemDraft[];          // Array of receipt lines
  
  totalItemsCount: number;            // 5
  totalReceiptAmountRub: number;      // 4880.00
  previousTotalAmountRub: number;     // 4445.00
  basketInflationPercent: number;     // +9.79 (%)
  basketInflationDeltaRub: number;    // +435.00
  
  totalDependentRecipesAffected: number; // 14
  createdAt: string;                  // ISO 8601
}
```

---

## 6. Inter-Screen Navigation Map (Routing Map)

```mermaid
flowchart TD
    RECEIPT["[3.3] Quick Batch Price Update 'Store Receipt'<br/>(app/(modals)/quick-price-update.tsx)"]
    
    %% Inbound Routes
    DASHBOARD["[1.1] Operations Dashboard<br/>('Store Receipt' Quick Button / Queue)"] --> RECEIPT
    PANTRY["[3.1] Pantry Inventory<br/>('[ 🧾 Receipt ]' Header Action)"] --> RECEIPT
    
    %% OCR & Scanner Actions
    RECEIPT -->|"[ 📸 Snap Receipt ]"| CAMERA["Camera (On-Device ML Kit OCR)"]
    RECEIPT -->|"[ 🖼️ From Gallery ]"| GALLERY["Gallery Media Picker (Local OCR)"]
    CAMERA -->|Parsed Items & Prices| RECEIPT
    GALLERY -->|Parsed Items & Prices| RECEIPT
    
    %% Receipt Queue
    RECEIPT -->|"[ 📥 Receipt Queue ]"| QUEUE["[F-037] Background OCR Queue"]
    QUEUE -->|Ingest Staged Session| RECEIPT
    
    %% Outbound Routes
    RECEIPT -->|"[ Отмена ]"| BACK["Return to Calling Screen"]
    RECEIPT -->|"[+ Create New Product]"| S3_2["[3.2] Ingredient Card"]
    
    %% Commit Action
    RECEIPT -->|"[ 💾 Commit Receipt ]"| TRANSACTION["Atomic SQLite Transaction:<br/>1. Insert price_history rows<br/>2. Update ingredients table<br/>3. Cascade recalculate Desserts 2.2 & Sub-Recipes 2.5"]
    TRANSACTION --> S3_1["[3.1] Updated Pantry"]
    TRANSACTION --> DASHBOARD_UPDATE["[1.1] Dashboard: Refreshed Inflation Date"]
```

---

## 7. Screen Acceptance Criteria

* **AC-1 (Batch Recalculation Performance & Choice Modal):** Batch committing up to 25 receipt items with cascading cost and margin updates across 30+ recipes in SQLite completes in $\le 500$ ms. When raw material prices increase, system always presents an immediate batch recalculation choice (`[ ⚡ Да, обновить всё ]`) or defers audit (`[ Позже ]`) setting `hasPriceWarning = true`.
* **AC-2 (On-Device OCR Performance & Matching Accuracy):** Capturing receipt photo parses text and unit prices in $\le 2.5$ seconds completely locally on-device (ML Kit / Vision AI). The fuzzy matching algorithm correlates abbreviated receipt labels with Pantry items at $\ge 90\%$ accuracy in adequate lighting.
* **AC-3 (Manual OCR Text Correction & Price Calibration):** For every receipt row, bakers can edit recognized text labels inline (`[ ✏️ ]`) and adjust prices using the NumPad. Changes instantaneously refresh Pantry match bindings without requiring a re-scan.
* **AC-4 (Continuous NumPad Flow):** When manually adjusting, tapping `[ Далее ➔ ]` on the numeric keypad advances focus to the subsequent row, auto-scrolling the viewport without dismissing the keyboard.
* **AC-5 (Reactive Basket Inflation Aggregation):** Modifying any line item immediately recalculates unit rate ($P_{unit} = P_{pack} / S_{pack}$), aggregate spend, and composite basket inflation $\Delta_{basket}\%$ in the sticky footer.
* **AC-6 (Kitchen Ergonomics):** Price entry badges, dismissal buttons `✕`, and camera triggers maintain minimum touch targets of $48 \times 48$ dp to support rapid single-finger use in active bakeries.

---

## Features

- [`[F-008] AI On-Device OCR Receipt Scanner & Batch Price Entry`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md) — Rapid grocery slip intake via local on-device OCR camera capture with inline text correction and cascading margin recalculations across all catalog items.
- [`[F-033] Rapid Batch NumPad Carousel & In-Receipt Fast Search`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-033-numpad-carousel-batch-entry.md) — Ultra-fast entry and manual calibration of purchase prices across 10–20 grocery lines in under 30 seconds without keyboard dismissal via continuous NumPad focus stepping.
- [`[F-034] Receipt Basket Inflation Analytics & Price Delta Badges`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-034-basket-inflation-analytics.md) — Real-time dynamic calculation of unit rates, item-specific inflation deltas, and weighted basket inflation for the procurement run.
- [`[F-035] Batch SQLite Receipt Transaction & Controlled Cascade Repricing Flow`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-035-batch-receipt-cascade-repricing.md) — Atomic receipt persistence in SQLite with controlled cascading: 1-tap Silent Auto-Reprice in $\le 0.5$s or deferred audit.
- [`[F-036] Fuzzy Receipt Item Matching & Manual Pantry Binding`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-036-fuzzy-receipt-matching-binding.md) — Automatic mapping of cryptic retail receipt lines to pantry ingredients with confidence scores, manual linking, and alias caching.
- [`[F-037] Async Receipt Capture & Processing Queue`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-037-async-receipt-queue.md) — 2-second on-the-go receipt photo snap, staging in SQLite queue, offline background OCR parsing, and actionable review widget on Operations Dashboard.
