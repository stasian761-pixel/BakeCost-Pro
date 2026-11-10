# [F-039] «Многостадийный кондитерский трекер и экспресс-степпер статусов заказа» (Multi-Stage Pastry Production Lifecycle & Rapid Status Stepper)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 4.1 (Orders Ledger & Production Calendar)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 4.2 (Order Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Enables pastry chefs to manage multi-day confectionery manufacturing milestones (D-2 baking, D-1 stabilization, D-Day decor, ready, in-delivery) with 1-tap in-card status cycling without modal overhead, and quickly filter workload using ergonomic horizontal status chips.

---

## Flow

**Trigger:** The baker taps the status pill button on an order card in the agenda view (e.g., `[ 🥣 Soaking & Assembling (D-1) ▾ ]`) or taps a horizontal filter chip at the top of the screen.

**Happy Path (Transitioning Cake from Stabilization to Decorating):**
1. **User:** completing refrigerated cream stabilization under press, approaches the kitchen workstation and taps the status badge on Anna Smirnova's order card.
2. **System:** fires a tactile pulse `Haptics.impactLight` and displays a streamlined, touch-friendly Quick-Menu featuring oversized touch targets ($\ge 48 \times 48$ dp).
3. **User:** taps `[ 🎨 Нанесение декора (D-Day) ]`.
4. **System:** 
   - Atomically updates column `status` in SQLite `orders` table to `'decorating'`;
   - Delivers a confirming haptic pulse `Haptics.notificationAsync(Success)`;
   - Dynamically refreshes the order card UI: the status badge adopts warm caramel styling with a palette icon;
   - Reactively increments and decrements counts on filter chips: `In Prep (2)`, `Decor (2)`.
5. **System:** if `In Prep` filter was active, the card remains visible; if `Decor` filter is selected, the list smoothly animates focus to the decorated set.

**Error Paths:**
- Attempting to mark an order as `completed (Delivered)` with an uncollected balance (`remainingBalanceRub > 0`) → System surfaces a warning confirmation:  
  *«⚠️ Заказ не оплачен полностью! Остаток: 2 400 ₽. Подтвердить закрытие или отметить оплату?»* with actions `[ Settle & Complete ]` and `[ Close with Debt ]`.
- Accidental tap on the status pill → dismissing the dropdown menu simply requires tapping any background surface (Backdrop Dismiss).
- Disk storage write error → displays a SnackBar: *«Ошибка сохранения статуса. Повторите попытку»*, reverting the status pill visually.

**Post-conditions:**
- The updated stage persists in local SQLite and syncs to the Operations Dashboard ([Screen 1.1]) and the detailed Order Editor ([Screen 4.2]).
- Transition timestamp is appended to the order audit trail for kitchen production analytics.

---

## Preconditions
- The target order exists in the local `orders` table with a status other than `cancelled`.
- Orders screen is active.

---

## Acceptance Criteria
- [ ] **AC-1 (1-Tap Ergonomic Kitchen Stepper):** Tapping the order status badge presents next stage transitions with large touch targets ($\ge 48$ dp) without navigating away from the calendar list.
- [ ] **AC-2 (Full Confectionery Lifecycle):** The system strictly maintains 8 production stages: `new` (New inquiry), `baking` (D-2 Sponge bake), `stabilization` (D-1 Ring assembly & soak), `decorating` (D-Day Final decor & lettering), `ready` (Chilled & boxed for pickup), `in_delivery` (Handed to courier), `completed` (Delivered, funds settled), `cancelled` (Cancelled).
- [ ] **AC-3 (Horizontal Filter Chips):** The header features a responsive horizontal carousel: `[ All (8) ]`, `[ 🥣 In Prep (3) ]`, `[ 🎨 Decor (1) ]`, `[ ✅ Ready (2) ]`, `[ 🚚 Delivery (1) ]`, `[ 📦 Completed (Archive) ]`. Badges re-tally dynamically upon status changes.
- [ ] **AC-4 (Haptic Feedback Confirmation):** Every stage transition triggers distinct haptic vibrations providing tactile assurance in a busy, noisy kitchen environment.
- [ ] **AC-5 (Stage Color Coding):** Status badges exhibit clear visual contrast:
  - `baking` / `stabilization` — Indigo blue (`#3B82F6`);
  - `decorating` — Warm amber (`#F59E0B`);
  - `ready` — Emerald green (`#10B981`);
  - `in_delivery` — Purple (`#8B5CF6`);
  - `completed` — Neutral slate (`#6B7280`).
