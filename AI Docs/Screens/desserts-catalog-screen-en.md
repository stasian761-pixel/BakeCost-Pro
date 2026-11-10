# Screen 2.1. Desserts & Batches Catalog

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Route:** `app/(tabs)/desserts.tsx` (Tab 2: "Desserts")  
> **Route Parameters:** `?tab=desserts` (Finished Desserts) / `?tab=subrecipes` (Sub-Recipes & Batches)  
> **Purpose:** Central catalog displaying all signature artisan desserts and pre-made culinary components (sponges, creams, compotes, mousses). Delivers instant visibility over calculated food costs, recommended selling prices, profit margins, and ingredient inflation status.

---

## 1. Kitchen UI Concept & Operational Ergonomics

The Desserts & Batches Catalog is the baker's core production ledger. It fulfills two primary objectives:
1. **At-a-Glance Profitability:** The baker immediately sees the net take-home earnings per dessert and verifies that raw ingredient inflation (butter, cream cheese, chocolate) has not eroded their margins.
2. **Seamless Segregation (Finished Cakes vs Sub-Recipes):** Complex cakes are assembled from reusable components (e.g. one batch of cream cheese frosting might be used across 5 different cakes). The top segmented control enables 1-tap switching between finished offerings and the underlying batch library.

### Kitchen Ergonomics Imperatives:
* **Large Card Layout:** Visual hierarchy and font sizes allow checking key metrics (weight, cost, margin, retail price) from 0.5–1 meter away while working on the counter.
* **High-Contrast Inflation Badges:** Amber/red warnings `⚠️ Raw Goods +12%` draw immediate focus to items that need re-costing.
* **Instant Action Hooks:** Tapping any card opens the Costing Calculator [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-22-dessert-costing-calculator-core-engine), while a quick button books a new customer order for that specific dessert in 1 tap.
* **Adaptive Floating Action Button (FAB `+`):** Prominently docked in the bottom-right ($56 \times 56$ dp) to add either a finished dessert or a sub-recipe depending on the active tab.

---

## 2. ASCII Interface Wireframes

### 2.1. Tab: Finished Desserts (`tab=desserts`)

```
┌──────────────────────────────────────────────────┐
│ 10:20                        📶 5G  🔋 94%       │
├──────────────────────────────────────────────────┤
│ 🎂 Desserts Catalog               🔍 [Search]    │
├──────────────────────────────────────────────────┤
│    ┌──────────────────────┬─────────────────┐    │
│    │ [FINISHED DESSERTS]  │   Sub-Recipes   │    │
│    └──────────────────────┴─────────────────┘    │
├──────────────────────────────────────────────────┤
│ [All (18)] [Cakes] [Bento] [Cupcakes] [Mousse] ➔ │
├──────────────────────────────────────────────────┤
│ Sort: Highest Margin ▼              Quota: 18/∞  │
├──────────────────────────────────────────────────┤
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ ┌────────┐  «Snickers Caramel Cake»          │ │
│ │ │  PHOTO │  Cakes • Standard Weight: 2.2 kg  │ │
│ │ │ THUMB  │  ──────────────────────────────── │ │
│ │ │ [ 🎂 ] │  Prime Cost: 1,380 ₽ (627 ₽/kg)   │ │
│ │ │        │  Selling Price: 3,500 ₽ (1590₽/kg)│ │
│ │ └────────┘  Profit: 1,980 ₽  [ Margin 48% 🟢]│ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🟢 Current ingredient prices up to date      │ │
│ │ [ 🧮 Calculator ]         [ ➕ Book Order ]  │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ ┌────────┐  «Strawberry Velvet Cake»         │ │
│ │ │  PHOTO │  Cakes • Standard Weight: 1.8 kg  │ │
│ │ │ THUMB  │  ──────────────────────────────── │ │
│ │ │ [ 🍓 ] │  Prime Cost: 1,240 ₽ (was 1,050)  │ │
│ │ │        │  Selling Price: 2,600 ₽           │ │
│ │ └────────┘  Profit: 1,256 ₽  [ Margin 32% 🔴]│ │
│ │ ──────────────────────────────────────────── │ │
│ │ ⚠️ 33% Cream & Mascarpone spiked (+18%)      │ │
│ │ [ ⚡ Recalculate Price ]  [ 🧮 Open Card ]   │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ ┌────────┐  Bento Cake «Berry Sundae»        │ │
│ │ │  PHOTO │  Bento • 450 g (10 cm tin)        │ │
│ │ │ [ 🧁 ] │  Prime Cost: 410 ₽                │ │
│ │ └────────┘  Price: 1,300 ₽   [ Margin 61% 🟢]│ │
│ │ ──────────────────────────────────────────── │ │
│ │ [ 🧮 Calculator ]         [ ➕ Book Order ]  │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
├──────────────────────────────────────────────────┤
│                                     ┌──────────┐ │
│        [ TIMERS: Sponge 12:40 ⏳ ]   │ ➕ NEW   │ │
│                                     │  DESSERT │ │
├─────────────────────────────────────┴──────────┤ │
│   [🏠]       [🎂]       [📦]       [📋]      [⚙️]  │
│   Home     Desserts    Pantry     Orders   Settings│
└──────────────────────────────────────────────────┘
```

