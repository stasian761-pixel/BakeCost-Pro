# [F-034] «Аналитика корзинной инфляции чека и цветовая индикация дельты цен» (Receipt Basket Inflation Analytics & Price Delta Badges)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.3 (Quick Batch Price Update «Store Receipt»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 3.1 (Pantry Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Screen 3.2 (Ingredient Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Provides the baker with real-time financial procurement transparency — dynamically calculating unit rates per gram/milliliter/piece, individual item price deltas, and total grocery basket inflation relative to previous purchase runs.

---

## Flow

**Trigger:** Any price edit inside a receipt row (via virtual NumPad input or resulting from OCR/QR scan).

**Happy Path (Reactive Delta & Basket Recalculation):**
1. **User:** modifies the price of «Сливочное масло 82.5% (450 г)» from $343.00$ ₽ to $405.00$ ₽.
2. **System:** reactively in $<16$ ms (within the UI rendering frame):
   - Computes new unit rate: $405.00 / 450 = 0.9000$ ₽/g (previously $0.7622$ ₽/g);
   - Calculates item-specific inflation delta: $+18.08\%$;
   - Renders a red badge `▲ +18.0% 🔴` (surge $\ge +5\%$);
   - Updates total receipt amount in the sticky footer: from $4\,445.00$ ₽ to $4\,880.00$ ₽;
   - Computes weighted Basket Inflation: `▲ +9.8% (+435.00 ₽ over previous grocery run)`;
   - Sums deduplicated dependent recipes and sub-recipes: *«Impacts: 14 finished cakes and batches»*.
3. **User:** receives an instant holistic cost breakdown and understands which exact ingredients drove expenditure growth.

**Happy Path (Favorable Price Reduction & Promo Sale Safeguard):**
1. **User:** enters discounted price for sugar or butter during a temporary yellow-tag flash sale: $310.00$ ₽ instead of baseline $405.00$ ₽.
2. **System:** updates unit rate ($0.688$ ₽/g) and renders delta indicator `▼ -23.4% 🟢`.
3. **System:** automatically surfaces an interactive chip toggle: **`[ 🏷️ Разовая акция ]`** (auto-engaged when price drops $>15\%$, or toggled manually in 1 tap).
4. **User:** keeps `[ 🏷️ Разовая акция ]` active to avoid artificially depressing catalog recipe selling prices due to a temporary sale.
5. **System:** accounts for monetary savings in the actual receipt spend and `price_history`, but tags the entry with `isPromotional = true`, safeguarding recipe baseline prime costs from temporary degradation.
6. **System:** changes line badge to: `🏷️ Promo -23.4% (Dessert Base Safeguarded 🛡️)`.

**Error Paths:**
- Item lacks past purchase history (new product) → delta indicator displays neutral gray badge `[ 🆕 New Item ]`, and its value is excluded from total basket inflation delta % to avoid skewing trends.
- Zero price changes across all rows → footer renders neutral status `— 0.0% (Prices Unchanged ⚪)`.

**Post-conditions:**
- Sticky cost footer displays live total amount and exact basket inflation percentage.
- Every line item is visually tagged with severity-coded cost badges.
- Temporary promotional discounts are safely quarantined from undermining long-term dessert pricing profitability.

---

## Preconditions
- Receipt rows contain valid positive numerical amounts.
- Baseline procurement history exists in SQLite to evaluate deltas.

---

## Acceptance Criteria
- [ ] **AC-1 (Sub-16ms 60 FPS Re-computations):** Any row price change updates unit rates ($P_{unit} = P_{pack} / S_{pack}$), percentage deltas, and sticky footer metrics without UI lag ($\le 16$ ms).
- [ ] **AC-2 (Color-Coded Delta Badges):**
  - Red `▲ +X% 🔴`: for price increases $\ge +5.0\%$;
  - Yellow `▲ +X% 🟡`: for moderate increases between $+0.1\%$ and $+4.9\%$;
  - Gray `— 0.0% ⚪`: for unchanged prices;
  - Green `▼ -X% 🟢`: for regular permanent price decreases $< 0.0\%$;
  - Purple `🏷️ -X% 🛡️`: for temporary promotional discount sales.
