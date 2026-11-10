# [F-067] «Финансовый LTV-профиль, статистика покупок и расчет персональной лояльности (Client Lifetime Value (LTV) Ledger & Loyalty Tier Engine)» (Client Lifetime Value (LTV) Ledger & Tailored Loyalty Tier Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 6.2 (Customer Profile & History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 6.1 (Client CRM Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md), [Screen 4.2 (Order Details Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 6.3 (Create / Edit Client Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-63-create--edit-customer-card)

---

## Intent
Provides pastry chefs with a transparent financial audit of customer lifetime relationships (cumulative revenue LTV, completed orders count, average order value), dynamically computing loyalty tiers (VIP, Regular, New) and applying tailored discounts to drive long-term client retention.

---

## Flow

**Trigger:** Opening [Screen 6.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md) by tapping a client row in Directory [6.1] or navigating from Order [4.2].

**Happy Path (Calculating & Rendering Financial Metrics):**
1. **User:** opens client detailed profile.
2. **System:** runs a reactive SQLite aggregation query against the `orders` table filtered by `client_id` and `status = 'completed'`.
3. **System:** calculates gross revenue (`lifetimeValueRub = SUM(total_price)`), counts completed bookings (`totalOrdersCompleted = COUNT(id)`), and derives the average ticket value:
   $$\text{averageOrderCheckRub} = \frac{\text{lifetimeValueRub}}{\text{totalOrdersCompleted}}$$
4. **System:** matches calculated LTV against loyalty thresholds (default: LTV $\ge 10,000$ ₽ $\rightarrow$ `⭐ VIP CLIENT`, $\ge 2$ completed orders $\rightarrow$ `Regular`, otherwise $\rightarrow$ `New`).
5. **System:** renders the 3-column financial strip: *«Всего выкуп (LTV)»*, *«Выполнено»*, *«Средний чек»* formatted with thousand-separator whitespace (`14 800.00 ₽`).
6. **System:** displays the active loyalty badge (`⭐ VIP CLIENT`) and personalized discount label (`🏷 Personal Loyalty Rate: 5%`).

**Error Paths:**
- Customer has zero completed orders (brand-new client or all orders active/cancelled) $\rightarrow$ System: populates zero metrics (`0.00 ₽`, `0 orders`, `0.00 ₽`) and attributes `New` tier without division by zero (`averageOrderCheckRub = 0`).
- An order is cancelled or deleted $\rightarrow$ System: instantaneously adjusts LTV aggregates without screen remount via Zustand/Drizzle reactive store subscriptions.
- SQLite database read failure $\rightarrow$ System: catches exception, logs to offline logger, and presents a graceful fallback state: *«Данные статистики временно недоступны»*.

**Post-conditions:**
- The pastry chef has verified customer financial worth; subsequent orders created from this dossier inherit the tailored loyalty discount automatically.

---

## Preconditions
- Client record exists in local SQLite `clients` table with a valid UUID `id`.

---

## Acceptance Criteria
- [ ] **AC-1 (Strict 'completed' Status Filter):** LTV and average ticket calculations strictly filter on `status = 'completed'`; drafts, active production orders (`in_progress`, `ready`), and cancelled items are excluded.
- [ ] **AC-2 (Zero-Division Guard):** When `totalOrdersCompleted === 0`, `averageOrderCheckRub` strictly evaluates to `0.00` and displays as `0.00 ₽`.
- [ ] **AC-3 (Automated Loyalty Classification):** Reaching or exceeding LTV $\ge 10,000$ ₽ automatically elevates the client to `VIP` with a golden-amber badge `⭐ VIP CLIENT`.
- [ ] **AC-4 (Currency Formatting):** Monetary figures adhere to `XX XXX.XX ₽` format with non-breaking whitespace and fixed two decimal places.
- [ ] **AC-5 (Reactive Re-calculation):** Background status transitions or order adjustments update Screen 6.2 aggregates in $<50$ ms without full layout reload.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-profile-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)
- Financial Strip:
  `grid grid-cols-3 gap-2 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800`.
- Metric 1 (LTV):
  - Value: `text-base font-bold text-neutral-900 dark:text-neutral-50` (*«14 800.00 ₽»*).
  - Caption: `text-xs text-neutral-500` (*«Lifetime Val»*).
- Metric 2 (Orders):
  - Value: `text-base font-bold text-neutral-900 dark:text-neutral-50` (*«3 orders»*).
  - Caption: `text-xs text-neutral-500` (*«Выполнено»*).
- Metric 3 (Average Ticket):
  - Value: `text-base font-bold text-neutral-900 dark:text-neutral-50` (*«4 933.00 ₽»*).
  - Caption: `text-xs text-neutral-500` (*«Средний чек»*).
- Loyalty Badge:
  `px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300/50`.

---

## Data Contract

```typescript
export type LoyaltySegment = 'new' | 'regular' | 'vip' | 'corporate';

export interface ClientFinancialSummaryRequest {
  clientId: string;
}

export interface ClientFinancialSummaryResponse {
  clientId: string;
  lifetimeValueRub: number;
  totalOrdersCompleted: number;
  averageOrderCheckRub: number;
  loyaltySegment: LoyaltySegment;
  personalDiscountPercent: number;
  specialPaymentTerms?: string;
  lastOrderCompletedAt?: string; // ISO 8601
}
```

---

## Out of Scope
- Manual ad-hoc tampering of the calculated LTV total (LTV is computed strictly from verified database records).
- Direct fiscal cash register / POS synchronization.

---

## Technical Notes
- SQLite query optimization utilizes an indexed lookup:
  ```sql
  SELECT 
    COALESCE(SUM(total_price), 0) AS lifetime_value,
    COUNT(id) AS orders_count
  FROM orders 
  WHERE client_id = ? AND status = 'completed';
  ```
- Cached within Zustand `useClientDossierStore` for instant zero-latency view transitions.

---

## Related
- [`[F-065] Client LTV Ledger, Loyalty Tier Badging & Allergen Warning Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-065-client-ltv-loyalty-tier-allergen-guard.md)
- [`[F-071] Interactive Order History Feed & Seamless 1-Tap Repeat Order Dispatcher`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-071-order-history-repeat-dispatch.md)
- [client-profile-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)
