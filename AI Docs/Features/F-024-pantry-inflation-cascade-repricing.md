# [F-024] «Инфляционный монитор сырья и каскадный пересчет десертов» (Pantry Inflation Tracker & Cascading Repricing Banner (Pantry Inflation Tracker & Cascading Repricing Banner))

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.1 (Pantry Inventory & Price Tracker)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 2.1 (Desserts Showcase)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md), [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 2.4 (Sub-Recipes Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md), [Screen 3.3 (Quick Batch Price Update)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)

---

## Intent
Automatically detects raw material price hikes ($\ge 10\%$ within the past 14 days), displays an adaptive inflation alert banner contrasting old vs. new purchase rates, and triggers a 1-tap transactional SQLite cascading recalculation of base costs and profit margins across all affected sub-recipes and finished cakes, suggesting updated retail prices without unexpectedly modifying quotes agreed upon with customers.

---

## Flow

**Trigger:** The baker opens the Pantry screen [Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md) following price adjustments (via card edits, swipe actions, or batch OCR receipt scanning [F-008](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md)).

**Happy Path (Detect Inflation & Execute Cascading Repricing):**
1. **System:** upon loading the Pantry screen, scans `ingredients` records to identify items whose purchase cost increased by $\ge 10\%$ over the past 14 days (`priceChangePercent >= 10.0`), resolving the total count of dependent desserts and sub-recipes.
2. **System:** mounts an adaptive inflation smart banner below the quota header:
   - Lists all changed items explicitly displaying old ➔ new prices:  
     *"⚠️ 3 ingredients increased in price: Pure Butter 82.5% (405 ₽ ➔ 480 ₽, +18.5%), Heavy Cream 33% (320 ₽ ➔ 370 ₽, +15.6%), Cream Cheese (520 ₽ ➔ 580 ₽, +11.5%). 9 recipes affected"*.
   - Action CTA: `[ 🔄 Обновить себестоимость во всех рецептах ]`.
3. **User:** taps `[ 🔄 Обновить себестоимость во всех рецептах ]`.
4. **System:** opens the "Cascading Repricing Audit" confirmation modal:
   - Displays affected products with cost delta:
     - *"Snickers Cake (2.2 kg): prime cost 1,380 ₽ ➔ 1,540 ₽ (+160 ₽), current margin dropped from 48% to 39%"*;
     - *"Cream Cheese Frosting (1 kg): prime cost 620 ₽ ➔ 710 ₽ (+90 ₽)"*;
   - Shows existing retail quote: *"Customer Selling Price: 3,500 ₽ (remains unchanged)"*;
   - Shows recommended target price to preserve historical margin: *"Recommended Selling Price: 3,850 ₽ (+350 ₽)"*;
   - Toggle: `[ ] Automatically increase catalog selling prices to recommended amounts` (unchecked by default to protect client quotes).
5. **User:** taps `[ Подтвердить пересчет ]`.
6. **System:** executes an atomic SQLite transaction, recomputes intermediate tables (`sub_recipe_cost`, `product_cost`), updates margin metrics, assigns warning badges to dropped-margin cakes (`🔴 Margin 39%`), and emits a confirmation toast: *"✅ Prime costs for 9 recipes updated. Customer quotes preserved"*.
7. **System:** dismisses the inflation banner.

**Error Paths:**
- SQLite transaction failure during bulk repricing → System rolls back all changes (`ROLLBACK`), restores cached values, and shows error toast: *"Failed to recalculate prime costs. Data restored to previous state"*.
- Price-hiked item has no recipe dependencies (`dependentRecipesCount === 0`) → System omits the item from the recipe alert banner while retaining the red `▲ +18%` badge on its pantry card.
- Margin falls below zero after recalculation (prime cost exceeds selling price) → System tags the cake with a critical warning: *"🚨 Negative Margin Alert: Cake is selling at a loss! Margin -4%. Review retail pricing immediately"*.

**Post-conditions:**
- Base production costs for all dependent sub-recipes and finished cakes mirror live grocery supplier pricing.
- Customer-facing prices remain strictly under the baker's explicit control.

---

## Preconditions
- Local SQLite database contains recorded ingredient purchase price adjustments with $\ge 10\%$ positive delta.
- The modified ingredient is linked to at least one active recipe or sub-recipe tech card.

---

## Acceptance Criteria
- [ ] **AC-1 (Banner Activation Threshold):** The banner renders if and only if one or more active ingredients have `priceChangePercent >= 10.0` within $\le 14$ days and are utilized in active recipes (`dependentRecipesCount > 0`).
- [ ] **AC-2 (Detailed Price Delta Formatting):** The banner renders an explicit breakdown comparing old and new prices: *"⚠️ N ingredients increased in price (Item-1: Old ₽ ➔ New ₽, +X%, Item-2...). M recipes affected [ 🔄 Recalculate All Prices ]"*.
- [ ] **AC-3 (Client Price Preservation):** Cascading recalculation updates base prime cost ($C_{total}$) and margin percentage. Customer retail price ($P_{retail}$) in catalog is never overwritten silently without explicit user opt-in.
- [ ] **AC-4 (Recommended Price Formulation):** When margin drops below the baker's target threshold, the system computes and suggests an adjusted retail price:
  $$P_{recommended} = \frac{C_{new}}{1 - (\text{TargetMargin} / 100)}$$
- [ ] **AC-5 (Atomic SQLite Execution):** Cascading recomputation across 100+ linked recipes completes within a single transaction `BEGIN TRANSACTION ... COMMIT` in $<150$ ms without blocking the UI thread.
- [ ] **AC-6 (Pantry Card Dynamic Badges):** Card badges reflect price movements:
  - $\ge +3\%$ — Red badge `▲ +X%`;
  - $\le -3\%$ — Green badge `▼ -X%` (ingredient cost decrease);
  - Between $-2.9\%$ and $+2.9\%$ — Neutral gray badge `— 0%`.
- [ ] **AC-7 (Banner Dismissal):** Once recalculation is confirmed, the banner is dismissed until subsequent price increases occur.

---

## UI / UX Behavior
Screen: `ai_docs/screens/pantry-catalog-screen.md`
- Smart banner: positioned directly under the header quota row. Styling: `bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 rounded-2xl p-4 mb-4 shadow-sm`.
- Banner header: `text-amber-900 dark:text-amber-200 font-bold text-sm flex-row items-center`.
- Price breakdown: `text-neutral-700 dark:text-neutral-300 text-xs mt-1 leading-relaxed`. Old price has strikethrough: `<Text className="line-through text-neutral-400">405.00 ₽</Text> ➔ <Text className="font-bold text-red-600">480.00 ₽</Text>`.
- CTA Button: `bg-amber-500 active:bg-amber-600 text-white font-bold py-2.5 px-4 rounded-xl mt-3 flex-row items-center justify-center min-h-[48px]`.

---

## Data Contract

```typescript
export interface InflationItemAlert {
  ingredientId: string;
  name: string;
  previousPriceRub: number;
  newPriceRub: number;
  deltaPercent: number; // e.g. +18.5
  dependentDessertsCount: number;
  dependentSubRecipesCount: number;
}

export interface InflationBannerState {
  hasAlerts: boolean;
  totalAffectedRecipes: number;
  items: InflationItemAlert[];
  lastDetectedAt: string; // ISO 8601
}

export interface CascadeRepricePayload {
  ingredientIds: string[];
  autoUpdateRetailPrices: boolean; // default false
}

export interface CascadeRepriceResult {
  updatedSubRecipesCount: number;
  updatedDessertsCount: number;
  itemsWithDroppedMargins: Array<{
    dessertId: string;
    name: string;
    oldCostRub: number;
    newCostRub: number;
    oldMarginPercent: number;
    newMarginPercent: number;
    recommendedRetailPriceRub: number;
    currentRetailPriceRub: number;
  }>;
}
```

---

## Out of Scope
- Automatic client messaging regarding price adjustments via messenger APIs (WhatsApp / Telegram / MAX) — handled manually via [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md).
- Real-time commodity market API feeds for cocoa or dairy futures — strictly operates on baker's recorded purchases.

---

## Technical Notes
- Cascading recalculation executes topological sorting:
  1. `ingredients` (raw goods) ➔
  2. `sub_recipes` (level-1 components with bake shrinkage: sponges, fillings) ➔
  3. `products` (finished cakes: components + packaging + labor + depreciation).
- Recommended price computation:
  ```typescript
  export function calculateRecommendedPrice(newCost: number, targetMarginPercent: number): number {
    if (targetMarginPercent >= 100) return newCost * 2;
    return Math.ceil((newCost / (1 - (targetMarginPercent / 100))) / 50) * 50; // round to nearest 50 RUB
  }
  ```

---

## Related
- `[F-020] Sub-Recipe Inflation Audit & Repricing`: [F-020-subrecipe-inflation-audit-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing.md)
- `[F-023] Pantry Inventory & Unit Cost Engine`: [F-023-pantry-unit-cost-catalog.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog.md)
- `[F-025] Pantry Ingredient Dependency Matrix & Cross-Filter`: [F-025-ingredient-dependency-matrix-inspector.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-025-ingredient-dependency-matrix-inspector.md)
- `[Screen 3.1] Pantry Inventory & Price Tracker`: [pantry-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)
