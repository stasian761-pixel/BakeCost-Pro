# [F-059] «Экспресс-таблица пересчета ингредиентов и умный конвертер категорий яиц» (Instant Ingredient Scratchpad & Smart Egg Grade Converter)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.3 (Pan Dimension Scaling Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 2.2 (Dessert Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 5.2 (Client Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)

---

## Intent
Enables pastry chefs to instantly rescale any ingredient list found on blogs or social media without registering a formal recipe in the database, offering safe micro-dose-protected 5-gram rounding for bulk dry goods alongside intelligent conversion of fractional egg counts into liquid egg melange weight and commercial egg grades (C0, C1, C2).

---

## Flow

**Trigger:** Entering or editing original ingredient weights in [Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md) table, toggling *«Round to 5 grams»*, or adjusting geometry multiplier $K$.

**Happy Path 1 (Instant Ingredient Rescaling):**
1. **User:** views scratchpad table populated with default benchmark sponge ingredients (Flour 120g, Sugar 150g, Eggs 3 pcs, Butter 100g, Baking Powder 5g) under active multiplier $K = 1.8906$.
2. **System:** reactively calculates target weights ($W_{target} = W_{source} \times K$): Flour $\rightarrow 227$g, Sugar $\rightarrow 284$g, Butter $\rightarrow 189$g, Baking Powder $\rightarrow 9.5$g.
3. **User:** taps `[ + Добавить строку ]`.
4. **System:** appends an empty row focusing on ingredient name with quick chips for common baking supplies (Cocoa, Gelatin, Cornstarch, Cream).
5. **User:** enters original weight 40g Cocoa.
6. **System:** instantly displays scaled weight $40 \times 1.8906 = 75.6$g (rendered as $76$g).

**Happy Path 2 (Smart 5-Gram Rounding with Micro-Dose Safeguard):**
1. **User:** switches on toggle `[✓] Round to 5 grams`.
2. **System:** selectively rounds ingredients with weight $\ge 20$g: Flour $227\text{g} \rightarrow 225$g, Sugar $284\text{g} \rightarrow 285$g, Butter $189\text{g} \rightarrow 190$g.
3. **System:** preserves exact fractional precision for micro-doses $<20$g (Baking Powder $9.5$g remains $9.5$g), protecting delicate pastry chemical leavening balance.

**Happy Path 3 (Fractional Egg Smart Guidance):**
1. **System:** evaluates rows utilizing unit `pcs` (Eggs: $3 \text{ pcs} \times 1.8906 = 5.67 \text{ pcs}$).
2. **System:** surfaces a smart contextual tip below the row with lightbulb icon:  
   *«💡 5.67 eggs (Grade C1 @ 50g) $\approx$ 5 large eggs (Grade C0 @ 60g) or 285g liquid egg melange»*.
3. **User:** taps the liquid melange guidance prompt.
4. **System:** converts row unit from `pcs` to `g` and sets target quantity to $285$g, facilitating precise digital scale weighing without food waste.

**Error Paths:**
- Entering negative numbers or non-numeric characters → System: filters input, retains numeric keypad, and restores default fallback 0.
- User deletes all rows via left swipe gestures → System: shows Empty State: *«Таблица пуста. Нажмите [ + Добавить строку ] или [ ↺ Сброс ] для возврата стандартного бисквита»*.
- Rounding toggle activated for count items (`pcs`) → System: bypasses 5-gram rounding for piece units, maintaining fractional count and smart conversion hints.

**Post-conditions:**
- Scaled ingredient list is rendered with high-contrast comparison between original and target weights, ready for clipboard export or tech card sync.

---

## Preconditions
- Scaling multiplier $K > 0$ computed by [F-058](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-058-pan-geometry-ratio-engine.md).

---

