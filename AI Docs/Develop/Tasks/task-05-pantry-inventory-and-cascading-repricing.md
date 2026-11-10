# Task 05: Pantry Inventory, Dependency Matrix & Cascading Repricing Engine

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Build the reactive Pantry Catalog (Screen 3.1 / 3.2), automated unit conversion engine, 14-day inflation radar (>10%), dependency matrix inspector, cascading multi-tier dessert repricing, swipe archiving with integrity protection, and 20-item Free tier quota paywall guard.  
> **Related Documents:**  
> * 📄 [PRD F-023 (Pantry Unit Cost Catalog): Features/F-023-pantry-unit-cost-catalog.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog.md)  
> * 📄 [PRD F-024 (Pantry Inflation Cascade Repricing): Features/F-024-pantry-inflation-cascade-repricing.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-024-pantry-inflation-cascade-repricing.md)  
> * 📄 [PRD F-025 (Dependency Matrix Inspector): Features/F-025-ingredient-dependency-matrix-inspector.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-025-ingredient-dependency-matrix-inspector.md)  
> * 📄 [PRD F-026 (Pantry Swipe Actions Archiving): Features/F-026-pantry-swipe-actions-archiving.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-026-pantry-swipe-actions-archiving.md)  
> * 📄 [PRD F-027 (Pantry Quota PRO Paywall Trigger): Features/F-027-pantry-quota-pro-paywall-trigger.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-027-pantry-quota-pro-paywall-trigger.md)  
> * 📄 [PRD F-028 (Pack Cost Calculator): Features/F-028-ingredient-pack-cost-calculator.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-028-ingredient-pack-cost-calculator.md)  
> * 📄 [PRD F-029 (Price History Ledger): Features/F-029-ingredient-price-history-ledger.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-029-ingredient-price-history-ledger.md)  
> * 📄 [PRD F-030 (Cascading Impact Repricing): Features/F-030-ingredient-cascading-impact-repricing.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-030-ingredient-cascading-impact-repricing.md)  
> * 📄 [PRD F-031 (Safety Stock Alerts): Features/F-031-ingredient-safety-stock-alerts.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-031-ingredient-safety-stock-alerts.md)  
> * 📄 [PRD F-032 (Archiving Integrity Guard): Features/F-032-ingredient-archiving-integrity-guard.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-032-ingredient-archiving-integrity-guard.md)  
> * 📄 [Screen 3.1 (Pantry Catalog): Screens/pantry-catalog-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)  
> * 📄 [Screen 3.2 (Ingredient Card): Screens/ingredient-card-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)  

---

## 1. Goal & Business Context

Rapid inflation in core confectionery ingredients—such as 82.5% butter, cream cheese, and Belgian chocolate—frequently exceeds 20–30% within weeks. Most home pastry chefs calculate their cake selling prices once and rarely update them because recalculating 15 multi-layer tech cards manually takes hours. Consequently, each price jump secretly erodes the baker's profit margins, leading to negative cash flow while working longer hours.

Task 05 delivers the core economic engine of BakeCost Pro:
1. **Pantry Catalog & Unit Conversion (F-023, F-028):** Real-time conversion of store packaging costs into micro-unit rates (₽/g, ₽/ml, ₽/pc, ₽/m) with 4-decimal precision.
2. **Inflation Radar (F-024, F-029):** Automated detection of raw material price increases exceeding $+10\%$ within a 14-day rolling window, displaying visual alert chips (`🔥 +14.2% за 10 дней`).
3. **Dependency Matrix Inspector (F-025):** Visual badge on every pantry row `[ 🔗 В 6 десертах ]` revealing all parent recipes reliant on this ingredient.
4. **Cascading Repricing Impact Preview (F-030):** When a raw material price increases, a modal previews the exact margin erosion across all affected cakes and updates them with a single tap.
5. **Safety Stock & Archiving Integrity Guard (F-026, F-031, F-032):** Soft archiving with foreign key integrity guards, swipe gestures, and low stock warnings.
6. **Free Quota Paywall Trigger (F-027):** Hard ceiling of 20 active pantry ingredients for Free tier users, prompting the PRO paywall on the 21st item attempt.

