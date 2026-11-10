# VF-008: Pan Scaler Express Mold Engine and Smart Egg Converter

> **Status:** Approved for V1 MVP  
> **Date:** September 2026  
> **Section:** Features / Pan Scaler  
> **Screen Implementation:** [pan-scaler-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)  
> **Traceability from AI Docs:** F-048 (Baking Mold Ratio Engine), F-058 (Smart Egg Rounding Logic), [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Concept and Value Justification (VKP and IFR)

* **Market Problem:** A pastry chef's signature recipe is perfected for a 16 cm ring mold, but a client orders a cake for a 22 cm tin (catering to a large gathering). Up to 40% of home bakers make a fatal geometric mistake — scaling ingredient quantities linearly: $\frac{22}{16} = 1.375$ (+37.5%). Under the laws of geometry, circle area scales with the **square of the diameter ratio**: $(\frac{22}{16})^2 = 1.8906$ (+89%!). Linear scaling results in thin, pancake-like sponges that dry out or collapse. A secondary friction point is online calculators cluttered with ad banners that output fractional eggs (e.g. "3.74 eggs"), impossible to measure in a home kitchen without micro-precision scales.
* **Ideal Final Result (IFR):** The pastry chef taps the source diameter "16 cm" and target diameter "22 cm". Within 1 millisecond, all 10 recipe ingredients scale using the quadratic formula. Fractional egg values are automatically converted either into whole units with flour adjustment tips, or into exact grams of beaten egg melange.

---

## 2. User Story

> **As a** pastry chef preparing batter by the oven,  
> **I want** to scale sponge ingredients from a 16 cm to a 22 cm mold with whole egg rounding in 2 taps,  
> **So that** cake layers achieve the desired lush height without requiring me to slice a raw egg on kitchen scales.

---

## 3. Mathematical Model of Scaling

### 3.1. Area Formula for Circular Cake Rings

Scaling factor $K_{\text{round}}$:

$$K_{\text{round}} = \frac{S_2}{S_1} = \frac{\pi \cdot (D_2 / 2)^2}{\pi \cdot (D_1 / 2)^2} = \left(\frac{D_2}{D_1}\right)^2$$

* **Example (16 cm ➔ 22 cm):**
  $$K = \left(\frac{22}{16}\right)^2 = 1.375^2 = \mathbf{1.8906}$$

### 3.2. Formula for Rectangular Pans / Baking Sheets

$$K_{\text{rect}} = \frac{A_2 \times B_2}{A_1 \times B_1}$$

### 3.3. Smart Egg Converter Logic

Average weight of a shell-less chicken egg:
* Category C0 = 55 g (melange)
* Category C1 = 48 g (melange)
* Category C2 = 42 g (melange)

When calculation yields a fractional egg count $N_{\text{raw}}$:
1. **«Целые штуки» Mode (Whole Eggs):** Rounding $N_{\text{round}} = \text{round}(N_{\text{raw}})$. To preserve moisture balance, the system provides a tip: if rounded up, add $+15\text{ g}$ flour per $+0.3$ excess egg.
2. **«Точный меланж» Mode (Grams):** Displays: $N_{\text{int}}$ whole pcs + $M_{\text{grams}}$ g beaten egg melange.

---

## 4. Architectural Implementation (TypeScript)

```typescript
// src/core/services/pan-scaler.ts

export type PanShape = 'round' | 'rectangle';

export interface PanDimensions {
  shape: PanShape;
  d1?: number; // source diameter (cm, 5..100)
  d2?: number; // target diameter (cm, 5..100)
  w1?: number; // width 1 (cm, 5..100)
  h1?: number; // length 1 (cm, 5..100)
  w2?: number; // width 2 (cm, 5..100)
  h2?: number; // length 2 (cm, 5..100)
}

export function validatePanDimensions(dim: PanDimensions): boolean {
  if (dim.shape === 'round') {
    return !!(dim.d1 && dim.d2 && dim.d1 >= 5 && dim.d1 <= 100 && dim.d2 >= 5 && dim.d2 <= 100);
  }
  return !!(
    dim.w1 && dim.h1 && dim.w2 && dim.h2 &&
    dim.w1 >= 5 && dim.w1 <= 100 && dim.h1 >= 5 && dim.h1 <= 100 &&
    dim.w2 >= 5 && dim.w2 <= 100 && dim.h2 >= 5 && dim.h2 <= 100
  );
}

export function computePanScalingRatio(dim: PanDimensions): number {
  if (!validatePanDimensions(dim)) {
    throw new Error('Некорректные геометрические размеры формы (допустимый диапазон: 5–100 см)');
  }
  if (dim.shape === 'round') {
    return Number((Math.pow(dim.d2! / dim.d1!, 2)).toFixed(4));
  } else {
    const area1 = dim.w1! * dim.h1!;
    const area2 = dim.w2! * dim.h2!;
    return Number((area2 / area1).toFixed(4));
  }
}

export interface ScaledIngredientItem {
  id: string;
  name: string;
  originalAmount: number;
  unit: string;
  scaledAmount: number;
  eggRecommendation?: string;
}

export function scaleRecipeItems(
  items: Array<{ id: string; name: string; amount: number; unit: string }>,
  ratio: number,
  eggCategoryWeightGrams: number = 55 // C0
): ScaledIngredientItem[] {
  return items.map((item) => {
    const isEgg = item.name.toLowerCase().includes('яйц') || item.unit === 'pcs';
    const rawScaled = item.amount * ratio;

    if (isEgg && item.unit === 'pcs') {
      const wholeEggs = Math.round(rawScaled);
      const exactGrams = Math.round(rawScaled * eggCategoryWeightGrams);
      return {
        id: item.id,
        name: item.name,
        originalAmount: item.amount,
        unit: 'шт',
        scaledAmount: wholeEggs,
        eggRecommendation: `(${rawScaled.toFixed(2)} шт ➔ ${wholeEggs} шт целых или ${exactGrams} г меланжа)`,
      };
    }

    return {
      id: item.id,
      name: item.name,
      originalAmount: item.amount,
      unit: item.unit,
      scaledAmount: Math.round(rawScaled),
    };
  });
}
```

---

## 5. Kitchen Ergonomics and UI Behavior

* **Large Diameter Preset Chips (Horizontal Chips):**
  Diameter buttons with $\ge 48$ dp touch target height for confident tapping with flour-dusted fingers:
  `[ 14 ] [ 16 ] [ 18 ] [ 20 ] [ 22 ] [ 24 ] [ 26 ] [ 28 ] см`.
* **Visual Coefficient Badge:**
  Centered between mold graphics, a circular badge displays:
  `K = 1.89 (+89%)` with a baking tin icon.
* **Egg Converter Toggle:**
  `[● Целые яйца (шт)]  [○ Взвесить в граммах (г)]` (touch target $\ge 48$ dp).
* **Transfer to Recipe Button:**
  Prominent bottom button `«Применить к рецепту»` with guaranteed 56 dp touch target applies newly scaled gram weights directly to [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md) without losing state.

---

## 6. Acceptance Criteria

1. **AC-1:** Scaling mold from 16 ➔ 22 cm yields a ratio of exactly $1.8906$ ($\approx 1.89$).
2. **AC-2:** Scaling mold from 20 ➔ 16 cm yields a ratio of exactly $0.6400$ ($0.64$).
3. **AC-3:** For 4 eggs at $K=1.89$ yielding $7.56$ pcs, the interface suggests «8 шт целых или 416 г меланжа».
4. **AC-4:** All calculations execute instantaneously in memory ($<1$ ms).
5. **AC-5 (Geometry Validation):** Invalid input dimensions (negative, zero, or $> 100$ cm) are intercepted by validation and present an explanatory error message.

---

## 7. Related Entities

* **Pan Scaler Screen:** [pan-scaler-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)
* **Dessert Calculator:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)
* **Geometry Research Analysis:** [market-signals-validation.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Market%20search/market-signals-validation.md)
