# Screen 2.2. Dessert Costing Calculator (Core Engine)

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Route:** `app/(modals)/dessert-calculator.tsx` (Modal Window)  
> **Purpose:** The calculation engine ("beating heart") of BakeCost Pro. Step-by-step dessert formulation accounting for sub-recipe batches, tare weights, custom decor, packaging kits, manual labor hours, oven utilities depreciation, self-employment taxes, and interactive margin sliders to produce an honest commercial retail price.  
> **Technical Stack:** [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md)  

---

## 1. Culinary & Economic Mathematical Model

Most home bakers price custom cakes intuitively or calculate raw grocery costs only, incurring severe hidden cash leaks.

The **BakeCost Pro** engine automates standardized restaurant food costing adapted for micro-pastry craft:

$$\text{Prime Cost} = C_{batches} + C_{decor} + C_{packaging} + C_{overhead} + C_{labor}$$

$$\text{Recommended Selling Price} = \frac{\text{Prime Cost} + C_{labor}}{1 - \text{Margin \%}} \times (1 + \text{Tax \%})$$

$$\text{Net Baker Profit} = \text{Selling Price} - \text{Prime Cost} - \text{Taxes}$$

```mermaid
flowchart TD
    SUB["1. Sub-Recipes (Batches)<br/>(Sponges, creams, confit factoring shrinkage)"] --> COST["Total Product Prime Cost"]
    DEC["2. Custom Decor<br/>(Fresh berries, acrylic toppers, gold leaf)"] --> COST
    PACK["3. Packaging Bundle<br/>(3.2mm cake board, window box, ribbon, bag)"] --> COST
    UTIL["4. Kitchen Utilities<br/>(Oven power, parchment, sanitizers)"] --> COST
    LABOR["5. Baker Labor Hours<br/>(Hours spent × Hourly rate)"] --> PROFIT["Commercial Profitability"]
    
    COST --> CALC["Margin Slider & Tax Engine"]
    CALC --> PROFIT
    
    PROFIT --> RETAIL["Recommended Selling Price (Total & per 1 kg)"]
    PROFIT --> CASH["Net Retained Baker Profit («Take-Home» Cash)"]
```

---

## 2. Kitchen UI Ergonomics: Dual Input Paradigm

To achieve surgical precision in food costing while preserving peak kitchen ergonomics, the calculator features a **dual input paradigm with three control tiers**:
1. **Quick Steppers ($\pm 25$ g / $\pm 0.5$ hr):** Large touch targets ($48 \times 48$ dp) for instant coarse adjustments with one hand or in messy gloves.
2. **Direct Manual Typing (On-Screen NumPad):** Tapping any numeric value opens a dedicated large NumPad to enter exact measurements directly from digital kitchen scales (e.g., `537 g` instead of rounding).
3. **Hands-Free Voice Dictation:** Hands-free speech recognition to populate weights, hours, and costs without touching the phone screen (*"Sponge 537 grams"*, *"Prep time 4 hours 15 minutes"*, *"Overhead 200 rubles"*).
* **Sticky Calculation Footer Bar:** Key financial summaries (Prime Cost, Recommended Price, Net Profit, and Margin %) are permanently docked at the bottom of the viewport, reacting dynamically to every change in $<5$ ms.
* **Haptic Margin Slider:** Gliding the margin slider (from 20% to 70%) generates fine tactile clicks (`expo-haptics`), enabling intuitive target setting by feel.

