# [F-005] Composite Dessert Costing Engine

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Dessert Calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)), Dessert Catalog ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md)), Order Details ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md))  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Priority:** Critical (Core food costing calculation engine of the application)

---

## Intent
Provides pastry chefs with a specialized kitchen-grade tool for step-by-step assembly of desserts combining sub-recipes (with thermal bake shrinkage), custom decor, packaging bundles, manual labor hours, and fixed equipment amortization into a single food-costing equation with instant reactive prime cost calculations (per item and per 1 kg) via triple-input controls (25g steppers, NumPad manual typing, and Hands-Free voice recognition).

---

## Flow

**Trigger:** Pastry chef taps "Calculate New Dessert" on Dashboard [1.1], taps any existing dessert card in Catalog [2.1] to edit, or selects "Choose Dessert" in Order Edit [4.2].

**Happy Path (Step-by-step recipe assembly):**
1. **User:** enters dessert name (*«Snickers Caramel Cake»*), selects baking pan geometry ($d=18$ cm, height $10$ cm).
2. **System:** loads economic profile defaults ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md), [F-012](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets-en.md)): $400$ ₽/hr labor wage, fixed utility/oven amortization overhead $150.00$ ₽.
3. **User:** taps `[ + Sub-Recipe ]` under "1. Composite Sub-Recipes".
4. **System:** presents the sub-recipe picker ([Screen 2.4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-24-sub-recipes-catalog)). Baker picks:
   - *Chocolate Chiffon Sponge*: $49.23$ ₽/100g (10% bake loss accounted for);
   - *Cream Cheese Frosting 33%*: $78.00$ ₽/100g;
   - *Homemade Salted Caramel*: $42.00$ ₽/100g.
5. **User:** fine-tunes quantities using one of three input methods:
   - Rapid tactile steppers `[ - 25g ]` / `[ + 25g ]`;
   - Direct tap on weight chip `[ 550 g ✏️ ]` entering exact scale weight (`537 g`);
   - Voice command: *«Sponge 537 grams»*.
6. **System:** computes base component net weight ($1\,550$ g) and sub-recipe cost ($960.77$ ₽).
7. **User:** taps `[ + Decor ]` under "2. Custom Decor & Add-ons" and selects:
   - *Fresh Blueberries (125 g)* — $180.00$ ₽;
   - *Callebaut Chocolate Drips* — $120.00$ ₽;
   - *Acrylic "Happy Birthday" Topper* — $150.00$ ₽ (Decor subtotal: $450.00$ ₽).
8. **System:** matches pan diameter ($d=18$ cm) and auto-attaches packaging preset [[F-013]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets-en.md) *«Standard Premium (Cake 2–3 kg)»* (reinforced 3.2 mm board + window box + satin ribbon + kraft bag = $280.00$ ₽).
9. **User:** under "4. Labor & Overhead", sets prep time to $3.5$ hr (labor cost: $1\,400.00$ ₽) and confirms fixed overhead ($150.00$ ₽).
10. **System:** in $<5$ ms reactively calculates the full restaurant food cost:
    $$C_{\text{prime}} = C_{\text{subrecipes}} + C_{\text{decor}} + C_{\text{packaging}} + C_{\text{labor}} + C_{\text{overhead}}$$
    $$C_{\text{prime}} = 960.77 + 450.00 + 280.00 + 1\,400.00 + 150.00 = 3\,240.77 \text{ ₽}$$
    And unit cost per 1 kg: $1\,473.08$ ₽/kg based on planned $2.20$ kg weight.
11. **User:** taps `[ Save ]`.
12. **System:** commits recipe atomically to SQLite and updates the catalog showcase [[F-003]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor-en.md).

**Error Paths:**
- Attempting to save with empty recipe composition → border highlights in amber, toast message: *«Add at least one sub-recipe or decor item to save dessert»*.
- Negative values for weight or labor time → immediate clamp to `0` with validation highlight.
- Exceeding Free-tier allowance (>5 saved desserts) → blocks saving and launches Paywall ([Screen 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen-en.md)).
- Anomalous total weight ($>20$ kg) → confirmation modal: *«Calculated weight is 24.5 kg. Please verify entered ingredient quantities»*.

**Post-conditions:**
- Dessert persisted across `desserts`, `dessert_components`, `dessert_decors`.
- Catalog showcase ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md)) updates in real-time.

---

