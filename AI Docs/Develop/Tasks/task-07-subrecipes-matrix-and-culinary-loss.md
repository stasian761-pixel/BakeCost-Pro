# Task 07: Sub-Recipes Matrix, Culinary Technological Losses & Tech Card Forking

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Build the culinary sub-recipe tech card engine (Screen 2.5), mathematical loss modeling for oven shrinkage (+10%) and dome trimming (+12%), two-level reverse search (F-019), sub-recipe inflation auditing (F-020), and 1-tap tech card variant cloning/forking (F-021).  
> **Related Documents:**  
> * 📄 [PRD F-004 (Sub-Recipe Matrix Registry): Features/F-004-sub-recipe-matrix-registry.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry.md)  
> * 📄 [PRD F-019 (Reverse Ingredient Search Engine): Features/F-019-reverse-ingredient-search-engine.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-019-reverse-ingredient-search-engine.md)  
> * 📄 [PRD F-020 (Sub-Recipe Inflation Audit Repricing): Features/F-020-subrecipe-inflation-audit-repricing.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing.md)  
> * 📄 [PRD F-021 (Tech Card Cloning & Forking): Features/F-021-subrecipe-cloning-variant-forking.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-021-subrecipe-cloning-variant-forking.md)  
> * 📄 [Screen 2.5 (Sub-Recipe Tech Card): Screens/sub-recipe-tech-card-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md)  
> * 📄 [Screen 2.1 (Catalog): Screens/desserts-catalog-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)  
> * 📄 [Table Spec 07 (Sub-recipes): Develop/Data Base/07-sub-recipes.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data Base/07-sub-recipes.md)  
> * 📄 [Table Spec 08 (Sub-recipe Items): Develop/Data Base/08-sub-recipe-items.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data Base/08-sub-recipe-items.md)  

---

## 1. Goal & Business Context

The single greatest source of hidden financial loss in artisanal baking is calculating food cost based on **raw ingredient weight (gross)** rather than **usable yield weight (net)**. 

When baking a classic sponge cake:
1. **Oven Shrinkage ($K_{bake}$):** 8% to 12% of water evaporates in the oven (standard: **10%**).
2. **Dome Leveling & Crust Trimming ($K_{trim}$):** To assemble a level cake, the baker cuts off the browned crusts and domed top, discarding 10% to 15% of mass (standard: **12%**).

A raw batter weighing $680\text{ g}$ costing $123.90\text{ ₽}$ yields only $539\text{ g}$ of net usable sponge layers. A baker calculating cost nominally concludes the sponge costs $18.22\text{ ₽} / 100\text{g}$, whereas the actual net cost is $22.99\text{ ₽} / 100\text{g}$—a **$+26.1\%$ hidden undercosting error**.

Task 07 establishes the culinary physics and modular sub-recipe foundation:
1. **Culinary Loss Accounting (Screen 2.5):** Exact physical modeling of thermal shrinkage and mechanical trimming with zero double-counting of raw ingredient expenses.
2. **Sub-Recipe Matrix Registry (F-004):** Modular registry for sponges, buttercreams, confits, mousses, and soaking syrups with standardized pricing per $100\text{g}$ and per $1\text{kg}$.
3. **Two-Level Reverse Dependency Search (F-019):** Instant lookup revealing what semi-finished components use a given ingredient and what finished cakes assemble those components.
4. **Inflation Auditing (F-020):** Visual audit tracking component cost creep over time.
5. **Tech Card Cloning & Variant Forking (F-021):** One-tap cloning of proven formulas (e.g., *«Ванильный бисквит»* $\to$ *«Шоколадный бисквит»*), copying all ingredient items and loss percentages in an atomic transaction.

---

## 2. Architectural Solution & Technical Specification

### 2.1. Mathematical Culinary Loss Model

$$\text{Gross Weight } W_{gross} = \sum_{i=1}^n W_{gross, i}$$

$$\text{Post-Thermal Weight } W_{post\_thermal} = W_{gross} \times \left(1 - \frac{K_{bake}}{100}\right)$$

$$\text{Net Usable Yield } W_{net} = W_{post\_thermal} \times \left(1 - \frac{K_{trim}}{100}\right)$$

$$\text{Total Batch Financial Cost } C_{batch} = \sum_{i=1}^n \left(W_{gross, i} \times \text{cost\_per\_unit}_i\right)$$

