# [F-028] «Паспорт сырья, параметры фасовки и кухонный калькулятор удельной себестоимости» (Ingredient Pack Sizing & Kitchen Unit Cost Calculator)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.2 (Ingredient Card & Price History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)  
> **Target Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 3.1 (Pantry Inventory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md), [Screen 2.2 (Dessert Cost Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Enables confectioners to create and configure raw material, packaging, and consumable profiles with physical measurement unit selection, pack sizing, and receipt cost inputs via kitchen steppers and NumPad, providing instant reactive unit cost conversion (RUB/g, RUB/ml, RUB/pc) and bulk benchmarks (RUB/kg, RUB/l) for exact kitchen scale weighing.

---

## Flow

**Trigger:** Baker taps on an ingredient card in Pantry Inventory (Screen 3.1), taps the floating action button `[ + New Material ]`, or follows an inline "Create Missing Material" link from a recipe builder (Screen 2.5 / 2.2).

**Happy Path (Create / Edit Material Sizing & Cost):**
1. **User:** opens the ingredient creation or editing modal.
2. **System:** presents a full-screen modal showing item metadata (name, brand, horizontal category chips), unit selector radio buttons, and pack sizing controls.
3. **User:** inputs the material name *«Сливочное масло 82.5%»*, enters brand *«Экомилк Professional»*, and selects category chip `[ 🥛 Молочка ]`.
4. **User:** selects measurement unit `(•) Grams (g)`.
5. **User:** adjusts pack size using quick steppers `[ + 50г ]` / `[ - 50г ]` or taps the badge `[ 450 г ✏️ ]` to enter exact net weight via on-screen NumPad.
6. **User:** specifies receipt price using steppers `[ + 10₽ ]` / `[ - 10₽ ]` or enters `405.00 ₽` directly via NumPad.
7. **System:** reactively ($<5$ ms) calculates:
   - Unit cost: $P_{unit} = 405.00 / 450 = 0.9000$ RUB/g;
   - Bulk benchmark per 1 kg: $900.00$ RUB/kg;
   - Inflation delta relative to previous saved price (if editing an existing item): `▲ +18.0% vs purchase on 14.07.2026`.
8. **User:** taps `[ Сохранить ]` in the top-right header corner.
9. **System:** validates fields, persists attributes into SQLite `ingredients` table, fires Haptics `notificationAsync(Success)`, and dismisses the modal, updating the Pantry view.

**Error Paths:**
- Material name left blank upon tapping `[ Сохранить ]` → System outlines the name input in red, displays inline error *«Введите название продукта»*, and prevents form submission.
- Zero or negative pack size entered ($S_{package} \le 0$) → System prevents division by zero, shows error badge: *«Размер пачки должен быть больше 0»*, and disables `[ Сохранить ]`.
- Zero or negative receipt price entered ($P_{purchase} \le 0$) → System shows error prompt: *«Закупочная цена должна быть больше 0 ₽»*.
- User made modifications and taps `[ Отмена ]` → System presents confirmation dialog: *«Отменить несохраненные изменения? Все введенные данные будут потеряны»* with actions `[ Keep Editing ]` and `[ Discard ]`.

**Post-conditions:**
- Ingredient record is persisted in local SQLite with 4-decimal unit price accuracy.
- Updated unit cost `unitPriceRub` is immediately available to all linked recipe costing sheets.
- Changes are reflected on Pantry Inventory (Screen 3.1).

---

## Preconditions
- Local SQLite database initialized with active `ingredients` schema.
- Currency preferences (default "₽") loaded from bakery settings.

---

## Acceptance Criteria
- [ ] **AC-1 (Unit Price Formula Precision):** Unit cost is calculated as $P_{unit} = \frac{P_{purchase}}{S_{package}}$ and persisted with 4-decimal precision (e.g. `0.0550` RUB/g for bulk flour or granulated sugar) to prevent compounding calculation drift in multi-kilogram batches.
- [ ] **AC-2 (Four Supported Unit Types):** Unit type selector accommodates 4 distinct options (`unitType`):
  - `gram` — weighed goods in grams, unit cost in `RUB / g` and bulk rate `(RUB / kg)`;
  - `ml` — liquids in milliliters, unit cost in `RUB / ml` and bulk rate `(RUB / l)`;
  - `piece` — count-based materials in pieces, unit cost in `RUB / pc` (eggs, cake boards, display boxes);
  - `meter` — lengths in meters, unit cost in `RUB / m` (satin ribbons, acetate sheets).
- [ ] **AC-3 (Kitchen Steppers & NumPad Input):**
  - Weight/volume steppers increment/decrement by $\pm 50$ g/ml (pieces and meters step by $\pm 1$);
  - Price steppers step by $\pm 10$ ₽ and $\pm 50$ ₽;
  - Tapping any numerical badge opens an on-screen NumPad with oversized keys for single-tap precision.
- [ ] **AC-4 (Kitchen UI Ergonomics):** All interactive buttons, steppers, radio controls, and category chips maintain touch targets $\ge 48 \times 48$ dp for reliable gloved culinary operation.
- [ ] **AC-5 (Category Taxonomy):** Supports 8 predefined categories: `dairy`, `chocolate`, `grocery`, `fruit_puree`, `nuts_seeds`, `decor`, `packaging`, `consumables`.
- [ ] **AC-6 (Form Validation):** `[ Сохранить ]` action is blocked if name is blank, $S_{package} \le 0$, or $P_{purchase} \le 0$.
- [ ] **AC-7 (Data Loss Prevention):** Dismissing the modal with unsaved modifications (`isDirty === true`) prompts a discard confirmation modal.

---

## UI / UX Behavior
Screen: [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)
- Modal Header: `[ Отмена ]` on left, *«Ingredient Card»* / *«New Material»* centered, `[ Сохранить ]` on right (`text-amber-600 font-bold`).
- Material Name Input: large text field `text-lg font-semibold bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-3`.
- Horizontal Category Chips: emoji and label chips. Selected chip styled with `bg-amber-500 text-white`.
- Sizing Block: stepper row `[ - 50г ]`, central interactive badge `[ 450 г ✏️ ]`, and `[ + 50г ]`.
- Pricing Block: stepper row `[ - 10₽ ]`, central interactive badge `[ 405.00 ₽ ✏️ ]`, and `[ + 10₽ ]`.
- Unit Cost Highlight: callout banner `bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-3` featuring monospaced text `0.9000 ₽ / g (900.00 ₽ / kg)`.

---

## Data Contract

```typescript
export type IngredientUnitType = 'gram' | 'ml' | 'piece' | 'meter';

export type IngredientCategory = 
  | 'dairy'
  | 'chocolate'
  | 'grocery'
  | 'fruit_puree'
  | 'nuts_seeds'
  | 'decor'
  | 'packaging'
  | 'consumables';

export interface SaveIngredientParams {
  id?: string;                        // Optional for creation
  name: string;                       // Required
  brand?: string;                     // Optional
  category: IngredientCategory;
  unitType: IngredientUnitType;
  packageSize: number;                // Pack size (> 0)
  purchasePriceRub: number;           // Purchase cost (> 0)
}

export interface SaveIngredientResult {
  id: string;
  unitPriceRub: number;               // 4-decimal precision
  pricePerBulkUnitRub: number;        // Price per 1 kg or 1 liter
  updatedAt: string;                  // ISO 8601
}
```

---

## Out of Scope
- Direct paper receipt scanning via On-Device OCR — handled under [F-008](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md).
- Automated cascading updates across dependent dessert recipes — handled under [F-030](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-030-ingredient-cascading-impact-repricing.md).
- Fluid density conversions (grams to milliliters via physical gravity tables) — bakers select native units directly in MVP 1.0.

---

## Technical Notes
- Core unit price formula:
  ```typescript
  export function calculateUnitPrice(price: number, size: number): number {
    if (size <= 0) return 0;
    return Number((price / size).toFixed(4));
  }
  ```
- Component-level state buffering (`useState`) prevents UI typing stuttering, committing to SQLite only on `[ Сохранить ]`.
- Haptic feedback integration: triggers `expo-haptics` on stepper clicks (`ImpactFeedbackStyle.Light`) and form save (`NotificationFeedbackType.Success`).

---

## Related
- `[F-023] Pantry Inventory & Unit Cost Engine`: [F-023-pantry-unit-cost-catalog.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog.md)
- `[F-029] Chronological Purchase Ledger & Supplier Inflation Tracking`: [F-029-ingredient-price-history-ledger.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-029-ingredient-price-history-ledger.md)
- `[F-030] Cascading Recipe Cost Impact Preview & Batch Repricing Engine`: [F-030-ingredient-cascading-impact-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-030-ingredient-cascading-impact-repricing.md)
- `[Screen 3.2] Ingredient Card & Price History`: [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)