## Acceptance Criteria
- [ ] **AC-1 (Row Rescaling Precision):** Each row scales strictly via $W_{target} = W_{source} \times K$ with integer rounding for weights $\ge 10$g and single decimal precision for weights $<10$g.
- [ ] **AC-2 (Micro-Dose Protection):** When `roundToFiveGrams = true`, rounding to nearest 5g applies EXCLUSIVELY to rows with weights $\ge 20$g. Micro-doses $<20$g (spices, gelatin, leaveners) remain unrounded.
- [ ] **AC-3 (Commercial Egg Grading Standard):** For `pcs` units, melange guidance computes based on 50g/unit (C1 standard), 60g/unit (C0 large), and 40g/unit (C2 small).
- [ ] **AC-4 (Interactive Unit Transformation):** Tapping the melange prompt toggles the row unit from `pcs` to `g` and locks in target weight in grams.
- [ ] **AC-5 (Row Lifecycle & Swipe Delete):** Tapping `[ + Добавить строку ]` adds an empty row instantly. Swiping left reveals a red delete button with `Haptics.impactAsync(Light)` tactile feedback.
- [ ] **AC-6 (Kitchen Touch Targets):** Input fields maintain a minimum vertical height of 48 dp and summon dedicated decimal numeric keypads.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/pan-scaler-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)
- Table Layout: alternating rows `border-b border-neutral-100 dark:border-neutral-800/60 py-2.5 flex-row items-center justify-between`.
- Original Weight Input: `w-20 px-2 py-1.5 bg-neutral-50 dark:bg-neutral-800 rounded-lg text-right font-medium text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700`.
- Arrow Divider: `mx-2 text-neutral-400 font-bold`.
- Scaled Weight Display: `w-24 text-right font-black text-amber-600 dark:text-amber-400 text-base`.
- Smart Egg Hint Pill:
  `mt-1 p-2 bg-amber-500/10 border border-amber-300/60 dark:border-amber-700/50 rounded-lg flex-row items-center gap-1.5 text-xs text-amber-800 dark:text-amber-300 active:opacity-80`.

---

## Data Contract

```typescript
export type IngredientUnit = 'g' | 'ml' | 'pcs' | 'tsp';

export interface ScaledIngredientRow {
  id: string;                         // Row UUID
  name: string;                       // "Wheat Flour"
  sourceAmount: number;               // 120
  unit: IngredientUnit;               // 'g'
  scaledAmount: number;               // 226.87 -> 227
  roundedAmount: number;              // 225 or 230 (if roundToFiveGrams=true and amount >= 20)
  eggConversionNote?: string;         // "5.7 eggs (C1) ≈ 5 large (C0) or 285g melange"
  melangeWeightGrams?: number;        // 285
}

export interface ScratchpadState {
  rows: ScaledIngredientRow[];
  roundToFiveGrams: boolean;
  totalSourceWeightGrams: number;
  totalTargetWeightGrams: number;
}
```

---

## Out of Scope
- Full food-costing and ingredient purchase price calculations inside the scratchpad table — costing logic belongs to [Screen 2.2 Dessert Calculator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) and [F-060](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-060-pan-scaler-recipe-cost-sync.md).
- AI OCR image parsing of handwritten recipe notes directly into table rows — inputs are manual or picked from preset chips.

---

## Technical Notes
- Temporary scratchpad table state persists in Zustand `panScalerStore` synced to AsyncStorage, preserving active kitchen notes across background app transitions.
- Scratchpad data remains non-relational, leaving the SQLite database unpolluted.

---

## Related
- [`[F-058] Interactive Pan Geometry & Wall Height Scaling Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-058-pan-geometry-ratio-engine.md)
- [`[F-060] Contextual Batch Recipe Scaling & Costing Sync Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-060-pan-scaler-recipe-cost-sync.md)
- [`[F-061] Scratchpad Clipboard Formatter & Max Quote Export Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-061-pan-scaler-export-clipboard-quote-bridge.md)
- [pan-scaler-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)
