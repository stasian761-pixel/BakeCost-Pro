# [F-058] «Интерактивный геометрический калькулятор масштабирования форм и высоты борта» (Interactive Pan Geometry & Wall Height Scaling Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.3 (Pan Dimension Scaling Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 2.2 (Dessert Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md)

---

## Intent
Provides pastry chefs with an instantaneous mathematical tool to calculate the precise surface area and volumetric scaling multiplier ($K$) between original recipe pans and actual baking rings, supporting circle and rectangle geometries, wall height adjustments, and rapid preset diameter chips.

---

## Flow

**Trigger:** Opening [Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md) from the dashboard or tapping any geometry control (diameter chip, $\pm 1$ cm stepper, shape toggle).

**Happy Path 1 (Circle-to-Circle Scaling):**
1. **User:** opens the screen (defaults initialize to source $\varnothing 16$ cm and target $\varnothing 18$ cm).
2. **System:** instantly calculates areas $S_1 = 201.06 \text{ cm}^2$ and $S_2 = 254.47 \text{ cm}^2$, showcasing multiplier $\times 1.27$ ($+26.6\%$ volume delta) and formula breakdown in the Hero Card.
3. **User:** taps target diameter preset chip `[ 22 ]` cm.
4. **System:** reactively ($<2$ ms) recalculates the multiplier via $K = (22/16)^2 = 1.8906$, updating the Hero Card to **`× 1.89 (+89.1%)`** accompanied by light tactile feedback `Haptics.selectionAsync()`.
5. **System:** automatically broadcasts the updated multiplier $K$ to the linked ingredients scratchpad.

**Happy Path 2 (Circle-to-Rectangle Transformation with Height Compensation):**
1. **User:** toggles target pan shape from `[ ⭕ Круг ]` to `[ ⬛ Прямоугольник ]`.
2. **System:** hides the diameter stepper and displays inputs for sides $A$ and $B$ (default: $20 \times 20$ cm).
3. **User:** enables *«Учитывать разницу высоты борта»* checkbox and sets source pan height to $6$ cm, and target height to $8$ cm.
4. **System:** computes volumetric coefficient $K_V = \frac{A_2 \times B_2}{\pi (D_1/2)^2} \times \frac{H_2}{H_1} = \frac{400}{201.06} \times \frac{8}{6} = 1.9895 \times 1.3333 = \mathbf{2.6526}$.
5. **System:** renders updated multiplier **`× 2.65 (+165.3%)`** with complete formula breakdown.

**Happy Path 3 (Rectangle-to-Circle Transformation):**
1. **User:** selects source rectangle $20 \times 20$ cm ($S_1 = 400\text{ cm}^2$), and target circle $\varnothing 20$ cm ($S_2 = 314.16\text{ cm}^2$).
2. **System:** evaluates $K = \frac{\pi \cdot (D_2/2)^2}{A_1 \times B_1} = \frac{314.16}{400} = \mathbf{0.7854} \approx \mathbf{0.79}$ ($-21.5\%$).
3. **System:** renders multiplier **`× 0.79 (-21.5%)`** alongside guidance: *«Время выпечки может сократиться на 3–5 минут»*.

**Error Paths:**
- Entering zero or negative diameter/side values via direct numerical editing → System: rejects input, highlights border in red, and retains prior valid value (minimum $5$ cm, maximum $60$ cm).
- Source and target dimensions are identical ($16 \rightarrow 16$ cm with equal height) → System: outputs $K = 1.00$ ($0.0\%$ delta) and shows neutral informative badge: *«Формы идентичны — пропорции без изменений»*.
- Extreme scaling coefficient ($K > 5.0$ or $K < 0.2$) → System: presents amber warning card: *«⚠️ Экстремальное масштабирование ($	imes 5.2$). Обратите внимание на тепловой режим духовки и высоту подъема бисквита»*.
- Tapping `[ ↺ Reset ]` in top navbar → System: resets all geometry back to default settings ($16 \rightarrow 18$ cm, height $6$ cm, circular geometry).

**Post-conditions:**
- Valid scaling multiplier $K$ is maintained in active component state, ready for scratchpad row computation or recipe cost synchronization.

---

## Preconditions
- Screen 5.3 is mounted in Expo Router navigation stack (`app/tools/pan-scaler.tsx`).

---

