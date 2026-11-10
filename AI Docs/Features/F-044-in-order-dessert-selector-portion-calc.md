# [F-044] «Выбор десерта из каталога, синхронизация начинки и расчет порций в заказе» (In-Order Dessert Selector, Recipe Sync & Guest Portion Sizer)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 4.2 (Order Details & Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 2.1 (Desserts Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md), [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 5.3 (Pan Scaler)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)

---

## Intent
Allows the baker to link an order to a catalog dessert recipe in one tap, automatically populating retail rates, raw ingredient prime costs, and filling descriptions while dynamically calculating guest portion counts from target weight and displaying real-time profit margins directly on the order card.

---

## Flow

**Trigger:** The baker taps `[ Каталог ➔ ]` in the «🎂 Select Dessert from Catalog» block or adjusts cake target weight via steppers `[ - 0.2 ]` / `[ + 0.2 ]`.

**Happy Path (Selecting a cake from catalog and sizing for 12 guests):**
1. **User:** taps `[ Каталог ➔ ]` on the order setup form [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md).
2. **System:** opens the dessert catalog in picker mode (`app/(tabs)/catalog.tsx?mode=picker`).
3. **User:** selects «Манго-Маракуйя» (base retail price $2,000$ ₽/kg, raw grocery prime cost $710$ ₽/kg).
4. **System:** returns the dessert object to the order form:
   - Name: `Cake «Mango-Passion Fruit»`;
   - Filling description: *«Chiffon sponge, mango confit, cream cheese mousse»*;
   - Base rate: `2,000.00 ₽ / kg`;
   - Default target weight: `2.0 kg`.
5. **System:** computes financial and culinary metrics:
   - Base weight price: $2.0 \times 2,000 = 4,000.00$ ₽;
   - Raw ingredient cost: $2.0 \times 710 = 1,420.00$ ₽;
   - Planned gross profit: $4,000 - 1,420 = 2,580.00$ ₽ (margin $64.5\%$);
   - Guest portion guidance: `serves 10–12 guests` (based on commercial bakery standard of $160$–$180$ g per serving);
   - Tolerance buffer: `1.85 – 2.15 kg (±150 g)`.
6. **User:** client requests a cake for 15 guests; baker taps stepper `[ + 0.2 кг ]` twice to reach $2.4$ kg.
7. **System:** updates portion guidance reactively in $<5$ ms to: *«на 13–15 гостей»*, recalculates base price to $4,800.00$ ₽, grocery cost to $1,704.00$ ₽, and refreshes the sticky footer total.

**Happy Path (Branching to calculator for custom custom creations):**
1. **User:** receives a custom flavor request not present in the catalog.
2. **User:** taps link `[ Рассчитать новый десерт в калькуляторе ➔ ]`.
3. **System:** routes to dessert builder [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) with return query `returnTo=order-edit`.
4. **User:** formulates recipe and taps «Применить в заказ».
5. **System:** returns newly costed recipe into the order card with precise sub-recipe linkages.

**Error Paths:**
- Catalog is empty → displays Empty State: *«В каталоге пока нет десертов. Создайте шаблон или воспользуйтесь калькулятором»* with direct trigger `[ Open Calculator ]`.
- Attempting to submit order without a dessert selected → dessert block flashes red: *«Выберите десерт из каталога»*.
- Extreme weight input ($<0.3$ kg or $>30$ kg) → steppers clamp minimum at $0.5$ kg; manual inputs $>15$ kg trigger an advisory prompt: *«Торт тяжелее 15 кг требует фальш-ярусов и усиленной центральной оси»*.
- Offline operation → functions 100% offline via local SQLite.

**Post-conditions:**
- Order record saves `dessertId`, `dessertName`, `basePricePerKgRub`, `targetWeightKg`, `servingsCount`.
- Prime cost snapshot is recorded to guarantee historical analytical integrity.

---

## Preconditions
- At least one dessert exists in catalog ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)) or recipe calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)) is accessible.

---

