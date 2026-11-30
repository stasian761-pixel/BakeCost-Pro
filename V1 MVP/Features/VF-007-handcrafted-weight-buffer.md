# VF-007: Handcrafted Artisanal Weight Tolerance Buffer ($\pm 150$ g)

> **Status:** Approved for V1 MVP  
> **Date:** September 2026  
> **Section:** Features / Culinary Guard  
> **Screen Implementation:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md), [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  
> **Traceability from AI Docs:** F-007 (Handcrafted Weight Tolerance Guard), [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Concept and Value Justification (VKP and IFR)

* **Market Problem:** Artisanal handmade cake production makes it physically impossible to hit an exact weight down to the single gram. When fulfilling a stated 2.0 kg order, the baker faces two perils:
  1. **Overweight:** The cake ends up weighing 2.250 kg (+250 g). Demanding an extra charge from the customer is psychologically awkward and legally risky (the customer responds: *"I ordered exactly 2 kg, I won't pay for your extra weight"*). Consequently, the pastry chef gives away 400–600 ₽ worth of premium berries and cream cheese for free;
  2. **Underweight:** The cake weighs 1.920 kg (-80 g). The customer places it on home kitchen scales, causes friction in messenger chats, and demands a refund or discount.
* **Ideal Final Result (IFR):** The app automatically applies a technological handcrafted weight buffer ($\pm 150$ g). The cost calculation factors in a safety margin for raw materials, while the client quote graphic explicitly states with legal clarity: *«Вес изделия: 2.0 кг (допустимое ручное отклонение $\pm 150$ г без изменения стоимости)»*. The baker is protected from disputes and uncompensated expenses.

---

## 2. User Story

> **As an** artisanal pastry chef,  
> **I want** the client quote to automatically stipulate an allowable weight tolerance of $\pm 150$ g,  
> **So that** when delivering a cake weighing 2.1 kg or 1.95 kg the client does not demand price recalculation or start a dispute.

---

## 3. Algorithmic and Legal Logic

### 3.1. Safety Cost Cushion in Calculator
When computing ingredient requirements for a custom order, the system applies a weight safety coefficient ($K_{\text{safety}} = +5\%$):

$$M_{\text{calc\_cost}} = M_{\text{target}} \times 1.05$$

* **Example:** For a 2.000 kg cake, raw material costs are calculated for 2.100 kg. This guarantees that even if the baker is generous with decor or frosting and the final product is 2.120 kg, the baker does not incur a financial loss.

### 3.2. Wording for Client Graphic Quote Max (VF-009)
The quote preview displays a standardized disclaimer:
```
⚖️ Вес изделия: 2.0 кг (допустимая ручная погрешность ±150 г)
* Изделие ручной работы. Плотность декора и ягодного оформления 
может незначительно варьироваться. Итоговая стоимость фиксирована.
```

---

## 4. Architectural Specification (TypeScript)

```typescript
// src/core/services/weight-buffer.ts

export interface WeightBufferConfig {
  targetWeightKg: number;
  toleranceGrams: number;       // Default 150 g
  safetyMarginPct: number;      // 5% cost safety margin
}

export interface WeightBufferResult {
  minWeightDisplay: string;     // e.g. "1.85 кг"
  maxWeightDisplay: string;     // e.g. "2.15 кг"
  formattedClientNotice: string;// Quote display string
  costCalculationWeightKg: number;
}

export function computeWeightBuffer(config: WeightBufferConfig): WeightBufferResult {
  const toleranceKg = config.toleranceGrams / 1000;
  const minWeight = Math.max(0.1, config.targetWeightKg - toleranceKg);
  const maxWeight = config.targetWeightKg + toleranceKg;
  const costWeight = Number((config.targetWeightKg * (1 + config.safetyMarginPct / 100)).toFixed(3));

  return {
    minWeightDisplay: `${minWeight.toFixed(1)} кг`,
    maxWeightDisplay: `${maxWeight.toFixed(1)} кг`,
    formattedClientNotice: `Вес: ${config.targetWeightKg.toFixed(1)} кг (допустимо ±${config.toleranceGrams} г без изменения цены)`,
    costCalculationWeightKg: costWeight,
  };
}
```

---

## 5. Kitchen Ergonomics and UI Behavior

* **Calculator Indicator & Presets (Screen 3):**
  Beside the weight tolerance card, a badge displays the active buffer (default `±150 г` for cakes, `±50 г` for bento, `±10 г` for pastries/cupcakes).
  Target weights (e.g. `0.45 кг` or `0.5 кг`) are formatted with dynamic precision without rounding distortion, showing real handcrafted ranges (e.g. `0.35–0.55 кг`) alongside the $+5\%$ raw material safety cushion (`0.473 кг`).
  The baker can select any preset from the unified kitchen range:
  * `±10 г` (`PASTRY_WEIGHT_TOLERANCE_GRAMS`) — pastries, eclairs, cupcakes (`cupcakes`);
  * `±50 г` (`BENTO_WEIGHT_TOLERANCE_GRAMS`) — bento cakes (`bento`);
  * `±100 г` — compact cakes and mini-cakes;
  * `±150 г` (`DEFAULT_WEIGHT_TOLERANCE_GRAMS`) — standard cakes;
  * `±200 г` (`TIERED_CAKE_WEIGHT_TOLERANCE_GRAMS`) — heavy and multi-tiered cakes.
* **End-to-End Propagation (Orders & Quote Card, Screen 4 & 5.2):**
  The chosen `weightBufferG` is persisted on the dessert record (`desserts.weight_buffer_g`), selectable in the order creation modal (`orders.tsx`), applied during handover scale verification (`calculateHandoverBalance`), and forwarded into `quote/[orderId].tsx` & `QuoteCardView` (`⚖️ Вес: ... кг (±{weightBufferG} г без доплаты)`).

---

## 6. Acceptance Criteria

1. **AC-1:** Newly created desserts automatically default their tolerance buffer by category (`10 g` for cupcakes/pastries, `50 g` for bento, `150 g` for cakes) and allow selecting `10 / 50 / 100 / 150 / 200 g`.
2. **AC-2:** When exporting quotes to PNG ([VF-009](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)) or creating orders ([VF-011](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md)), the weight row and handover calculation use the exact selected `weightBufferG` instead of hardcoded defaults.
3. **AC-3:** Cost price calculation incorporates a 5% safety margin, shielding the pastry chef against unrecovered overweight costs.

---

## 7. Related Entities

* **Calculator:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)
* **Quote Preview Card:** [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)
* **Quote Generator:** [VF-009-offline-max-png-quote-generator.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)
