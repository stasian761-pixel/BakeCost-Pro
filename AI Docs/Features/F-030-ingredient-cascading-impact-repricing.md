# [F-030] «Предпросмотр инфляционного воздействия и каскадный пересчет изделий» (Cascading Recipe Cost Impact Preview & Batch Repricing Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.2 (Ingredient Card & Price History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)  
> **Target Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 2.2 (Dessert Cost Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md), [Screen 2.1 (Desserts Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Provides craft bakers with an interactive pre-save preview of how an ingredient price shift affects prime costs and profit margins across every dependent sub-recipe and finished cake, executing an instant atomic cascading batch recalculation in the local SQLite database upon confirmation.

---

## Flow

**Trigger:** Baker alters the purchase price or pack size in the ingredient card (Screen 3.2), modifying the derived unit cost $P_{unit}$.

**Happy Path (Impact Preview & Cascading Batch Update):**
1. **User:** modifies butter pack cost from `343.00 ₽` to `405.00 ₽` (unit price increases from `0.76` to `0.90` RUB/g).
2. **System:** reactively ($<20$ ms) queries SQLite dependency graph and identifies all linked entities: 3 sub-recipes (cream cheese frosting, sponge base, chocolate glaze) and 8 finished cakes (Red Velvet, Vanilla Cupcakes, etc.).
3. **System:** populates the "⚠️ CASCADING RECALCULATION IMPACT" card: *«Changes will affect: 3 sub-recipes and 8 desserts»*.
4. **System:** renders itemized cost shifts for top impacted recipes:
   - *«• Cream Cheese Frosting: 42.00 ➔ 46.50 ₽/100g (+4.50 ₽)»*;
   - *«• Red Velvet Cake: 1 420 ➔ 1 475 ₽ (+55 ₽, margin 58% ➔ 55%)»*;
   - *«• Vanilla Cupcakes: 410 ➔ 435 ₽ (+25 ₽)»*.
   If prime cost increases push an item's profit margin below the baker's safety threshold (default $<40\%$ or bakery target), the system surfaces an automated price adjustment recommendation:
   *«⚠️ Margin will erode to 38%! Recommended selling price: 2,600 ₽/kg (+150 ₽) to safeguard 50% margin»*.
5. **System:** presents toggle `[✓] Automatically update recipe prime costs` (checked by default).
6. **User:** verifies numbers and taps `[ Сохранить ]`.
7. **System:** initiates an atomic SQLite transaction:
   - updates ingredient record in table `ingredients`;
   - recalculates raw cost across 3 linked sub-recipes (Screen 2.5);
   - updates total prime cost, margin %, and net profit across 8 finished cakes (Screen 2.2);
   - commits within $\le 0.5$ seconds;
   - dispatches notification signal to the Daily Operations Dashboard (Screen 1.1).
8. **System:** triggers success toast *«Цены обновлены: 11 рецептур пересчитано»* and navigates back to Pantry catalog.

**Error Paths:**
- User disables toggle `[ ] Automatically update recipe prime costs` → System persists new raw material cost in Pantry but leaves cake recipe costs unchanged; affected cakes in the catalog receive a warning badge `⚠️ Material Price Surge`.
- SQLite transaction failure (low storage/disk error) → System triggers `ROLLBACK`, restores original values, and displays: *«Ошибка каскадного обновления. Данные рецептур сохранены без изменений»*.
- Zero linked recipes (`dependentRecipes.length === 0`) → block collapses to neutral banner: *«Ингредиент пока не используется в рецептах. Каскадный пересчет не требуется»*.

**Post-conditions:**
- All linked tech cards and dessert profiles reflect true updated food costs.
- Active customer orders (Screens 4.1/4.2) maintain their immutable cost snapshots (`snapshotCostRub`) and remain uncorrupted.
- Baker's net margin metrics remain protected against hidden inflation.

---

## Preconditions
- Linked sub-recipes or desserts exist in SQLite tables `recipe_items` / `product_parts`.
- New unit cost differs from the previously saved baseline.

---

## Acceptance Criteria
- [ ] **AC-1 (Reactive Cost Delta Preview):** Any change to raw purchase price calculates projected prime cost increases across dependent items within $\le 20$ ms without committing to disk.
- [ ] **AC-2 (Margin Erosion Projection):** Finished cake previews include projected margin erosion in percentage points assuming unchanged selling price (e.g. *«margin drops from 58% to 55% at current price»*).
- [ ] **AC-3 (Atomic SQLite Transaction):** Cascading recalculation executes inside an isolated transaction (`BEGIN TRANSACTION ... COMMIT`), updating fields `totalRawCostRub`, `primeCostRub`, `marginPercent`, and `netProfitRub` in $<500$ ms for up to 100 linked recipes.
- [ ] **AC-4 (Active Order Snapshot Isolation):** Cascading updates affect catalog recipes only. Booked/confirmed customer orders rely on immutable `snapshotCostRub` and are strictly excluded from automated price shifts.
- [ ] **AC-5 (Controllable Cascade Toggle):** Features a toggle `[✓] Automatically update recipe prime costs` (default `true`). When disabled, items receive flag `hasOutdatedRawCost = true` without modifying their costing sheets.
- [ ] **AC-6 (Kitchen Preview Ergonomics):** Displays the top 3 items sorted by highest monetary cost increase, accompanied by expandable link `[ Show N more items ▾ ]`.
- [ ] **AC-7 (Dashboard Synchronization):** Successful cascade triggers an inflation notice on the Daily Operations Dashboard (Screen 1.1).
- [ ] **AC-8 (Selling Price Defense Recommendation):** If a cake's recalculated margin dips below threshold (default $<40\%$), the system computes and displays a recommended selling price $P_{rec} = \frac{C_{prime, new}}{1 - M_{target}}$ with exact delta (e.g. *«Recommended price: 2,600 ₽/kg (+150 ₽) to maintain 50% margin»*).

---

## UI / UX Behavior
Screen: [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)
- Impact Container: `bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl p-4`.
- Headline: Medium weight `font-medium text-amber-900 dark:text-amber-200` stating exact number of affected sub-recipes and finished cakes.
- Item Rows: Monospaced numbers with struck-through previous price and bolded new price accompanied by delta `(+55 ₽)`.
- Recommended Price Badge: callout pill `bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 text-xs font-medium px-2 py-1 rounded-md mt-1 inline-block`.
- Master Toggle: Native iOS/Android `Switch` paired with descriptive label *«Automatically update recipe prime costs»*.
- Success Toast: `bg-emerald-600 text-white rounded-xl px-4 py-3 shadow-lg`.

---

## Data Contract

```typescript
export interface DependentRecipeImpact {
  recipeId: string;
  recipeName: string;
  recipeType: 'sub_recipe' | 'dessert';
  oldCostRub: number;
  newCostRub: number;
  deltaCostRub: number;
  oldMarginPercent?: number;
  newMarginPercent?: number;
  isMarginCritical?: boolean;
  recommendedSellingPriceRub?: number;
  recommendedPriceDeltaRub?: number;
}

export interface CascadeCalculationPreview {
  ingredientId: string;
  newUnitPriceRub: number;
  subRecipesCount: number;
  dessertsCount: number;
  totalAffectedCount: number;
  items: DependentRecipeImpact[];
}

export interface ExecuteCascadeRepriceParams {
  ingredientId: string;
  newUnitPriceRub: number;
  autoUpdateDependents: boolean;
}

export interface ExecuteCascadeRepriceResult {
  updatedSubRecipesCount: number;
  updatedDessertsCount: number;
  executionDurationMs: number;
  success: boolean;
}
```

---

## Out of Scope
- Automatic modification of customer selling prices — selling prices remain at the sole discretion of the baker on Screens 2.2 / 2.3.
- Adjusting sent client quotes in messaging apps — external visual cards represent binding quotes.
- Complex multi-threaded background workers — solo baker recipe databases (<100 items) calculate synchronously in milliseconds.

---

## Technical Notes
- Cascade SQL update structure:
  ```sql
  UPDATE sub_recipes 
  SET cost_rub = (
    SELECT SUM(ri.quantity * i.unit_price_rub) 
    FROM recipe_items ri 
    JOIN ingredients i ON ri.ingredient_id = i.id 
    WHERE ri.sub_recipe_id = sub_recipes.id
  )
  WHERE id IN (SELECT sub_recipe_id FROM recipe_items WHERE ingredient_id = :ingredientId);
  ```
- Optimistic UI updates in Zustand store preserve seamless 60 FPS transitions while committing asynchronously to SQLite.
- Transactional integrity guarantees full rollback if an exception occurs during batch execution.

---

## Related
- `[F-005] Composite Dessert Costing Engine`: [F-005-composite-dessert-costing-engine.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine.md)
- `[F-024] Pantry Inflation Cascade Repricing`: [F-024-pantry-inflation-cascade-repricing.md](file:///F:/F-024-pantry-inflation-cascade-repricing.md)
- `[F-028] Ingredient Pack Sizing & Kitchen Unit Cost Calculator`: [F-028-ingredient-pack-cost-calculator.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-028-ingredient-pack-cost-calculator.md)
- `[Screen 3.2] Ingredient Card & Price History`: [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)
