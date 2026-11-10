# [F-042] «Контроль задатков СБП и кассовое закрытие остатка при выдаче» (SBP Deposit Tracking & Handover Balance Cash Settlement)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 4.1 (Orders Ledger & Production Calendar)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 4.2 (Order Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 6.2 (Customer Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)

---

## Intent
Enforces end-to-end cash flow management for artisanal cake orders: prominently separates gross price into confirmed SBP deposit and outstanding balance due upon handover, enables 1-tap final payment settlement, and shields solo bakers against uncollected receivables and cash flow shortfalls.

---

## Flow

**Trigger:** The baker hands over the finished cake to the customer or courier, audits payment balances on the order card, or receives final payment in cash or via SBP mobile transfer.

**Happy Path (Collecting 2,400 ₽ Handover Balance at Self-Pickup):**
1. **User:** views Anna Smirnova's order card in the Agenda view.
2. **System:** prominently highlights the financial status:  
   *`Total: 4,800 ₽ | Deposit: 2,400 ₽ (SBP) [✓]`*  
   *`⚠️ DUE ON PICKUP: 2,400 ₽`*  
   rendered in high-contrast amber/yellow to prevent accidental handovers without settlement.
3. **User:** Anna transfers 2,400 ₽ to the baker's phone number via SBP or hands over cash.
4. **User:** taps directly on the `[ ⚠️ К ПОЛУЧЕНИЮ: 2 400 ₽ ]` badge on the cake card.
5. **System:** delivers an immediate haptic confirmation and opens an expedited settlement modal:  
   *«Final Settlement for Order ORD-2026-089 (Anna Smirnova)»*  
   Balance to close: **2,400 ₽**  
   Payment method: `[ (•) SBP / Transfer ]`  `[ ( ) Cash ]`.
6. **User:** taps the large green confirmation trigger `[ ✓ Подтвердить получение 2 400 ₽ ]`.
7. **System:** 
   - Executes an atomic SQLite transaction: sets `remaining_balance_rub = 0`, `is_fully_paid = 1`, `settled_at = CURRENT_TIMESTAMP`;
   - Prompts automated lifecycle progression to `completed (Delivered)`;
   - Triggers a satisfying completion pulse `Haptics.notificationAsync(Success)`;
   - Replaces the alert badge with a clean confirmation: `PAID IN FULL 100% [✓]`;
   - Reactively updates the calendar header: aggregate uncollected receivables decrease by 2,400 ₽.

**Error Paths:**
- Customer requests delayed payment ("will transfer tonight") → baker selects `[ Record as Client Credit ]`, closing the order while attaching accounts receivable to the customer's profile ([Screen 6.2]), displaying a warning tag `⚠️ Debt: 2,400 ₽`.
- Accidental tap on payment confirmation → bottom SnackBar displays: *«Payment of 2,400 ₽ recorded. [ Undo ]»* with a 5-second rollback window.
- Handover amount differs from calculated balance (client tips or adds extra decor charges) → baker taps the edit pencil and inputs the exact received amount via the integrated NumPad.

**Post-conditions:**
- The order is marked fully paid and resolved in monthly revenue ledgers.
- Settled funds reflect in baker's net profit calculations on the Operations Dashboard ([Screen 1.1]).

---

## Preconditions
- The order has a non-zero total value `totalPriceRub > 0`.
- An advance deposit is registered (or 0 ₽ recorded if full post-payment).

---

