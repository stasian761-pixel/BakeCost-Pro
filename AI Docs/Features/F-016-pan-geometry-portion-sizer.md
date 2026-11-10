# [F-016] «Геометрия форм, калькулятор порций и минимального заказа» (Pan Geometry, Portion Sizing & Min Order Sizer)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Dessert Passport ([Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)), Costing Calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)), Order Details ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)), Pan Scaler ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md))  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Priority:** High (Core geometric and dimension attributes for cakes)

---

## Intent
Provides pastry chefs with a dedicated physical geometry setup interface (baking tin shape, diameter, cake height), base weight calibration via responsive $\pm 100$ g steppers or direct numeric keypad entry, automated guest portion estimation based on commercial catering norms ($180$–$220$ g/guest), and minimum order threshold enforcement for client quotes.

---

## Flow

**Trigger:** The pastry chef modifies baking tin shape, diameter, height, taps weight steppers, or updates the minimum order threshold in Section «3. Base Geometry & Sizing» on [Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md).

**Happy Path (Geometry Setup & Portion Estimation):**
1. **User:** opens the «Форма» selector and picks `Round (diameter 18 cm)`, setting height to `10 cm`.
2. **System:** maps the $18$ cm diameter to the Pan Scaler module [ [Экран 5.3 ]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md) and pre-selects the corresponding cake board and box dimensions [[F-013]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets.md).
3. **User:** taps stepper `[ + 100г ]` until the base weight reads `2.20 kg` (or taps the badge and types `2.2` on the virtual NumPad).
4. **System:** dynamically computes recommended guest headcount based on industry standard single servings ($180$–$220$ g):
   $$\text{Portions}_{\min} = \left\lfloor \frac{2\,200}{220} \right\rfloor = 10, \quad \text{Portions}_{\max} = \left\lfloor \frac{2\,200}{180} \right\rfloor = 12$$
5. **System:** updates the serving size pill: `8–10 guests` (or `10–12 guests`).
6. **User:** sets «Минимальный заказ»: `1.5 kg`.
7. **User:** taps `[ Сохранить ]`.
8. **System:** stores physical dimensions in SQLite. When accepting custom client orders ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)), the app warns if requested cake weight falls below the $1.5$ kg minimum threshold.

**Error Paths:**
- Entering an unrealistic weight ($< 100$ g for cakes or $> 50$ kg) → input snaps to safe boundary limits with an advisory note: *«Вес торта должен быть в диапазоне от 0.3 до 30 кг»*.
- Attempting to set minimum order weight higher than standard cake weight → gentle validation hint: *«Минимальный заказ больше стандартного веса изделия»*.
- Sub-zero or non-numeric pan diameter input → reverts to default diameter of $18$ cm.

**Post-conditions:**
- Geometry parameters are stored in `formType`, `panDiameterCm`, `cakeHeightCm`, `standardWeightGrams`, `portionMin`, `portionMax`, `minOrderWeightGrams`.
- Client quotes ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)) feature an intuitive customer summary: *«Weight ~2.2 kg (serves 8–10 guests), 18 cm diameter»*.

---

## Preconditions
- [Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md) is open in create or edit mode.

---

## Acceptance Criteria
- [ ] Pan shape selector supports: `Round`, `Square`, `Rectangle`, `Heart`, `Custom`.
- [ ] Standard circular presets include: `14 cm`, `16 cm`, `18 cm`, `20 cm`, `22 cm`, `24 cm`, `26 cm`, `Custom diameter...`.
- [ ] Steppers `[ - 100g ]` and `[ + 100г ]` provide generous $48 \times 48$ dp touch targets and `lightImpact()` haptic feedback.
- [ ] Tapping the weight value opens an on-screen NumPad with two-decimal precision validation (kg).
- [ ] Guest serving capacity is computed dynamically via the $180$–$220$ g/person norm and re-evaluates in real time.
- [ ] Default «Min Order» defaults to $1.0$ kg for cakes and $6$ pcs for cupcakes/pastries based on category selection.
- [ ] Dimension data serves as the baseline geometry for recipe batch multiplication in the Pan Scaler utility ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)).

---

## UI / UX Behavior
Screen: [Screen 2.3 Dessert Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)
- Card header labeled `📐 Base Geometry & Serving Size`.
- Two-column parameter row: `Pan: [ ⚪ Round d=18 cm ▾ ]` and `Height: [ 10 cm ▾ ]`.
- Centered weight adjustment group: `[ - 100g ]`  `[ 2.20 kg ✏️ ]`  `[ + 100г ]`.
- Serving headcount displayed via subtle info badge: `👥 Serves 8–10 guests (~200 g/portion)`.

---

## Data Contract

```typescript
export type CakeFormType = 'round' | 'square' | 'rectangle' | 'heart' | 'custom';

export interface PanGeometryConfig {
  formType: CakeFormType;
  panDiameterCm: number;          // e.g. 18
  cakeHeightCm: number;           // e.g. 10
  standardWeightGrams: number;    // e.g. 2200
  portionMin: number;             // e.g. 8
  portionMax: number;             // e.g. 10
  minOrderWeightGrams: number;    // e.g. 1500
}

export function calculatePortions(weightGrams: number): { portionMin: number; portionMax: number } {
  const portionMin = Math.max(1, Math.floor(weightGrams / 220));
  const portionMax = Math.max(1, Math.ceil(weightGrams / 180));
  return { portionMin, portionMax };
}
```

---

## Out of Scope
- Volumetric 3D calculations for carved custom novelty cakes (MVP geometry uses footprint area $\times$ height).
- Multi-tier wedding cake structural dowel calculations (deferred to post-MVP roadmap).

---

## Technical Notes
- Portion formulas follow standard catering ratios: children’s events ($150$–$180$ g), adult banquet receptions ($200$–$220$ g).
- Base weight automatically synchronizes with sum of recipe layers from the calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)) while preserving manual rounding flexibility.

---

## Related
- [Screen 2.3 Dessert Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)
- [Screen 2.2 Costing Calculator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)
- [Screen 5.3 Pan Scaler Utility](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)
- [Screen 4.2 Order Details](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- [F-007 Dual Pricing Breakdown & Weight Buffer](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md)