$$\text{True Net Cost per 100g} = \frac{C_{batch}}{W_{net}} \times 100$$

$$\text{Nominal Cost per 100g (Ignoring Losses)} = \frac{C_{batch}}{W_{gross}} \times 100$$

$$\text{Hidden Cost Gap } \Delta \% = \frac{\text{True Net Cost} - \text{Nominal Cost}}{\text{Nominal Cost}} \times 100$$

```mermaid
flowchart TD
    subgraph INGREDIENTS ["Raw Mix (Gross)"]
        I1["Flour: 150g (9.00 ₽)"]
        I2["Sugar: 150g (11.25 ₽)"]
        I3["Eggs (4 pcs): 260g (60.00 ₽)"]
        I4["Butter 82.5%: 120g (43.65 ₽)"]
    end

    INGREDIENTS --> RawBatch["Gross Weight: 680g<br/>Batch Cost: 123.90 ₽"]
    RawBatch -->|"-10% Moisture Evaporation (-68g)"| Baked["Baked Sponge: 612g"]
    Baked -->|"-12% Dome Leveling & Crust Trimming (-73g)"| NetYield["Net Usable Sponge: 539g"]

    NetYield --> CalcTrue["True Cost: 22.99 ₽ / 100g<br/>(229.90 ₽ / 1kg)"]
    RawBatch -.->|"Blind Calculation (Ignoring losses)"| CalcFls["Nominal Cost: 18.22 ₽ / 100g<br/>(-26.1% CASH LOSS ERROR!)"]
```

---

### 2.2. Sub-Recipe Calculation Engine

```typescript
// src/services/culinary/SubRecipeCalculator.ts
export interface RawIngredientItem {
  ingredientId: string;
  name: string;
  unitType: 'g' | 'ml' | 'pcs' | 'm';
  grossWeightOrQty: number;
  costPerUnit: number;
  pieceWeightG?: number; // e.g. 65g for C0 egg
}

export interface SubRecipeCalculationResult {
  totalGrossWeightG: number;
  postThermalWeightG: number;
  outputNetWeightG: number;
  totalBatchCostRub: number;
  costPer100gRub: number;
  costPer1kgRub: number;
  nominalCostPer100gRub: number;
  hiddenLossPercent: number;
}

export class SubRecipeCalculator {
  /**
   * Computes precise yields and true net unit cost
   */
  static calculate(
    items: RawIngredientItem[],
    bakeLossPct: number = 0.0,
    trimLossPct: number = 0.0
  ): SubRecipeCalculationResult {
    let totalGrossWeightG = 0;
    let totalBatchCostRub = 0;

    for (const item of items) {
      let weightG = item.grossWeightOrQty;

      // Piece unit conversion (e.g., eggs, vanilla pods)
      if (item.unitType === 'pcs') {
        const standardPieceG = item.pieceWeightG ?? 55.0;
        weightG = item.grossWeightOrQty * standardPieceG;
      }

      totalGrossWeightG += weightG;
      totalBatchCostRub += item.grossWeightOrQty * item.costPerUnit;
    }

    // Physical culinary shrinkage
    const postThermalWeightG = totalGrossWeightG * (1 - bakeLossPct / 100);
    const outputNetWeightG = Math.max(0.001, postThermalWeightG * (1 - trimLossPct / 100));

    // True net unit cost
    const costPer100gRub = (totalBatchCostRub / outputNetWeightG) * 100;
    const costPer1kgRub = costPer100gRub * 10;

    // Nominal cost comparison
    const nominalCostPer100gRub = totalGrossWeightG > 0 ? (totalBatchCostRub / totalGrossWeightG) * 100 : 0;
    const hiddenLossPercent = nominalCostPer100gRub > 0
      ? ((costPer100gRub - nominalCostPer100gRub) / nominalCostPer100gRub) * 100
      : 0;

    return {
      totalGrossWeightG: Math.round(totalGrossWeightG * 10) / 10,
      postThermalWeightG: Math.round(postThermalWeightG * 10) / 10,
      outputNetWeightG: Math.round(outputNetWeightG * 10) / 10,
      totalBatchCostRub: Math.round(totalBatchCostRub * 100) / 100,
      costPer100gRub: Math.round(costPer100gRub * 100) / 100,
      costPer1kgRub: Math.round(costPer1kgRub * 100) / 100,
      nominalCostPer100gRub: Math.round(nominalCostPer100gRub * 100) / 100,
      hiddenLossPercent: Math.round(hiddenLossPercent * 10) / 10,
    };
  }
}
```