---

### 2.2. Tab: Sub-Recipes & Batches (`tab=subrecipes`)

> **Full Dedicated Sub-Recipes Specification:** See [sub-recipes-catalog-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md).

```
┌──────────────────────────────────────────────────┐
│ 10:22                        📶 5G  🔋 94%       │
├──────────────────────────────────────────────────┤
│ 🥣 Sub-Recipes Directory          🔍 [Search]    │
├──────────────────────────────────────────────────┤
│    ┌─────────────────┬──────────────────────┐    │
│    │ Finished Cakes  │    [SUB-RECIPES]     │    │
│    └─────────────────┴──────────────────────┘    │
├──────────────────────────────────────────────────┤
│ [All (14)] [Sponges] [Creams] [Fillings] [Mousse]│
├──────────────────────────────────────────────────┤
│ Sort: Alphabetical (A-Z) ▼                       │
├──────────────────────────────────────────────────┤
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍫 Chocolate Chiffon Sponge                  │ │
│ │ Category: Sponges                            │ │
│ │ Yield: 650 g  (after 10% baking shrinkage)   │ │
│ │ Prime Cost: 320.00 ₽  •  49.23 ₽ / 100 g     │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Used in: «Snickers», «Prague», «Truffle»  │ │
│ │ 🟢 Raw ingredient costs stable               │ │
│ │ [ 📋 Open Recipe ]        [ 📐 Scale (16➔22)]│ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍦 Cream Cheese Frosting (33% Cream)         │ │
│ │ Category: Creams & Frostings                 │ │
│ │ Yield: 750 g                                 │ │
│ │ Prime Cost: 585.00 ₽  •  78.00 ₽ / 100 g     │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Used in 7 finished cakes                  │ │
│ │ ⚠️ Spiked: 33% Cream (+18%), Cheese (+12%)   │ │
│ │ [ 📋 Open Recipe ]        [ ⚡ Update Cost ] │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍓 Strawberry Confit with NH Pectin          │ │
│ │ Category: Fruit Compotes & Confit            │ │
│ │ Yield: 350 g                                 │ │
│ │ Prime Cost: 210.00 ₽  •  60.00 ₽ / 100 g     │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Used in: «Strawberry Velvet»              │ │
│ │ [ 📋 Open Recipe ]                           │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
├──────────────────────────────────────────────────┤
│                                     ┌──────────┐ │
│        [ TIMERS: Sponge 10:15 ⏳ ]   │ ➕ NEW   │ │
│                                     │ SUB-REC  │ │
├─────────────────────────────────────┴──────────┤ │
│   [🏠]       [🎂]       [📦]       [📋]      [⚙️]  │
│   Home     Desserts    Pantry     Orders   Settings│
└──────────────────────────────────────────────────┘
```

---

## 3. Block & Component Specifications

### 3.1. Header & Segmented Tab Switcher
* **Header Title:** "Desserts Catalog" (when viewing finished products) or "Sub-Recipes Directory" (when viewing batches).
* **Search Field:** Fast debounced search across item titles, flavors, and raw ingredients.
* **Segmented Control:**
  - Toggles between `Finished Desserts` and `Sub-Recipes`.
  - Zero reloads; synced to route query params (`tab=desserts | subrecipes`).

### 3.2. Category Filter Chips (Horizontal Scroll)
* Large 40 dp touch-friendly chips:
  - **Desserts:** `All`, `Cakes`, `Bento`, `Cupcakes`, `Tarts`, `Mousse`, `Cheesecakes`, `Sets`.
  - **Sub-Recipes:** `All`, `Sponges`, `Creams`, `Fillings/Confit`, `Mousses`, `Syrups`, `Decor`.
* Each chip includes the total number of items in that category.

