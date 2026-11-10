# [F-004] Sub-Recipe Matrix & Dessert Dependency Registry

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Desserts & Batches Catalog ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md)), Sub-Recipe Tech Card ([Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md)), Express Pan Scaler Calculator ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md))  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Priority:** High (Core of modular craft confectionery production and cascading prime costs)

---

## Intent
Enables pastry chefs to maintain a modular catalog of preparation components (sponge bases, creams, curds, mousses, soaking syrups) with automatic bake shrinkage/loss adjustments, standardized unit pricing per 100g and 1kg, and dynamic dependency mapping revealing every finished cake that utilizes the batch.

---

## Flow

**Trigger:** User switches the top segmented control on [Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md) to "Sub-Recipes" (`?tab=subrecipes`) or taps a preparation category chip.

**Happy Path (Sub-Recipe Review & Traceability Audit):**
1. **User:** taps `[ SUB-RECIPES ]` tab.
2. **System:** instantly ($<16$ ms) renders the batch catalog, retrieving preparation components with real-time recalculated batch cost and standardized unit rates ($/100$g and $/1$kg).
3. **User:** filters the view by tapping a category chip (e.g. `[Sponges]`).
4. **System:** renders sponge cake cards featuring key culinary specifications:
   - *Chocolate Chiffon Sponge*;
   - Yield after baking: `650 g` (factoring 10% oven shrinkage);
   - Batch prime cost: `320.00 ₽` (`49.23 ₽ / 100 g`);
   - Dependency matrix: `🔗 Used in: "Snickers", "Prague", "Truffle"` (3 cakes total).
5. **User:** taps `[ 📐 Scale Pan (16➔22) ]` on the sponge card.
6. **System:** opens Pan Scaler ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md)) pre-populated with ingredients and target dimension formulas.
7. **User:** on *«Whipping Cream Cheese Frosting 33%»*, notices an inflation warning: `⚠️ Raw goods price jumped: Cream 33% (+18%), Cream Cheese (+12%)` and taps `[ 📋 Open Tech Card ]`.
8. **System:** transitions to the technical card editor ([Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md)) to audit updated cost-per-gram values.

**Error Paths:**
- Sub-recipe catalog is empty → renders an inviting empty state: *«You have no saved sub-recipes. Create a signature frosting or sponge to assemble cakes in 1 click»* with a CTA `[ ➕ Create First Sub-Recipe ]`.
- Sub-recipe is unlinked → displays a neutral badge `⚪ Unattached Component (Not included in any finished cakes)`.
- Attempting to hard-delete an active sub-recipe → SQLite blocks the deletion via `FOREIGN KEY ... ON DELETE RESTRICT`. The app displays a protective confirmation dialog listing blocking parent desserts (*«Cannot delete Cream Cheese Frosting: it is used in 7 cakes ("Red Velvet", "Carrot Cake", etc.). Physical deletion is blocked to prevent breaking dessert costing models. Would you like to archive it instead?»*) and offers the safe alternative `[ 📦 Archive Sub-Recipe ]` (`is_archived = true`).

**Post-conditions:**
- The baker knows the precise cost per gram of every modular component.
- Updating any sub-recipe's cost cascades through all dependent finished cakes.

---

## Preconditions
- Local SQLite database initialized, tables `sub_recipes`, `sub_recipe_ingredients`, `dessert_components` ready.
- Basic grocery items present in the Pantry (flour, sugar, eggs, butter, cream).

---

## Acceptance Criteria
- [ ] **AC-1:** Toggling between «Finished Desserts» and «Sub-Recipes» on [Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md) executes with zero screen flash in $<16$ ms.
- [ ] **AC-2:** Sub-recipe cards display: name, category, net yield weight after shrinkage (g/ml), batch prime cost, standardized price per 100g, and price per 1kg.
- [ ] **AC-3:** Sub-recipe cards render a live dependency string `🔗 Used in: [Cake Names]`. Tapping a cake name navigates directly to its costing screen [Screen 2.2].
- [ ] **AC-4:** Horizontal category filter chips (`All`, `Sponges`, `Creams`, `Fillings`, `Mousses`, `Syrups`, `Decor`) filter locally without remote calls.
- [ ] **AC-5:** Cards display an inflation warning badge if raw grocery prices shifted upwards in the past 14 days.
- [ ] **AC-6:** Tapping `[ 📐 Scale Pan (16➔22) ]` launches [Screen 5.3 Pan Scaler](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md) with preloaded ingredient quantities.
- [ ] **AC-7 (Referential integrity guard & Archiving):** Active sub-recipes linked to existing cakes cannot be physically deleted due to SQLite `FOREIGN KEY ... ON DELETE RESTRICT`. The user is offered soft archiving (`is_archived = true`), removing the item from future creation pickers while preserving historic quotes and costing models.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/desserts-catalog-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md)
- Active segmented button «Sub-Recipes» displays high-contrast active state.
- Yield output weight is highlighted in bold (e.g. **Yield: 650 g**).
- All touch targets satisfy the kitchen requirement of $\ge 48 \times 48$ dp.
- The floating action button (FAB) label shifts to `[ ➕ NEW BATCH ]` and routes to [Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md).

---

## Data Contract

```typescript
export type SubRecipeCategory = 
  | 'Sponges' 
  | 'Creams' 
  | 'Fillings' 
  | 'Mousses' 
  | 'Syrups' 
  | 'Decor';

export interface SubRecipeListItem {
  id: string;                         // UUID
  name: string;                       // "Chocolate Chiffon Sponge"
  category: SubRecipeCategory;        // "Sponges"
  outputWeightGrams: number;          // 650 (net yield with shrinkage)
  costRub: number;                    // 320.00 (batch prime cost)
  costPer100gRub: number;             // 49.23
  costPerKgRub: number;               // 492.31
  linkedDessertsCount: number;        // 3
  linkedDessertNames: string[];       // ["Snickers", "Prague", "Truffle"]
  hasInflationWarning: boolean;       // true if raw groceries surged
  isArchived: boolean;                // true if sub-recipe is archived
  updatedAt: string;                  // ISO 8601
}

export interface SubRecipeDependencyCheckResponse {
  canDelete: boolean;
  blockingDesserts: Array<{ id: string; name: string }>;
}
```

---

## Out of Scope
- Thermodynamic oven heat dissipation and humidity simulations (handled via user-defined shrinkage %).
- Raw ingredient creation (handled inside the Pantry [Screen 3.1]).
- Video step-by-step masterclasses.

---

## Technical Notes
- Storage: SQLite tables `sub_recipes` and `sub_recipe_ingredients`.
- Relations & Integrity: Many-to-Many mapping to `desserts` via join table `dessert_components`. Hard delete is blocked at SQLite schema level: `FOREIGN KEY (sub_recipe_id) REFERENCES sub_recipes(id) ON DELETE RESTRICT`.
- Soft Delete: Archived sub-recipes are marked with `is_archived = 1`, hiding them from recipe builder drop-downs [Screen 2.2] while preserving complete order and costing history.
- Query Optimization: Cost per 100g is cached in a indexed column `cost_per_100g` and maintained via SQLite triggers.

---

## Related
- [`[F-003] Dessert Catalog, Margin Monitoring & Inflation Alerts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor-en.md)
- [`[F-005] Dual Pricing & Weight Tolerance Breakdown`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md)
- [`[Screen 2.1] Desserts & Batches Catalog`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md)
- [`[Screen 2.5] Sub-Recipe Tech Card & Yield Loss`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md)
- [`[Screen 5.3] Express Pan Scaler Calculator (16➔22 cm)`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md)