---

### 2.3. Tech Card Forking & Two-Level Reverse Search

```typescript
// src/services/culinary/SubRecipeService.ts
import { DatabaseBootstrapService } from '@/database/bootstrap';
import { 
  subRecipesTable, 
  subRecipeItemsTable, 
  dessertsTable, 
  dessertComponentsTable,
  ingredientsTable 
} from '@/database/schema';
import { eq, inArray } from 'drizzle-orm';

export interface ReverseDependencyTree {
  subRecipes: { id: string; name: string }[];
  desserts: { id: string; name: string }[];
}

export class SubRecipeService {
  /**
   * Clones a tech card with all nested items and loss percentages
   */
  static async forkSubRecipe(sourceSubRecipeId: string, newName?: string): Promise<string> {
    const db = await DatabaseBootstrapService.initialize();

    return await db.transaction(async (tx) => {
      // 1. Fetch source record
      const [source] = await tx
        .select()
        .from(subRecipesTable)
        .where(eq(subRecipesTable.id, sourceSubRecipeId));

      if (!source) throw new Error('Source sub-recipe not found');

      // 2. Insert forked clone
      const newId = crypto.randomUUID();
      await tx.insert(subRecipesTable).values({
        id: newId,
        userId: source.userId,
        name: newName || `${source.name} (Копия)`,
        category: source.category,
        bakeLossPct: source.bakeLossPct,
        trimLossPct: source.trimLossPct,
        outputNetWeightG: source.outputNetWeightG,
        costPer100gRub: source.costPer100gRub,
        totalBatchCostRub: source.totalBatchCostRub,
      });

      // 3. Clone all ingredients in identical item_order
      const items = await tx
        .select()
        .from(subRecipeItemsTable)
        .where(eq(subRecipeItemsTable.subRecipeId, sourceSubRecipeId));

      for (const item of items) {
        await tx.insert(subRecipeItemsTable).values({
          id: crypto.randomUUID(),
          subRecipeId: newId,
          ingredientId: item.ingredientId,
          grossWeightG: item.grossWeightG,
          itemOrder: item.itemOrder,
        });
      }

      return newId;
    });
  }

  /**
   * Two-level reverse search: ingredient -> sub-recipes -> finished cakes
   */
  static async getReverseDependencies(ingredientId: string): Promise<ReverseDependencyTree> {
    const db = await DatabaseBootstrapService.initialize();

    // Level 1: Find sub-recipes containing this ingredient
    const linkedItems = await db
      .select({ subRecipeId: subRecipeItemsTable.subRecipeId })
      .from(subRecipeItemsTable)
      .where(eq(subRecipeItemsTable.ingredientId, ingredientId));

    const subRecipeIds = linkedItems.map((i) => i.subRecipeId);
    let subRecipes: { id: string; name: string }[] = [];

    if (subRecipeIds.length > 0) {
      subRecipes = await db
        .select({ id: subRecipesTable.id, name: subRecipesTable.name })
        .from(subRecipesTable)
        .where(inArray(subRecipesTable.id, subRecipeIds));
    }

    // Level 2: Find finished cakes containing either the direct ingredient or any linked sub-recipe
    const directCakeComponents = await db
      .select({ dessertId: dessertComponentsTable.dessertId })
      .from(dessertComponentsTable)
      .where(eq(dessertComponentsTable.ingredientId, ingredientId));

    let indirectCakeComponents: { dessertId: string }[] = [];
    if (subRecipeIds.length > 0) {
      indirectCakeComponents = await db
        .select({ dessertId: dessertComponentsTable.dessertId })
        .from(dessertComponentsTable)
        .where(inArray(dessertComponentsTable.subRecipeId, subRecipeIds));
    }

    const cakeIds = Array.from(
      new Set([...directCakeComponents.map((c) => c.dessertId), ...indirectCakeComponents.map((c) => c.dessertId)])
    );

    let desserts: { id: string; name: string }[] = [];
    if (cakeIds.length > 0) {
      desserts = await db
        .select({ id: dessertsTable.id, name: dessertsTable.name })
        .from(dessertsTable)
        .where(inArray(dessertsTable.id, cakeIds));
    }

    return { subRecipes, desserts };
  }
}
```

---

## 3. Step-by-Step Implementation Plan

