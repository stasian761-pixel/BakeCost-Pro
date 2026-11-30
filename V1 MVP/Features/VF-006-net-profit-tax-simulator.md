# VF-006: Net Profit Simulator ("Take-Home Pay") & NPD Self-Employed Tax Guard

> **Status:** Approved for V1 MVP  
> **Date:** September 2026  
> **Section:** Features / Economics  
> **Screen Implementation:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> **Traceability from AI Docs:** F-006 (Net Margin Simulator), F-012 (Self-Employed NPD Tax Guard), [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Concept and Value Justification (VKP and IFR)

* **Market Problem:** Most pastry chefs conflate *revenue* with *profit*. Quoting a client 3,500 ₽ for a 2 kg cake, the baker mentally registers that they "made 3,500 ₽". In reality:
  - 1,450 ₽ went towards ingredients and packaging;
  - 140 ₽ was paid in self-employed tax (4% NPD for individual consumer payments);
  - 110 ₽ covered electricity, water, and baking equipment wear.  
  The baker's true take-home pay is only 1,800 ₽ for 6–7 hours of demanding physical labor on their feet (an effective rate $\approx 250\text{ ₽/hour}$, lower than a supermarket cashier). When discounting down to 2,400 ₽ under client pressure, the baker is effectively working for free.
* **Ideal Final Result (IFR):** The calculator clearly distinguishes top-line revenue from net personal income. As the baker moves the margin slider, prominent green numerals display: **«💰 В карман (чистая прибыль): 1 850 ₽»** with the 4% tax and raw materials already deducted.

---

## 2. User Story

> **As a** self-employed pastry chef,  
> **I want** to see exactly how much clean take-home money I keep in my pocket after paying the «Мой налог» tax (4%) directly during pricing calculation,  
> **So that** I never agree to client discounts that force me to break even or operate at an outright loss.

---

## 3. Mathematical Model of the Financial Engine

### 3.1. Structure of Retail Cake Price ($P_{\text{retail}}$)

$$P_{\text{retail}} = \frac{C_{\text{prime}} + L_{\text{work}}}{1 - \frac{M}{100} - \frac{T_{\text{tax}}}{100}}$$

Where:
* $C_{\text{prime}}$ — raw material cost factoring in baking shrinkage ([VF-004](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md)), packaging bundle ([VF-005](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md)), custom decor, and overheads;
* $L_{\text{work}}$ — labor valuation: $\text{Time (hours)} \times \text{Hourly Rate (₽/hour)}$ (dynamically bound to `laborHourlyRateRub` in settings, default 450 ₽/h);
* $M$ — baker's target net margin (default $50\%$ from settings);
* $T_{\text{tax}}$ — dynamic tax rate bound to `defaultTaxRatePercent` in settings (supporting 22% VAT / OSNO, 15% USN, 6% B2B, 4% NPD, or 0% tax-free mode, with repository clamping allowing up to 80%).

### 3.2. Calculation of Net Take-Home Earnings ($W_{\text{net}}$)

$$W_{\text{net}} = P_{\text{retail}} - C_{\text{prime}} - \left(P_{\text{retail}} \times \frac{T_{\text{tax}}}{100}\right)$$

In the cost breakdown card, direct expenses above the divider strictly equal `Себестоимость`, while the tax line is explicitly shown below `Цена продажи` as **«В том числе налог НПД (XX%): ... ₽»**, preventing confusion between base cost and revenue tax.

---

## 4. Architectural Specification (TypeScript)

```typescript
// src/core/services/profit-simulator.ts

export interface ProfitSimulationInput {
  costPrimeRub: number;       // Raw materials + decor + packaging
  laborHours: number;         // Baker's manual labor (hours)
  hourlyRateRub: number;      // Base hourly rate (default 600 ₽/h)
  targetMarginPct: number;    // Target profit margin (30% .. 70%)
  isNpdTaxEnabled: boolean;   // Whether 4% NPD tax is enabled
  isB2BClient: boolean;       // Corporate client (6%) vs individual (4%)
}

export interface ProfitSimulationOutput {
  recommendedRetailPriceRub: number;
  netPocketProfitRub: number; // Clean take-home amount ("in pocket")
  taxAmountRub: number;       // Amount owed in «Мой налог» app
  marginEffectivePct: number; // Effective profit percentage
}

export function simulateNetProfit(input: ProfitSimulationInput): ProfitSimulationOutput {
  const taxRate = input.isNpdTaxEnabled ? (input.isB2BClient ? 0.06 : 0.04) : 0.0;
  const laborCost = input.laborHours * input.hourlyRateRub;
  const totalBaseCost = input.costPrimeRub + laborCost;

  // Recommended retail price with tax erosion defense
  const targetMarginRatio = input.targetMarginPct / 100;
  const divisor = Math.max(0.1, 1 - targetMarginRatio - taxRate);
  const retailPrice = Math.round(totalBaseCost / divisor / 50) * 50; // Round to 50 ₽ step

  const taxAmount = Math.round(retailPrice * taxRate);
  const netPocket = retailPrice - input.costPrimeRub - taxAmount;
  const effectiveMargin = Math.round((netPocket / retailPrice) * 100);

  return {
    recommendedRetailPriceRub: retailPrice,
    netPocketProfitRub: netPocket,
    taxAmountRub: taxAmount,
    marginEffectivePct: effectiveMargin,
  };
}
```

---

## 5. Kitchen Ergonomics and UI Behavior

* **Large Tactile Slider (`@react-native-community/slider`):**
  - Range: 30% to 70% in steps of 5%.
  - Haptic feedback tick emitted when crossing 40%, 50%, and 60% thresholds.
* **Dual Financial Indicator Badge («Единый чек»):**
  - Top line: `ЦЕНА КЛИЕНТУ: 3 850 ₽` (24 pt, Bold font);
  - Bottom line (green accent): `💰 В КАРМАН: 1 850 ₽ (48%)` (20 pt, Bold, vibrant green `#16A34A`);
  - Grey caption subtitle: `в т.ч. налог НПД 4%: 154 ₽ | Себестоимость: 1 846 ₽`.
* **NPD Tax Toggle:** Large switcher with 4% / Off states.

---

## 6. Acceptance Criteria

1. **AC-1:** Adjusting the margin slider recalculates client price and net take-home profit smoothly without lag ($<16$ ms, 60 FPS).
2. **AC-2:** Toggling off «Налог НПД» removes the tax line and sets tax liability to $0$ ₽.
3. **AC-3:** Client retail price automatically rounds to practical confectionery increments (50 ₽ or 100 ₽).

---

## 7. Related Entities

* **Display Screen:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)
* **Baker Persona:** [customer-profile.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Customer%20profile/customer-profile.md)
* **Quote Export:** [VF-009-offline-max-png-quote-generator.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)
* **Technical Stack:** [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)