### 3.3. Sort Selector & Quota Counter
* **Sort Options:**
  - **Highest Margin (Descending) — DEFAULT:** The most commercially profitable cakes are placed at the top of the catalog; items compromised by recent inflation drop down with prominent warning badges;
  - *Lowest Margin (Ascending)* — instant audit of struggling items that need immediate price adjustments;
  - *Selling Price (High to Low / Low to High)*;
  - *Prime Cost*;
  - *Alphabetical (A–Z)*;
  - *Recently Repriced*.
* **Tier Quota Tag:**
  - Free Starter Tier: `Quota: 4/5 items` with a subtle unlock trigger to [Paywall 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-73-bakecost-pro-subscription-paywall).
  - PRO Tier: `PRO: Unlimited`.

### 3.4. Finished Dessert Card
Each card acts as a standalone financial passport:
1. **Thumbnail:** Product photo or fallback illustration.
2. **Metadata:** Cake name and standard reference weight (e.g. *2.2 kg*).
3. **Dual Metric Financial Triad (Absolute values + standard per-kg breakdown):**
   - **Prime Cost:** `1,380 ₽ (627 ₽/kg)` — aggregated costs of sub-recipes, packaging kit, decor, and manual labor;
   - **Recommended Selling Price:** `3,500 ₽ (1,590 ₽/kg)` — retail price factoring in self-employment taxes and desired margin;
   - **Net Baker Profit:** `1,980 ₽` retained profit per standard cake.
   *(The per-kg breakdown is essential when negotiating custom multi-tier orders, e.g. 3.5 kg instead of 2.2 kg).*
4. **Margin Health Badge:**
   - 🟢 **Green:** Margin $\ge 40\%$ (healthy commercial return);
   - 🟡 **Amber:** Margin $30–39\%$ (acceptable baseline);
   - 🔴 **Red:** Margin $< 30\%$ (underpriced or burdened by grocery price spikes).
5. **Inflation Alert Banner:**
   - Automatically flagged if pantry prices shifted recently: `⚠️ 33% Cream & Mascarpone spiked (+18%)`.
6. **Card Actions:**
   - `[ 🧮 Calculator ]` — Opens [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-22-dessert-costing-calculator-core-engine) to tune assembly, packaging, or labor hours.
   - `[ ➕ Book Order ]` — Instantly creates an order with this cake pre-selected in [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-42-order-details--setup-form).

### 3.5. Sub-Recipe Card
1. **Name & Classification:** E.g. *Chocolate Chiffon Sponge (Sponges)*.
2. **Net Batch Yield:** Finished cooked yield accounting for oven moisture evaporation (e.g. *650 g after baking*).
3. **Unit Cost:** Batch total plus standardized unit cost: **per 100 g** and **per 1 kg**.
4. **Dependent Desserts Tag:** Displays all recipes relying on this component (e.g. *«Used in: Snickers, Prague, Truffle»*).
5. **Card Actions:**
   - `[ 📋 Open Recipe ]` — Opens sub-recipe formulation modal [Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-25-sub-recipe-tech-card-with-technological-losses).
   - `[ 📐 Scale (16➔22) ]` — Launches the pan scaling calculator [Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-53-pan-dimension-scaling-calculator-16--22-cm) pre-populated with these ingredients.

### 3.6. Contextual Floating Action Button (FAB `+`)
* Positioned in the bottom-right corner ($56 \times 56$ dp).
* Automatically alters label and target route:
  - On "Finished Desserts" ➔ opens Dessert Profile Editor [Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-23-create--edit-dessert-profile);
  - On "Sub-Recipes" ➔ opens Sub-Recipe Tech Card [Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-25-sub-recipe-tech-card-with-technological-losses).

---

## 4. Navigation Graph & Inter-Screen Transitions

