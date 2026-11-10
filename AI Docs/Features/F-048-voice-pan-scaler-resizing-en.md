# [F-048] Voice-Driven Pan Geometry Rescaling (Voice Pan Scaler Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.1 (Fullscreen «Hands-Free Kitchen» Terminal)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 5.3 (Pan Scaler Express Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md), [Screen 2.2 (Dessert Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md), [Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md)

---

## Intent
Enables a confectioner to proportionally rescale all ingredient batch weights, total yield, and production cost of an active dessert recipe to a specific cake pan diameter using a single spoken command (e.g. *«Pan 22 cm»* or *«Scale to 22 centimeter pan»*) via the surface area formula $K = (D_{target}/D_{source})^2$ without touching the smartphone screen or interrupting hands-on pastry preparation.

---

## Flow

**Trigger:** The confectioner utters a pan scaling voice command (*«Pan 22 cm»*, *«Scale to 22 centimeters»*, *«Pan 16»*) or taps the quick speech chip `[ "Pan 22 cm" ]` on [Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md).

**Happy Path (Voice pan scaling of sponge cake from 18 cm to 22 cm):**
1. **User:** working in Hands-Free Kitchen Mode with an active Mango-Passion Cake batch (base pan diameter $18$ cm, raw weight $950$ g, cost $682.50$ ₽) says: *«Scale to 22 centimeters»*.
2. **System:** speech recognition engine extracts the `SCALE_FORM` intent and target diameter $D_{target} = 22$ cm.
3. **System:** calls the Pan Scaler mathematical engine ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md)) and calculates the geometric circle surface ratio:
   $$K = \left(\frac{D_{target}}{D_{base}}\right)^2 = \left(\frac{22}{18}\right)^2 = 1.4938$$
4. **System:** proportionally multiplies all ingredient weights of the current session by ratio $K$ with integer rounding (to $1$ g or $5$ g per user settings):
   - Mascarpone: $400\text{ g} \times 1.4938 = 598\text{ g}$;
   - Heavy cream 33%: $250\text{ g} \times 1.4938 = 373\text{ g}$;
   - Powdered sugar: $100\text{ g} \times 1.4938 = 149\text{ g}$;
   - Mango-passion fruit purée: $200\text{ g} \times 1.4938 = 299\text{ g}$.
5. **System:** reactively updates session state indicators:
   - Total weight: $950\text{ g} \rightarrow 1\,419\text{ g}$ ($+49.4\%$);
   - Production raw cost: $682.50\text{ ₽} \rightarrow 1\,019.50\text{ ₽}$;
   - Recommended selling price (63% margin): $1\,850\text{ ₽} \rightarrow 2\,755\text{ ₽}$.
6. **System:** updates header banner: *«Mango-Passion Cake • Pan: 22 cm (K = 1.49)»*, highlights modified weights with amber animation, and displays STT text echo.
7. **System:** generates concise TTS voice confirmation ($\le 2.2$ sec):
   *«Pan 22 centimeters. Ratio 1.49. Cost 1,019 rubles»*.
8. **User:** continues hands-on weighing according to updated ingredient amounts.

**Error Paths:**
- Invalid or extreme diameter spoken ($< 10$ cm or $> 45$ cm) → TTS announces: *«Invalid pan diameter. Please specify between 10 and 45 cm»*, weights remain unchanged.
- Free calculator mode with zero added ingredients → TTS says: *«Pan 22 cm set. Speak ingredients to add»*, setting base diameter for subsequent additions.
- Failed diameter parsing due to oven or mixer background noise → TTS announces: *«Did not catch the diameter. Please repeat»*, highlighting clickable diameter chips `[ 16 cm ]`, `[ 18 cm ]`, `[ 20 cm ]`, `[ 22 cm ]`.
- Unintended voice scaling → user speaks *«Undo last»* or taps `[ ↩️ UNDO LAST ACTION ]` → system restores previous pan dimensions and original batch weights.

**Post-conditions:**
- Active session batch weights and costs recalculated for the new pan diameter.
- Canonical tech card in SQLite `recipes` table remains immutable (non-destructive session scaling principle). Upon exiting, the user may choose whether to save as a new dessert variation or discard.