- [ ] **AC-6 (Accidental Completion Guard):** Orders with unsettled balances cannot be marked `completed` without explicit baker acknowledgement.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/orders-calendar-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- Status badge on card:
  `px-3 py-2 rounded-xl flex-row items-center justify-between border min-h-[48px]`.
  - Status label: `font-bold text-xs`.
  - Chevron icon: `lucide: ChevronDown` on the right.
- Quick Stage Menu (ActionSheet / Dropdown):
  `rounded-2xl p-2 bg-white dark:bg-neutral-900 shadow-xl border border-neutral-200 dark:border-neutral-800`.
  - Action item: `py-3 px-4 rounded-xl flex-row items-center gap-3 active:bg-neutral-100 dark:active:bg-neutral-800`.
- Filter chips:
  `flex-row gap-2 px-4 py-2 overflow-x-scroll no-scrollbar`.
  - Inactive chip: `bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 font-medium text-xs px-3 py-1.5 rounded-full`.
  - Active chip: `bg-amber-500 text-neutral-950 font-bold text-xs px-3 py-1.5 rounded-full shadow-sm`.

---

## Data Contract

```typescript
export type OrderProductionStatus = 
  | 'new'               // New inquiry (pending deposit confirmation)
  | 'baking'            // D-2: Sponges baked, confit blast-frozen
  | 'stabilization'     // D-1: Ring assembly, soaking, refrigerated press
  | 'decorating'        // D-Day: Ganache, frosting, fresh berry mount
  | 'ready'             // Boxed in refrigerator awaiting pickup
  | 'in_delivery'       // Handed to courier driver
  | 'completed'         // Handover confirmed, balance paid
  | 'cancelled';        // Cancelled

export interface UpdateOrderStatusRequest {
  orderId: string;
  newStatus: OrderProductionStatus;
  note?: string;
}

export interface UpdateOrderStatusResponse {
  success: boolean;
  orderId: string;
  status: OrderProductionStatus;
  updatedAt: string;
  countsSummary: Record<string, number>;
}

export interface StatusFilterOption {
  key: string;          // 'all' | 'in_work' | 'decorating' | 'ready' | 'delivery' | 'archive'
  label: string;        // "In Prep"
  count: number;        // 3
  iconName?: string;    // "chef-hat" | "palette" | "check-circle"
}
```

---

## Out of Scope
- Real-time GPS vehicle tracking for 3rd-party logistics couriers.
- Heavyweight enterprise kitchen display system (KDS) printer hardware integration.

---

## Technical Notes
- State updates adopt an Optimistic UI strategy: visual feedback occurs immediately alongside haptic firing while local SQLite transaction persists to flash memory in the background.
- SQL update statement:
  ```sql
  UPDATE orders 
  SET 
    status = :newStatus,
    updated_at = CURRENT_TIMESTAMP
  WHERE id = :orderId;
  ```
- Composite index supporting instant badge count evaluations:
  ```sql
  CREATE INDEX IF NOT EXISTS idx_orders_status_due_date ON orders(status, due_date);
  ```

---

## Related
- `[Screen 4.1] Orders Ledger & Production Calendar`: [orders-calendar-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- `[Screen 4.2] Order Setup & Details Form`: [order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- `[F-038] Dual-View Production Calendar & Kitchen Workload Capacity Monitor`: [F-038-orders-dual-calendar-workload.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-038-orders-dual-calendar-workload.md)
- `[F-040] Dynamic Handover Urgency Alerts & Deadline Countdown Engine`: [F-040-handover-deadline-urgency-alerts.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-040-handover-deadline-urgency-alerts.md)
- `[F-042] SBP Deposit Tracking & Handover Balance Cash Settlement`: [F-042-sbp-deposit-handover-settlement.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-042-sbp-deposit-handover-settlement.md)