## Acceptance Criteria
- [ ] **AC-1 (Mathematical Precision of Circular Scaling):** Circular area scaling strictly evaluates via $K = (D_2 / D_1)^2$ with 4 decimal places accuracy ($16 \rightarrow 22$ cm yields $1.8906$, formatted to 2 decimals as `× 1.89`).
- [ ] **AC-2 (Bidirectional Rectangle & Circle Support):** Engine calculates transformations in both directions: circle to rectangle ($K = (A \times B) / (\pi (D/2)^2)$) and rectangle to circle ($K = (\pi (D/2)^2) / (A \times B)$).
- [ ] **AC-3 (Pan Depth Compensation):** When `considerHeight` is enabled, multiplier is multiplied by $H_2 / H_1$. When disabled, height delta is ignored ($K_V = K_S$).
- [ ] **AC-4 (Preset Diameter Chips):** Chips $14, 16, 18, 20, 22$ cm (source) and $18, 20, 22, 24, 26$ cm (target) select dimensions in 1 tap with Haptic Selection feedback.
- [ ] **AC-5 (Bounded Steppers):** Stepper buttons $\pm 1$ cm operate within bounded limits from $6$ to $50$ cm in $1$ cm increments.
- [ ] **AC-6 (Kitchen Ergonomics Touch Targets):** All chips, stepper buttons, and shape segmented controls meet minimum touch target dimensions $\ge 48 \times 48$ dp.
- [ ] **AC-7 (Recalculation Latency):** Recalculation of multiplier $K$ executes synchronously within $<5$ ms without UI stutter or animation drop.
- [ ] **AC-8 (Culinary Thermal Guidance Alert):** When $K \ge 1.30$, Hero Card renders prompt: *«🔥 Recommend reducing oven temperature by 5–10°C and extending bake time by 10–15 min»*. When $K \le 0.75$ — suggests reducing bake duration by 5–10 minutes.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/pan-scaler-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)
- Shape Selector: `flex-row bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl` with animated active pill `bg-white dark:bg-neutral-700 shadow-sm`.
- Stepper buttons: `w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold active:scale-95`.
- Preset Size Chips: horizontal scroll container with `px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-semibold`.
- Hero Metric Card:
  `bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-300 dark:border-amber-700/60 p-4 rounded-2xl items-center`.
  - Main Multiplier: `text-3xl font-black text-amber-600 dark:text-amber-400`.
  - Formula Legend: `text-xs text-neutral-500 dark:text-neutral-400 mt-1 font-mono`.

---

## Data Contract

```typescript
export type PanGeometryType = 'circle' | 'rectangle';

export interface PanDimensionInput {
  type: PanGeometryType;
  diameterCm?: number;      // Range: 6 - 50 cm
  widthCm?: number;         // Rectangular: 6 - 60 cm
  lengthCm?: number;        // Rectangular: 6 - 60 cm
  heightCm: number;         // Depth: 3 - 15 cm (default: 6 cm)
}

export interface PanScalingResult {
  sourceAreaCm2: number;
  targetAreaCm2: number;
  sourceVolumeCm3?: number;
  targetVolumeCm3?: number;
  scaleRatio: number;       // Multiplier (e.g., 1.8906)
  percentDelta: number;     // +89.06%
  formulaDisplay: string;   // "S₂ / S₁ = (22 / 16)² = 1.8906"
  isExtremeScale: boolean;  // true if scaleRatio > 3.0 or < 0.33
}
```

---

## Out of Scope
- Complex novelty silicone molds (geometric hearts, fluted bundt tins, spheres) — strictly limited to standard confectionery circle and rectangle/square rings.
- Automatic oven temperature and convection curve adjustments — bakers apply culinary judgment regarding baking duration.

---

## Technical Notes
- Surface area computations utilize `Math.PI` floating point math, with multiplier $K$ stored up to 4 decimal places in Zustand state.
- Switching to rectangle caches circular diameters in local component state to prevent data loss upon switching back.

---

## Related
- [`[F-016] Pan Geometry, Portion Sizing & Min Order Sizer`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-016-pan-geometry-portion-sizer.md)
- [`[F-048] Voice-Driven Pan Geometry Rescaling`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-048-voice-pan-scaler-resizing.md)
- [`[F-059] Instant Ingredient Scratchpad & Smart Egg Grade Converter`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-059-pan-scratchpad-smart-egg-converter.md)
- [pan-scaler-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)
