# Screen 3.2. Ingredient Card & Price History

> **Status:** Approved (Specification and UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Path:** `app/(modals)/ingredient-edit.tsx` (Full-screen Modal)  
> **URL Parameters:** `?id=[ingredient_id]` (editing existing item) or none (creating new ingredient)  
> **Purpose:** Comprehensive passport for raw ingredients, sub-recipes, or packaging supplies. Manages package sizing, tracks price dynamics and seasonal inflation surges in a chronological purchase log. Powers cascading cost recalculations across all dependent sub-recipes and finished desserts upon saving updated prices.

---

## 1. Problem Statement & Business Value

* **The Anatomy of an Inflation Cascade:** A single 80 ₽ price hike on a block of butter immediately impacts unit costs in 3 creams, 2 sponge cakes, and 8 finished cakes. If the pastry chef recalculates these manually in spreadsheets, it consumes 1 to 2 hours of tedious work — or, more commonly, gets postponed, causing the baker to operate at an invisible loss.
* **Purchase History vs. Supplier Overpricing:** Logging purchase dates, supplier names, and receipt prices empowers the baker to:
  1. Compare wholesale suppliers (Metro C&C, specialized bakery distributors, regional markets);
  2. Track seasonal price cycles (berry price spikes in winter, dairy surges before New Year and Easter);
  3. Justify cake price adjustments to clients with tangible, factual inflation graphs.
* **Referential Integrity & Safe Deletion:** Deleting an ingredient that is already referenced inside a cake recipe breaks historical financial reporting. Screen 3.2 enforces **Soft Deletion / Archival** rather than destructive deletion.

---

## 2. Kitchen UI Ergonomics & Key Features

* **On-the-Fly Pack-to-Unit Calculator:** Entering package size (e.g., `450 g`) and receipt cost (`405.00 ₽`) instantly derives:
  - Granular unit cost: **`0.90 ₽ / g`**;
  - Bulk metric price: **`900.00 ₽ / kg`**;
  - Inflation delta against prior purchase: `▲ +18.0% (+62.00 ₽ per pack)`.
* **Live Menu Impact Preview:** Before saving, the baker sees the exact ripple effect across the product line:
  * *"Buttercream: cost increases from 42.00 to 46.50 ₽/100g"*;
  * *"Red Velvet Cake: total cost rises from 1,420 to 1,475 ₽ (+55 ₽)"*.
* **Cascading Recalculation Toggle:** `[✓] Автоматически пересчитать себестоимость связанных изделий` (enabled by default).
* **Direct Purchase Logging:** Bakers can log newly bought stock directly from this screen (`[ + Добавить закупку ]`) without overriding historical data points.
* **Large Touch Steppers & NumPad:** Package weight ($\pm 50$g, $\pm 100$g, $\pm 1$ pc) and purchase sums ($\pm 10$ ₽, $\pm 50$ ₽) can be tuned with single gloved taps or entered directly via on-screen NumPad.

---

## 3. ASCII-схема интерфейса (Wireframe)

```
┌──────────────────────────────────────────────────┐
│ [ Отмена ]        Карточка сырья     [ Сохранить ]│
├──────────────────────────────────────────────────┤
│ 🏷️ Название продукта *                           │
│ [ 🧈 Сливочное масло 82.5%                     ] │
│                                                  │
│ Производитель / Бренд:                           │
│ [ Экомилк Professional                         ] │
│                                                  │
│ Категория сырья:                                 │
│ [ [🥛 Молочка] ] [ 🍫 Шоколад ] [ 🌾 Бакалея ] ➔ │
├──────────────────────────────────────────────────┤
│ ⚖️ ПАРАМЕТРЫ ФАСОВКИ И ЗАКУПКИ                   │
│ Единица измерения:                               │
│ (•) Граммы (г)    ( ) Миллилитры (мл)   ( ) Штуки │
│                                                  │
│ Вес / объем пачки:                               │
│ [ - 50г ]        [ 450 г ✏️ ]        [ + 50г ]   │
│                                                  │
│ Закупочная цена пачки в чеке:                    │
│ [ - 10₽ ]       [ 405.00 ₽ ✏️ ]       [ + 10₽ ]  │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ УДЕЛЬНАЯ ЦЕНА: 0.9000 ₽ / г (900.00 ₽ / кг)  │ │
│ │ Динамика: ▲ +18.0% к закупке от 14.07.2026   │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ 📈 ИСТОРИЯ ЗАКУПОК И ИНФЛЯЦИЯ   [+ Закупка]      │
│ [ Метро C&C ] [ База Кондитер ] [ Ашан ] ➔ (1 тап)│
│                                                  │
│ • 22.09.2026  •  Метро C&C      ▲ +18.0% 🔴     │
│   405.00 ₽ за 450 г  ➔  0.90 ₽/г                 │
│ ──────────────────────────────────────────────── │
│ • 14.07.2026  •  База «Кондитер» ▲ +5.2% 🟡      │
│   343.00 ₽ за 450 г  ➔  0.76 ₽/г                 │
│ ──────────────────────────────────────────────── │
│ • 02.04.2026  •  Ашан            — База ⚪       │
│   326.00 ₽ за 450 г  ➔  0.72 ₽/г                 │
├──────────────────────────────────────────────────┤
│ ⚠️ КАСКАДНЫЙ ПЕРЕСЧЕТ СЕБЕСТОИМОСТИ              │
│ Изменение затронет: 3 полуфабриката и 8 десертов │
│                                                  │
│ • Крем-чиз на масле:  42.00 ➔ 46.50 ₽/100г       │
│ • Торт «Красный бархат»: 1 420 ➔ 1 475 ₽ (+55 ₽) │
│   💡 Рек. цена: 2 600 ₽/кг (+150 ₽ для маржи 50%)│
│ • Капкейки ванильные:    410 ➔ 435 ₽ (+25 ₽)     │
│                                                  │
│ [✓] Автоматически обновить себестоимость изделий │
├──────────────────────────────────────────────────┤
│ ⚙️ СКЛАДСКИЕ ПАРАМЕТРЫ (ОПЦИОНАЛЬНО)             │
│ Неснижаемый остаток (лимит тревоги): [ 500 г   ] │
│ Фактический остаток на кухне:        [ 1 350 г ] │
│ Для упаковки: [ -1 шт ] [ -5 шт ] [ ⚡ Списать 5 шт]│
├──────────────────────────────────────────────────┤
│               [ 📦 Перенести в архив ]           │
│        [ 🗑️ Удалить продукт (если не связан) ]   │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component Specification

### 4.1. Modal Header
* **`[ Отмена ]`:** Closes modal dialog. If dirty changes exist, triggers confirmation dialog: *"Discard unsaved changes?"*.
* **Header Title:** *"Ingredient Details"* (when editing) or *"New Material"* (when creating).
* **`[ Сохранить ]`:** Validates form inputs, persists row in `ingredients` table, creates a new entry in `price_history`, and runs cascading calculations across dependent recipes.

### 4.2. Block 1: Ingredient Metadata
* **Ingredient Name:** Required text input (e.g. *"Pure Butter 82.5%"*).
* **Manufacturer / Brand:** Optional text field (e.g. *"Ekomilk Professional"*), helping bakers differentiate premium commercial stock from retail brands.
* **Category Selector (Horizontal Chips):**
  - `[ 🥛 Dairy ]`, `[ 🍫 Chocolate ]`, `[ 🌾 Grocery ]`, `[ 🍓 Purees ]`, `[ 🥜 Nuts ]`, `[ 🍬 Decor ]`, `[ 📦 Packaging ]`, `[ 🧤 Consumables ]`.

### 4.3. Block 2: Packaging & Purchase Parameters
* **Unit Type Selector:**
  - `(•) Grams (g)` — bulk flours, sugars, butter, cheeses;
  - `( ) Milliliters (ml)` — liquids (milk, flavor extracts, syrups);
  - `( ) Pieces (pcs)` — eggs, cake drums, boxes, toppers;
  - `( ) Meters (m)` — ribbons, parchment rolls, cling film.
* **Package Size:**
  - Steppers $\pm 50$g / $\pm 100$g / $\pm 1$ pc;
  - Direct tap on pencil badge (`[ 450 g ✏️ ]`) opens on-screen NumPad.
* **Purchase Price:**
  - Steppers $\pm 10$ ₽ / $\pm 50$ ₽;
  - Direct tap on amount (`[ 405.00 ₽ ✏️ ]`) for exact decimal pricing.
* **Unit Cost Summary Badge:**
  - Highlighted: **`0.9000 ₽ / г`** (parenthetical bulk metric: **`900.00 ₽ / kg`**);
  - Dynamic inflation delta: `▲ +18.0% vs purchase on 14.07.2026 (+62.00 ₽/pack)`.

### 4.4. Block 3: Purchase History Ledger
* **`[ + Purchase ]` Button:** Quickly logs a new supplier transaction with date, store name, and price without overriding prior records.
* **Adaptive Vendor Chips (1-tap):** Horizontal scroll with 3–4 most recent vendors (LRU cache: Metro, Baker Base, Auchan, Samokat) to select store with single tap without keyboard.
* **History List:** Sorted chronologically from newest to oldest (date, vendor, pack price, unit rate, color-coded trend badge).
* **Base Price Toggle:** `[✓] Set as active base price for recipes` (prevents promotional discount from lowering recipe baselines).

### 4.5. Block 4: Cascading Cost Impact Engine
* **Dependency Mapping:** Queries SQLite for all sub-recipes (Screen 2.5) and finished desserts (Screen 2.2) referencing this ingredient UUID.
* **Impact Preview:** Shows key affected items with old vs new cost.
* **Selling Price Defense Recommendation:** If cake margin drops below safety threshold (e.g. $<40\%$), system auto-calculates and displays: *«💡 Rec. price: 2,600 ₽/kg (+150 ₽ to maintain 50% margin)»*.
* **Toggle `[✓] Автоматически обновить себестоимость изделий`:** Recalculates all dependent items within a single atomic SQLite transaction. Booked customer orders remain protected via immutable `snapshotCostRub`.

### 4.6. Block 5: Inventory Parameters & Safe Deletion
* **Minimum Safety Stock:** Threshold quantity in grams/pcs. If kitchen stock drops below this value, the Operations Dashboard ([Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)) triggers a warning: *"Butter running low (300g remaining)"*.
* **Express Packaging Decrement Buttons:** For count-based items (boxes, cake boards), quick buttons `[ -1 pc ]`, `[ -5 pcs ]`, `[ ⚡ Used 5 pcs ]` decrease inventory in 1 tap without virtual keyboard.
* **`[ 📦 Move to Archive ]` Button:** Safely hides ingredient from recipe creation pickers while preserving integrity in past orders and costing records.
* **`[ 🗑️ Удалить сырьё ]` Button:** Enabled **only** when `dependentRecipes.length === 0`. If links exist, button is disabled with tooltip: *"Cannot delete: material is used in 8 desserts. Remove from recipes first or archive"*.

---

## 5. TypeScript Data Model (`IngredientDetail` & `PriceHistoryEntry`)

```typescript
export interface PriceHistoryEntry {
  id: string;                         // History row UUID
  ingredientId: string;               // Ingredient UUID
  purchaseDate: string;               // "2026-09-22"
  storeOrSupplierName?: string;       // "Metro C&C"
  packageSize: number;                // 450
  purchasePriceRub: number;           // 405.00
  unitPriceRub: number;               // 0.90
  priceChangePercent: number;         // +18.0
  createdAt: string;                  // ISO 8601
}

export interface DependentRecipeImpact {
  recipeId: string;                   // Dessert or sub-recipe UUID
  recipeName: string;                 // "Red Velvet Cake"
  recipeType: 'sub_recipe' | 'dessert';
  oldCostRub: number;                 // 1420.00
  newCostRub: number;                 // 1475.00
  deltaCostRub: number;               // +55.00
}

export interface IngredientDetail {
  id: string;                         // Ingredient UUID
  name: string;                       // "Pure Butter 82.5%"
  brand?: string;                     // "Ekomilk Professional"
  category: string;                   // 'dairy'
  unitType: 'gram' | 'ml' | 'piece' | 'meter';
  
  // Active Purchase Metrics
  packageSize: number;                // 450
  purchasePriceRub: number;           // 405.00
  unitPriceRub: number;               // 0.9000
  
  // Inventory Thresholds
  minStockAlertQuantity?: number;     // 500
  currentStockQuantity?: number;      // 1350
  
  // Price History Ledger
  priceHistory: PriceHistoryEntry[];
  
  // Recipe Dependencies
  dependentRecipes: DependentRecipeImpact[];
  autoRecalculateDependents: boolean; // true
  
  isArchived: boolean;
  updatedAt: string;                  // ISO 8601
}
```

---

## 6. Inter-Screen Navigation Map (Routing Map)

```mermaid
flowchart TD
    CARD["[3.2] Ingredient Card & Price History<br/>(app/(modals)/ingredient-edit.tsx)"]
    
    %% Inbound Navigation
    S3_1["[3.1] Pantry Inventory<br/>(Card tap or FAB '+')"] -->|"?id=..."| CARD
    S2_5["[2.5] Sub-Recipe Tech Card<br/>('Create New Ingredient')"] --> CARD
    
    %% Outbound Navigation
    CARD -->|"[ Отмена ]"| BACK["Return to Pantry 3.1"]
    CARD -->|"[ Сохранить ]"| CASCADE["Cascading SQLite Recalculation<br/>(Desserts 2.2, Sub-Recipes 2.5)"]
    CASCADE --> S3_1
    CASCADE --> DASHBOARD["[1.1] Operations Dashboard<br/>(Fires inflation badge)"]
    CARD -->|"[ 📦 Archive ]"| S3_1
```

---

## 7. Screen Acceptance Criteria

* **AC-1 (Instant Unit Price Calculation):** Any change to package size or purchase price recalculates unit price ($₽/g$, $₽/ml$, $₽/pc$) and bulk rate per $1$ kg in $<5$ ms.
* **AC-2 (Chronological Inflation Derivation):** Adding a new purchase entry automatically computes $\Delta\%$ inflation relative to the chronologically prior entry. History ledger displays entries sorted descending by `purchaseDate`.
* **AC-3 (Cascading Recalculation Across Recipes):** When `autoRecalculateDependents` is checked, tapping `[ Сохранить ]` atomically updates `totalRawCostRub` and `costPer100gNetRub` in all linked sub-recipes (Screen 2.5) and finished cakes (Screen 2.2). Execution latency $\le 1.0$ second.
* **AC-4 (Integrity Protection & Destructive Deletion Guard):** The `[ 🗑️ Удалить сырьё ]` action is strictly disabled when `dependentRecipes.length > 0`. The UI offers `[ 📦 Move to Archive ]` to prevent corrupting past orders or costing sheets.
* **AC-5 (Safety Stock Dashboard Integration):** If kitchen stock falls below `minStockAlertQuantity`, the flag `isLowStock = true` is committed to SQLite and rendered on the Daily Operations Dashboard ([Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)).
* **AC-6 (Kitchen Ergonomics):** Stepper buttons ($\pm 50$g, $\pm 10$ ₽), toggles, and action buttons maintain touch targets $\ge 48 \times 48$ dp for effortless gloved operation.

---

## 8. Related Features

- [`[F-028] Ingredient Pack Sizing & Kitchen Unit Cost Calculator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-028-ingredient-pack-cost-calculator.md) — Measurement unit selection, pack sizing, and purchase price entry via kitchen steppers and NumPad with instant reactive unit cost conversion (RUB/g, RUB/ml, RUB/pc).
- [`[F-029] Chronological Purchase Ledger & Supplier Inflation Tracking`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-029-ingredient-price-history-ledger.md) — Chronological purchase timeline with vendor indexing, invoice logging, inflation delta calculation (Δ%), and base recipe price safeguard during promotional discounts.
- [`[F-030] Cascading Recipe Cost Impact Preview & Batch Repricing Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-030-ingredient-cascading-impact-repricing.md) — Pre-save interactive preview of prime cost increases and margin erosion across dependent recipes, executing atomic SQLite batch updates in 1 tap.
- [`[F-031] Pantry Safety Stock Thresholds & Kitchen Low-Stock Alerts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-031-ingredient-safety-stock-alerts.md) — Configurable minimum safety stock thresholds and on-hand balance tracking with proactive shortage alerts on the Operations Dashboard.
- [`[F-032] Soft Archiving Lifecycle & Referential Integrity Protection`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-032-ingredient-archiving-integrity-guard.md) — Strict hard deletion lock on recipe-linked materials and one-tap safe soft archiving preserving past orders and recipe costing matrices.

