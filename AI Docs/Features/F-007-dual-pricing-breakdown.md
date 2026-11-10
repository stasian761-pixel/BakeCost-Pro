# [F-007] «Двойное ценообразование и буфер веса» (Dual Pricing & Weight Tolerance Breakdown)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Dessert Costing Calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)), Commercial Order Editor ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)), Customer Quote Preview ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md))  
> **Platforms:** Android / iOS  
> **Priority:** High (Shields bakers from overweight disputes and clarifies base price per 1 kg)

---

## Intent
Itemizes custom dessert pricing into a transparent base rate per 1 kg plus standalone piece decor additions, embedding an industry-standard weight variance buffer ($\pm 100$–$150$ g) directly into client quotes to prevent disputes over final scale weight.

---

## Flow

**Trigger:** Baker sets retail cake pricing in [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) or compiles a bespoke order in [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md).

**Happy Path:**
1. **User:** establishes a base rate per 1 kg (e.g. `2,000 ₽/kg`) and planned target weight (`2.0 kg`).
2. **System:** computes sponge/filling base cost ($4,000$ ₽).
3. **User:** adds custom decor item (e.g. *"Fresh blueberries + acrylic topper — 500 ₽"*).
4. **System:** constructs dual price presentation:
   - Base Rate: `2,000 ₽/kg`;
   - Decor Cost: `500 ₽`;
   - Packaging: `Included in base (200 ₽)`;
   - Estimated Total: `4,500 ₽`.
5. **System:** auto-generates order disclaimer:  
   *«⚖️ Permissible handcraft weight variance: ±100–150 g. Final balance adjusted according to scale weight upon completion»*.
6. **User:** weighs finished cake before handover (`2,150 g`) and records actual weight on [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md).
7. **System:** updates balance due factoring received deposit ($2,150 \text{ g} \times 2.0 \text{ ₽/g} + 500 \text{ ₽} - \text{Deposit}$) without reconstructing the booking.

**Error Paths:**
- Anomaly actual weight entered ($> 500$ g variance) → warning dialog: *«Отклонение веса более 500 г. Пересчитать стоимость или сохранить плановую?»*.
- Zero per-kg rate entered → field highlights error, saving disabled.

**Post-conditions:**
- Order record preserves distinct attributes: `base_price_per_kg`, `decor_price`, `weight_tolerance_grams`, `estimated_weight_g`, `actual_weight_g`.
- Graphical quote on [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md) displays itemized pricing.

---

## Preconditions
- Cake profile configured in catalog or order editor initialized.

---

## Acceptance Criteria
- [ ] **AC-1:** Renders simultaneous display of base rate per 1 kg and flat-fee custom decor additions.
- [ ] **AC-2:** Automatically embeds weight tolerance clause ($\pm 100$–$150$ g) into commercial quotes.
- [ ] **AC-3:** Enables actual weight entry upon bake completion, immediately refreshing remaining balance due.
- [ ] **AC-4:** Separates packaging cost with "Included in price" status or dedicated line item from preset [[F-011]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets.md).
- [ ] **AC-5:** Overweight within tolerance calculates exact per-gram surcharge without friction.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- Dual price banner with high-contrast callouts for "Per 1 kg" and "Total Quote".
- Dedicated "Decor & Toppings" section with itemized breakdown.
- "Actual Weight" input with 1-tap "Apply Adjustment" trigger.

---

## Data Contract

```typescript
export interface DualPricingBreakdown {
  pricePerKgRub: number;              // 2000.00
  estimatedWeightGrams: number;       // 2000
  baseCostRub: number;                // 4000.00
  decorCostRub: number;               // 500.00
  packagingCostRub: number;           // 200.00
  isPackagingIncludedInPrice: boolean;// true
  weightToleranceGrams: number;       // 150
  totalEstimatedPriceRub: number;     // 4500.00
  actualWeightGrams?: number;         // 2150
  finalRecalculatedPriceRub?: number; // 4800.00
}
```

---

## Out of Scope
- Bluetooth smart scale direct pairing (manual entry is used).
- Automated payment gateway chargeback arbitration.

---

## Technical Notes
- Per-gram price formula: $\text{PricePerGram} = \frac{\text{PricePerKg}}{1000}$.
- Visual rounding applies to nearest $10$ or $50$ currency units according to pastry market norms.

---

## Related
- [`[F-009] SBP Direct Payment & Deposit Flow`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow.md)
- [`[F-011] Packaging Bundle Presets Manager`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets.md)
- [Screen 2.2: Dessert Costing Calculator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)
- [Screen 4.2: Commercial Order Editor](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- [Screen 5.2: Max Quote Generator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
