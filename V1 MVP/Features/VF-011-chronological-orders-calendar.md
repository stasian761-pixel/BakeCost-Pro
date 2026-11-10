# VF-011: Chronological Orders Calendar & Deadline Tracker

> **Status:** Approved for V1 MVP  
> **Date:** September 2026  
> **Section:** Features / Orders  
> **Screen Implementation:** [orders-calendar-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> **Traceability from AI Docs:** F-038 (Chronological Order Book), F-042 (Due Date & Deposit Tracker), [customer-profile.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Customer%20profile/customer-profile.md)  

---

## 1. Concept and Value Justification (VKP and IFR)

* **Market Problem:** Friday and Saturday are peak days for pastry chefs (handling 5–8 cakes across 36 hours). Orders are scattered across disparate channels: direct Instagram messages, WhatsApp conversations, paper sticky notes on the refrigerator. Primary anxieties include:
  - Forgetting to bake sponges ahead of time (sponges require resting chilled in cling wrap for at least 8 hours);
  - Confusing pickup times (the customer arrives at 11:00 AM, but the cake hasn't been masked in crumb-coat/frosting yet);
  - Forgetting whether the customer paid the remaining balance upon handover (losing 1,500–2,500 ₽).
* **Ideal Final Result (IFR):** A single unified chronological deadline stream with prominent order status badges («Задаток 50% внесен», «Ждет отдачи», «Оплачен 100%»), quick client calling actions, and an oven workload counter for today.

---

## 2. User Story

> **As a** pastry chef in the heat of a weekend production shift,  
> **I want** to see at a single glance which cake is due next and how much balance remains to be paid by the customer,  
> **So that** no customer waits at the door for an unfinished cake and all finances settle down to the kopeck.

---

## 3. Architectural Data Model (SQLite & Drizzle)

### 3.1. Orders Table (`orders`)

```sql
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT NOT NULL,         -- e.g. '#1042'
    client_name TEXT NOT NULL,
    client_phone TEXT,
    dessert_id TEXT NOT NULL REFERENCES desserts(id),
    dessert_title_snapshot TEXT,
    cake_weight_kg REAL,
    due_date TEXT NOT NULL,             -- ISO-8601 UTC
    status TEXT NOT NULL DEFAULT 'confirmed', -- 8 stages: inquiry, confirmed, baking, stabilization, decorating, ready, delivered, cancelled
    agreed_price_rub REAL NOT NULL,     -- Locked price for client (3 850 ₽)
    cost_price_snapshot_rub REAL NOT NULL, -- Cost price at booking time
    deposit_required_rub REAL NOT NULL, -- 50% deposit
    deposit_paid_rub REAL NOT NULL DEFAULT 0.0,
    is_deposit_paid INTEGER NOT NULL DEFAULT 0,
    is_fully_paid INTEGER NOT NULL DEFAULT 0,
    decor_notes TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_orders_due_date ON orders(due_date);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
```

### 3.2. Status Lifecycle Operations in Code

```typescript
// src/core/services/orders-service.ts
import { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { eq, desc } from 'drizzle-orm';
import { orders } from '@/core/database/schema';

export type OrderStatus =
  | 'inquiry'
  | 'confirmed'
  | 'baking'
  | 'stabilization'
  | 'decorating'
  | 'ready'
  | 'delivered'
  | 'cancelled';

export async function advanceOrderStatus(
  db: ExpoSQLiteDatabase,
  orderId: string,
  newStatus: OrderStatus
): Promise<void> {
  const isFullyPaid = newStatus === 'delivered' ? 1 : undefined;

  await db
    .update(orders)
    .set({
      status: newStatus,
      ...(isFullyPaid !== undefined ? { isFullyPaid } : {}),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(orders.id, orderId));
}
```

---

## 4. Kitchen Ergonomics and UI Behavior

* **Chronological Section Grouping:**
  - `СЕГОДНЯ (14 октября, Суббота) — 3 торта`
  - `ЗАВТРА (15 октября, Воскресенье) — 2 торта`
  - `ПОЗЖЕ НА ЭТОЙ НЕДЕЛЕ`
* **Direct Messenger / Calling Triggers:**
  Every order card includes 2 action touch targets with 48 dp height:
  - `[ 📞 Позвонить ]` (invokes system `tel:`);
  - `[ 💬 Чат WhatsApp ]` (invokes `whatsapp://send?phone=...`).
* **Remaining Customer Balance Indicator:**
  If an order is not settled in full, a contrasting warning badge is rendered:
  `⚠️ Остаток к доплате: 1 925 ₽`. Tapping `«Выдан и оплачен»` archives the order and records final revenue.

---

## 5. Acceptance Criteria

1. **AC-1:** Orders are automatically sorted chronologically by due date and time (`due_date ASC, due_time ASC`).
2. **AC-2:** Tapping «Выдан и оплачен» transitions the order status to `delivered` and settles the outstanding customer balance.
3. **AC-3:** The orders list updates reactively without screen refreshes when an order is created from the calculator.

---

## 6. Related Entities

* **Calendar Screen:** [orders-calendar-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)
* **Daily Dashboard:** [daily-operations-dashboard-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)
* **Estimate Calculator:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)
* **Technical Stack:** [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)