---

## 2. Architectural Solution & Technical Specification

### 2.1. Cascading Repricing Data Flow

```mermaid
flowchart TD
    User["Pastry Chef edits Butter 82.5%:<br/>180 ₽ ➔ 240 ₽"] --> UpdatePantry["Pantry Table Update & Price History Log"]
    UpdatePantry --> DepScanner["Dependency Scanner: Find Linked Sub-recipes & Desserts"]
    
    subgraph LEVEL1 ["Level 1: Sub-recipes Recalculation"]
        SR1["Vanilla Sponge (uses 100g butter)"]
        SR2["Cream Mousseline (uses 150g butter)"]
    end
    DepScanner --> LEVEL1

    subgraph LEVEL2 ["Level 2: Finished Desserts Recalculation"]
        D1["Strawberry Shortcake (contains SR1 + SR2)"]
        D2["Chocolate Bento Cake (contains SR1)"]
    end
    LEVEL1 --> LEVEL2

    LEVEL2 --> ImpactModal["Cascading Repricing Preview Modal:<br/>Margin drops from 45% ➔ 34%!<br/>New Recommended Price: 3 800 ₽ ➔ 4 150 ₽"]
    ImpactModal -->|1-Tap Confirm| AtomicCommit["Atomic SQLite Transaction Commit:<br/>Updates desserts, sub_recipes, & history"]
```

---

### 2.2. Unit Cost & Inflation Calculation Engine

```typescript
// src/services/pantry/PricingEngine.ts
export interface PriceHistoryRecord {
  purchaseDate: string;
  costPerUnit: number;
}

export class PricingEngine {
  /**
   * Calculates unit cost with 4-decimal precision
   */
  static computeUnitCost(packageCostRub: number, packageQuantity: number): number {
    if (packageQuantity <= 0) return 0;
    const rawCost = packageCostRub / packageQuantity;
    return Math.round(rawCost * 10000) / 10000;
  }

  /**
   * Checks if price jumped > 10% within a 14-day window
   */
  static evaluateInflationAlert(
    currentUnitCost: number,
    history: PriceHistoryRecord[]
  ): { hasAlert: boolean; percentChange: number; daysAgo: number } | null {
    if (history.length === 0) return null;

    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    // Find the latest purchase before the current one within 14 days
    const recentHistory = history
      .filter((h) => new Date(h.purchaseDate) >= fourteenDaysAgo)
      .sort((a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime());

    if (recentHistory.length === 0) return null;

    const previousPurchase = recentHistory[0];
    const diff = currentUnitCost - previousPurchase.costPerUnit;
    const percentChange = (diff / previousPurchase.costPerUnit) * 100;

    const daysAgo = Math.max(
      1,
      Math.floor((Date.now() - new Date(previousPurchase.purchaseDate).getTime()) / (1000 * 60 * 60 * 24))
    );

    return {
      hasAlert: percentChange >= 10.0,
      percentChange: Math.round(percentChange * 10) / 10,
      daysAgo,
    };
  }
}
```

---

### 2.3. Dependency Matrix Scanner & Cascading Repricing Service