```mermaid
flowchart TD
    CAT["[2.1] Desserts & Batches Catalog<br/>(app/(tabs)/desserts.tsx)"]
    
    %% Tab switcher
    CAT <-->|"Segmented Tab Switch"| SUB["[2.4] Sub-Recipes Tab<br/>(?tab=subrecipes)"]
    
    %% Finished dessert routes
    CAT -->|"Card Tap / «Calculator»"| S2_2["[2.2] Costing Calculator<br/>(app/(modals)/dessert-calculator.tsx)"]
    CAT -->|"«Book Order»"| S4_2["[4.2] Order Details Setup<br/>(app/(modals)/order-edit.tsx)"]
    CAT -->|"FAB «+ New Dessert»"| S2_3["[2.3] Create Dessert Profile<br/>(app/(modals)/dessert-edit.tsx)"]
    CAT -->|"⚠️ Inflation Alert «Recalculate»"| S2_2
    
    %% Sub-recipe routes
    SUB -->|"«Open Recipe»"| S2_5["[2.5] Sub-Recipe Tech Card<br/>(app/(modals)/sub-recipe-edit.tsx)"]
    SUB -->|"«Scale Pan»"| S5_3["[5.3] Pan Dimension Scaler<br/>(app/tools/pan-scaler.tsx)"]
    SUB -->|"FAB «+ New Sub-Recipe»"| S2_5
    
    %% Free tier gatekeeper
    CAT -.->|"Exceeds 5 Desserts"| S7_3["[7.3] BakeCost PRO Paywall<br/>(app/(modals)/paywall.tsx)"]
```

---

## 5. Screen Data Model (SQLite & Zustand Store)

```typescript
export interface DessertListItem {
  id: string;
  name: string;
  category: 'Cakes' | 'Bento' | 'Cupcakes' | 'Tarts' | 'Mousse' | 'Cheesecakes';
  photoUri: string | null;
  weightGrams: number;
  primeCostRub: number;
  sellingPriceRub: number;
  profitRub: number;
  marginPercent: number;
  costPerKgRub: number;
  hasInflationWarning: boolean;
  inflationWarningText?: string;
  updatedAt: string;
}

export interface SubRecipeListItem {
  id: string;
  name: string;
  category: 'Sponges' | 'Creams' | 'Fillings' | 'Mousses' | 'Syrups';
  outputWeightGrams: number;
  costRub: number;
  costPer100gRub: number;
  linkedDessertsCount: number;
  linkedDessertNames: string[];
  hasInflationWarning: boolean;
  updatedAt: string;
}

export interface DessertsCatalogState {
  activeTab: 'desserts' | 'subrecipes';
  searchQuery: string;
  selectedCategory: string;
  sortBy: 'margin_desc' | 'margin_asc' | 'price_desc' | 'cost_desc' | 'name_asc';
  desserts: DessertListItem[];
  subRecipes: SubRecipeListItem[];
  freeTierCount: number;
  isPro: boolean;
}
```

---

## 6. Acceptance Criteria (AC)

* **AC-1 (Instant Tab Switch):** Switching between «Finished Desserts» and «Sub-Recipes» executes in $<16$ ms (60 FPS) with zero visual stutter and no remote queries.
* **AC-2 (Margin Accuracy & Dual Pricing):** Profit margin is computed using the canonical formula:  
  $$\text{Margin} = \frac{\text{Selling Price} - \text{Prime Cost}}{\text{Selling Price}} \times 100\%$$  
  Each dessert card explicitly renders both total unit price and per-1-kg breakdown. On initial launch, the catalog sorts by margin descending (`margin_desc`) by default. Color thresholds strictly reflect user preferences from Settings.
* **AC-3 (Cascading Inflation Detector):** If any grocery item used in a dessert's sub-recipes increased in price within the last 14 days, an amber warning badge is displayed with itemized raw goods spikes.
* **AC-4 (Seamless Order Booking):** Tapping «Book Order» opens [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-42-order-details--setup-form) with dessert ID and price pre-populated.
* **AC-5 (Component Traceability):** Every sub-recipe lists the exact names of all finished cakes that incorporate it.
* **AC-6 (Kitchen Ergonomics):** All buttons and interactive rows adhere to the $\ge 48 \times 48$ dp minimum, and the FAB is $\ge 56 \times 56$ dp.
* **AC-7 (Free Tier Gate):** Attempting to save a 6th dessert while on the Free tier prompts the [7.3 Paywall](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-73-bakecost-pro-subscription-paywall).

---

## 7. Associated Features

- [`[F-003] Dessert Catalog, Margin Monitoring & Inflation Alerts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor-en.md) — Production catalog showcasing live profit margins, dual unit and per-kg pricing, and automatic grocery inflation warning badges.
- [`[F-004] Sub-Recipe Matrix & Dessert Dependency Registry`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry-en.md) — Preparation batch database (sponges with bake shrinkage, frostings, curds) with standardized unit rates and dynamic dependency mapping across all cakes.
- [`[F-044] In-Order Dessert Selector, Recipe Sync & Guest Portion Sizer`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-044-in-order-dessert-selector-portion-calc-en.md) — Links catalog recipe cards to orders, computes guest serving guidance from target weight, and displays live pocket margins.