## Preconditions
- Local SQLite database initialized.
- Base ingredients present in Pantry ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-31-raw-ingredients-and-pantry-catalog)) or Sub-recipe Library [[F-004]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry-en.md).

---

## Acceptance Criteria
- [ ] **AC-1:** Strict execution of the full restaurant costing equation: sub-recipes (with bake shrinkage) + custom decor + packaging bundle + labor (hours $\times$ wage) + fixed equipment amortization.
- [ ] **AC-2:** Triple-input quantity management: physical 25g steppers `[ - 25g ]` / `[ + 25g ]` (touch target $\ge 48 \times 48$ dp), direct tap on weight chip for scale-reading NumPad entry, and Hands-Free voice recognition [[F-010]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md).
- [ ] **AC-3:** Automated packaging bundle matching [[F-013]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets-en.md) based on pan diameter with 1-tap manual replacement or exclusion.
- [ ] **AC-4:** Fixed utility overhead and oven amortization default to $150.00$ ₽ per cake with override via direct input or voice (*«Utilities 200 rubles»*).
- [ ] **AC-5:** Reactive UI recalculation in Zustand store in $<5$ ms without frame drops.
- [ ] **AC-6:** Dual display of prime costs: total recipe cost and normalized per-kilogram metric.
- [ ] **AC-7:** Seamless Pan Scaler integration ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md)): scaling pan diameter automatically scales component weights by coefficient $K = D_2^2 / D_1^2$.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/dessert-calculator-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)
- Modal presentation `app/(modals)/dessert-calculator.tsx` with smooth vertical slide animation.
- Stepper buttons `[ - 25g ]` and `[ + 25g ]` feature high-contrast typography and subtle haptics at benchmark thresholds (100g, 500g, 1 000g).
- Direct NumPad modal displays oversized digits with dedicated "Done" action.

---

## Data Contract

```typescript
export interface SubRecipeComponent {
  subRecipeId: string;
  name: string;
  weightGrams: number;
  costPer100gNetRub: number;
  bakeLossPercent: number;
  lineCostRub: number;
}

export interface CustomDecorItem {
  id: string;
  title: string;
  costRub: number;
}

export interface DessertCostingCalculationRequest {
  dessertId?: string;
  name: string;
  panDiameterCm: number;
  subRecipes: SubRecipeComponent[];
  decors: CustomDecorItem[];
  packagingBundleId?: string;
  packagingCostRub: number;
  laborHours: number;
  hourlyRateRub: number;
  fixedOverheadRub: number;
}

export interface DessertCostingCalculationResult {
  totalWeightGrams: number;
  subRecipesCostRub: number;
  decorsCostRub: number;
  packagingCostRub: number;
  laborCostRub: number;
  overheadCostRub: number;
  totalPrimeCostRub: number;
  costPer1kgRub: number;
}
```

---

## Out of Scope
- Retail markup calculation, margin slider, and tax regime simulation (handled in [[F-006]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-006-margin-tax-profit-simulator-en.md)).
- Per-kg vs decor dual pricing breakdown and weight tolerance disclaimers (handled in [[F-007]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md)).
- Client quote generation in PNG format (handled in [[Screen 5.2]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)).

---

## Technical Notes
- Realized client-side via Zustand store (`useDessertCalculatorStore`) with latency $<5$ ms.
- SQLite foreign key constraints enforce `ON DELETE RESTRICT` preventing orphan recipe components.

---

## Related
- `[F-003]` [F-003-dessert-catalog-margin-monitor-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor-en.md) — Dessert Catalog & Margin Monitor
- `[F-004]` [F-004-sub-recipe-matrix-registry-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry-en.md) — Sub-Recipe Matrix & Bake Loss
- `[F-006]` [F-006-margin-tax-profit-simulator-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-006-margin-tax-profit-simulator-en.md) — Interactive Margin Slider, Tax & Profit Simulator
- `[F-007]` [F-007-dual-pricing-breakdown-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md) — Dual Pricing & Weight Tolerance
- `[F-010]` [F-010-voice-kitchen-assistant-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md) — Hands-Free Voice Assistant
- `[F-012]` [F-012-production-cost-presets-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets-en.md) — Economic Presets for Labor & Overheads
- `[F-013]` [F-013-packaging-bundle-presets-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets-en.md) — Packaging Bundle Presets Manager
- [AI Docs/Screens/dessert-calculator-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) — Screen 2.2 Specification