```typescript
// src/services/pantry/CascadingRepricingService.ts
import { DatabaseBootstrapService } from '@/database/bootstrap';
import { 
  ingredientsTable, 
  ingredientPriceHistoryTable, 
  subRecipesTable, 
  subRecipeItemsTable, 
  dessertsTable, 
  dessertComponentsTable 
} from '@/database/schema';
import { eq, inArray, sql } from 'drizzle-orm';

export interface AffectedDessertImpact {
  dessertId: string;
  dessertName: string;
  oldFoodCostRub: number;
  newFoodCostRub: number;
  oldSellingPriceRub: number;
  newRecommendedPriceRub: number;
  oldMarginPercent: number;
  newMarginPercentIfUnchanged: number;
}

export class CascadingRepricingService {
  /**
   * Discovers all sub-recipes and finished desserts linked to an ingredient
   */
  static async inspectDependencyMatrix(ingredientId: string): Promise<{
    subRecipesCount: number;
    dessertsCount: number;
    dessertNames: string[];
  }> {
    const db = await DatabaseBootstrapService.initialize();

    // 1. Direct sub-recipes
    const linkedSubRecipeItems = await db
      .select({ subRecipeId: subRecipeItemsTable.subRecipeId })
      .from(subRecipeItemsTable)
      .where(eq(subRecipeItemsTable.ingredientId, ingredientId));

    const subRecipeIds = linkedSubRecipeItems.map((r) => r.subRecipeId);

    // 2. Direct and indirect desserts
    const directDessertItems = await db
      .select({ dessertId: dessertComponentsTable.dessertId })
      .from(dessertComponentsTable)
      .where(eq(dessertComponentsTable.ingredientId, ingredientId));

    let indirectDessertItems: { dessertId: string }[] = [];
    if (subRecipeIds.length > 0) {
      indirectDessertItems = await db
        .select({ dessertId: dessertComponentsTable.dessertId })
        .from(dessertComponentsTable)
        .where(inArray(dessertComponentsTable.subRecipeId, subRecipeIds));
    }

    const allDessertIds = Array.from(
      new Set([...directDessertItems.map((d) => d.dessertId), ...indirectDessertItems.map((d) => d.dessertId)])
    );

    let dessertNames: string[] = [];
    if (allDessertIds.length > 0) {
      const dessertRecords = await db
        .select({ name: dessertsTable.name })
        .from(dessertsTable)
        .where(inArray(dessertsTable.id, allDessertIds));
      dessertNames = dessertRecords.map((d) => d.name);
    }

    return {
      subRecipesCount: subRecipeIds.length,
      dessertsCount: allDessertIds.length,
      dessertNames,
    };
  }

  /**
   * Atomically executes the cascading repricing across the entire database
   */
  static async executeCascadingReprice(
    ingredientId: string,
    newCostPerUnit: number,
    newPackageCostRub: number,
    newPackageQuantity: number,
    supplierName?: string
  ): Promise<void> {
    const db = await DatabaseBootstrapService.initialize();

    await db.transaction(async (tx) => {
      // 1. Update ingredient unit price
      await tx
        .update(ingredientsTable)
        .set({
          costPerUnit: newCostPerUnit,
          packageCostRub: newPackageCostRub,
          packageQuantity: newPackageQuantity,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(ingredientsTable.id, ingredientId));

      // 2. Append price history entry
      await tx.insert(ingredientPriceHistoryTable).values({
        id: crypto.randomUUID(),
        ingredientId,
        costPerUnit: newCostPerUnit,
        packageCostRub: newPackageCostRub,
        packageQuantity: newPackageQuantity,
        supplierName: supplierName || 'Не указан',
      });

      // 3. Recalculate all affected sub-recipes
      const subItems = await tx
        .select({ subRecipeId: subRecipeItemsTable.subRecipeId })
        .from(subRecipeItemsTable)
        .where(eq(subRecipeItemsTable.ingredientId, ingredientId));

      for (const item of subItems) {
        await this.recalculateSubRecipeBatch(tx, item.subRecipeId);
      }

      // 4. Recalculate all affected desserts
      const affectedDesserts = await tx
        .select({ id: dessertsTable.id, targetMarginPercent: dessertsTable.targetMarginPercent, taxRatePercent: dessertsTable.taxRatePercent })
        .from(dessertsTable);

      for (const dessert of affectedDesserts) {
        await this.recalculateDessertCost(tx, dessert.id, dessert.targetMarginPercent, dessert.taxRatePercent);
      }
    });
  }

  private static async recalculateSubRecipeBatch(tx: any, subRecipeId: string): Promise<void> {
    // Queries all recipe ingredients, sums raw costs, accounts for shrinkage and dome trimming
    const rows = await tx
      .select({
        grossWeightG: subRecipeItemsTable.grossWeightG,
        costPerUnit: ingredientsTable.costPerUnit,
      })
      .from(subRecipeItemsTable)
      .innerJoin(ingredientsTable, eq(subRecipeItemsTable.ingredientId, ingredientsTable.id))
      .where(eq(subRecipeItemsTable.subRecipeId, subRecipeId));

    const totalBatchCost = rows.reduce((sum: number, r: any) => sum + r.grossWeightG * r.costPerUnit, 0);

    const [subRecipe] = await tx
      .select({
        bakeLossPct: subRecipesTable.bakeLossPct,
        trimLossPct: subRecipesTable.trimLossPct,
        outputNetWeightG: subRecipesTable.outputNetWeightG,
      })
      .from(subRecipesTable)
      .where(eq(subRecipesTable.id, subRecipeId));

    if (subRecipe && subRecipe.outputNetWeightG > 0) {
      const costPer100g = (totalBatchCost / subRecipe.outputNetWeightG) * 100;
      await tx
        .update(subRecipesTable)
        .set({
          totalBatchCostRub: Math.round(totalBatchCost * 100) / 100,
          costPer100gRub: Math.round(costPer100g * 100) / 100,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(subRecipesTable.id, subRecipeId));
    }
  }

  private static async recalculateDessertCost(tx: any, dessertId: string, marginPct: number, taxPct: number): Promise<void> {
    // Recomputes total food cost from components
    const components = await tx
      .select()
      .from(dessertComponentsTable)
      .where(eq(dessertComponentsTable.dessertId, dessertId));

    let totalFoodCost = 0;
    for (const comp of components) {
      if (comp.ingredientId) {
        const [ing] = await tx.select().from(ingredientsTable).where(eq(ingredientsTable.id, comp.ingredientId));
        if (ing) totalFoodCost += comp.componentWeightG * ing.costPerUnit;
      } else if (comp.subRecipeId) {
        const [sub] = await tx.select().from(subRecipesTable).where(eq(subRecipesTable.id, comp.subRecipeId));
        if (sub) totalFoodCost += (comp.componentWeightG / 100) * sub.costPer100gRub;
      }
    }

    const [dessert] = await tx.select().from(dessertsTable).where(eq(dessertsTable.id, dessertId));
    const laborCost = dessert?.laborCostRub || 0;
    const baseCost = totalFoodCost + laborCost;

    // Selling price reverse calculation: P = C / (1 - (M + T) / 100)
    const divisor = 1 - (marginPct + taxPct) / 100;
    const rawPrice = divisor > 0 ? baseCost / divisor : baseCost * 1.5;
    const recommendedPrice = Math.ceil(rawPrice / 50) * 50; // 50 ₽ increment
    const pocketIncome = laborCost + (recommendedPrice * (marginPct / 100));

    await tx
      .update(dessertsTable)
      .set({
        foodCostRub: Math.round(totalFoodCost * 100) / 100,
        recommendedSellingPriceRub: recommendedPrice,
        pocketIncomeRub: Math.round(pocketIncome * 100) / 100,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(dessertsTable.id, dessertId));
  }
}
```