---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ [ Cancel ]       Costing Calculator       [ Save ]│
├──────────────────────────────────────────────────┤
│ 🎂 «Snickers Caramel Cake»                       │
│ Standard Form: Round d=18 cm  •  Weight: 2.20 kg │
├──────────────────────────────────────────────────┤
│ 🥣 1. SUB-RECIPE BATCHES                [+ Batch] │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍫 Chocolate Chiffon Sponge        [ 550 g ] │ │
│ │ 49.23 ₽/100g  •  10% loss factored  • 270.77₽│ │
│ │ [ - 25g ]   [ 550 g ✏️ ]   [ + 25g ]  [ ⋮ Menu ]│ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🍦 Cream Cheese Frosting (33%)     [ 750 g ] │ │
│ │ 78.00 ₽/100g  •  585.00 ₽                    │ │
│ │ [ - 25g ]   [ 750 g ✏️ ]   [ + 25g ]  [ ⋮ Menu ]│ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🥜 Salted Caramel Layer            [ 250 g ] │ │
│ │ 42.00 ₽/100g  •  105.00 ₽                    │ │
│ │ [ - 25g ]   [ 250 g ✏️ ]   [ + 25g ]  [ ⋮ Menu ]│ │
│ └──────────────────────────────────────────────┘ │
│ Base Net Weight: 1,550 g       Raw Cost: 960.77 ₽│
├──────────────────────────────────────────────────┤
│ 🍓 2. CUSTOM DECOR & PIECE GOODS        [+ Decor]│
│ ┌──────────────────────────────────────────────┐ │
│ │ • Fresh Blueberries (125 g)        180.00 ₽  │ │
│ │ • Callebaut Chocolate Drip         120.00 ₽  │ │
│ │ • Acrylic «Happy Birthday» Topper  150.00 ₽  │ │
│ └──────────────────────────────────────────────┘ │
│ Total Decor:                         450.00 ₽    │
├──────────────────────────────────────────────────┤
│ 📦 3. PACKAGING BUNDLE PRESET        [ Change ]  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Preset: «Standard Premium (Cake 2-3 kg)»     │ │
│ │ • 3.2mm Rigid Cake Board (d=24)      70.00 ₽ │ │
│ │ • Window Display Box 26x26x20 cm    140.00 ₽ │ │
│ │ • Satin Ribbon 2.5cm (2 meters)      25.00 ₽ │ │
│ │ • Kraft Carrier Bag with Handles     45.00 ₽ │ │
│ └──────────────────────────────────────────────┘ │
│ Total Packaging:                     280.00 ₽    │
├──────────────────────────────────────────────────┤
│ ⏱ 4. LABOR & OVERHEAD DEPRECIATION              │
│ Prep Time: [ - 0.5h ] [ 3.5 h ✏️ ] [ + 0.5h ]   │
│ Baker Labor Charge:                1,400.00 ₽    │
│ Power, Water, Parchment (Flat):     150.00 ₽ ✏️ │
├──────────────────────────────────────────────────┤
│ 📈 5. TAXES & DESIRED MARGIN                     │
│ Tax: [ [4% Self-Employed] | 6% B2B | Off ]       │
│                                                  │
│ Target Net Margin: 48%                           │
│ 20% ────────────●───────────────────────── 70%   │
│ [ Min: 30% ]          [ 48% ]        [ Max: 60% ]│
├──────────────────────────────────────────────────┤
│ ⚡ TOOLBAR SHORTCUTS                              │
│ [ 🎙 Hands-Free ]  [ 📐 Scale Pan ]  [ Max Quote ] │
├──────────────────────────────────────────────────┤
│ ══════════════ STICKY FOOTER BAR ═══════════════ │
│ Prime Cost: 1,840 ₽       | Recommended Price:   │
│ (836 ₽/kg with packaging) | 3,850 ₽ (1,750 ₽/kg) │
│ ──────────────────────────────────────────────── │
│ Net Take-Home: 1,856 ₽ [ Margin: 48% ]           │
│          [ ➕ Book Order With This Cake ]        │
└──────────────────────────────────────────────────┘
```

---

## 4. Block & Component Breakdown

### 4.1. Header & Cake Metadata
* **Actions:** `[ Cancel ]` (dismiss modal without changes) and `[ Save ]` (persist calculation into SQLite).
* **Title:** Editable dessert name (e.g. *«Snickers Caramel Cake»*).
* **Reference Pan Dimensions:** Form dimensions ($d=18$ cm, height $10$ cm) and estimated aggregate weight ($2.20$ kg).

### 4.2. Section 1: Sub-Recipe Components (Batches)
* **Sub-recipe rows:** Sponges, fillings, mousses, and frostings.
* **Row Elements:**
  - Sub-recipe title and unit cost indicator (`49.23 ₽ / 100 g`);
  - Shrinkage loss note (`10% baking loss factored`);
  - **Unified 25g Stepper:** Wide touch targets `[ - 25g ]` and `[ + 25g ]` for quick adjustments;
  - **Direct Exact Weight Typing:** Tapping the weight pill (e.g. `[ 550 g ✏️ ]`) opens the digital NumPad to enter exact measurements from kitchen scales (e.g. `537 g`);
  - **Hands-Free Voice Input:** Dictate changes naturally: *"Sponge 537 grams"*;
  - Live calculated subtotal;
  - Context menu `⋮` (swap component, open recipe card, delete).
* **`[ + Batch ]` Button:** Opens picker modal from Sub-Recipes Directory ([Screen 2.4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-24-sub-recipes-catalog)).

### 4.3. Section 2: Custom Decor & Piece Goods
* Accounts for piece-rate items not part of batch preparations:
  - Fresh seasonal berries (strawberries, blueberries);
  - Laser-cut acrylic toppers;
  - Edible wafer prints and wafer flowers;
  - Gold leaf, sprinkles, candles.
* All decor costs can be typed manually via keyboard, selected from inventory, or dictated hands-free (*"Add topper 150 rubles"*).
* **`[ + Decor ]` Button:** Pick from Pantry inventory or type custom one-off expense.

### 4.4. Section 3: Packaging Bundle Preset
* Up to 70% of bakers fail to budget for boxes and heavy-duty cake boards, leaking 250–400 ₽ per cake.
* **Default Packaging Preset:** Auto-bundles packaging matched to the cake dimension:
  - 3.2mm heavy-duty moisture-resistant board;
  - Panoramic window display box;
  - 2m satin ribbon;
  - Reinforced kraft carrier bag.
* **`[ Change ]` Button:** Selects alternative presets (e.g. *Bento Box Bundle* or *12-Cupcake Carrier*).

### 4.5. Section 4: Labor Hours & Overhead Depreciation
* **Labor Time:** Stepper with 0.5h increments (`[ - 0.5h ]` and `[ + 0.5h ]`), direct tap on `[ 3.5 h ✏️ ]` for exact minutes, or voice dictation (*"Prep time 3 hours 15 minutes"*).
* **Hourly Rate:** Inherited from Baker Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-71-bakery-settings--baker-profile)), default **400 ₽/hr**.
* **Utilities & Kitchen Overhead (Flat Rate):**
  - Specified as a **fixed flat amount in rubles** (default **150.00 ₽** per dessert).
  - Absorbs oven electric power, water, sanitizers, gloves, and silicone baking parchment.
  - Readily editable via direct tap (`[ 150.00 ₽ ✏️ ]`) or hands-free voice command (*"Overhead 200 rubles"*).

### 4.6. Section 5: Taxes & Margin Slider
* **Tax Selector:**
  - `4% Self-Employed` (B2C consumers);
  - `6% B2B` (corporate accounts, specialty coffee shops);
  - `Off` (gross calculation without fiscal deduction).
* **Interactive Margin Slider:**
  - Range from **20%** to **70%** (1% granularity).
  - Quick benchmark presets: `[ 30% Min ]`, `[ 48% Target ]`, `[ 60% Premium ]`.
  - Direct entry of exact margin percentage via tap or voice command (*"Margin 45 percent"*).
  - Moving the slider recalculates retail price and take-home earnings on the fly.

### 4.7. Sticky Calculation Footer Bar
Docked permanently above the system navigation bar:
* **Total Prime Cost:** `1,840 ₽` (`836 ₽/kg`);
* **Recommended Selling Price:** `3,850 ₽` (`1,750 ₽/kg`);
* **Net Baker Take-Home:** `1,856 ₽` (labor charge + net profit minus tax);
* **Button «➕ Book Order With This Cake»:** Copies configuration into the Order Details Form in 1 tap.

### 4.8. Action Toolbar
1. **🎙 «Hands-Free»** ➔ Launches fullscreen voice assistant [Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant).
2. **📐 «Scale Pan»** ➔ Rescales recipe quantities to target cake tin dimensions (16 ➔ 22 cm) via [Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-53-pan-dimension-scaling-calculator-16--22-cm).
3. **📋 «Max Quote»** ➔ Renders instant branded graphic quote card for Max messenger [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-52-screen-max-client-quote-generator).

---

## 5. Zustand Store Model (`useDessertCalculatorStore`)

```typescript
export interface SubRecipeEntry {
  subRecipeId: string;
  name: string;
  weightGrams: number;
  costPerGram: number;
  totalCostRub: number;
}

