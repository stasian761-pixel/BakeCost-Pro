# [F-020] Sub-Recipe Inflation Audit & Fast Batch Repricing

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 2.4 (Sub-Recipes Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 2.1 (Desserts Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md), [Screen 3.1 (Pantry)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md), [Screen 3.3 (Store Receipt)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)

---

## Intent
Enables bakers to proactively detect modular batches whose prime costs increased due to raw ingredient price spikes, visually evaluate the cost delta per batch and per standard unit (100 g / 1 kg), and confirm cascading price updates across all dependent finished desserts in one tap.

---

## Flow

**Trigger:** The baker observes an inflation warning badge `⚠️ Price Hikes: 33% Cream (+18%)` on a batch card and taps `[ ⚡ Update Costing ]` (or selects the sort filter *«Attention Required (⚠️ price hikes)»*).

**Happy Path (Inflation audit and acknowledgment):**
1. **User:** taps `[ ⚡ Update Costing ]` on the *«Cream Cheese Frosting (33% Cream)»* card.
2. **System:** presents a sliding Bottom Sheet summarizing the cost delta:
   - Current acknowledged batch cost: `585.00 ₽` (`78.00 ₽ / 100 g`);
   - Projected cost with latest pantry prices: `660.00 ₽` (`88.00 ₽ / 100 g`);
   - Delta: `+75.00 ₽ (+12.8%)`;
   - Contributing raw materials:
     - *33% Whipping Cream*: `420 ₽/L` ➔ `495 ₽/L` (`+18%`);
     - *Cremette Cheese*: `680 ₽/kg` ➔ `760 ₽/kg` (`+12%`);
   - Ripple impact: *«Affects 7 finished desserts: "Snickers Cake", "Strawberry Velvet", Vanilla Cupcakes...»*.
3. **User:** taps the high-contrast `$48 \times 48$` dp button **«Acknowledge & Apply New Costing»**.
4. **System:** updates `last_cost_acknowledged_at = now()`, stores updated unit cost in SQLite, and cascades recalculation to all 7 dependent dessert records.
5. **System:** dismisses the sheet, delivers a Haptic Success vibration, updates card badge to `🟢 Ingredient Prices Stable`, and shows the new unit cost `88.00 ₽ / 100 g`.

**Error Paths:**
- SQLite transaction failure during cascade update → operation rolled back, displays toast: *«Failed to apply reprice. No data was altered»*.
- Baker defers update and taps `[ Cancel ]` → sheet dismissed, warning badge remains active to prevent selling at a loss.
- Raw material prices revert down prior to confirmation → warning badge automatically extinguishes.

**Post-conditions:**
- Baker consciously validates new baseline prime cost, eliminating margin bleed.
- All dependent finished cakes and quote previews reflect refreshed unit economics.

---

## Preconditions
- New ingredient prices recorded in Pantry ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)) via OCR scanner or manual input on [Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md).
- Upon committing the receipt scan on [Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md), the baker opted for `[ Later ]` in the batch prompt modal (*"Update prime cost for all linked desserts right now?"*), deciding to audit modular batches individually.
- Price increase on any constituent ingredient meets or exceeds sensitivity threshold ($\ge 3\%$).

---

## Acceptance Criteria
- [ ] **AC-1 (Inflation trigger threshold):** Warning badge `⚠️` activates whenever any ingredient price rises $\ge 3\%$ since last acknowledgment date.
- [ ] **AC-2 (Priority sorting):** Sort option *«Attention Required (⚠️ price hikes)»* prioritizes all batches with active alerts at top of list.
- [ ] **AC-3 (Modal delta breakdown):** Confirmation sheet explicitly presents previous and projected batch costs, costs per 100 g, delta percentage, and itemized ingredient price changes.
- [ ] **AC-4 (Dependent dessert audit):** Sheet displays names of all active catalog desserts incorporating the sub-recipe.
- [ ] **AC-5 (Atomic transaction):** Acknowledgment updates sub-recipe and cascades to dependent desserts inside a single SQLite transaction in $<80$ ms.
- [ ] **AC-6 (Badge reset):** After confirmation, `⚠️ Price Hikes` badge immediately switches to `🟢 Ingredient Prices Stable`.

---

## UI / UX Behavior
Screen: [sub-recipes-catalog-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md)
- Inflation badge: `bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 border border-amber-300`, `AlertTriangle` icon.
- Action button `[ ⚡ Update Costing ]`: 40 dp height, `bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-lg`.
- Bottom sheet: 24 dp top border radius, primary confirmation button `bg-emerald-600 active:bg-emerald-700 text-white` at 52 dp height.

---

## Data Contract

```typescript
export interface InflationIngredientDelta {
  ingredientId: string;
  ingredientName: string;
  oldPricePerUnitRub: number;
  newPricePerUnitRub: number;
  percentageChange: number;
  unit: 'kg' | 'l' | 'pcs';
}

export interface SubRecipeRepriceAuditPayload {
  subRecipeId: string;
  subRecipeName: string;
  outputWeightGrams: number;
  
  acknowledgedBatchCostRub: number;
  acknowledgedCostPer100gRub: number;
  
  projectedBatchCostRub: number;
  projectedCostPer100gRub: number;
  totalCostDeltaRub: number;
  totalCostDeltaPercent: number;
  
  priceHikeIngredients: InflationIngredientDelta[];
  affectedDessertIds: string[];
  affectedDessertNames: string[];
}

export interface ConfirmRepriceResponse {
  success: boolean;
  subRecipeId: string;
  newCostPer100gRub: number;
  updatedDessertsCount: number;
  acknowledgedAt: string;              // ISO 8601
}
```

---

## Out of Scope
- Unnotified retroactive price modifications inside existing client quotes or locked orders.
- Direct editing of ingredient base purchase prices within this modal (performed via Screen 3.1 / 3.3).

---

## Technical Notes
- Storing `last_acknowledged_cost` and `cached_live_cost` in SQLite table `sub_recipes` prevents costly live re-computations during list virtualization.
- If the baker chooses `[ ⚡ Yes, update all ]` upon committing a receipt on [Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md) ([F-008](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner-en.md)), the system immediately syncs `last_acknowledged_cost = cached_live_cost` for all records and resets `hasPriceWarning = false`.
- If the baker chooses `[ Later ]`, `last_acknowledged_cost` retains its prior baseline. When `cached_live_cost > last_acknowledged_cost * 1.03`, `hasPriceWarning` evaluates to `true`, prompting individual modular inflation audits via F-020 on [Screen 2.4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md).

---

## Related
- `[F-003] Desserts Catalog & Live Margin Monitor`: [F-003-dessert-catalog-margin-monitor-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor-en.md)
- `[F-008] Receipt OCR Scanner & Price Tracker`: [F-008-receipt-ocr-scanner-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner-en.md)
- `Screen 2.4`: [sub-recipes-catalog-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md)
