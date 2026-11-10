# Screen 3.1. Raw Materials & Packaging Catalog (Pantry Inventory & Price Tracker)

> **Status:** Approved (Specification and UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Path:** `app/(tabs)/pantry.tsx` (Bottom Tab 3)  
> **Purpose:** Central inventory ledger of pastry ingredients, supplies, and packaging materials with live purchase price tracking and inflation alerts. Serves as the primary source of truth for unit costs (₽/g, ₽/ml, ₽/pc) feeding into sub-recipes (Screen 2.5) and finished dessert costing (Screen 2.2). Provides an express store receipt batch entry shortcut and shields confectioners from hidden cash bleed caused by supplier price hikes.

---

## 1. Problem Statement & Business Value

* **Hidden Raw Material Inflation:** Core pastry staples (82.5% butter, curd cream cheese, 33% dairy cream, Belgian chocolate, almond flour) experience violent price surges of 15% to 40% annually. When bakers buy butter at 460 ₽ instead of 320 ₽, they frequently forget to update their costing cards, selling custom cakes at breakeven or even negative margins for months.
* **Dual Nature of Pastry Inventory:**
  1. **Bulk / Volume Raw Ingredients (Food/Raw):** flour, sugar, chocolate callets, cheeses, fruit purees (tracked in grams and milliliters);
  2. **Counted & Packaging Items (Non-food/Packaging):** 3.2mm reinforced cake drums, clear window cardboard boxes, satin ribbons, candles, thermal bags (tracked in pieces and meters).
* **Package Math to Scale Units:** Bakers purchase a 500g butter block for 450 ₽, but scale out 137g into cake batter. The screen automatically calculates the underlying unit cost ($0.90$ ₽/g or $900$ ₽/kg), eliminating mental arithmetic and costly calculation blunders.
* **Instant Store Receipt Batch Entry Point:** Rather than tedious item-by-item manual edits, Screen 3.1 provides 1-tap access to express receipt entry ([Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-33-quick-batch-price-update-store-receipt)).

---

## 2. Kitchen UI Ergonomics & Key Features

* **High-Visibility Unit Price Focus:** Cards prominently emphasize the unit rate in bold typography (e.g., **`0.60 ₽ / g`**), since this granular cost feeds directly into kitchen scale assembly.
* **Dynamic Inflation Trend Badges:** Purchase history visualizers indicate price movements at a glance: `▲ +18%` (alert red badge), `▼ -5%` (saving green badge), `— 0%` (neutral gray badge).
* **Cross-Recipe Dependency Tag:** An interactive tag (e.g. `🔗 In 7 desserts`) reveals ingredient usage. Tapping it filters the recipe list to immediately identify which menu items require pricing reviews.
* **Free Tier Quota Management (Paywall Trigger):** Free tier accounts can register up to 20 raw materials. A header indicator reads: *"16 of 20 pantry items (Free plan)"*. Attempting to add item #21 triggers [Screen 7.3 (Paywall PRO)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-73-bakecost-pro-subscription-paywall).
* **Ergonomic Swipe Actions:** Left swipe exposes rapid price alteration; right swipe archives legacy or discontinued ingredients.

---

## 3. ASCII Wireframe

```
┌──────────────────────────────────────────────────┐
│ 🏪 Pantry & Prices          [ 🧾 Receipt ] [ 🔍 ]│
│ 16/20 items (Free) • Unlock PRO ➔                │
├──────────────────────────────────────────────────┤
│ ⚠️ INFLATION WARNING BANNER                      │
│ Butter 82.5% surged by +18% in recent purchase.  │
│ [ 🔄 Update cost in 7 dependent desserts ]       │
├──────────────────────────────────────────────────┤
│ 🔍 [ Search by ingredient name or brand...     ] │
│                                                  │
│ Categories:                                      │
│ [ [All (24)] ] [ 🥛Dairy (6) ] [ 🍫Chocolate (4) ]➔│
├──────────────────────────────────────────────────┤
│ Sorting: [ Price Surge 📈 ▾ ]       Items: 24   │
├──────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────┐ │
│ │ 🧈 Pure Butter 82.5%              ▲ +18% 🔴 │ │
│ │ Brand: "Ekomilk" • Dairy Products            │ │
│ │ Pack: 450 g = 405.00 ₽                       │ │
│ │ UNIT COST: 0.90 ₽ / g       (900.00 ₽ / kg)  │ │
│ │ [ 🔗 In 8 desserts ]        Updated: Yesterday│ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🧀 Curd Cream Cheese Cremette     ▲ +6% 🟡   │ │
│ │ Brand: "Hochland Professional"               │ │
│ │ Tub: 800 g = 520.00 ₽                        │ │
│ │ UNIT COST: 0.65 ₽ / g       (650.00 ₽ / kg)  │ │
│ │ [ 🔗 In 5 desserts ]        Updated: 3 days  │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🍫 Dark Chocolate 54.5% Callebaut  — 0% ⚪   │ │
│ │ Brand: "Barry Callebaut" • Belgium           │ │
│ │ Bag (callets): 2500 g = 3,450.00 ₽           │ │
│ │ UNIT COST: 1.38 ₽ / g       (1380.00 ₽ / kg) │ │
│ │ [ 🔗 In 4 desserts ]        Updated: 2 wks   │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🌾 Premium Wheat Flour            ▼ -3% 🟢   │ │
│ │ Brand: "Makfa" • Grocery                     │ │
│ │ Bag: 2000 g = 110.00 ₽                       │ │
│ │ UNIT COST: 0.055 ₽ / g      (55.00 ₽ / kg)   │ │
│ │ [ 🔗 In 11 desserts ]       Updated: 1 mo    │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 📦 Tall Cake Box 26x26x20 cm       — 0% ⚪   │ │
│ │ Type: Packaging • Clear display window       │ │
│ │ Pack: 10 pcs = 950.00 ₽                      │ │
│ │ UNIT COST: 95.00 ₽ / pc                      │ │
│ │ [ 🔗 In 14 desserts ]       Updated: 2 mos   │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│                  [ + Add Material ] (FAB)        │
├──────────────────────────────────────────────────┤
│ ══════════════ BOTTOM TAB BAR ══════════════════ │
│ [ 📊 Brief ] [ 🎂 Desserts ] [ 🏪 PANTRY ] ...   │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component Specification

### 4.1. App Bar Header
* **Title:** *"Pantry & Prices"* paired with `Store` / `Package` icon.
* **Quick Action `[ 🧾 Receipt ]`:** Instant navigation to [Screen 3.3 (Quick Batch Price Update)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-33-quick-batch-price-update-store-receipt) for rapid supermarket invoice data entry.
* **Search Icon `[ 🔍 ]`:** Expands search bar querying titles and manufacturer brands.
* **PRO Quota Tracker Bar:** For Free-tier users, renders active quota: `16/20 items (Free) • Unlock PRO ➔`. Clicking it opens [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-73-bakecost-pro-subscription-paywall). Hidden or transformed into total inventory valuation for PRO subscribers.

### 4.2. Inflation Warning Banner
* **Trigger Condition:** Automatically rendered when an ingredient used in 3+ recipes experiences a $>10\%$ price increase within the past 14 days.
* **Message:** *"⚠️ Butter 82.5% surged by +18%. We recommend recalculating cost across 7 desserts"*.
* **CTA Button:** `[ 🔄 Update cost in 7 desserts ]` — runs a background SQLite transaction updating margins and unit costs across affected cakes without manual re-saving.

### 4.3. Search, Category Filters & Sort Controls
* **Search Bar:** Real-time local search (150ms debounce) targeting `name`, `brand`, and `supplierNote`.
* **Horizontal Category Chips:**
  - `[ All (24) ]`
  - `[ 🥛 Dairy (6) ]` (butter, heavy cream, cheeses, milk, condensed milk)
  - `[ 🍫 Chocolate & Cocoa (4) ]` (white/milk/dark callets, cocoa powder, cocoa butter)
  - `[ 🌾 Flour & Bakery (5) ]` (wheat flour, almond flour, sugar, icing powder, starches)
  - `[ 🍓 Berries & Purees (3) ]` (frozen fruit purees, freeze-dried crisps, confits)
  - `[ 🍬 Decor & Sprinkles (2) ]` (toppers, food coloring, dragees, luster dust)
  - `[ 📦 Packaging & Consumables (4) ]` (cake boxes, reinforced drums, ribbons, parchment)
* **Sort Dropdown:**
  - `Price Surge 📈` (highest inflation delta first);
  - `Alphabetical (A–Z)`;
  - `Unit Cost (Expensive to Cheap)`;
  - `Purchase Date (Recently Updated)`.

### 4.4. Pantry Item Card Architecture
Engineered for instant legibility in bright kitchen environments:
1. **Header Row:** Category emoji, ingredient commercial name, and trend badge (`▲ +18%` red, `▼ -3%` green, `— 0%` gray).
2. **Brand & Subtitle:** Subdued secondary text (e.g., *"Hochland Professional • Dairy Products"*).
3. **Purchase Quantities:** Package size and total receipt price (e.g. *"800 g = 520.00 ₽"* or *"10 pcs = 950.00 ₽"*).
4. **Emphasized Unit Price:** High-contrast bold typography: **`0.65 ₽ / g`** (with parenthetical bulk equivalent **`650.00 ₽ / kg`**).
5. **Dependency Badge:** Interactive pill `[ 🔗 In 5 desserts ]` — tapping opens a modal list of all sponges, creams, and finished cakes consuming this item.
6. **Freshness Timestamp:** *"Updated: Yesterday"* to confirm pricing timeliness.
7. **Card Tap:** Opens [Screen 3.2 (Ingredient Card & Price History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-32-ingredient-card--price-history).

### 4.5. Floating Action Button (FAB) `[ + Add Material ]`
* Anchored in lower-right corner above bottom tab bar.
* Minimum touch target $56 \times 56$ dp with tactile haptic response.
* Opens ingredient creation modal ([Screen 3.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-32-ingredient-card--price-history)).
* If the user attempts to add a 21st item on Free plan, intercepts and routes to [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-73-bakecost-pro-subscription-paywall).

---

## 5. TypeScript Data Model (`PantryItem`)

```typescript
export type IngredientUnitType = 'gram' | 'ml' | 'piece' | 'meter';

export type IngredientCategory = 
  | 'dairy'        // Butter, heavy cream, cream cheese, milk
  | 'chocolate'    // Chocolate callets, cocoa powder, cocoa butter
  | 'grocery'      // Flour, sugar, baking powder, gelling agents
  | 'fruit_puree'  // Frozen berries, fruit purees
  | 'nuts_seeds'   // Nuts, almond flour, nut pastes
  | 'decor'        // Sprinkles, food colors, acrylic toppers
  | 'packaging'    // Cake boxes, reinforced drums, bags, ribbons
  | 'consumables'; // Gloves, piping bags, parchment sheets

export interface PantryItem {
  id: string;                         // Ingredient UUID
  name: string;                       // "Pure Butter 82.5%"
  brand?: string;                     // "Ekomilk"
  category: IngredientCategory;       // 'dairy'
  unitType: IngredientUnitType;       // 'gram'
  
  // Package Purchase Metrics
  packageSize: number;                // 450 (g, ml, pcs)
  purchasePriceRub: number;           // 405.00 ₽
  
  // Computed Unit Cost
  unitPriceRub: number;               // 0.90 ₽ / g  (purchasePriceRub / packageSize)
  pricePerKgOrLiterRub?: number;      // 900.00 ₽ / kg
  
  // Inflation Tracking
  previousPurchasePriceRub?: number;  // 343.20 ₽
  priceChangePercent: number;         // +18.0 (%)
  priceChangeTrend: 'up' | 'down' | 'stable';
  lastPriceUpdatedAt: string;         // ISO 8601
  
  // Recipe Dependencies
  dependentRecipesCount: number;      // 8 (sub-recipes & desserts consuming this item)
  dependentRecipeIds: string[];       // Linked product UUIDs
  
  isArchived: boolean;                // Archived flag
  createdAt: string;                  // ISO 8601
  updatedAt: string;                  // ISO 8601
}
```

---

## 6. Inter-Screen Navigation Map (Routing Map)

```mermaid
flowchart TD
    PANTRY["[3.1] Pantry Inventory & Prices<br/>(app/(tabs)/pantry.tsx)"]
    
    %% Inbound Navigation
    TAB_BAR["Bottom Tab Bar (Tab 3 'Pantry')"] --> PANTRY
    DASHBOARD["[1.1] Operations Dashboard<br/>(Inflation alert / low stock banner)"] --> PANTRY
    VOICE["[5.1] Hands-Free Mode<br/>('How much is mascarpone now?')"] --> PANTRY
    
    %% Outbound Navigation
    PANTRY -->|Tap Card / FAB '+'| MODAL_ITEM["[3.2] Ingredient Card & Price History<br/>(app/(modals)/ingredient-edit.tsx)"]
    PANTRY -->|"[ 🧾 Receipt ]"| QUICK_UPDATE["[3.3] Quick Batch Price Update<br/>(app/(modals)/quick-price-update.tsx)"]
    PANTRY -->|"[ 🔗 In 8 desserts ]"| DESSERT_CATALOG["[2.1] Desserts Showcase<br/>(Filter by ingredient)"]
    PANTRY -->|Item count >20 on Free| PAYWALL["[7.3] BakeCost PRO Paywall<br/>(app/(modals)/paywall.tsx)"]
    
    %% Cascading Recomputation
    MODAL_ITEM -->|Save new price| CASCADE["Cascading SQLite Recalculation<br/>(Desserts 2.2, Sub-Recipes 2.5)"]
    QUICK_UPDATE -->|Save receipt batch| CASCADE
    CASCADE --> PANTRY
```

---

## 7. Screen Acceptance Criteria

* **AC-1 (Unit Price Precision & Formulas):** Unit cost is derived as $P_{unit} = \frac{P_{purchase}}{S_{package}}$ stored to 4 decimal places (for items costing $<1$ ₽/g) and formatted to 2 decimal places in cards. Weight-based items automatically display the bulk equivalent rate per $1$ kg ($P_{unit} \times 1000$).
* **AC-2 (Inflation Delta & Color Indicators):** When prices change, delta percentage is computed as $\Delta\% = \frac{P_{new} - P_{old}}{P_{old}} \times 100\%$. Badges update dynamically: price hike $\ge +3\%$ triggers Red/Amber, drop $\le -3\%$ triggers Green, neutral fluctuations within $\pm 2.9\%$ display Gray.
* **AC-3 (Search & Filter Responsiveness):** Full-text local search across 200+ inventory items with category filter executes in $<16$ ms via SQLite / Zustand store, guaranteeing a smooth 60 FPS experience.
* **AC-4 (Quick Store Receipt Integration):** The `[ 🧾 Receipt ]` button launches [Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-33-quick-batch-price-update-store-receipt), and batch modifications immediately refresh the pantry register without requiring tab reloading.
* **AC-5 (Free Plan Quota Enforcement):** Free tier accounts are capped at 20 food items (packaging and consumables do not count towards the quota). Clicking `+ Add` for a 21st food item or submitting receipt batch exceeding the quota triggers [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-73-bakecost-pro-subscription-paywall).
* **AC-6 (Kitchen Ergonomics):** All touch elements (Receipt button, category chips, ingredient cards, FAB) maintain touch target bounds $\ge 48 \times 48$ dp to support greasy or gloved kitchen handling.

---

## 8. Linked Features (Features)

- [`[F-023] Pantry Inventory & Unit Cost Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog-en.md) — Centralized inventory registry with automatic package-to-unit cost conversions (₽/g, ₽/ml, ₽/pc, ₽/m), category filtering, and instant search.
- [`[F-024] Pantry Inflation Tracker & Cascading Repricing Banner`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-024-pantry-inflation-cascade-repricing-en.md) — Detects price spikes ($\ge 10\%$ in 14 days), displays old vs. new price comparisons, and executes 1-tap transactional cascading recalculations of costs and margins.
- [`[F-025] Pantry Ingredient Dependency Matrix & Cross-Filter`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-025-ingredient-dependency-matrix-inspector-en.md) — Interactive usage matrix via the `[ 🔗 In N desserts ]` badge with recipe cost percentage breakdown and 1-tap navigation.
- [`[F-026] Pantry Quick Swipe Actions & Soft Archiving`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-026-pantry-swipe-actions-archiving-en.md) — Kitchen swipe gestures for express purchase price updates (left) and safe soft archiving for discontinued items (right).
- [`[F-027] Pantry Free Tier Quota & PRO Paywall Trigger`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-027-pantry-quota-pro-paywall-trigger-en.md) — Free tier 20-food-item quota monitoring (packaging exempt) with interceptor routing to BakeCost PRO subscription.
- [`[F-037] Async Receipt Capture & Processing Queue`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-037-async-receipt-queue-en.md) — 2-second on-the-go receipt photo snap, staging in SQLite queue, offline background OCR parsing, and automated pantry ingredient price updates.