## Acceptance Criteria
- [ ] **AC-1 (Strict Balance Formula):** Outstanding receivable is derived reactively as $P_{remaining} = P_{total} - P_{deposit}$ and displayed with ruble precision.
- [ ] **AC-2 (Contrast Color Alerting):** While $P_{remaining} > 0$, the balance banner displays in urgent amber-orange warning styling. Once $P_{remaining} = 0$, it turns soft green with `PAID IN FULL 100% [✓]`.
- [ ] **AC-3 (1-Tap Settlement Workflow):** Tapping the outstanding balance opens a streamlined confirmation dialog with large touch targets ($\ge 48$ dp) to pick payment channel (`sbp`, `cash`, `card`).
- [ ] **AC-4 (SQLite Transaction Integrity):** Balance settlement executes within an atomic SQLite database transaction, reactively updating the monthly header summary.
- [ ] **AC-5 (5-Second Undo Capability):** Settling payment provides a 5-second SnackBar rollback action to revert accidental taps without data corruption.
- [ ] **AC-6 (Customer Credit Ledger Tracking):** If an order is closed as completed with a non-zero unpaid balance, the residual debt automatically records in [Screen 6.2 (Customer Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md).
- [ ] **AC-7 (Header Receivables Aggregation):** The sum of all unpaid balances across active month orders renders prominently in the screen header: `Pending: XX XXX ₽`.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/orders-calendar-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- Outstanding balance banner (Unpaid):
  `bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 p-2.5 rounded-xl my-1 flex-row items-center justify-between active:scale-[0.99]`.
  - Warning tag: `text-xs font-black text-amber-800 dark:text-amber-200 uppercase tracking-wide`.
  - Amount: `text-sm font-black text-amber-900 dark:text-amber-100`.
- Paid in full banner (Settled):
  `bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/60 p-2 rounded-xl my-1 flex-row items-center gap-2`.
  - Text: `text-xs font-bold text-emerald-800 dark:text-emerald-200`.
- Quick Settlement Sheet (BottomSheet):
  `p-5 bg-white dark:bg-neutral-900 rounded-t-3xl shadow-2xl`.
  - SBP / Cash grid: `grid grid-cols-2 gap-3 my-4`.
  - Confirm button: `w-full py-4 bg-emerald-500 text-neutral-950 font-bold rounded-2xl text-center active:bg-emerald-600`.

---

## Data Contract

```typescript
export type PaymentMethod = 'sbp' | 'cash' | 'card';

export interface OrderFinancialBalance {
  orderId: string;
  totalPriceRub: number;              // 4800.00
  depositAmountRub: number;           // 2400.00
  depositPaid: boolean;               // true
  depositPaymentMethod: PaymentMethod;// 'sbp'
  remainingBalanceRub: number;        // 2400.00
  isFullyPaid: boolean;               // false
  settledAt?: string;                 // ISO 8601
  finalSettlementMethod?: PaymentMethod;
}

export interface SettleBalanceRequest {
  orderId: string;
  settledAmountRub: number;           // 2400.00
  paymentMethod: PaymentMethod;       // 'sbp'
  autoCompleteOrder: boolean;         // true
}

export interface SettleBalanceResponse {
  success: boolean;
  orderId: string;
  remainingBalanceRub: number;        // 0.00
  isFullyPaid: boolean;               // true
  newOrderStatus: string;             // 'completed'
  monthlyPendingReceivablesRub: number;
}
```

---

## Out of Scope
- Card POS terminal processing (commercial merchant acquiring fees of 2.2% are not feasible for micro-craft bakers; SBP 0% mobile P2P/B2C transfers are standard).
- Fiscal cash register receipt printing hardware integration (Russian self-employed bakers generate fiscal receipts manually via the "My Tax" FNS app).

---

## Technical Notes
- SQL transaction committing final balance settlement:
  ```sql
  BEGIN TRANSACTION;
  
  UPDATE orders
  SET 
    remaining_balance_rub = 0,
    is_fully_paid = 1,
    status = CASE WHEN :autoComplete = 1 THEN 'completed' ELSE status END,
    settled_at = CURRENT_TIMESTAMP,
    updated_at = CURRENT_TIMESTAMP
  WHERE id = :orderId;

  INSERT INTO order_payments (
    id, order_id, amount_rub, payment_type, payment_method, created_at
  ) VALUES (
    :paymentUuid, :orderId, :settledAmount, 'final_settlement', :method, CURRENT_TIMESTAMP
  );

  COMMIT;
  ```
- Receivables aggregation query in SQLite:
  ```sql
  SELECT COALESCE(SUM(remaining_balance_rub), 0.0) AS pending_receivables
  FROM orders
  WHERE due_date LIKE '2026-09%' AND status != 'cancelled';
  ```

---

## Related
- `[Screen 4.1] Orders Ledger & Production Calendar`: [orders-calendar-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- `[Screen 7.1] Bakery Settings`: [bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- `[Screen 4.2] Order Setup & Details Form`: [order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- `[F-011] SBP Payment Gateway & Deposit Flow`: [F-011-sbp-deposit-flow.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow.md)
- `[F-041] One-Tap Customer Communications & Handover Logistics Dispatcher`: [F-041-one-tap-client-comms-logistics.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-041-one-tap-client-comms-logistics.md)
