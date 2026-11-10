# [F-065] «Расчет LTV, сегментация клиентов и предупреждающий аллерго-монитор в карточке реестра» (Client LTV Ledger, Loyalty Tier Badging & Allergen Warning Guard)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 6.1 (Client CRM Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 4.1 (Orders Calendar & Production Tracker)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md), [Screen 4.2 (Order Details Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 6.2 (Customer Profile & History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)

---

## Intent
Equips bakers with instantaneous financial loyalty metrics (cumulative Lifetime Value, closed order count, average ticket size) with automated loyalty tier classification (`⭐ VIP`, `New`, `Corporate`), while enforcing zero-tolerance food safety by surfacing prominent amber allergen warning badges directly in the directory card before order discussions even begin.

---

## Flow

**Trigger:** Rendering customer cards on [Screen 6.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md) or concluding and closing an order on [Screen 4.1 / 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md).

**Happy Path 1 (Automatic LTV computation & loyalty tier allocation):**
1. **System:** aggregates `orders` records in local SQLite for finalized orders (`status IN ('delivered', 'completed', 'paid')`).
2. **System:** computes key metrics per customer:
   - $LTV = \sum \text{finalPriceRub}$;
   - $N_{orders} = \text{count(orders)}$;
   - $Check_{avg} = LTV / N_{orders}$.
3. **System:** renders financial footprint inside client card: `3 orders • 14,800 ₽`.
4. If $LTV \ge 15\,000$ ₽, System automatically displays gold tag `⭐ VIP (14,800 ₽)`.
5. If $N_{orders} == 1$, System displays tag `New Customer (4,200 ₽)`.
6. If company name is present, System displays tag `Corporate (38,000 ₽)`.

**Happy Path 2 (Allergy alert guard in directory):**
1. **System:** checks customer `allergensList`.
2. When at least one dietary allergen is detected (peanuts, hazelnuts, lactose, gluten, strawberry), System attaches high-contrast amber banner:
   `⚠️ Allergy: Peanuts, hazelnuts`.
3. Baker instantly registers dietary restrictions with a glance at the screen with flour-dusted hands.

**Error Paths:**
- All customer orders cancelled (`status = 'cancelled'`) → System: excludes them from revenue aggregation, presenting: `0 orders • 0 ₽`.
- No allergens specified in profile → System: hides allergen row completely, reclaiming vertical card height.
- Malformed order price values → System: applies validation guards, filtering invalid numbers from sums.

**Post-conditions:**
- Baker views accurate commercial client value and is shielded from severe allergen mishaps.

---

## Preconditions
- Foreign key relationship `orders.clientId = clients.id` established in SQLite.

---

## Acceptance Criteria
- [ ] **AC-1 (LTV Aggregation Integrity):** LTV incorporates exclusively completed orders (`status IN ('delivered', 'completed', 'paid')`). Draft and cancelled orders have no impact.
- [ ] **AC-2 (VIP Classification Threshold):** Tier `⭐ VIP` triggers automatically once $LTV \ge 15\,000$ ₽ or upon manual VIP toggle.
- [ ] **AC-3 (Allergy Banner Contrast):** Amber badge satisfies minimum contrast ratio of $4.5:1$ (WCAG AA) for kitchen lighting visibility.
- [ ] **AC-4 (Allergen Formatting):** Allergens are capitalized and comma-separated, prefixed with `⚠️ Allergy:`.
- [ ] **AC-5 (Directory Aggregate Average LTV):** CRM header displays `Avg LTV: [X] ₽` computed over clients with $\ge 1$ order.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/clients-registry-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)
- Financial Summary Line:
  `text-neutral-500 dark:text-neutral-400 text-sm font-medium`.
- VIP Badge:
  `bg-amber-100 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700/60 px-2 py-0.5 rounded-full text-xs font-bold text-amber-800 dark:text-amber-200`.
- Allergy Banner:
  `bg-amber-500/15 border border-amber-400/80 dark:border-amber-600 rounded-md px-2 py-1 my-1 flex-row items-center gap-1.5`.
  - Label: `text-xs font-bold text-amber-900 dark:text-amber-200`.

---

## Data Contract

```typescript
export interface ClientFinancialsAndAllergens {
  clientId: string;
  totalOrdersCount: number;           // 3
  lifetimeValueRub: number;           // 14800.00
  averageOrderCheckRub: number;       // 4933.33
  lastOrderDate?: string;             // "2026-08-15"
  segmentTier: 'new' | 'regular' | 'vip' | 'corporate';
  allergensList: string[];            // ["Peanuts", "Hazelnuts"]
  hasAllergyRisk: boolean;            // true
}

export interface ClientDirectoryMetrics {
  totalClientsCount: number;          // 48
  averageLtvRub: number;              // 8400.00
  vipClientsCount: number;            // 7
  clientsWithAllergiesCount: number;  // 6
}
```

---

## Out of Scope
- Credit scoring analytics.
- Automated bank chargebacks or merchant acquiring integrations.

---

## Technical Notes
- To prevent heavy SQLite `GROUP BY` aggregations during rapid scrolling of large client lists, `total_orders_count` and `ltv_rub` are denormalized on the `clients` table and updated via SQLite triggers on `orders` mutation.

---

## Related
- [`[F-043] In-Order Quick Client Picker & Allergen Safety Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md)
- [`[F-063] Smart Client Search, Segment Chips & Multi-Criteria Sorting Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-063-clients-smart-search-filter-sorting.md)
- [`[F-064] Upcoming Milestones & Proactive Retention Radar`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md)
- [clients-registry-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)