- [ ] **AC-3 (Weighted Basket Inflation Formula):** Basket inflation strictly adheres to:
  $$\Delta_{basket}\% = \frac{\sum P_{new} - \sum P_{old}}{\sum P_{old}} \times 100\%$$
  evaluating only items possessing previous purchase records ($P_{old} > 0$).
- [ ] **AC-4 (Absolute Ruble Cost Delta):** Sticky footer reports total monetary increase: $\Delta_{rub} = \sum P_{new} - \sum P_{old}$ (e.g. `+435.00 ₽`).
- [ ] **AC-5 (Recipe Dependency Matrix):** Each row exhibits a dependency tag *«In N desserts»*, with the footer displaying unique total recipes impacted.
- [ ] **AC-6 (Kitchen Ergonomic Sticky Footer):** Sticky footer remains pinned to the bottom without blocking NumPad touch targets during entry.
- [ ] **AC-7 (Promo Price Base Safeguard):** Any discounted row features a `[ 🏷️ Разовая акция ]` toggle. If active (`isPromotional = true`), the actual procurement cost is logged in `price_history`, but the baseline inventory unit cost used in recipe calculators is not depressed, preventing baker revenue loss once promotions expire.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/quick-price-update-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)
- Receipt item row:
  - Previous price: `text-xs text-neutral-400 font-mono` (*«Was: 343.00 ₽ (0.76 ₽/g)»*).
  - Delta badge: `px-2 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1`.
  - Dependency badge: `text-xs text-neutral-500 flex items-center gap-1`.
- Sticky Footer:
  - Container: `bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800 p-4 shadow-lg`.
  - Total amount: `text-xl font-black text-neutral-900 dark:text-neutral-100 font-mono`.
  - Inflation metric: `text-sm font-semibold text-red-600 dark:text-red-400`.

---

## Data Contract

```typescript
export interface RowInflationCalculation {
  ingredientId: string;
  packageSize: number;
  oldPackPriceRub: number;
  newPackPriceRub: number;
  oldUnitPriceRub: number;
  newUnitPriceRub: number;
  priceDeltaRub: number;
  priceDeltaPercent: number;
  deltaStatus: 'critical_increase' | 'mild_increase' | 'neutral' | 'decreased' | 'new_item';
  isPromotional?: boolean;            // true = promotional flash sale, do not reduce base recipe prime cost
  dependentRecipesCount: number;
}

export interface BasketInflationSummary {
  totalItemsCount: number;
  totalNewAmountRub: number;
  totalOldAmountRub: number;
  netDeltaRub: number;
  basketInflationPercent: number;
  totalUniqueRecipesAffected: number;
  hasPriceIncrease: boolean;
}
```

---

## Out of Scope
- Global agricultural commodity stock market price prediction (cocoa, sugar).
- Direct loyalty club barcode scanning.

---

## Technical Notes
- Calculation memoization: Zustand selector `useReceiptInflation(items)` paired with `shallow` equality comparison avoids redundant item row re-renders.
- Fast dependency lookup: SQL query `SELECT COUNT(DISTINCT recipe_id) FROM recipe_items WHERE ingredient_id IN (...)` executed once on background worker.

---

## Related
- `[Screen 3.3] Quick Batch Price Update «Store Receipt»`: [quick-price-update-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)
- `[F-024] Pantry Inflation Tracker & Cascading Repricing Banner`: [F-024-pantry-inflation-cascade-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-024-pantry-inflation-cascade-repricing.md)
- `[F-030] Cascading Recipe Cost Impact Preview & Batch Repricing Engine`: [F-030-ingredient-cascading-impact-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-030-ingredient-cascading-impact-repricing.md)
- `[F-033] Rapid Batch NumPad Carousel & In-Receipt Fast Search`: [F-033-numpad-carousel-batch-entry.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-033-numpad-carousel-batch-entry.md)
- `[F-035] Batch SQLite Receipt Transaction & Controlled Cascade Repricing Flow`: [F-035-batch-receipt-cascade-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-035-batch-receipt-cascade-repricing.md)
