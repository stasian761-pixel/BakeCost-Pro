# [F-006] Interactive Margin Slider, Tax & Net Profit Simulator

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Dessert Calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)), Order Details ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)), Client Quote ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md))  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Priority:** Critical (Commercial pricing engine and cash-flow deficit protector)

---

## Intent
Provides pastry chefs with an interactive simulation of retail selling prices and true take-home earnings ("Pocket Profit") in real time using a smooth tactile haptic margin slider (20%–70%), tax regime presets (4% self-employed NPD, 6% B2B), and a persistent Sticky Footer bar, preventing undercharging or hidden business losses.

---

## Flow

**Trigger:** Pastry chef moves the margin slider, toggles tax regime, or taps a markup preset on [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md).

**Happy Path (Modeling retail pricing and pocket profit):**
1. **System:** retrieves prime cost ($C_{\text{prime}} = 1\,840.00$ ₽) and embedded labor ($C_{\text{labor}} = 1\,400.00$ ₽) from the costing engine [[F-005]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine-en.md).
2. **User:** drags the margin slider from $30\%$ to $48\%$.
3. **System:** triggers a soft haptic tick `Haptics.selectionAsync()` on every 1% increment, mimicking an analog dial.
4. **System:** recalculates retail price in real-time ($<5$ ms) via:
   $$P_{\text{sale}} = \frac{C_{\text{prime}}}{1 - \frac{M}{100}} \times (1 + T_{\text{tax}})$$
   At $C = 1\,840$ ₽, $M = 48\%$ and $4\%$ self-employed tax:
   $$P_{\text{sale}} = \frac{1\,840}{0.52} \times 1.04 = 3\,538.46 \times 1.04 \approx 3\,850 \text{ ₽ (rounded)}$$
5. **System:** calculates net take-home pocket profit:
   $$\text{Profit} = P_{\text{sale}} - C_{\text{ingredients, decor, packaging}} - C_{\text{overhead}} - \text{Tax}$$
   Resulting in **$1\,856$ ₽ net in pocket**.
6. **User:** taps `[6% Legal Entity]` chip for a corporate B2B order.
7. **System:** updates tax amount instantly and adjusts suggested retail price to $3\,950$ ₽, safeguarding the $48\%$ margin.
8. **User:** evaluates the Sticky Footer:
   - Prime Cost: `1 840 ₽ (836 ₽/kg)`;
   - Recommended Price: `3 850 ₽ (1 750 ₽/kg)`;
   - Baker's Pocket: `1 856 ₽ Net [ Margin 48% 🟢 ]`.
9. **User:** taps the prominent footer action `[ ➕ Create Order with This Cake ]`.
10. **System:** passes populated pricing and margins directly to Order Edit ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)).

**Error Paths:**
- Margin slider moved below $25\%$ → footer badge turns amber/red 🔴 with warning: *«Margin below 25%: High risk of operating at a loss amidst ingredient inflation»*.
- Dessert prime cost is uncalculated ($0$ ₽) → slider temporarily disabled with tooltip: *«Add dessert sub-recipes to calculate selling price»*.
- Extreme margin ($>80\%$) → gentle advisory toast: *«Margins >80% may impair consumer order conversions»*.

**Post-conditions:**
- Dessert persists with `target_margin_percent`, `sale_price_rub`, `tax_type`, `net_profit_rub`.
- Dessert Catalog showcase ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md)) card receives corresponding color-coded margin indicator.

---

## Preconditions
- Non-zero dessert prime cost computed in [[F-005]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine-en.md).
- Base tax regime configured under Bakery Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md), [F-012](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets-en.md)).

---

## Acceptance Criteria
- [ ] **AC-1:** Continuous slider range between **20%** and **70%** (1% increment) with `Haptics.selectionAsync()` sensory feedback per step.
- [ ] **AC-2:** Quick preset buttons beneath the slider: `[ 30% Min ]`, `[ 48% Optimum ]`, `[ 60% Premium ]` setting target values in 1 tap.
- [ ] **AC-3:** 3-state tax regime selector: `[ 4% Self-Employed B2C ]`, `[ 6% B2B Corporate ]`, and `[ Off ]`.
- [ ] **AC-4:** Sticky Footer Bar persistently anchored above device gesture margins without viewport occlusion during keyboard entry:
  - Total prime cost and per-kg cost;
  - Recommended retail price and per-kg price;
  - Baker take-home pocket earnings;
  - Color-coded margin traffic light: 🟢 $\ge 40\%$, 🟡 $30\dots39\%$, 🔴 $< 30\%$.
- [ ] **AC-5:** Allows direct typing of exact margin percentages or voice entry (*«Margin 45 percent»*).
- [ ] **AC-6:** Tapping `[ ➕ Create Order with This Cake ]` passes recipe parameters to Order Edit ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)) without duplicate inputs.
- [ ] **AC-7:** Quick action toolbar:
  - `[ 🎙 Hands-Free ]` ➔ launches kitchen speech terminal [[F-010]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md);
  - `[ 📐 Pan Scaler ]` ➔ opens geometry scaler ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md));
  - `[ 📋 Quote Max ]` ➔ opens client quote card preview ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)).

---

## UI / UX Behavior
Screen: [AI Docs/Screens/dessert-calculator-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)
- Dynamic slider track tinting: emerald green at $\ge 40\%$, amber at $30\dots39\%$, coral red at $< 30\%$.
- Sticky footer utilizes subtle translucent blur backdrop (`BlurView` intensity 80) with hair-line separator.

---

## Data Contract

```typescript
export type TaxRegime = 'b2c_4' | 'b2b_6' | 'none';

export interface PricingSimulationRequest {
  primeCostRub: number;
  laborCostRub: number;
  targetWeightKg: number;
  targetMarginPercent: number;
  taxRegime: TaxRegime;
  roundingStep?: 50 | 100;
}

export interface PricingSimulationResult {
  salePriceRub: number;
  salePricePerKgRub: number;
  taxAmountRub: number;
  netProfitRub: number; // Baker pocket profit
  effectiveMarginPercent: number;
  trafficLightStatus: 'green' | 'amber' | 'red';
}
```

---

## Out of Scope
- SBP transfer details and deposit QR generation (handled in [[F-011]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow-en.md)).
- Automated catalog bulk repricing upon inflation surges (documented in Patch Proposal).

---

## Technical Notes
- Mathematical model clamps denominator to avoid division by zero when margin reaches $100\%$ (hard clamp at $75\%$).
- Haptic engine leverages `expo-haptics` with graceful degradation on older Android devices.
- Interactive margin slider is implemented via [`@react-native-community/slider`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md) with custom track coloring.

---

## Related
- `[F-003]` [F-003-dessert-catalog-margin-monitor-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor-en.md) — Dessert Catalog & Margin Monitor
- `[F-005]` [F-005-composite-dessert-costing-engine-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine-en.md) — Composite Dessert Costing Engine
- `[F-007]` [F-007-dual-pricing-breakdown-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md) — Dual Pricing & Weight Tolerance
- `[F-010]` [F-010-voice-kitchen-assistant-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md) — Hands-Free Voice Assistant
- `[F-012]` [F-012-production-cost-presets-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets-en.md) — Economic Presets for Labor & Overheads
- [AI Docs/Screens/dessert-calculator-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) — Screen 2.2 Specification
- [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md) — Technology Stack Specification