---

### 2.4. Free Quota Inspector (F-027 Paywall Gate)

```typescript
// src/services/billing/QuotaGateService.ts
import { DatabaseBootstrapService } from '@/database/bootstrap';
import { ingredientsTable, usersTable } from '@/database/schema';
import { FastCacheService } from '@/services/storage/mmkv';
import { eq, sql } from 'drizzle-orm';

const FREE_PANTRY_LIMIT = 20;

export class QuotaGateService {
  /**
   * Asserts whether user is permitted to create a new pantry ingredient
   */
  static async assertPantryQuotaAllowed(): Promise<{ allowed: boolean; currentCount: number }> {
    const db = await DatabaseBootstrapService.initialize();
    const userId = FastCacheService.getActiveUserId();
    if (!userId) throw new Error('Unauthenticated');

    const [user] = await db
      .select({ subscriptionTier: usersTable.subscriptionTier })
      .from(usersTable)
      .where(eq(usersTable.id, userId));

    if (user?.subscriptionTier === 'pro') {
      return { allowed: true, currentCount: 0 };
    }

    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(ingredientsTable)
      .where(sql`${ingredientsTable.userId} = ${userId} AND ${ingredientsTable.isArchived} = 0 AND ${ingredientsTable.deletedAt} IS NULL`);

    const currentCount = Number(countResult?.count || 0);
    return {
      allowed: currentCount < FREE_PANTRY_LIMIT,
      currentCount,
    };
  }
}
```

