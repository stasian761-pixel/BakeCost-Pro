# Screen 2.4. Sub-Recipes & Batches Directory

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Route:** `app/(tabs)/desserts.tsx?tab=subrecipes` (Tab 2: «Desserts», segment «Sub-Recipes»)  
> **Purpose:** Back-of-house production catalog and library of modular confectionery preparations (sponge cakes, frostings, confit fillings, entremet mousses, soaking syrups, and crunchy praline bases). Provides live monitoring of unit costs (₽ per 100 g and per 1 kg), net finished batch yield factoring baking shrinkage, dependent finished cakes graph, and ingredient inflation alert indicators.  
> **Feature Specifications:** [F-004: Sub-Recipe Matrix](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry-en.md), [F-019: Two-Tier Search](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-019-reverse-ingredient-search-engine-en.md), [F-020: Inflation Audit & Repricing](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing-en.md), [F-021: Recipe Cloning & Forking](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-021-subrecipe-cloning-variant-forking-en.md), [F-022: Kitchen Timers Overlay](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-022-sticky-kitchen-timers-overlay-en.md)

---

## 1. Concept & Architectural Role of Sub-Recipes

In commercial and artisan pastry production, a custom cake is rarely formulated directly from raw groceries. Instead, it is an assembly of **reusable sub-recipes (batches)**:
* A signature *«Cream Cheese Frosting (33% Cream)»* is shared across 6 different cakes and 3 cupcake lines;
* A signature *«Chocolate Chiffon Sponge»* forms the structural base for *«Snickers»*, *«Prague»*, and *«Truffle»* cakes;
* A *«Strawberry Confit»* is cooked in a 1.5 kg batch and frozen into inserts for upcoming weekly orders.

```mermaid
flowchart TD
    subgraph PANTRY ["Pantry Raw Materials (Screen 3.1)"]
        ING1["82.5% Butter"]
        ING2["Cremette Cream Cheese"]
        ING3["33% Whipping Cream"]
        ING4["Callebaut 54% Chocolate"]
    end

    subgraph SUBRECIPES ["Sub-Recipes Library (Screen 2.4)"]
        SR1["🍦 Cream Cheese Frosting<br/>(78.00 ₽ / 100 g)"]
        SR2["🍫 Chocolate Chiffon<br/>(49.23 ₽ / 100 g)"]
        SR3["🥜 Salted Caramel<br/>(42.00 ₽ / 100 g)"]
    end

    subgraph DESSERTS ["Finished Desserts (Screen 2.1 / 2.2)"]
        D1["🎂 «Snickers Cake»"]
        D2["🎂 «Strawberry Velvet»"]
        D3["🧁 Vanilla Cupcakes (6 pcs)"]
    end

    ING1 & ING2 & ING3 --> SR1
    ING1 & ING4 --> SR2
    ING1 & ING3 --> SR3

    SR1 --> D1 & D2 & D3
    SR2 --> D1
    SR3 --> D1
```

