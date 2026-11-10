# [F-062] «Обратный подбор формы от остатка сырья» (Reverse Ingredient-Driven Pan Scaler)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.3 (Pan Dimension Scaling Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 2.2 (Dessert Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 3.1 (Pantry Inventory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)

---

## Intent
Enables pastry chefs to automatically determine optimal pan sizes and geometries (circle, square, rectangle) based on an available leftover quantity of a key perishable ingredient (mascarpone, cream, chocolate), preventing inventory spoilage and proportionally scaling all other recipe components.

---

## Flow

**Trigger:** Switching mode selector tab to `[ ⚖️ From Leftovers ]` in the top header of [Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md).

**Happy Path 1 (Selecting Ring Size from Leftover Mascarpone):**
1. **User:** opens "From Leftovers" tab.
2. **User:** enters limiting ingredient ("Mascarpone"), original recipe quantity ($400$g), and source recipe ring size ($\varnothing 20$ cm).
3. **User:** inputs actual on-hand quantity ($250$g).
4. **System:** computes ingredient ratio $K = 250 / 400 = \mathbf{0.625}$ ($-37.5\%$).
5. **System:** evaluates theoretical target diameter:
   $$D_{target} = D_{source} \times \sqrt{K} = 20 \times \sqrt{0.625} \approx \mathbf{15.81\text{ cm}}$$
6. **System:** renders actionable recommendation prompt:  
   *«💡 Recommended standard ring: 16 cm (only +1.2% variance). Requires 256g cheese»*.
7. **User:** taps suggested preset chip `[ 16 см ]`.
8. **System:** locks in $K = (16/20)^2 = \mathbf{0.6400}$ and instantly scales all accompanying recipe ingredients (ladyfingers, eggs, espresso, sugar) to match the 16 cm ring.

**Happy Path 2 (Selecting Rectangular Frame from Leftovers):**
1. **User:** switches target shape to `[ ⬛ Прямоугольник ]`.
2. **System:** exposes input for one fixed side dimension (e.g. baking frame width $15$ cm).
3. **User:** specifies side $A = 15$ cm.
4. **System:** computes target surface area $S_{target} = S_{source} \times K = (\pi \times 10^2) \times 0.625 = 196.35\text{ cm}^2$.
5. **System:** calculates required side $B$: $B = 196.35 / 15 = \mathbf{13.09\text{ cm}} \approx \mathbf{13\text{ cm}}$.
6. **System:** outputs guidance: *«Установите раздвижную рамку на размер 15 × 13 см»*.

**Error Paths:**
- Entering leftover weight $\le 0$ or exceeding original recipe by 10x → System: rejects input, displaying notice: *«Укажите реальный вес остатка от 10 г до 3000 г»*.
- Recipe baseline weight missing → System: highlights field in red: *«Введите базовый вес из рецепта»*.

**Post-conditions:**
- Optimal pan size selected and entire ingredient scratchpad recalibrated to match target dimensions.

---

## Preconditions
- Non-zero positive values entered for recipe standard weight and on-hand leftover quantity.

---

## Acceptance Criteria
- [ ] **AC-1 (Reverse Calculation Formula Precision):** Target diameter is strictly computed via $D_{target} = D_{source} \times \sqrt{W_{actual} / W_{recipe}}$ with single decimal precision.
- [ ] **AC-2 (Nearest Commercial Ring Snapping):** System compares computed diameter against commercial ring presets ($12, 14, 16, 18, 20, 22, 24$ cm) and recommends closest match with percentage delta.
- [ ] **AC-3 (Rectangular Frame Reverse Matching):** With fixed side $A$, secondary side $B$ calculates as $B = (S_{source} \times K) / A$.
- [ ] **AC-4 (Automatic Scratchpad Sync):** Tapping recommended size chip updates multiplier $K$ across all table rows.
- [ ] **AC-5 (State Retention Across Tab Switches):** Toggling between "By Pan Geometry" and "From Leftovers" preserves populated ingredients in memory.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/pan-scaler-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)
- Tab Mode Bar: `flex-row bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl mb-4`.
- Leftover Inputs Box:
  `bg-amber-500/10 border border-amber-300 dark:border-amber-700/60 p-4 rounded-2xl mb-4`.
  - Fields: Ingredient Name, Recipe Wt (g), Leftover Wt (g).
- Recommendation Card:
  `bg-white dark:bg-neutral-900 border border-emerald-400 p-4 rounded-xl flex-row items-center justify-between shadow-sm`.
  - Recommended Diameter Badge: `text-2xl font-black text-emerald-600 dark:text-emerald-400`.
  - Action Button: `[ Select 16 cm ]` with `bg-emerald-500 text-white font-bold py-2 px-3 rounded-lg`.

---

## Data Contract

```typescript
export interface ReverseScalingInput {
  ingredientName: string;             // "Mascarpone"
  recipeWeightGrams: number;          // 400
  actualWeightGrams: number;          // 250
  sourcePan: PanDimensionInput;       // Recipe original shape (e.g. circle 20cm)
  targetShapeType: PanGeometryType;   // 'circle' | 'rectangle'
  fixedSideACm?: number;              // Fixed side: 15 cm
}

export interface ReverseScalingRecommendation {
  scaleRatio: number;                 // 0.625
  exactCalculatedDiameterCm?: number; // 15.81
  nearestStandardRingCm?: number;     // 16
  percentageError: number;            // +1.2%
  calculatedSideBCm?: number;         // 13.09 (for rectangle)
}
```

---

## Out of Scope
- Barcode scanning of ingredient packaging via camera — weights are keyed in from digital kitchen scales.
- Multi-ingredient constraint solver — optimization targets single primary limiting perishable item.

---

## Technical Notes
- Mathematical evaluation relies on `Math.sqrt(scaleRatio)` to ensure area equivalence.
- If pastry chef accepts snapped commercial ring (16cm rather than 15.81cm), system re-evaluates final $K$ from actual ring dimensions to prevent batter shortage.

---

## Related
- [`[F-058] Interactive Pan Geometry & Wall Height Scaling Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-058-pan-geometry-ratio-engine.md)
- [`[F-059] Instant Ingredient Scratchpad & Smart Egg Grade Converter`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-059-pan-scratchpad-smart-egg-converter.md)
- [`[F-060] Contextual Batch Recipe Scaling & Costing Sync Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-060-pan-scaler-recipe-cost-sync.md)
- [pan-scaler-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)