---

## Preconditions
- «Hands-Free Kitchen» screen is actively mounted ([Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md)).
- Base pan diameter is initialized ($18$ cm default from tech card or empty template).

---

## Acceptance Criteria
- [ ] **AC-1 (Formula Precision):** Scale ratio is calculated strictly using $K = (D_{target}/D_{base})^2$ rounded to $4$ decimal places, with ingredient amounts rounded to nearest whole gram.
- [ ] **AC-2 (Diameter Range Validation):** Supports round pans from $10$ cm to $45$ cm with $1$ cm increments. Spoken values outside this interval are rejected with speech feedback.
- [ ] **AC-3 (Execution & Speech Latency):** Recalculation across all active ingredients ($< 20$ lines) completes in $< 15$ ms; latency before TTS playback start is $< 700$ ms.
- [ ] **AC-4 (Concise TTS Synthesis):** Audio response duration strictly stays under $2.5$ seconds conforming to: *«Pan [D] cm. Ratio [K]. Cost [X] rubles»*.
- [ ] **AC-5 (Non-Destructive Session State):** Voice scaling only mutates ephemeral `KitchenSessionState`, never silently overwriting canonical master tech cards in SQLite.
- [ ] **AC-6 (Quick-Touch Fallback Chips):** High-contrast diameter chips ($16, 18, 20, 22$ cm) with $\ge 48$ dp touch targets remain visible on screen for single-tap knuckle selection without speech.

---

## UI / UX Behavior
Screen: [hands-free-kitchen-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md)
- Contextual header badge:
  - Before scaling: `Mango-Passion Cake • Pan: 18 cm`.
  - After scaling: `Mango-Passion Cake • Pan: 22 cm (K = 1.49)`.
- Ingredient list:
  - Ingredient quantities animate with temporary amber highlight `text-amber-400`.
- Quick-chip carousel:
  - Horizontal list of large quick command pills at screen bottom: `[ "Pan 16 cm" ]`, `[ "Pan 20 cm" ]`, `[ "Pan 22 cm" ]`.

---

## Data Contract

```typescript
export interface VoicePanScaleRequest {
  sessionId: string;
  sourceDiameterCm: number;           // 18
  targetDiameterCm: number;           // 22
  roundMode: '1g' | '5g';             // rounding granularity
}

export interface VoicePanScaleResponse {
  scaleRatio: number;                 // 1.4938
  percentDelta: number;               // +49.38
  updatedItemsCount: number;          // 4
  totalWeightGrams: number;           // 1419
  newRawCostRub: number;              // 1019.50
  newRecommendedPriceRub: number;     // 2755.00
  spokenFeedback: string;             // "Pan 22 centimeters. Ratio 1.49. Cost 1,019 rubles"
}
```

---

## Out of Scope
- Voice calculation of complex tiered 3D sculpted or tapered geometric molds (handled via dedicated utility [Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md)).
- Automatic oven bake timer alteration based on pan diameter (bake durations are controlled via independent timer engine [F-022](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-022-sticky-kitchen-timers-overlay-en.md)).

---

## Technical Notes
- Geometric circle area ratio calculation:
  ```typescript
  export const calculateCirclePanRatio = (sourceD: number, targetD: number): number => {
    if (sourceD <= 0 || targetD <= 0) return 1.0;
    return Number(((targetD * targetD) / (sourceD * sourceD)).toFixed(4));
  };
  ```
- Whole-unit items (`pcs`, e.g. eggs) are rounded to $0.1$ precision or converted to liquid egg melange equivalents ($50$ g per grade C1 egg).

---

## Related
- [`[F-010] Hands-Free Kitchen: Pastry Voice Assistant`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md)
- [`[F-016] Pan Geometry, Portion Sizing and Minimum Order`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-016-pan-geometry-portion-sizer-en.md)
- [`[F-049] High-Contrast 1.5m Kitchen Cost & Margin Billboard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-049-kitchen-billboard-cost-monitor-en.md)
- [Screen 5.1: Hands-Free Kitchen](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md)
- [Screen 5.3: Pan Scaler Express Calculator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md)
