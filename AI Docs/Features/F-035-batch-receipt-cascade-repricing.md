# [F-035] «Пакетная транзакция сохранения чека и управляемый каскадный пересчет десертов» (Batch SQLite Receipt Transaction & Controlled Cascade Repricing Flow)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.3 (Quick Batch Price Update «Store Receipt»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 3.1 (Pantry Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Screen 2.1 (Dessert Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md), [Screen 2.4 (Sub-Recipes Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Guarantees atomic persistence of store receipt purchases in SQLite with controlled cascading recalculation across finished desserts and sub-recipes: offering 1-tap instant silent repricing in under 0.5s or deferred audit with inflation warning flags without corrupting active quotes.

---

## Flow

**Trigger:** The baker taps the primary action button **`[ 💾 Применить чек и пересчитать (14 десертов) ]`** in the sticky footer of Screen 3.3.

**Happy Path (Scenario 1: Batch Cascading Repricing — Silent Auto-Reprice):**
1. **User:** taps `[ 💾 Применить чек и пересчитать (14 десертов) ]`.
2. **System:** detects that 3 raw material items experienced price hikes and presents a confirmation modal dialog:
   *«Prices increased on 3 ingredients. Recalculate prime costs across all 14 linked desserts right now?*
   *[ ⚡ Да, обновить всё ] / [ Позже ]»*.
3. **User:** selects **`[ ⚡ Да, обновить всё ]`**.
4. **System:** initiates a single atomic SQLite transaction (`BEGIN TRANSACTION`):
   - Appends $N$ records into `price_history` (ingredient ID, receipt date, pack price, unit cost, store vendor);
   - Updates baseline records in `ingredients` (`package_price_rub`, `cost_per_gram`, `updated_at`);
   - Performs topological recalculation of impacted `sub_recipes` factoring in baking shrinkage and trimming waste;
   - Performs cascading re-costing and margin simulation across finished `products`;
   - Resets inflation warning flags `hasPriceWarning = false` across all updated recipes;
   - Finalizes the transaction (`COMMIT`).
5. **System:** triggers `Haptics.notificationSuccess`, renders confirmation toast: *«Цены обновлены! 14 десертов пересчитаны за 0.3 сек»*, dismisses the modal, and returns the baker to the refreshed Pantry ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)).

**Happy Path (Scenario 2: Deferred Audit — Deferred Inspection):**
1. **User:** taps `[ 💾 Применить чек... ]` and chooses **`[ Позже ]`** in the confirmation dialog (reluctant to alter customer quotes right before weekend events).
2. **System:** within an atomic SQLite transaction:
   - Records procurement history in `price_history` and updates `ingredients`;
   - Leaves calculated prime costs and retail prices of desserts intact;
   - Sets flags `hasPriceWarning = true` and `priceWarningReason = "Raw goods increased in receipt"` across all 14 dependent items.
3. **System:** displays toast: *«Цены сырья сохранены в Кладовую. 14 десертов помечены для аудита цен»*.
4. **System:** marks cards on the Dessert Catalog ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)) and Sub-Recipes ([Screen 2.4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md)) with amber badges `⚠️ Price Audit Needed`.

**Error Paths:**
- SQLite failure or low storage space → automatic `ROLLBACK TRANSACTION`, all tables remain unchanged; alert surfaces: *«Ошибка сохранения чека. База данных не изменена»*.
- Zero price edits in session → dialog bypassed, modal closes with toast: *«Изменений в ценах не обнаружено»*.

**Post-conditions:**
- Procurement ledger is appended with verified historical data.
- Inventory purchase prices are updated.
- Dessert prime costs are either recalculated or safely queued for audit without silent operational losses.

---

## Preconditions
- The receipt contains at least one line item with a valid positive price $> 0$ ₽.
- Local SQLite database is accessible with write permissions.

---