### Core Value of Screen 2.4 for the Baker:
1. **Standardized Metric Unit Costing:** The baker evaluates costs in universally actionable units: **₽ per 100 g** and **₽ per 1 kg**. This makes assembly in [Screen 2.2 (Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) instantaneous and predictable.
2. **Dependency Graph Awareness:** When butter or dairy costs rise, the baker immediately sees the ripple effect (*«Used across 5 finished cakes»*).
3. **Instant Pan Dimension Scaling (Pan Scaler):** Tapping the scale button adjusts recipe quantities from a 16 cm tin to a 22 cm tin in 1 tap without mental arithmetic.

---

## 2. Kitchen UI Ergonomics in Sub-Recipes Directory

* **Seamless Segmented Switcher:** Instant toggling between finished showcase items and component batches: `[ Finished Desserts ]` | `[ [SUB-RECIPES] ]`.
* **Two-Tier Search Engine:** Querying *«mascarpone»* matches both batch titles and any recipes containing mascarpone in their ingredients list.
* **Unit Cost Badging:** High-contrast pills showing `49.23 ₽ / 100 g` with color-coded inflation indicators (green = stable, yellow/red = price surge detected).
* **Floating Kitchen Timers Pill:** Glances live oven or chiller countdowns without navigating back to the home dashboard.

---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ 10:22                        📶 5G  🔋 94%       │
├──────────────────────────────────────────────────┤
│ 🥣 Sub-Recipe Batches             🔍 [Search]   │
├──────────────────────────────────────────────────┤
│    ┌─────────────────┬──────────────────────┐    │
│    │ Finished Cakes  │    [SUB-RECIPES]     │    │
│    └─────────────────┴──────────────────────┘    │
├──────────────────────────────────────────────────┤
│ [All (14)] [Sponges] [Creams] [Fillings] [Mousse]➔│
├──────────────────────────────────────────────────┤
│ Sort: By Popularity in Desserts ▼                │
├──────────────────────────────────────────────────┤
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍫 Chocolate Chiffon Sponge                  │ │
│ │ Category: Sponges  •  Net Yield: 650 g       │ │
│ │ Oven Shrinkage 10% factored  • Cost: 320.00 ₽│ │
│ │ ──────────────────────────────────────────── │ │
│ │ UNIT COST:       49.23 ₽ / 100 g  (492 ₽/kg) │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Used in 3 cakes: «Snickers», «Prague»...  │ │
│ │ 🟢 Raw prices stable                         │ │
│ │ [ 📋 Tech Card ]  [ 📐 Scale (16➔22 cm) ]  ⋮ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍦 Cream Cheese Frosting (33%)               │ │
│ │ Category: Creams & Fillings • Yield: 750 g   │ │
│ │ Batch Cost: 585.00 ₽                         │ │
│ │ ──────────────────────────────────────────── │ │
│ │ UNIT COST:       78.00 ₽ / 100 g  (780 ₽/kg) │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Used in 7 cakes («Snickers», «Berry»...)  │ │
│ │ ⚠️ Price surge: Cream (+18%), Cheese (+12%)  │ │
│ │ [ 📋 Tech Card ]  [ ⚡ Update Cost ]        ⋮ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍓 Strawberry Confit (Pectin NH)             │ │
│ │ Category: Fruit Fillings  •  Yield: 350 g    │ │
│ │ Boiling loss 8% factored  • Cost: 210.00 ₽   │ │
│ │ ──────────────────────────────────────────── │ │
│ │ UNIT COST:       60.00 ₽ / 100 g  (600 ₽/kg) │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Used in: «Strawberry Velvet Cake»         │ │
│ │ 🟢 Raw prices stable                         │ │
│ │ [ 📋 Tech Card ]                            ⋮ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🥜 Handcrafted Salted Caramel                │ │
│ │ Category: Caramel Layers  •  Yield: 400 g    │ │
│ │ Boiling loss 12% factored • Cost: 168.00 ₽   │ │
│ │ ──────────────────────────────────────────── │ │
│ │ UNIT COST:       42.00 ₽ / 100 g  (420 ₽/kg) │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Used in: «Snickers», Cupcakes (6 pcs)     │ │
│ │ [ 📋 Tech Card ]                            ⋮ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🧁 Classic Tiramisu Cream                    │ │
│ │ Category: Creams & Mousses • Yield: 600 g    │ │
│ │ 🔍 Matched via Raw Material: Mascarpone(250g)│ │
│ │ ──────────────────────────────────────────── │ │
│ │ UNIT COST:       84.50 ₽ / 100 g  (845 ₽/kg) │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Used in: «Tiramisu Cake», Trifles         │ │
│ │ [ 📋 Tech Card ]                            ⋮ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
├──────────────────────────────────────────────────┤
│                                     ┌──────────┐ │
│        [ ⏳ TIMER: Sponge 10:15 ]    │ ➕ NEW   │ │
│                                     │  BATCH   │ │
│ ────────────────────────────────────┴──────────┤ │
│   [🏠]       [🎂]       [📦]       [📋]      [⚙️]  │
│   Home    [Desserts]   Pantry     Orders   Settings│
└──────────────────────────────────────────────────┘
```

---

## 4. Block & Field Breakdown

### 4.1. Header, Segmented Switcher & Search
* **Title:** `🥣 Sub-Recipe Batches`.
* **Universal Search Bar `🔍 [Search]`:**
  - Full-text fuzzy query matching.
  - Supports two search vectors:
    1. Batch title matching (*"chiffon"*, *"cream cheese"*, *"caramel"*);
    2. Ingredient composition matching (*"pectin"*, *"54% chocolate"*, *"33% cream"*).
* **Segmented Section Control:**
  - `[ Finished Cakes ]` ➔ routes to Finished Desserts Showcase ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md));
  - `[ [SUB-RECIPES] ]` ➔ active component directory ([Screen 2.4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md)).

### 4.2. Category Filter Pills
Horizontal scrolling filter:
* `[ All (14) ]` — complete component inventory;
* `[ 🍫 Sponges (4) ]` — chiffon, butter, genoise, dacquoise;
* `[ 🍦 Creams (3) ]` — cream cheese frosting, ganaches, pastry cream, namelaka;
* `[ 🍓 Fillings & Confit (4) ]` — berry confit, curds, salted caramel, praline;
* `[ 🍮 Mousses (2) ]` — entremet inserts and bavaroise;
* `[ 🍯 Syrups (1) ]` — cake soaking syrups;
* `[ 🥨 Crunchy Layers (1) ]` — crumble, feuilletine crunch.

### 4.3. Sorting Options
Dropdown trigger:
* `By Popularity in Desserts ▼` (default: most heavily referenced sub-recipes at the top);
* `By Unit Cost (Lowest to Highest)`;
* `By Unit Cost (Highest to Lowest)`;
* `Alphabetical (A–Z)`;
* `Needs Attention (⚠️ Raw Price Surge)` — prioritizes items impacted by supplier price increases.

### 4.4. Sub-Recipe Card Structure
Each list entry highlights:
1. **Title & Category:** e.g. *«🍫 Chocolate Chiffon Sponge»* • *«Sponges»*.
2. **Net Yield:** Finished batch output (`Yield: 650 g`) with culinary shrinkage notes (`Oven Shrinkage 10% factored`).
3. **Metric Unit Cost Badge:**
   - Prominent readout: `49.23 ₽ / 100 g (492.30 ₽ / 1 kg)`.
   - Aggregate batch cost: `320.00 ₽`.
4. **Dependent Desserts Graph:**
   - `🔗 Used in 3 cakes: «Snickers», «Prague», «Truffle»`.
   - Tapping reveals dependent desserts list with direct navigation links.
5. **Inflation Stability Monitor:**
   - `🟢 Raw prices stable`: no ingredient cost increases in $>30$ days.
   - `⚠️ Price surge: 33% Cream (+18%)`: alert with `[ ⚡ Update Cost ]` shortcut.
6. **Reverse Ingredient Match Badge:**
   - When a sub-recipe appears in search results because of raw material composition (e.g. query *"mascarpone"*), card displays a clear badge:
     `🔍 Matched via Raw Material: Mascarpone Cheese (250 g)`.
   - Explains directly to the baker why this batch matched their query.
7. **Action Shortcuts & Context Menu `⋮`:**
   - `[ 📋 Tech Card ]` ➔ opens Tech Card Editor ([Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-25-sub-recipe-tech-card-with-technological-losses)).
   - `[ 📐 Scale (16➔22 cm) ]` (sponges/inserts) ➔ launches Pan Scaler ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-53-pan-dimension-scaling-calculator-16--22-cm)).
   - **Context Menu `⋮`:**
     - `[ 📋 Duplicate Recipe ]` ➔ recipe variant forking ([F-021](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-021-subrecipe-cloning-variant-forking-en.md)).
     - `[ 📦 Archive Sub-Recipe ]` ➔ soft delete (`is_archived = true`). Removes the batch from future dessert assembly selectors while keeping historic costings intact.
     - `[ 🗑️ Delete ]` ➔ hard delete.
       - **Data Integrity Protection:** Enforced by SQLite `FOREIGN KEY (sub_recipe_id) REFERENCES sub_recipes(id) ON DELETE RESTRICT`. If the sub-recipe is referenced in $\ge 1$ active dessert (`dependentDesserts.length > 0`), physical deletion is strictly blocked.
       - System displays a dialog:
         > *"This sub-recipe is used in 3 desserts: «Snickers Cake», «Prague Cake»...*  
         > *Deletion is blocked to prevent corrupting dessert costing models.*  
         > *You can safely archive it instead.*  
         > *[ Cancel ]  [ 📦 Archive Sub-Recipe ]"*

### 4.5. Floating Action Button & System Timers (Live Activities & Ongoing Notifications)
* **FAB `[ ➕ New Batch ]`:** Docked in bottom right ($56 \times 56$ dp), opens new tech card formulation ([Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-25-sub-recipe-tech-card-with-technological-losses)).
* **Sticky Timers Pill `[ ⏳ TIMER: Sponge 10:15 ]`:** Persistently floating above bottom tab bar, keeping baking countdowns visible during catalog browsing ([F-022](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-022-sticky-kitchen-timers-overlay-en.md)).
* **OS-Level Kitchen Widgets:**
  - **iOS:** ActivityKit integration displaying live countdown in Dynamic Island and Lock Screen (Live Activities).
  - **Android:** Foreground Service pinned notification (`setOngoing(true)`) with native `Chronometer` widget, shielded against Android LMK app eviction during camera operations or phone locking.

---

## 5. TypeScript Data Model (`SubRecipeListItem`)

```typescript
export type SubRecipeCategory = 
  | 'sponge'       // Sponges & cakes
  | 'cream'        // Creams & ganaches
  | 'filling'      // Fruit confit, curds, caramel
  | 'mousse'       // Mousses
  | 'soaking'      // Soaking syrups
  | 'crunch'       // Praline & crumble
  | 'other';

export interface DependentDessertSummary {
  dessertId: string;
  dessertName: string;
  category: string;
}

export interface SubRecipeListItem {
  id: string;                          // Sub-recipe UUID
  name: string;                        // "Chocolate Chiffon Sponge"
  category: SubRecipeCategory;         // 'sponge'
  
  // Yield & losses
  outputWeightGrams: number;           // 650 g (net yield)
  shrinkagePercent: number;            // 10% (oven loss)
  trimmingLossPercent: number;         // 12% (crust trimming)
  
  // Economics
  totalBatchCostRub: number;           // 320.00 ₽ (total preparation cost)
  costPerGramRub: number;              // 0.4923 ₽
  costPer100gRub: number;              // 49.23 ₽
  costPerKgRub: number;                // 492.30 ₽
  
  // Dependency tracking
  dependentDesserts: DependentDessertSummary[]; // Linked finished cakes
  
  // Inflation markers
  hasPriceWarning: boolean;            // true if ingredient costs rose
  priceWarningDetails?: string;        // "Heavy Cream 33% (+18%)"
  
  // Archiving status & search snippet
  isArchived: boolean;                 // true if sub-recipe is archived (Soft Delete)
  matchedIngredientSnippet?: string;   // "Mascarpone Cheese (250 g)" when matched via reverse search
  
  updatedAt: string;                   // ISO 8601
}
```

---

## 6. Inter-Screen Navigation Map

```mermaid
flowchart TD
    SUB["[2.4] Sub-Recipes Directory<br/>(app/(tabs)/desserts.tsx?tab=subrecipes)"]
    
    %% Incoming navigation
    S2_1["[2.1] Finished Cakes Showcase<br/>(Segment Tab 'Sub-Recipes')"] --> SUB
    S2_2["[2.2] Costing Calculator<br/>(Button '[+ Batch]')"] -->|Component Picker| SUB
    S1_1["[1.1] Dashboard<br/>(Batches Widget)"] --> SUB
    
    %% Outgoing navigation
    SUB -->|"[ 📋 Tech Card ] / Card Tap"| S2_5["[2.5] Sub-Recipe Tech Card<br/>(app/(modals)/sub-recipe-edit.tsx)"]
    SUB -->|"[ 📐 Scale (16➔22) ]"| S5_3["[5.3] Pan Scaler Calculator<br/>(app/(modals)/pan-scaler.tsx)"]
    SUB -->|"FAB '[ ➕ New Batch ]'"| S2_5
    SUB -->|Tap Segment 'Finished Cakes'| S2_1
    SUB -->|"🔗 Dependent Dessert Link"| S2_2
```

---

## 7. Acceptance Criteria (AC)

* **AC-1 (Zero-Latency Segment Switching):** Toggling between `[ Finished Cakes ]` and `[ Sub-Recipes ]` executes at 60 fps ($<16$ ms) preserving independent scroll offsets in memory.
* **AC-2 (Two-Tier Ingredient Search):** Search bar filters records matching either sub-recipe title substrings or ingredient composition (e.g., searching "cheese" surfaces both "Cream Cheese Frosting" and "Baked Cheesecake Base"). When matched by raw material, displays badge `🔍 Matched via Raw Material: [Name] ([Weight])`.
* **AC-3 (Automated Unit Cost Computation):** Cost per 100 g and 1 kg is evaluated dynamically via $C_{100g} = (C_{total} / W_{net}) \times 100$, reacting to raw ingredient price updates from Pantry ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-31-raw-materials--packaging-catalog)).
* **AC-4 (Active Dependency Linking):** Tapping the linked desserts indicator displays all parent cakes containing this sub-recipe, enabling one-tap navigation to edit.
* **AC-5 (Inflation Escalation Badging):** When any constituent ingredient price climbs $>5\%$ since last recipe confirmation, the batch card receives an alert badge `⚠️ Raw Price Surge` and elevates to the top when sorting by attention priority.
* **AC-6 (Kitchen Ergonomics):** All action buttons (`[ 📋 Tech Card ]`, `[ 📐 Scale ]`, FAB `+`) strictly enforce touch targets $\ge 48 \times 48$ dp.
* **AC-7 (Popularity-First Default Sorting):** By default, component batches are sorted in descending order of dependent desserts count (`dependentDesserts.length` descending), keeping the most vital workhorse recipes at the top.
* **AC-8 (Card-Level Pan Scaling Shortcut):** Tapping `[ 📐 Scale (16➔22 cm) ]` feeds sub-recipe parameters directly into [Screen 5.3 (Pan Scaler)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-53-pan-dimension-scaling-calculator-16--22-cm) for instantaneous batch rescaling without opening the full tech card editor.
* **AC-9 (Data Integrity Protection & Soft Delete):** Physical deletion of sub-recipes referenced in active desserts is blocked via SQLite `FOREIGN KEY ... ON DELETE RESTRICT`. Attempting to delete shows a dialog with linked desserts and an option to archive (`is_archived = true`), preserving costing integrity.
* **AC-10 (OS-Level Live Activities & Ongoing Timers):** Active kitchen timers continue running when minimizing the app: on iOS via ActivityKit (Live Activities on Dynamic Island and Lock Screen), on Android via a Foreground Service with `setOngoing(true)` and native system `Chronometer`.

---

## Features

- [`[F-004] Sub-Recipe Matrix & Dependency Registry`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry-en.md) — Modular batch catalog (shrinkage-adjusted sponges, frostings, confits) computing unit costs (₽ per 100g / 1kg) with live parent cake dependency tracking.
- [`[F-019] Two-Tier Ingredient & Sub-Recipe Search Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-019-reverse-ingredient-search-engine-en.md) — Reverse search discovering sub-recipes either by recipe title or raw grocery components (pectin, cream cheese) with match badges.
- [`[F-020] Sub-Recipe Inflation Audit & Fast Batch Repricing`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing-en.md) — Detection of inflation-impacted batches, batch cost delta breakdown, and one-tap confirmation cascading updates across parent cakes.
- [`[F-021] Sub-Recipe Recipe Cloning & Variant Forking`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-021-subrecipe-cloning-variant-forking-en.md) — Instantaneous duplication of sub-recipe tech cards preserving loss factors and ingredient lines for frictionless recipe variations.
- [`[F-022] Sticky Kitchen Timers & Proofing Overlay`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-022-sticky-kitchen-timers-overlay-en.md) — Persistent floating timer pill docked above tabs and catalogs with background push alarms, Keep-Awake, and intense haptics.

