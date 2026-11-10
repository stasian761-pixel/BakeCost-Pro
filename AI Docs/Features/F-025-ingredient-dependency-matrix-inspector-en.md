# [F-025] Pantry Ingredient Dependency Matrix & Cross-Filter (Pantry Ingredient Dependency Matrix & Cross-Filter)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.1 (Pantry Inventory & Price Tracker)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 2.1 (Desserts Showcase)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md), [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md), [Screen 2.4 (Sub-Recipes Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md), [Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md)

---

## Intent
Enables bakers to tap the interactive `[ 🔗 In N desserts ]` badge on any pantry card to immediately inspect its dependency hierarchy (which sub-recipes and finished cakes utilize the item, its prime cost percentage contribution, and its margin sensitivity), accompanied by 1-tap navigation into linked tech cards.

---

## Flow

**Trigger:** The baker taps the dependency badge `[ 🔗 In 8 desserts ]` on an ingredient card in the Pantry [Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md).

**Happy Path (Inspect Butter Usage Across Catalog & Navigate to Recipe):**
1. **User:** taps the `[ 🔗 In 8 desserts ]` badge on the "Pure Butter 82.5%" card.
2. **System:** triggers a subtle tactile haptic vibration and slides up a Bottom Sheet modal titled "Raw Material Usage Matrix: Pure Butter 82.5%".
3. **System:** organizes associations into two distinct tiers:
   - **Sub-Recipes (3 components):**
     - *Cream Cheese Frosting:* 350 g per batch (represents **42%** of component prime cost);
     - *Chocolate Ganache:* 120 g per batch (represents **18%**);
     - *Sablé Tart Crust:* 200 g per batch (represents **31%**).
   - **Finished Cakes (5 products incorporating these components):**
     - *Snickers Cake (2.2 kg)* — contains Frosting & Ganache (total 470 g butter per cake);
     - *Red Velvet Cake (1.8 kg)* — contains Frosting (350 g butter);
     - *Carrot Bento Cake (450 g)* — contains Frosting (110 g butter);
     - *Lemon Tart (6 pcs)* — contains Sablé crust;
     - *Chocolate Cupcakes (12 pcs)* — piped frosting swirl.
4. **User:** taps the "Snickers Cake" row.
5. **System:** closes the bottom sheet and opens [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) pre-loaded with the Snickers Cake tech card for detailed recipe adjustment.

**Error Paths:**
- Ingredient is unassigned across recipes → card badge displays muted state `🔗 Not in use`. Tapping opens bottom sheet: *"This ingredient is not yet included in any recipe. You can add it when creating a sub-recipe or cake"* with CTA `[ ➕ Use in New Recipe ]`.
- User taps an archived dessert in the list → System presents a badge *"Dessert is archived"* and displays read-only details with an unarchive option.

**Post-conditions:**
- The baker understands the comprehensive technological reach of the raw good, mitigating risks when switching vendors or facing supplier shortages.

---

## Preconditions
- SQLite schema populated with `ingredients`, `sub_recipe_ingredients`, `sub_recipes`, `product_parts`, and `products`.
- Ingredient record exists with a valid primary key `id`.

---

## Acceptance Criteria
- [ ] **AC-1 (Touch Target & Interactive Badge):** Each pantry card displays `[ 🔗 In N desserts ]` (or `🔗 Not in use`) with bounds $\ge 48 \times 48$ dp.
- [ ] **AC-2 (Two-Tier Dependency Representation):** The bottom sheet categorizes connections into:
  - *Direct Sub-Recipes* showing batch quantities and cost percentage share;
  - *Finished Products* showing gross ingredient weight consumed per completed dessert.
- [ ] **AC-3 (Single-Tap Cross Navigation):** Tapping any sub-recipe launches [Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md); tapping any cake launches [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md).
- [ ] **AC-4 (Cost Contribution Calculation):** Ingredient percentage share in recipe prime cost evaluates via:
  $$\text{Share}\% = \frac{W_{ingredient} \times P_{unit}}{C_{recipe\_total}} \times 100\%$$
- [ ] **AC-5 (Graph Traversal Performance):** Recursive foreign key lookup in SQLite finishes in $<20$ ms.
- [ ] **AC-6 (In-Sheet Fast Filter):** Includes a quick filter search bar within the sheet if items exceed 15 linked recipes.

---

## UI / UX Behavior
Screen: `ai_docs/screens/pantry-catalog-screen-en.md`
- Card badge: `bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-xs font-semibold px-2.5 py-1 rounded-full flex-row items-center space-x-1`.
- Bottom Sheet: `@gorhom/bottom-sheet` modal with snap points `snapPoints={['50%', '85%']}` and swipe-down dismissal.
- Section dividers: `border-b border-neutral-100 dark:border-neutral-800`.
- Cost percentage chip: `bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-xs px-2 py-0.5 rounded font-mono font-bold`.

---

## Data Contract

```typescript
export interface IngredientUsageSubRecipe {
  subRecipeId: string;
  name: string;
  category: string;
  quantityUsed: number;       // e.g. 350 (g)
  costContributionRub: number;// e.g. 315.00 ₽
  costPercentage: number;     // e.g. 42.0 (%)
}

export interface IngredientUsageDessert {
  dessertId: string;
  name: string;
  category: string;
  totalQuantityInProduct: number; // e.g. 470 (g)
  totalCostInProductRub: number;  // e.g. 423.00 ₽
  isArchived: boolean;
}

export interface IngredientDependencyTree {
  ingredientId: string;
  ingredientName: string;
  unitType: 'gram' | 'ml' | 'piece' | 'meter';
  totalActiveDessertsCount: number;
  subRecipes: IngredientUsageSubRecipe[];
  desserts: IngredientUsageDessert[];
}
```

---

## Out of Scope
- Inline editing of recipe batch formulations directly inside the dependency tree bottom sheet — inspection and routing only.
- Global Find & Replace to swap an ingredient with an alternative across all recipes simultaneously — planned for PRO v2.

---

## Technical Notes
- Dependency graph SQL query:
  ```sql
  SELECT DISTINCT p.id, p.name, p.category, p.is_archived
  FROM products p
  JOIN product_parts pp ON pp.product_id = p.id
  JOIN sub_recipe_ingredients sri ON sri.sub_recipe_id = pp.sub_recipe_id
  WHERE sri.ingredient_id = ?
  UNION
  SELECT DISTINCT p.id, p.name, p.category, p.is_archived
  FROM products p
  JOIN direct_product_ingredients dpi ON dpi.product_id = p.id
  WHERE dpi.ingredient_id = ?;
  ```
- Cached in component state upon modal activation to avoid redundant disk I/O.

---

## Related
- `[F-004] Sub-Recipe Matrix Registry`: [F-004-sub-recipe-matrix-registry-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry-en.md)
- `[F-023] Pantry Inventory & Unit Cost Engine`: [F-023-pantry-unit-cost-catalog-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog-en.md)
- `[F-024] Pantry Inflation Tracker & Cascading Repricing Banner`: [F-024-pantry-inflation-cascade-repricing-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-024-pantry-inflation-cascade-repricing-en.md)
- `[Screen 3.1] Pantry Inventory & Price Tracker`: [pantry-catalog-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)