### Step 1: Sub-Recipe Tech Card Screen UI (`app/(modals)/sub-recipe-edit.tsx`)
- Header with category selector (`Бисквиты`, `Кремы`, `Начинки/Конфи`, `Муссы`, `Пропитки`).
- Category selection automatically sets loss defaults:
  - Sponge: `[✓] Упёк 10%`, `[✓] Срезка 12%`.
  - Confit/Fruit: `[✓] Уварка 10%`.
  - Cream: `[✓] Потери в деже 3%`.
- Ingredient list with $\pm 10\text{g}$ / $\pm 25\text{g}$ steppers and direct numeric entry.

### Step 2: "Aha!" Economic Callout Widget
- Render sticky summary footer showing:
  - Net Usable Yield ($W_{net}$);
  - Cost per $100\text{g}$ and per $1\text{kg}$;
  - Dynamic alert chip: *«Без учета потерь себестоимость была бы 18.22 ₽/100г. Реальная: 22.99 ₽/100г (+26.1% скрытых потерь)»*.

### Step 3: Directed Acyclic Graph (DAG) Cycle Guard
- Implement cycle detection algorithm. Before saving a sub-recipe that references another sub-recipe, verify that no circular loops ($A \to B \to A$) exist.

### Step 4: Tech Card Forking & Reverse Dependency Inspector
- Add `[ Клонировать техкарту ]` action sheet item on Screen 2.5 invoking `SubRecipeService.forkSubRecipe()`.
- Add tab/modal displaying reverse dependency tree for any ingredient or sub-recipe.

---

## 4. Edge Cases & Resilience Engineering

| Edge Case Scenario | Risk / Failure Mode | Engineering Mitigation |
| :--- | :--- | :--- |
| **Sum of loss percentages $\ge 100\%$ ($K_{bake} + K_{trim} \ge 100$)** | Negative net weight; division by zero; negative cost price. | Enforced by SQLite check constraint `check_sub_recipe_losses` (`bake_loss_pct < 100 AND trim_loss_pct < 100`) and UI steppers capped at 40%. |
| **User enters piece units without specifying piece weight** | Eggs counted as 1g instead of 55–65g, distorting batter yield. | Calculation defaults piece units to $55.0\text{ g}$ when `pieceWeightG` is null, preventing catastrophic density skew. |
| **Deleting a sub-recipe that is assembled into a showcase cake** | Cake calculations break or produce SQL foreign key errors. | Foreign key constraint on `dessert_components.sub_recipe_id` is set to `ON DELETE RESTRICT`. UI prompts soft archiving instead of hard delete. |
| **Multi-stage addition of same ingredient (e.g. sugar in batter + sugar in meringue)** | Unique constraint `UNIQUE(sub_recipe_id, ingredient_id)` fails. | Schema utilizes step order uniqueness `UNIQUE(sub_recipe_id, item_order)`, permitting the same ingredient in multiple preparation stages. |

---

## 5. Acceptance Criteria & Definition of Done

### Acceptance Criteria
- [ ] **AC-1 (Yield Loss Formula):** Given 680g raw ingredients with 10% oven shrinkage and 12% dome trimming, the engine accurately computes net yield as $539\text{ g} \pm 0.5\text{ g}$.
- [ ] **AC-2 (True Net Cost per 100g):** The cost per 100g reflects total raw expense divided by net usable yield, displaying the $+26.1\%$ hidden loss indicator.
- [ ] **AC-3 (Loss Category Presets):** Selecting category *«Бисквиты»* automatically sets bake loss to 10% and trim loss to 12%.
- [ ] **AC-4 (Multi-Stage Addition):** A baker can add sugar twice into the same recipe under different `item_order` indices without database constraint errors.
- [ ] **AC-5 (Tech Card Forking):** Tapping `[ Клонировать ]` duplicates the recipe and all items in $<30$ ms without mutating the original card.
- [ ] **AC-6 (Reverse Search):** Given an ingredient, the search returns both direct sub-recipes and all top-level showcase cakes assembling those sub-recipes in $<15$ ms.

### Definition of Done (DoD)
1. 100% automated test coverage for `SubRecipeCalculator` culinary math.
2. Cycle detection guard prevents infinite loops during recursive sub-recipe nesting.
3. Sub-recipe tech card modal conforms strictly to Kitchen UI touch targets ($\ge 48 \times 48$ dp).