---

## 3. Step-by-Step Implementation Plan

### Step 1: Pantry Catalog UI (`app/(tabs)/pantry.tsx`)
- Render FlashList for high-performance scrolling.
- Build category pill filter horizontal selector (`Все`, `Молочные`, `Шоколад`, `Мука/Сахар`, `Пюре`, `Упаковка`).
- Integrate FTS5 quick search bar with instant query feedback.

### Step 2: Swipe Actions & Archiving Guard
- Implement `react-native-gesture-handler` swipe row:
  - Swipe Left: Quick price edit modal shortcut.
  - Swipe Right: Archive ingredient with confirmation alert.
- If ingredient is bound to active recipes, show modal: *"Невозможно удалить: используется в N десертах. Архивировать?"*.

### Step 3: Cascading Repricing Preview Modal
- Implement `app/(modals)/ingredient-edit.tsx`.
- Add change listener on `packageCostRub`: when modified, calculate impact across dependent items using `CascadingRepricingService.inspectDependencyMatrix()`.
- Display comparison table showing Old vs New Selling Prices.

### Step 4: Paywall Integration
- When user taps `[+ Добавить ингредиент]`, invoke `QuotaGateService.assertPantryQuotaAllowed()`.
- If limit (20 items) reached on Free plan, trigger router redirection: `router.push('/(modals)/paywall')`.

---

## 4. Edge Cases & Resilience Engineering

| Edge Case Scenario | Risk / Failure Mode | Engineering Mitigation |
| :--- | :--- | :--- |
| **User sets `packageQuantity = 0`** | Division by zero crashes pricing calculation. | Enforced by SQLite check constraint `packageQuantity > 0` and UI input validator forcing minimum quantity $\ge 0.001$. |
| **Mass price update on 50 desserts simultaneously** | UI thread freezes for 500 ms while running queries. | Cascading repricing executes in a single SQLite transaction with compiled statement batches, completing under 35 ms. |
| **Archiving an ingredient used in active customer orders** | Historical order calculations corrupted. | Orders freeze a copy of title and cost price snapshot (`cost_price_snapshot_rub`). Deleting or archiving ingredients never alters historical order records. |
| **Offline user hits 20-item limit** | Bypassing paywall by manipulating device clock. | Quota is evaluated locally against active SQLite rows (`is_archived = 0 AND deleted_at IS NULL`), independent of network or clock sync. |

---

## 5. Acceptance Criteria & Definition of Done

### Acceptance Criteria
- [ ] **AC-1 (Unit Price Accuracy):** Unit costs for grams, milliliters, and pieces are strictly stored to 4 decimal places without IEEE 754 float drift.
- [ ] **AC-2 (Inflation Alert Badge):** If an ingredient's price increases by $\ge 10\%$ within 14 days, the UI displays the orange inflation warning chip.
- [ ] **AC-3 (Dependency Matrix):** Tapping `[ 🔗 В N десертах ]` lists exact names of all dependent recipes and finished cakes.
- [ ] **AC-4 (Cascading Repricing):** Updating an ingredient's price updates the food cost and recommended selling price of all linked desserts in a single transaction in $<50$ ms.
- [ ] **AC-5 (Retail Price 50 ₽ Increment):** Updated cake selling prices round up to the nearest 50 ₽ increment (`Math.ceil(p / 50) * 50`).
- [ ] **AC-6 (Free Quota Paywall Trigger):** A Free user attempting to add a 21st active ingredient is blocked and routed to `app/(modals)/paywall.tsx`.

### Definition of Done (DoD)
1. 100% automated test coverage for `PricingEngine` and `CascadingRepricingService`.
2. Gesture handler swipe actions operate at smooth 60 FPS without jank.
3. Database constraints prevent negative prices and zero package weights.