## Acceptance Criteria
- [ ] **AC-1 (Catalog Picker Protocol):** Tapping `[ Каталог ➔ ]` opens [Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md) in picker mode; selection injects dessert parameters into the order form in $<100$ ms.
- [ ] **AC-2 (Dynamic Guest Portions):** Guest count computes reactively using formula $N_{guests} = \left[\frac{W_{target}}{0.18}, \frac{W_{target}}{0.16}\right]$ rounded to integer servings.
- [ ] **AC-3 (Kitchen Steppers):** Steppers `[ - 0.2 kg ]` and `[ + 0.2 кг ]` (with long press for $\pm 0.5$ kg) maintain touch targets $\ge 48 \times 48$ dp with light haptic feedback.
- [ ] **AC-4 (Pocket Margin Monitor):** Order card displays raw material prime cost $C_{raw}$ and net profit $P_{profit}$ in real time to safeguard baker profitability.
- [ ] **AC-5 (Filling Copy Synchronization):** Flavor notes auto-populate from dessert profile field `descriptionTaste` (F-015) and remain editable for bespoke client customization.
- [ ] **AC-6 (Prime Cost Snapshot):** Raw grocery cost per kg is immutably snapshot into `orders.raw_cost_rub` at creation time, preserving order reporting from subsequent warehouse inflation.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- Dessert Selection Box:
  `bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 mt-3`.
  - Title: `text-base font-bold text-neutral-900 dark:text-neutral-100 flex-row items-center gap-2`.
  - Flavor copy: `text-xs text-neutral-600 dark:text-neutral-400 mt-1 italic`.
- Weight & Servings Stepper:
  `flex-row items-center justify-between mt-3 py-2 border-t border-neutral-100 dark:border-neutral-800`.
  - Stepper controls: `flex-row items-center gap-2 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl`.
  - Plus/minus buttons: `w-11 h-11 rounded-lg bg-white dark:bg-neutral-700 flex items-center justify-center font-bold text-lg active:scale-95`.
  - Target weight label: `text-base font-black px-2`.
  - Serving tooltip: `text-xs font-semibold text-primary-700 dark:text-primary-300 mt-1`.
- Profit Margin Indicator:
  `text-xs text-neutral-500 dark:text-neutral-400 mt-2 flex-row gap-2 font-medium`.

---

## Data Contract

```typescript
export interface InOrderDessertLink {
  dessertId: string;
  dessertName: string;
  basePricePerKgRub: number;
  rawCostPerKgRub: number;
  flavorDescription: string;
  defaultWeightKg: number;
  minWeightKg: number;
}

export interface PortionCalculationResult {
  targetWeightKg: number;
  minGuests: number;
  maxGuests: number;
  portionNoteText: string;            // "serves 10–12 guests (160–180 g/person standard)"
  weightToleranceMinKg: number;       // 1.85
  weightToleranceMaxKg: number;       // 2.15
}

export interface InOrderMarginPreview {
  weightSubtotalRub: number;          // 4000.00
  rawMaterialCostRub: number;         // 1420.00
  profitGrossRub: number;             // 2580.00
  marginPercentage: number;           // 64.5
}
```

---

## Out of Scope
- 3D visual rendering of cake tiers (calculation is purely weight-based).
- Automatic inventory depletion from Pantry ledger upon order submission (handled during kitchen production workflow in F-039).

---

## Technical Notes
- Confectionery standard: traditional layered sponge cakes calculate at $160$–$180$ g per adult; rich mousse or berry-loaded desserts calculate up to $200$ g per person.
- Snapshot recording into SQLite `orders` table prevents historical reporting distortions when ingredient prices change in the Pantry.

---

## Related
- [`[F-003] Desserts Showcase & Margin Monitor`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor.md)
- [`[F-005] Composite Dessert Costing Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine.md)
- [`[F-007] Dual Pricing & Weight Tolerance`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md)
- `[Screen 4.2] Order Details Form`: [order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- `[Screen 2.1] Desserts Catalog`: [desserts-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)
