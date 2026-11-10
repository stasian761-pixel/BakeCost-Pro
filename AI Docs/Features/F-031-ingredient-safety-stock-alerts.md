# [F-031] «Управление неснижаемым остатком и алерты дефицита сырья» (Pantry Safety Stock Thresholds & Kitchen Low-Stock Alerts)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.2 (Ingredient Card & Price History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)  
> **Target Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 3.1 (Pantry Inventory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Screen 4.1 (Orders Calendar)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)

---

## Intent
Provides confectioners with a lightweight mechanism to define minimum safety stock thresholds and log on-hand kitchen quantities, automatically detecting raw material shortages and feeding real-time restock alerts to the Daily Operations Dashboard without burdening the baker with complex perpetual inventory audits.

---

## Flow

**Trigger:** Baker configures values in the "⚙️ WAREHOUSE PARAMETERS" section of Screen 3.2 or completes a quick shelf inventory check.

**Happy Path (Threshold Setup & Low-Stock Trigger):**
1. **User:** opens the ingredient card for a staple item (e.g. Butter 82.5%) and scrolls to the warehouse section.
2. **System:** displays optional input fields:
   - Safety Threshold Quantity: numerical field matching item unit type (e.g. `[ 500 g ]`);
   - Current Kitchen Stock: on-hand balance field (e.g. `[ 1 350 g ]`);
   - For packaging and count-based materials (cake boxes, reinforced boards): a row of 1-tap express decrement buttons (`[ -1 pc ]`, `[ -5 pcs ]`, `[ ⚡ Использовано 5 шт ]`).
3. **User:** enters safety buffer `500 g` (reserve needed for 2 urgent cake batches) and updates active stock to `350 g` after weekend baking (or for cake boxes, taps `[ ⚡ Использовано 5 шт ]` in 1 tap).
4. **System:** evaluates condition: $350 \le 500$ evaluates to `true`.
5. **System:** immediately highlights the section with an amber warning badge: `⚠️ Low Stock Warning (150 g deficit)`.
6. **User:** taps `[ Сохранить ]`.
7. **System:** commits values to SQLite, marks indexed flag `isLowStock = true`, and emits update to Zustand.
8. **System:** upon navigating to Daily Operations Dashboard (Screen 1.1), the operational reminders section displays: *«Заканчивается сливочное масло 82.5% (осталось 350 г при лимите 500 г)»* with quick action `[ В список покупок ]`.

**Error Paths:**
- Negative quantity entered ($< 0$) → System clamps value to $0$ and prompts: *«Stock quantity cannot be negative»*.
- Safety threshold left blank → System disables alerts for this item (`minStockAlertQuantity = null`, `isLowStock = false`).
- Measurement unit changed in pack sizing block (e.g. grams to pieces) → System synchronously updates label suffixes from "g" to "pcs".

**Post-conditions:**
- Safety thresholds are saved in SQLite `ingredients` table.
- Operations Dashboard alerts baker before production kicks off.
- Zero forced order blocks or mandatory inventory reconciliations.

---

## Preconditions
- Material possesses valid `unitType` and exists in database.
- Read access enabled between Daily Operations Dashboard (Screen 1.1) and `isLowStock` indicator.

---

## Acceptance Criteria
- [ ] **AC-1 (Optional Inventory Configuration):** Fields `minStockAlertQuantity` and `currentStockQuantity` are entirely optional, leaving the interface uncluttered for bakers who do not track stock balances.
- [ ] **AC-2 (Deficit Trigger Logic):** Low-stock flag `isLowStock` resolves to `true` if and only if:
  `minStockAlertQuantity !== null && currentStockQuantity !== null && currentStockQuantity <= minStockAlertQuantity`.
- [ ] **AC-3 (Synchronized Measurement Units):** Unit labels (g, ml, pcs, m) reactively reflect the chosen `unitType` without manual reconfiguration.
- [ ] **AC-4 (Dashboard Aggregation):** All unarchived items with `isLowStock === true` populate the "Procurement & Shortages" card on [Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md).
- [ ] **AC-5 (Culinary Ergonomics):** Stock inputs feature instant NumPad triggers with oversized touch areas $\ge 48 \times 48$ dp.
- [ ] **AC-6 (No Forced Deduction Overhead):** Intentionally omits automated gram-level deductions upon order completion to avoid software-to-reality inventory drift caused by accidental culinary spills or trimming variances.
- [ ] **AC-7 (1-Tap Packaging Quick Decrement):** For count-based items (`unitType === 'piece'`), a set of quick decrement controls (`[ -1 pc ]`, `[ -5 pcs ]`, `[ ⚡ Использовано 5 шт ]`) allows bakers to reduce inventory count in 1 single tap with tactile Haptic confirmation without opening NumPad.

---

## UI / UX Behavior
Screen: [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)
- Section Container: `⚙️ INVENTORY PARAMETERS (OPTIONAL)` with container styling `bg-neutral-50 dark:bg-neutral-900/60 rounded-2xl p-4 border border-neutral-200 dark:border-neutral-800`.
- Minimum Safety Threshold Row: horizontal layout with title and numerical interactive button `[ 500 g ✏️ ]`.
- Active Kitchen Stock Row: horizontal layout with title and numerical interactive button `[ 1 350 g ✏️ ]`.
- Packaging Express Decrement Row: horizontal buttons `[ -1 pc ]`, `[ -5 pcs ]`, `[ ⚡ Deduct 5 pcs ]` styled with `rounded-lg bg-neutral-200 dark:bg-neutral-700 text-xs font-semibold px-2.5 py-1.5`.
- Low Stock Banner: `bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 text-sm font-medium px-3 py-1.5 rounded-lg flex items-center gap-2`.

---

## Data Contract

```typescript
export interface StockThresholdSettings {
  ingredientId: string;
  minStockAlertQuantity?: number | null;
  currentStockQuantity?: number | null;
  isLowStock: boolean;
  enableQuickDecrement?: boolean;
}

export interface LowStockAlertItem {
  ingredientId: string;
  ingredientName: string;
  category: string;
  unitType: 'gram' | 'ml' | 'piece' | 'meter';
  currentStock: number;
  minAlertThreshold: number;
  deficitQuantity: number;
}
```

---

## Out of Scope
- Automated gram deductions upon closing customer orders — omitted in MVP 1.0 to preserve solo vibe coding simplicity.
- Bluetooth smart scale hardware integrations — reserved for v2.
- Direct automated supplier restocking via online grocer APIs — app provides only a localized shopping checklist.

---

## Technical Notes
- Alert evaluation function:
  ```typescript
  export function checkIsLowStock(
    current?: number | null, 
    minThreshold?: number | null
  ): boolean {
    if (minThreshold === null || minThreshold === undefined) return false;
    if (current === null || current === undefined) return false;
    return current <= minThreshold;
  }
  ```
- To facilitate instant dashboard queries, `is_low_stock` is stored as an indexed column `INTEGER DEFAULT 0` on the `ingredients` table.

---

## Related
- `[F-023] Pantry Inventory & Unit Cost Engine`: [F-023-pantry-unit-cost-catalog.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog.md)
- `[F-028] Ingredient Pack Sizing & Kitchen Unit Cost Calculator`: [F-028-ingredient-pack-cost-calculator.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-028-ingredient-pack-cost-calculator.md)
- `[Screen 1.1] Operations Dashboard`: [daily-operations-dashboard-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)
- `[Screen 3.2] Ingredient Card & Price History`: [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)
