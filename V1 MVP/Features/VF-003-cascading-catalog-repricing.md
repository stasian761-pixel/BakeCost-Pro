# VF-003: Cascading Reactive Cost Repricing & Order Price Protection Guard

> **Status:** Approved for V1 MVP  
> **Date:** September 2026 (Updated: cost history capture and order price freezing)  
> **Section:** Features / Calculations  
> **Screen Implementation:** [pantry-catalog-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md), [orders-calendar-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> **Traceability from AI Docs:** F-024 (Batch Price Synchronizer), F-030 (Reactive Cost Graph), [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Concept and Value Justification (VKP and IFR)

* **Market Problem:** Butter prices surge by 35% over 3 months. In Excel or BakeMaster, a pastry chef must manually update prices across 25 recipe tech cards. This creates a second critical risk: **if prices are recalculated carelessly, prices in already confirmed client orders will change!** A customer ordered a cake 3 days ago for 3,850 ₽, but when the baker opens the calendar, they see a recalculated 4,050 ₽, forgetting what was agreed upon. This damages customer trust and causes conflict.
* **Ideal Final Result (IFR):** 
  1. When an ingredient's warehouse price changes, the cost price of all catalog desserts is recalculated within 35 ms while retaining historical comparison: **«Было: 1 820 ₽ ➔ Стало: 1 892 ₽ (+72 ₽)»**;
  2. All previously accepted **Orders permanently lock their agreed selling price** (`agreed_price_rub`) and the cost price at booking time (`cost_price_snapshot_rub`). The baker sees a warning: *«В заказе #1042 зафиксирована цена 3 850 ₽. Себестоимость сырья выросла на +72 ₽. Ваша чистая прибыль: 1 778 ₽»*.

---

## 2. User Story

> **As a** pastry chef with already confirmed orders for the weekend,  
> **I want** to see previous and updated cake cost prices following butter price increases,  
> **So that** I quote new orders at up-to-date pricing without breaching commitments on existing orders, knowing exactly how much profit I make taking ingredient cost hikes into account.

---

## 3. Mathematical Model: Dual Circuits (Catalog vs Orders)

### 3.1. Master Catalog Circuit
When ingredient $k$ price updates:
* Previous cost price is preserved: $C_{\text{prev}} = C_{\text{current}}$;
* New cost price: $C_{\text{new}} = C_{\text{prev}} + \Delta C$;
* Cost delta: $\Delta C = Q_{k} \times (U_{k, \text{new}} - U_{k, \text{old}})$.

### 3.2. Order Snapshot Guard Circuit
At order creation time, an immutable financial snapshot is recorded:
* Agreed client selling price: $P_{\text{agreed}}$ (constant, **never modified**);
* Cost price at order date: $C_{\text{snapshot}}$ (constant);
* Actual raw material cost price at fulfillment date: $C_{\text{actual}}$ (dynamic, based on latest ingredient prices);
* Baker's actual net take-home profit:

$$W_{\text{actual}} = P_{\text{agreed}} - C_{\text{actual}} - T_{\text{npd}}$$

---

## 4. Architectural Implementation in SQLite (Drizzle ORM)

### 4.1. Entity Schema with History Tracking

```sql
-- Desserts table with previous cost price tracking
CREATE TABLE IF NOT EXISTS desserts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    previous_cost_price_rub REAL DEFAULT NULL,
    calculated_cost_price_rub REAL NOT NULL DEFAULT 0.0,
    recommended_selling_price_rub REAL NOT NULL DEFAULT 0.0,
    last_repriced_at TEXT DEFAULT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Orders table with frozen agreement terms
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT NOT NULL,
    client_name TEXT NOT NULL,
    dessert_id TEXT NOT NULL REFERENCES desserts(id),
    agreed_price_rub REAL NOT NULL,          -- Locked price for client (3 850 ₽)
    cost_price_snapshot_rub REAL NOT NULL,   -- Cost price at booking time (1 820 ₽)
    deposit_paid_rub REAL NOT NULL DEFAULT 0.0, -- Deposited prepayment (1 925 ₽)
    due_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
```

### 4.2. Executable Repricing Transaction with History Preservation

```typescript
// src/core/services/repricing-engine.ts
import { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { eq, sql } from 'drizzle-orm';
import { ingredients, desserts } from '@/core/database/schema';

export interface RepriceResult {
  updatedDessertsCount: number;
  maxDeltaRub: number;
  impactedDesserts: Array<{
    name: string;
    oldCost: number;
    newCost: number;
    delta: number;
  }>;
}

export async function executeCascadingReprice(
  db: ExpoSQLiteDatabase,
  ingredientId: string,
  newPackagePrice: number,
  packageSize: number
): Promise<RepriceResult> {
  const newCostPerUnit = Number((newPackagePrice / packageSize).toFixed(4));

  return await db.transaction(async (tx) => {
    // 1. Fetch current raw material unit cost
    const currentIng = await tx
      .select({ costPerUnit: ingredients.costPerUnit })
      .from(ingredients)
      .where(eq(ingredients.id, ingredientId))
      .get();

    const oldCostPerUnit = currentIng?.costPerUnit ?? newCostPerUnit;

    // 2. Update pantry purchase price
    await tx
      .update(ingredients)
      .set({
        packagePriceRub: newPackagePrice,
        costPerUnit: newCostPerUnit,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(ingredients.id, ingredientId));

    // 3. Compute delta for each linked dessert via sub_recipe_items
    const affected = await tx.all<{ id: string; name: string; oldCost: number; newCost: number }>(sql`
      SELECT 
        d.id, 
        d.name,
        d.calculated_cost_price_rub as oldCost,
        ROUND(d.calculated_cost_price_rub + SUM(sri.gross_weight_grams * (${newCostPerUnit} - ${oldCostPerUnit})), 2) as newCost
      FROM desserts d
      JOIN dessert_components dc ON dc.dessert_id = d.id
      JOIN sub_recipe_items sri ON sri.sub_recipe_id = dc.sub_recipe_id
      WHERE sri.ingredient_id = ${ingredientId}
      GROUP BY d.id
    `);

    // 4. Update desserts recording PREVIOUS cost price (< 35 ms)
    const nowIso = new Date().toISOString();
    for (const item of affected) {
      await tx
        .update(desserts)
        .set({
          previousCostPriceRub: item.oldCost,
          calculatedCostPriceRub: item.newCost,
          lastRepricedAt: nowIso,
          updatedAt: nowIso,
        })
        .where(eq(desserts.id, item.id));
    }

    // IMPORTANT: ORDERS table DOES NOT update agreed_price_rub! Client agreement is inviolable.

    return {
      updatedDessertsCount: affected.length,
      maxDeltaRub: Math.max(0, ...affected.map(a => a.newCost - a.oldCost)),
      impactedDesserts: affected.map(a => ({
        ...a,
        delta: Number((a.newCost - a.oldCost).toFixed(2)),
      })),
    };
  });
}
```

---

## 5. Kitchen Ergonomics and History Display (UI/UX)

* **Dessert Card in Catalog (Screen 3):**
  Displays cost revision history block:
  `Себестоимость: 1 892 ₽` *(ранее: 1 820 ₽, дельта +72 ₽)*
* **Order Card in Calendar (Screen 4):**
  If cake cost changed after order creation, the order card shows an informative badge:
  `🔒 Цена с клиентом зафиксирована: 3 850 ₽`
  `⚠️ Сырье подорожало на +72 ₽ (прибыль: 1 778 ₽ вместо 1 850 ₽)`
  The baker remains confident: they understand why profitability decreased without breaking their word to the customer.

---

## 6. Acceptance Criteria

1. **AC-1 (Agreement Locking):** No changes to pantry purchase costs shall alter `agreed_price_rub` in existing orders.
2. **AC-2 (Catalog History):** During cascading repricing, `previous_cost_price_rub` receives the value of the cost price immediately prior to the transaction.
3. **AC-3 (Margin Delta Visibility):** Order details show the delta between projected cost price at agreement date and current raw material replacement cost.

---

## 7. Related Entities

* **Pantry Screen:** [pantry-catalog-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md)
* **Orders Calendar:** [orders-calendar-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)
* **Dessert Calculator:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)