## Acceptance Criteria
- [ ] **AC-1 (SQLite Transaction Atomicity):** Procurement ledger logging, pantry price updates, and cascading recipe recalculation execute within a single atomic SQLite transaction with full rollback on error.
- [ ] **AC-2 (DAG Topological Ordering & Latency):** Recalculations strictly follow directed acyclic graph topological order (`raw goods` $\rightarrow$ `sub-recipes` $\rightarrow$ `desserts`). Batch cascading across up to 25 ingredients and 40 dependent parent items completes in $\le 300$ ms on mobile hardware without duplicate computations.
- [ ] **AC-3 (Inflation Surge Dialog):** If at least one ingredient price has increased relative to baseline, the save action must request confirmation: `[ ⚡ Да, обновить всё ]` or `[ Позже ]`.
- [ ] **AC-4 (Silent Auto-Reprice Mechanics):** Selecting `[ ⚡ Да, обновить всё ]` recalculates per-piece prime cost, per-kg prime cost, margin %, and recommended retail price across all parent items (excluding lines tagged `isPromotional = true`), clearing `hasPriceWarning` flags.
- [ ] **AC-5 (Deferred Audit Mechanics):** Selecting `[ Позже ]` updates pantry purchase prices without altering recipe costs, setting `hasPriceWarning = true` across 100% of affected items.
- [ ] **AC-6 (Automatic Flow for Deflation):** If receipt prices only decreased or remained identical, cascading recalculation runs automatically without prompting confirmation.
- [ ] **AC-7 (Tactile Confirmation):** Successful receipt application triggers system haptic pulse `Haptics.notificationSuccess`.
- [ ] **AC-8 (Promotional Price Base Protection):** Items flagged as `isPromotional = true` are logged in `price_history` as actual purchase expenses, but are omitted from `ingredients.cost_per_gram` updates to avoid depressing dessert prices.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/quick-price-update-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)
- Sticky footer action button:
  `w-full py-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold text-base flex items-center justify-center gap-2 shadow-lg active:scale-98 transition-all`.
- Confirmation modal dialog:
  - Header: *«Ingredient Inflation»*.
  - Body: *«Prices increased on N ingredients. Recalculate prime costs across all M linked desserts right now?»*.
  - Primary button `[ ⚡ Да, обновить всё ]`: `bg-amber-500 text-neutral-950 font-bold`.
  - Secondary button `[ Позже ]`: `bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200`.

---

## Data Contract

```typescript
export interface ApplyReceiptTransactionPayload {
  receiptDate: string;                // "2026-09-22"
  storeName: string;                  // "Metro C&C"
  sourceType: 'manual' | 'ocr_camera' | 'ocr_gallery';
  recalculateMode: 'immediate_auto' | 'deferred_audit';
  
  items: Array<{
    ingredientId: string;
    packPriceRub: number;
    packageSize: number;
    unitPriceRub: number;
    isPromotional?: boolean;          // true = record in history, but preserve base recipe cost
    rawTitle?: string;
  }>;
}

export interface ApplyReceiptTransactionResult {
  success: boolean;
  savedHistoryCount: number;
  updatedIngredientsCount: number;
  recalculatedSubRecipesCount: number;
  recalculatedDessertsCount: number;
  executionTimeMs: number;
}
```

---

## Out of Scope
- Modifying locked prices on already confirmed historical customer orders.
- Automated client notification broadcasts regarding pastry price changes.

---

## Technical Notes
- DAG (Directed Acyclic Graph) Topological Order Recalculation:
  1. Step 1 (Filtering & Inventory Update):
     For non-promotional items:
     `UPDATE ingredients SET cost_per_gram = ?, package_price_rub = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?;`
  2. Step 2 (Unique Sub-Recipe Slice):
     Aggregate unique `Set<sub_recipe_id>` from `recipe_items`. Perform single re-computation factoring in shrinkage losses:
     $$C_{sub} = \sum (W_i \times P_{unit\_i}) \times (1 + K_{shrink})$$
  3. Step 3 (Unique Desserts Slice):
     Aggregate unique `Set<product_id>` consuming modified raw goods or sub-recipes. Single re-computation:
     $$C_{prod} = \sum (W_{sub} \times C_{sub}) + C_{decor} + C_{pack} + C_{labor} + C_{overhead}$$
  4. Execution latency: runs within $\le 180–250$ ms across 25 ingredients and 40 recipes.
  5. Wrapped inside `db.withTransactionSync(...)` using Expo SQLite.

---

## Related
- `[Screen 3.3] Quick Batch Price Update «Store Receipt»`: [quick-price-update-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)
- `[F-020] Sub-Recipe Inflation Audit & Fast Batch Repricing`: [F-020-subrecipe-inflation-audit-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing.md)
- `[F-024] Pantry Inflation Tracker & Cascading Repricing Banner`: [F-024-pantry-inflation-cascade-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-024-pantry-inflation-cascade-repricing.md)
- `[F-030] Cascading Recipe Cost Impact Preview & Batch Repricing Engine`: [F-030-ingredient-cascading-impact-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-030-ingredient-cascading-impact-repricing.md)
- `[F-034] Receipt Basket Inflation Analytics & Price Delta Badges`: [F-034-basket-inflation-analytics.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-034-basket-inflation-analytics.md)
