# VF-005: Pre-configured Packaging Bundle Presets

> **Status:** Approved for V1 MVP  
> **Date:** September 2026  
> **Section:** Features / Packaging  
> **Screen Implementation:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> **Traceability from AI Docs:** F-013 (Packaging & Consumables Bundle), [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Concept and Value Justification (VKP and IFR)

* **Market Problem:** Packaging in confectionery is the primary hidden "black hole". A home baker mentally figures: *"A box costs around 80–90 rubles"*, but in practice delivering a completed cake requires a full set of packaging components:
  1. Tall cake box d24 with clear window — 135 ₽;
  2. Reinforced laminated 3.2 mm board (that does not bend under 2.5 kg weight) — 65 ₽;
  3. Satin ribbon 2.5 cm (2 meters for a bow) — 16 ₽;
  4. Durable carrier bag with loop handles for secure transport — 55 ₽;
  5. Branded sticker / care instruction card — 9 ₽.  
  **Total actual outlay amounts to 280 ₽ per cake.** Forgetting to account for this or relying on guesswork costs the pastry chef up to 5,600 ₽ in net monthly profit (across 20 cakes).
* **Ideal Final Result (IFR):** In the cake calculator, the pastry chef taps exactly one button `[📦 Комплект торта (280 ₽)]`, and all 5 packaging items are automatically factored into the cost price.

---

## 2. User Story

> **As a** pastry chef assembling a cake estimate,  
> **I want** to add a complete packaging and board bundle in 1 click,  
> **So that** not a single ruble spent on an expensive box, ribbon, or transport bag is deducted from my personal take-home pay.

---

## 3. Specification of Standard V1 Packaging Presets

```typescript
// src/core/services/packaging-bundles.ts

export interface PackagingItem {
  id: string;
  name: string;
  priceRub: number;
}

export interface PackagingBundle {
  id: string;
  title: string;
  totalCostRub: number;
  items: PackagingItem[];
}

export const PRESET_PACKAGING_BUNDLES: Record<string, PackagingBundle> = {
  standard_cake_d24: {
    id: 'standard_cake_d24',
    title: 'Комплект «Торт d24 см» (Премиум)',
    totalCostRub: 280,
    items: [
      { id: 'ing_box_d24', name: 'Коробка высокая d24 с прозрачным окном', priceRub: 135 },
      { id: 'ing_base_d24', name: 'Подложка усиленная d24 (толщина 3.2 мм)', priceRub: 65 },
      { id: 'ing_ribbon_2m', name: 'Атласная лента 2.5 см (отрез 2 метра)', priceRub: 16 },
      { id: 'ing_bag_heavy', name: 'Пакет прозрачный с усиленной ручкой', priceRub: 55 },
      { id: 'ing_sticker_card', name: 'Наклейка «Ручная работа» + мини-открытка', priceRub: 9 },
    ],
  },
  bento_cake: {
    id: 'bento_cake',
    title: 'Комплект «Бенто-бокс»',
    totalCostRub: 110,
    items: [
      { id: 'ing_bento_box', name: 'Ланч-бокс из сахарного тростника d12', priceRub: 45 },
      { id: 'ing_wood_spoon', name: 'Ложечка деревянная крафт', priceRub: 15 },
      { id: 'ing_candle_gold', name: 'Свечка золотая тонкая 1 шт', priceRub: 15 },
      { id: 'ing_kraft_bag', name: 'Пакет крафт с плоским дном', priceRub: 35 },
    ],
  },
  cupcakes_6x: {
    id: 'cupcakes_6x',
    title: 'Комплект «6 капкейков»',
    totalCostRub: 145,
    items: [
      { id: 'ing_box_6x', name: 'Коробка с ложементом на 6 ячеек и окном', priceRub: 85 },
      { id: 'ing_capsules_6x', name: 'Капсулы усиленные с бортом (6 шт)', priceRub: 12 },
      { id: 'ing_ribbon_15m', name: 'Лента атласная (1.5 м)', priceRub: 13 },
      { id: 'ing_bag_craft', name: 'Пакет с плоским дном', priceRub: 35 },
    ],
  },
};
```

---

## 4. Kitchen Ergonomics and UI Behavior

* **Fast Selector via Segmented Bar:**
  On [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md), the packaging block provides 3 large buttons:
  - `[ Торт 280 ₽ ]` (Active by default)
  - `[ Бенто 110 ₽ ]`
  - `[ Капкейки x6 145 ₽ ]`
* **Customization in 1 Tap:** Tapping the pencil icon next to the bundle unfolds an accordion with all 5 items. The baker can uncheck the carrier bag (-55 ₽) if the customer picks up the cake directly in hand, updating the bundle total to 225 ₽ instantly.
* **Warehouse Integration:** Packaging item prices are pulled directly from the `ingredients` table with category `packaging`.

---

## 5. Acceptance Criteria

1. **AC-1:** When creating any cake, the standard bundle `standard_cake_d24` (280 ₽) is selected by default.
2. **AC-2:** Toggling between «Торт», «Бенто», and «Капкейки» bundles updates overall dessert cost price immediately.
3. **AC-3:** If the user edits the underlying price of a box or cake board, all presets automatically recalculate their total.

---

## 6. Related Entities

* **Implementation Screen:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)
* **Price Catalog:** [VF-002-seed-pantry-database.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md)
* **Economic Simulator:** [VF-006-net-profit-tax-simulator.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md)
