# VF-004: Interactive Culinary Loss Sliders (Bake Shrinkage & Trimming 0%–30%)

> **Status:** Approved for V1 MVP  
> **Date:** September 2026 (Updated: interactive 0%..30% sliders, kitchen-ready touch targets)  
> **Section:** Features / Culinary Engine  
> **Screen Implementation:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> **Traceability from AI Docs:** F-004 (Oven Shrinkage Model), F-005 (Trimming & Waste Ledger), [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Concept and Value Justification (VKP and IFR)

* **Market Problem:** Different bakers use different ovens (gas, convection electric, deck ovens) and distinct sponge recipes (a classic chiffon sponge loses ~8% moisture, whereas a dense hot-water chocolate sponge can lose up to 15%). "Dome" crown trimming is equally bespoke: some bake in specialized level tins (5% trimming), while others trim 15–25% to achieve razor-sharp horizontal layering, whereas cold creams or frostings incur 0% loss. Rigid hardcoded loss factors do not fit real artisanal pastry work.
* **Ideal Final Result (IFR):** Inside the dessert calculator, the baker is provided with **two smooth kitchen-friendly sliders spanning 0% to 30%**:
  1. *Oven bake shrinkage slider (0% .. 30%);*
  2. *Dome trimming & leveling slider (0% .. 30%).*  
  With a single finger swipe, the baker sets precise parameters matching their oven and recipe, seeing instant recalculation of net cost price and required raw batch weight.

---

## 2. User Story

> **As a** home baker with a high-powered convection oven,  
> **I want** to adjust the bake shrinkage slider to 8% and trimming slider to 10% with a single swipe,  
> **So that** sponge cost is computed accurately according to my real technological workflow rather than arbitrary generic assumptions.

---

## 3. Mathematical Model of Culinary Loss Calculation

When the baker configures slider values $S_{\text{bake}} \in [0, 30]\%$ and $S_{\text{trim}} \in [0, 30]\%$:

### 3.1. Raw Batch Required Mass Formula ($M_{\text{raw}}$)

$$M_{\text{raw}} = \frac{M_{\text{net}}}{(1 - \frac{S_{\text{bake}}}{100}) \times (1 - \frac{S_{\text{trim}}}{100})}$$

### 3.2. Cost Inflation Multiplier ($K_{\text{multiplier}}$)

$$K_{\text{multiplier}} = \frac{1}{(1 - \frac{S_{\text{bake}}}{100}) \times (1 - \frac{S_{\text{trim}}}{100})}$$

* **Example 1 (Default settings 10% and 12%):**
  $$K = \frac{1}{0.90 \times 0.88} = \frac{1}{0.792} \approx 1.2626 \quad (+26.3\%)$$
* **Example 2 (Zero losses 0% and 0%):**
  $$K = \frac{1}{1.0 \times 1.0} = 1.0 \quad (+0.0\%)$$
* **Example 3 (High losses 25% and 20%):**
  $$K = \frac{1}{0.75 \times 0.80} = \frac{1}{0.60} \approx 1.6667 \quad (+66.7\%)$$

---

## 4. Architectural Specification (TypeScript & `@react-native-community/slider`)

```typescript
// src/core/services/culinary-losses.ts

export interface CulinaryLossSettings {
  bakeLossPct: number; // 0 to 30
  trimLossPct: number; // 0 to 30
}

export interface CulinaryLossCalculation {
  netCostRub: number;
  rawRequiredWeightGrams: number;
  lossMultiplier: number;
  deltaRub: number;
}

export function computeCustomLosses(
  rawCostRub: number,
  targetNetWeightGrams: number,
  settings: CulinaryLossSettings
): CulinaryLossCalculation {
  const clampedBake = Math.min(30, Math.max(0, settings.bakeLossPct));
  const clampedTrim = Math.min(30, Math.max(0, settings.trimLossPct));

  const bakeFactor = 1 - clampedBake / 100;
  const trimFactor = 1 - clampedTrim / 100;
  const yieldRatio = bakeFactor * trimFactor;

  const lossMultiplier = Number((1 / yieldRatio).toFixed(4));
  const netCostRub = Number((rawCostRub * lossMultiplier).toFixed(2));
  const rawRequiredWeightGrams = Math.round(targetNetWeightGrams * lossMultiplier);
  const deltaRub = Number((netCostRub - rawCostRub).toFixed(2));

  return {
    netCostRub,
    rawRequiredWeightGrams,
    lossMultiplier,
    deltaRub,
  };
}
```

---

## 5. Kitchen Ergonomics and UI Behavior

* **Two Large Sliders (`@react-native-community/slider`):**
  - Slider step: $1\%$ (integer steps for rapid mental assessment);
  - Track touch target height: $\ge 48$ dp;
  - Large circular thumb control with 40 dp diameter (effective touch target with hitSlop $\ge 48$ dp) for confident control with flour-dusted fingers or silicone gloves;
  - Tactile haptic feedback (`Haptics.selectionAsync()`) on each 1% incremental tick.
* **Visual Information Block Under Sliders:**
  ```
  🔥 Упёк в духовке:    [────●───────────] 10%
  ✂️ Срезка купола:     [──────●─────────] 12%
  💡 Поправка к сырью: +26.3% (+52.6 ₽ к себестоимости коржа)
  ```
* **Default Preset & Contour Separation (Updated):**
  - **Calculator Contour (`KitchenLossSliders`, per-dessert scope):** Tracks oven bake shrinkage and dome trimming for sponge layers (preset `Бисквит +10% / +12%` vs neutral `Без выпечки 0% / 0%`, applied cleanly from raw batter or manual weight without double-counting sub-recipes) and persists local per-dessert overrides in offline SQLite (`usage_events`, `dessert-losses-storage.ts`) + Web `localStorage`, isolating custom oven temperatures/recipes per dessert.
  - **Sub-Recipe Contour (`Заготовки` modal in `desserts.tsx`):** Tracks moisture evaporation during boiling/cooking (`Испарение влаги`) and bowl/whisk/piping shrinkage (`Усадка и остатки на посуде`) for creams, confits, caramels, and fillings (neutral `0% / 0%` default when created, full editing of name, category, raw batch weight, raw cost, and loss sliders/steppers 0–30%, cascading to dependent desserts).

---

## 6. Acceptance Criteria

1. **AC-1:** Range for both sliders is strictly bounded: minimum 0%, maximum 30%.
2. **AC-2:** Sliding either control immediately recalculates overall dessert cost price in real time without double-counting sub-recipe losses.
3. **AC-3:** Beneath the sliders, total percentage loss and ruble cost delta are prominently and clearly displayed, and per-dessert vs sub-recipe losses remain persistent across restarts on Android and Web.

---

## 7. Related Entities

* **Calculator Screen:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)
* **Technical Stack:** [Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)
* **Hidden Culinary Waste Analysis:** [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)
