# Screen 5.3. Pan Dimension Scaling Calculator (16 ➔ 22 cm)

> **Status:** Approved (Specification & UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens (Section 5: Specialized Kitchen Tools)  
> **Expo Router Route:** `app/tools/pan-scaler.tsx` (Utility Stack Screen)  
> **URL Parameters:** `?recipeId=[id]` (recalculating open sub-recipe batch), `?dessertId=[id]` (recalculating open dessert recipe), or empty (standalone instant converter)  
> **Purpose:** Dedicated mathematical utility tool designed for instantaneous ingredient proportion scaling of any confectionery recipe (from blogs, social media, pastry masterclasses) to match the baker's specific baking pan sizes and ring geometries. Supports circle and rectangular pans, height compensation, egg unit smart conversion, and direct batch re-scaling back into active dessert calculators.

---

## 1. Problem Statement & Business Value

* **Routine Kitchen Mathematical Arithmetic:** In 90% of scenarios, pastry chefs find inspiration recipes calibrated for $16$ cm rings, whereas customer orders specify $18$, $20$, or $22$ cm diameter cakes. Confectionery baking is precise chemistry: guessing quantities causes either batter overflow in the oven or dry, deflated cake layers of inadequate height.
* **Flaws of Generic Calculator Mental Math:** Bakers currently divide radius squares ($R_2^2 / R_1^2$) on standard smartphone calculators, scrawl multipliers on paper towels, and manually multiply every single ingredient line. Errors in leavening agents, pectin, or gelatin ruin expensive ingredients.
* **The Fractional Egg & Micro-Dose Problem:** Scaling by $K = 1.89$ transforms 3 eggs into $5.67$ eggs. The pan scaler provides instant practical guidance: *«5.67 pcs (Grade C1) $\approx$ 5 large eggs (Grade C0) or 285 g liquid egg melange»*.
* **Dual Operating Workflow:**
  1. **Standalone Quick Converter (Scratchpad):** launched from [Dashboard 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md) — recalculate any web recipe in 10 seconds and copy to notes;
  2. **Direct Integration with Costing Engine:** launched from [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) via «Change Pan Size» toolbar button — instantaneously scales all active recipe quantities and production costs in 1 tap.

---

## 2. Mathematical Pan Scaling Engine

1. **Circle to Circle:**
   $$K = \frac{S_2}{S_1} = \frac{\pi \cdot (D_2 / 2)^2}{\pi \cdot (D_1 / 2)^2} = \left(\frac{D_2}{D_1}\right)^2$$
   *Example ($16 \rightarrow 22$ cm):* $K = (22 / 16)^2 = 1.375^2 = \mathbf{1.8906}$ ($+89.1\%$ volume increase).
2. **Circle to Rectangle:**
   $$K = \frac{A_2 \times B_2}{\pi \cdot (D_1 / 2)^2}$$
3. **Rectangle to Circle:**
   $$K = \frac{\pi \cdot (D_2 / 2)^2}{A_1 \times B_1}$$
   *Example ($20 \times 20\text{ cm} \rightarrow \varnothing 20\text{ cm}$):* $K = \frac{314.16}{400} = \mathbf{0.7854}$ ($-21.5\%$ volume delta).
4. **Rectangle to Rectangle:**
   $$K = \frac{A_2 \times B_2}{A_1 \times B_1}$$
5. **Volume Correction with Height ($H$):**
   $$K_V = K_S \times \frac{H_2}{H_1}$$
   (toggled via *«Account for pan depth difference»* checkbox).
6. **Reverse Scaler from Ingredient Leftovers:**
   $$K = \frac{W_{actual}}{W_{recipe}}, \quad D_{target} = D_{source} \times \sqrt{K}$$
   *Example (400g cheese in recipe for 20cm ring, 250g available):* $K = 250/400 = 0.625 \rightarrow D_{target} = 20 \times \sqrt{0.625} \approx \mathbf{15.8\text{ cm}}$ (16cm ring recommended).

---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ [ ✕ Back ]        Pan Dimension Scaler    [ ↺ Reset]│
├──────────────────────────────────────────────────┤
│ MODE: [ [📐 Pan Dimensions] ]  [ ⚖️ From Leftovers]│
├──────────────────────────────────────────────────┤
│ 📐 1. SOURCE PAN (RECIPE ORIGINAL)               │
│ Shape: [ [⭕ Circle] ]  [ ⬛ Rectangle ]          │
│ Diameter: [ - 1cm ]   [ 16 cm ✏️ ]   [ + 1cm ]    │
│ Quick Select: [ 14 ] [ [16] ] [ 18 ] [ 20 ] [ 22 ]│
│ Pan Depth:    [ 6 cm ▾ ]                         │
├──────────────────────────────────────────────────┤
│ 📐 2. TARGET PAN (YOUR BAKING RING)              │
│ Shape: [ [⭕ Circle] ]  [ ⬛ Rectangle ]          │
│ Diameter: [ - 1cm ]   [ 22 cm ✏️ ]   [ + 1cm ]    │
│ Quick Select: [ 18 ] [ 20 ] [ [22] ] [ 24 ] [ 26 ]│
│ Pan Depth:    [ 6 cm ▾ ]                         │
├──────────────────────────────────────────────────┤
│ ⚡ SCALING RESULT                                │
│ ┌──────────────────────────────────────────────┐ │
│ │  MULTIPLIER:  × 1.89  (+89.1% volume delta)  │ │
│ │  Formula: S₂ / S₁ = (22 / 16)² = 1.8906      │ │
│ │  🔥 Baking Thermals: -5°C, bake +10-15 min   │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ 📋 INSTANT INGREDIENTS CONVERSION TABLE:         │
│ Ingredient            Original Wt   ➔   Scaled Wt│
│ • Wheat Flour                120 g   ➔      227 g │
│ • Granulated Sugar           150 g   ➔      284 g │
│ • Eggs (C1)                  3 pcs   ➔    5.7 pcs💡
│ • Butter 82%                 100 g   ➔      189 g │
│ • Baking Powder                5 g   ➔      9.5 g │
│                                                  │
│ [ + Add Row ]              [✓] Round to 5 grams  │
│ 💡 Note: 5.7 eggs (C1) ≈ 5 large (C0) or 285g egg│
├──────────────────────────────────────────────────┤
│ ══════════════ ACTION CONTROLS ═════════════════ │
│ [ 💾 Apply to Active Recipe ] (if launched from) │
│ [ 📋 Copy Scaled List ]     [ 💬 To Max Quote ]  │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component & Section Specification

### 4.1. Top Navigation Bar
* **`[ ✕ Back ]`:** Returns to the originating screen ([Dashboard 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md) or [Dessert Calculator 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)).
* **Title:** *«Pan Dimension Scaler»*.
* **`[ ↺ Reset ]`:** Restores source ($16$ cm) and target ($18$ cm) values to default and clears the conversion table.

### 4.2. Section 1: Source Pan (Original Recipe Geometry)
* **Shape Selector:** Segmented buttons `[ ⭕ Circle ]` / `[ ⬛ Rectangle ]`.
* **Diameter Stepper (Circle):** Increment/decrement $\pm 1$ cm with direct keyboard entry ($16$ cm).
* **Preset Size Chips:** Horizontal chips `[ 14 ]`, `[ 16 ]`, `[ 18 ]`, `[ 20 ]`, `[ 22 ]` cm.
* **Rectangle Dimensions (when chosen):** Inputs for Side $A$ (cm) and Side $B$ (cm).
* **Pan Depth / Wall Height:** Dropdown (default: $6$ cm).

### 4.3. Section 2: Target Pan (Baker's Actual Ring)
* Identical configuration structure to Section 1.
* Target preset chips: `[ 18 ]`, `[ 20 ]`, `[ 22 ]`, `[ 24 ]`, `[ 26 ]` cm.
* Adjusting any dimension triggers a reactive recalculation of $K$ in $<2$ ms.

### 4.4. Hero Coefficient Card
High-contrast display card:
* **Primary Multiplier:** Bold typography **`× 1.89`** (or delta `+89.1%`);
* **Formula Breakdown:** *«Area: $380.1 \text{ cm}^2 / 201.1 \text{ cm}^2 = 1.8906$»*;
* **Culinary Thermal Guidance:** When $K \ge 1.30$, displays warning: *«🔥 Batter volume increased — recommend reducing oven temperature by 5–10°C and extending bake time by 10–15 min»*. When $K \le 0.75$ — suggests reducing bake duration by 5–10 minutes.

### 4.5. Instant Ingredients Conversion Scratchpad
* Fast conversion table without requiring database entry:
  - Ingredient label (freeform text or quick-select: Flour, Sugar, Eggs, Butter, Baking Powder, Cream, Gelatin);
  - Original quantity in grams or units;
  - Auto-calculated scaled quantity ($W_{target} = W_{source} \times K$).
* **`[ + Add Row ]`:** Appends an empty conversion row.
* **`[✓] Round to 5 grams` Toggle:** Rounds dry goods to clean kitchen numbers ($227$ g $\rightarrow$ $225$ g or $230$ g). Applies strictly to ingredients $\ge 20$ g to safeguard delicate micro-doses.
* **Smart Egg Conversion Assistant:**
  - For rows with unit `pcs`, presents helpful equivalents:  
    *«5.7 pcs (C1 @ 50g) $\approx$ 5 large eggs (C0 @ 60g) or 285g liquid egg melange»*.

### 4.6. Bottom Action Controls
* **`[ 💾 Apply to Active Recipe ]` (Context Action):**
  - Rendered when called from [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) or [Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md);
  - Opens audit confirmation sheet with selective layer checkboxes:
    - `[✓] Layer: Sponge (16 ➔ 22 cm, ×1.89)`
    - `[✓] Layer: Mousse (auto-scaled preserving +2 cm margin: 18 ➔ 24 cm)`
    - `[ ] Piece Decor / Glaze (keep fixed)`
  - Multiplies selected layer weights in the active draft by $K$, updates SQLite, and returns with a toast *«Recipe scaled to 22 cm pan»*.
* **`[ 📋 Copy Scaled List ]`:**
  - Copies formatted text table to device clipboard for notes or messenger pasting.
* **`[ 💬 To Max Quote ]`:**
  - Carries the adjusted base cake weight into [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md).

---

## 5. TypeScript Data Model (`PanScalerState`)

```typescript
export type PanGeometryType = 'circle' | 'rectangle';

export interface PanDimension {
  type: PanGeometryType;
  diameterCm?: number;                // 16
  widthCm?: number;                   // for rectangular molds
  lengthCm?: number;                  // for rectangular molds
  heightCm: number;                   // 6 (wall depth)
}

export interface ScaledIngredientRow {
  id: string;                         // Row UUID
  name: string;                       // "Wheat Flour"
  sourceAmount: number;               // 120
  unit: 'g' | 'ml' | 'pcs' | 'tsp';   // 'g'
  scaledAmount: number;               // 226.87 -> 227
  roundedAmount: number;              // 225 or 230
  eggConversionNote?: string;         // "5 pcs Grade C0 eggs"
}

export interface PanScalerState {
  sourcePan: PanDimension;            // source pan setup
  targetPan: PanDimension;            // target pan setup
  considerHeight: boolean;            // factor in depth delta
  roundToFiveGrams: boolean;          // round to nearest 5g
  
  // Computed metrics
  sourceAreaCm2: number;              // 201.06
  targetAreaCm2: number;              // 380.13
  scaleRatio: number;                 // 1.8906
  percentDelta: number;               // +89.06%
  
  // Scratchpad table
  rows: ScaledIngredientRow[];
  
  // Calling context
  originEntity?: {
    type: 'dessert' | 'subrecipe';
    id: string;
    name: string;
  };
}
```

---

## 6. Routing Map

```mermaid
flowchart TD
    PAN_SCALER["[5.3] Pan Dimension Scaler<br/>(app/tools/pan-scaler.tsx)"]
    
    %% Incoming navigation
    DASHBOARD["[1.1] Operations Dashboard<br/>('Scale Pan 16➔22')"] --> PAN_SCALER
    DESSERT_CALC["[2.2] Dessert Calculator<br/>('Scale Pan Size')"] -->|Pass current recipe| PAN_SCALER
    SUB_RECIPE["[2.5] Sub-Recipe Tech Card<br/>('Scale Pan Size')"] -->|Pass component batch| PAN_SCALER
    VOICE_KITCHEN["[5.1] Hands-Free Kitchen<br/>(Command 'Pan 22 cm')"] -->|Background ratio scaling| PAN_SCALER
    
    %% Outgoing navigation
    PAN_SCALER -->|Tap 'Apply to Recipe'| COMMIT_APPLY["Atomic SQLite Recipe Update"]
    COMMIT_APPLY --> DESSERT_CALC
    COMMIT_APPLY --> SUB_RECIPE
    PAN_SCALER -->|Tap 'Copy List'| CLIPBOARD["OS Clipboard"]
    PAN_SCALER -->|Tap 'To Max Quote'| QUOTE_GEN["[5.2] Max Quote Generator"]
    PAN_SCALER -->|[✕ Back]| RETURN_DEST["Return to Originating Screen"]
```

---

## 7. Acceptance Criteria (AC)

* **AC-1 (Mathematical Accuracy of Area Ratio):** Circular pan area scaling is strictly evaluated using $K = (D_{target} / D_{source})^2$ with floating-point precision to 4 decimal places ($16 \rightarrow 22$ cm yields $K = 1.8906$). Result updates reactively in $<5$ ms upon any value change.
* **AC-2 (Rectangular & Square Mold Support):** When switching shape to `rectangle`, the engine calculates area as $A \times B$ and accurately computes transformation multipliers between circular and rectangular molds in either direction.
* **AC-3 (Reactive Scratchpad Recalculation):** Changing any input weight in the source column immediately updates scaled values across all rows in the scratchpad.
* **AC-4 (Intelligent Egg Unit Guidance):** When unit is `pcs`, the system displays a smart hint translating decimal egg counts into grams of liquid egg melange (based on 50g per C1 egg) and equivalent counts of larger/smaller grades (C0/C2).
* **AC-5 (Atomic Contextual Application):** Tapping `[ 💾 Apply to Active Recipe ]` updates ingredient quantities in the SQLite database, triggers recalculation of base dessert cost in [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md), and closes the tool with a success toast.
* **AC-6 (Touch Ergonomics for Steppers & Chips):** All diameter selection chips ($14, 16, 18, 20, 22$ cm), stepper buttons ($\pm 1$ cm), and table rows maintain touch target sizes $\ge 48 \times 48$ dp.

---

## Features

- [`[F-016] Pan Geometry, Portion Sizing and Minimum Order`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-016-pan-geometry-portion-sizer-en.md) — Pan dimension configuration, height/diameter adjustments, and guest serving calculation.
- [`[F-048] Voice-Driven Pan Geometry Rescaling`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-048-voice-pan-scaler-resizing-en.md) — Spoken command recipe weight, yield, and food cost rescaling to target pan dimensions using surface area ratio K=(D2/D1)^2.
- [`[F-058] Interactive Pan Geometry & Wall Height Scaling Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-058-pan-geometry-ratio-engine-en.md) — Surface area and volumetric ratio engine for circle/rectangle molds with wall depth compensation.
- [`[F-059] Instant Ingredient Scratchpad & Smart Egg Grade Converter`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-059-pan-scratchpad-smart-egg-converter-en.md) — Fast offline scratchpad rescaling without database persistence, selective 5g rounding, and fractional egg melange converter.
- [`[F-060] Contextual Batch Recipe Scaling & Costing Sync Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-060-pan-scaler-recipe-cost-sync-en.md) — Proportional rescaling of active dessert/sub-recipe layers with atomic SQLite persistence and cascading food cost updates.
- [`[F-061] Scratchpad Clipboard Formatter & Max Quote Export Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-061-pan-scaler-export-clipboard-quote-bridge-en.md) — Formatted recipe text clipboard export for messenger sharing and cake base weight handoff to Max quote generator [Screen 5.2].
- [`[F-062] Reverse Ingredient-Driven Pan Scaler`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-062-reverse-ingredient-pan-scaler-en.md) — Automatic calculation of optimal baking ring diameter or frame dimensions from on-hand ingredient leftovers and recipe rescaling.