export interface DecorEntry {
  id: string;
  title: string;
  quantity: number;
  unitPriceRub: number;
  totalCostRub: number;
}

export interface PackagingItem {
  id: string;
  name: string;
  priceRub: number;
}

export interface DessertCalculatorState {
  dessertId: string | null;
  name: string;
  panDiameterCm: number;
  targetWeightGrams: number;

  subRecipes: SubRecipeEntry[];
  decors: DecorEntry[];

  packagingBundleId: string;
  packagingItems: PackagingItem[];
  packagingCostRub: number;

  laborHours: number;
  hourlyRateRub: number;
  overheadCostRub: number;

  taxType: 'b2c_4' | 'b2b_6' | 'none';
  targetMarginPercent: number;

  computedPrimeCostRub: number;
  computedSellingPriceRub: number;
  computedPricePerKgRub: number;
  computedNetProfitRub: number;
  computedTaxRub: number;

  setSubRecipeWeight: (id: string, weightGrams: number) => void;
  addSubRecipe: (subRecipeId: string) => void;
  removeSubRecipe: (id: string) => void;
  addDecor: (decor: Omit<DecorEntry, 'id' | 'totalCostRub'>) => void;
  removeDecor: (id: string) => void;
  setLaborHours: (hours: number) => void;
  setTargetMargin: (margin: number) => void;
  setTaxType: (type: 'b2c_4' | 'b2b_6' | 'none') => void;
  scalePanSize: (newDiameterCm: number) => void;
  saveDessert: () => Promise<void>;
}
```

---

## 6. Acceptance Criteria (AC)

* **AC-1 (Sub-5ms Reactive Computation):** Any stepper tap or slider drag updates Prime Cost, Retail Price, and Net Profit in $<5$ ms locally using Zustand selectors without network requests.
* **AC-2 (Docked Footer Integrity):** The sticky footer bar remains permanently visible and never gets pushed offscreen by keyboard focus or scrolling.
* **AC-3 (Haptic Slider Feedback):** Dragging the target margin slider triggers `Haptics.selectionAsync()` feedback.
* **AC-4 (Direct Max Quote Export):** Tapping "Max Quote" passes calculated dessert state to [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-52-screen-max-client-quote-generator) without requiring database persistence.
* **AC-5 (Pan Scaler Synergy):** Scaling pan diameter via [Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-53-pan-dimension-scaling-calculator-16--22-cm) automatically multiplies all sub-recipe batch weights by $K = D_2^2 / D_1^2$.
* **AC-6 (Kitchen Touch Ergonomics with 25g Steppers):** Stepper buttons `[ - 25g ]` / `[ + 25g ]` and time steppers `[ - 0.5h ]` / `[ + 0.5h ]` strictly measure $\ge 48 \times 48$ dp for effortless gloved operation.
* **AC-7 (Direct Numeric Typing via NumPad):** Tapping any numeric value (`[ 550 g ✏️ ]`, `[ 3.5 h ✏️ ]`, `[ 150.00 ₽ ✏️ ]`, margin %) opens an on-screen digital NumPad for precise scale numbers with non-negative validation.
* **AC-8 (Flat Fixed Utilities & Overhead):** Default utility overhead is fixed at 150.00 ₽ per cake and can be overwritten by tap or voice dictation.
* **AC-9 (Dual Input via Hands-Free Mode):** All numeric values (weights, hours, overhead, margin, decor) support real-time speech dictation ("Sponge 537 grams", "Overhead 200 rubles", "Margin 45 percent") with instant reactive recalculation.

---

## Features

- [`[F-005] Composite Dessert Costing Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine-en.md) — Step-by-step assembly of desserts combining sub-recipes (with bake shrinkage), custom decor, packaging bundles, labor, and overhead via triple-input controls.
- [`[F-006] Interactive Margin Slider, Tax & Net Profit Simulator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-006-margin-tax-profit-simulator-en.md) — Real-time modeling of retail selling prices and true pocket earnings via haptic margin slider (20%–70%), presets, tax regimes (4%/6%), and Sticky Footer.
- [`[F-007] Dual Pricing & Weight Tolerance Breakdown`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md) — Itemizes base price per 1 kg vs standalone piece decor and documents a $\pm 150$ g weight variance buffer.
- [`[F-010] Hands-Free Kitchen: Pastry Voice Assistant`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md) — Voice-driven recipe builder for hands-free weight entry and food costing queries while baking.
- [`[F-012] Production Cost Presets & Baker Labor Rates`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets-en.md) — Automatic injection of baker hourly wages and kitchen overhead percentages from global settings.
- [`[F-013] Packaging Bundle Presets Manager`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets-en.md) — 1-click selection of standardized packaging bundles (box, board, ribbon) into recipe prime costs.



