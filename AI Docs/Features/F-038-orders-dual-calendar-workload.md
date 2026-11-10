# [F-038] «Двухрежимный производственный календарь и контроль загрузки цеха» (Dual-View Production Calendar & Kitchen Workload Capacity Monitor)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 4.1 (Orders Ledger & Production Calendar)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 4.2 (Order Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)

---

## Intent
Enables pastry chefs to instantaneously toggle between a chronological delivery timeline (Agenda View) and a monthly capacity overview grid ($7 \times 5$ Grid) equipped with color-coded refrigerator capacity indicators ("traffic light"), preventing kitchen overbooking, missed deadlines, and baker burnout.

---

## Flow

**Trigger:** The baker navigates to the «Заказы» tab (Bottom Tab 4) or toggles the segment control `[ Agenda Timeline ]` / `[ Сетка месяца ]`.

**Happy Path (Wedding Weekend Capacity Audit on PRO Tier):**
1. **User:** taps the «Заказы» tab.
2. **System:** immediately ($< 16$ ms) renders the default «Список дедлайнов» grouped chronologically by delivery day (Today, Tomorrow, Saturday...), accompanied by monthly active order counts, projected revenue, and uncollected balance in the header.
3. **User:** taps `[ Сетка месяца ]` to evaluate production workload for upcoming weekend orders.
4. **System:** verifies subscription status (`subscriptionTier === 'pro'`).
5. **System:** reads bakery capacity thresholds from `BakeryCapacitySettings` ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)): `maxDailyOrders = 4`, `maxDailyWeightKg = 12.0`, `trackLaborHoursEnabled = true` (8.0 h limit).
6. **System:** smoothly displays the $7 \times 5$ monthly matrix. Beneath each calendar day, capacity markers reflect production load:
   - 🟢 Green dot: comfortable capacity ($\le 50\%$ of studio limit);
   - 🟡 Yellow dot: high utilization (up to $100\%$ limit);
   - 🔴 Red dot and soft crimson cell highlight: studio overload (orders, gross weight $\ge 12$ kg, or prep labor hours $> 8.0$ h exceeded).
7. **User:** taps «26 сентября» (a red Saturday).
8. **System:** locks focus on the selected date, displays a prominent alert card:  
   *«⚠️ SATURDAY, SEPTEMBER 26 — ALERT: Studio at maximum capacity! 3 tiered cakes (14.5 kg • ~11.5 h prep labor). Exceeds 8h shift by 3.5h!»*,  
   and filters the bottom agenda view strictly for September 26.
9. **User:** verifies full refrigerator shelf occupancy and declines a walk-in emergency custom inquiry, avoiding kitchen breakdown.

**Error Paths:**
- User on Free Starter Tier taps `[ Сетка месяца ]` → System intercepts transition and opens an informative modal preview showcasing workload heatmaps and prompting upgrade to BakeCost PRO ([Screen 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)). The Agenda Timeline remains 100% accessible on Free.
- Selected month has zero orders → System displays a friendly Empty State with a clean baking sheet graphic, stating: *«В этом месяце заказов пока нет. Самое время забронировать даты!»* with a `[ + New Order ]` action.
- Erroneous device system time zone → System normalizes all date timestamps using local device time into ISO 8601 strings (YYYY-MM-DD), avoiding midnight boundary date shifts.
- User attempts to schedule a cake on an overloaded day via FAB `[ + ]` → System displays a cautionary modal: *«Лимит цеха превышен. Добавление заказа на эту дату может привести к нехватке места в холодильнике или переработке. Продолжить?»* with confirmation options.

**Post-conditions:**
- The selected view mode (Timeline vs Grid) persists in local client storage (`app_preferences` via AsyncStorage/SQLite) and restores on subsequent sessions.
- Month-level financial metrics (orders, projected revenue, pending receivables) update reactively when order changes occur.

---

## Preconditions
- Local SQLite database initialized with the `orders` table.
- Capacity parameters configured in `kitchenCapacity` (or default fallback: 4 cakes, 12.0 kg, 8.0 h).

---

## Acceptance Criteria
- [ ] **AC-1 (Instant Mode Switching & PRO Paywall):** On PRO plans, toggling between «Список дедлайнов» and «Month Grid» completes in $< 16$ ms (60 FPS). On Free tier, tapping «Month Grid» routes to [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md).
- [ ] **AC-2 (Reactive Header Metrics):** The app bar displays total active orders for the selected month, aggregate gross revenue ($\sum P_{total}$), and uncollected receivables ($\sum P_{remaining}$).
- [ ] **AC-3 (Adaptive Traffic Light Indicators):** Grid date cells show dot markers corresponding to studio capacity settings from [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md): $\le 50\%$ limit — green (`#10B981`), $51\%–100\%$ — amber (`#F59E0B`), $> 100\%$ — red (`#EF4444`).
- [ ] **AC-4 (Adaptive Overload Guard):** Date cells activate `overload` alerts when any configured metric exceeds limits: `orders_count > maxDailyOrders` OR `total_weight_kg > maxDailyWeightKg` OR (when enabled) `total_labor_hours > maxDailyLaborHours`.
- [ ] **AC-5 (Optional Labor Hours Tracking):** Upon first calendar briefing with configured dessert recipes, the app queries the baker: *«Your recipe tech cards contain prep hours. Would you like to enable daily shift labor monitoring (e.g., 8 hrs)?»*. When accepted, the toggle activates in settings.
- [ ] **AC-6 (Date Tap Filtering):** Tapping any calendar day cell smoothly scrolls and filters the lower order list strictly for that date.
- [ ] **AC-7 (Month Selector Picker):** The month dropdown selector enables historical order review and production scheduling up to 6 months into the future.
- [ ] **AC-8 (Preference Persistence):** The last active viewing mode (Agenda vs Grid) persists across application restarts.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/orders-calendar-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- Segment control:
  `flex-row bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl mb-3`
  - Active segment: `bg-white dark:bg-neutral-900 shadow-sm rounded-lg py-2 px-4 text-center font-bold text-xs`.
- Monthly calendar grid:
  $7 \times 5$ matrix labeled `MON, TUE, WED, THU, FRI, SAT, SUN`.
  - Date cell: `h-11 w-full flex items-center justify-center rounded-xl relative`.
  - Load dot: `w-1.5 h-1.5 rounded-full mt-0.5`.
  - Overloaded cell: `bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800`.
- Summary bar:
  `px-4 py-3 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800`.
  - Projected revenue: `text-sm font-semibold text-neutral-900 dark:text-neutral-100`.
  - Pending receivable: `text-xs font-bold text-amber-600 dark:text-amber-400`.

---

## Data Contract

```typescript
export type CalendarViewMode = 'timeline' | 'month_grid';
export type WorkloadLevel = 'low' | 'medium' | 'overload';

export interface BakeryCapacitySettings {
  maxDailyOrders: number;             // 4
  maxDailyWeightKg: number;           // 12.0
  trackLaborHoursEnabled: boolean;    // false
  maxDailyLaborHours: number;         // 8.0
}

export interface WorkloadDay {
  date: string;                       // "2026-09-26" (YYYY-MM-DD)
  ordersCount: number;                // 3
  totalWeightKg: number;              // 14.5
  totalLaborHours?: number;           // 11.5 (total labor hours)
  loadLevel: WorkloadLevel;           // 'overload'
  hasUrgentOrders: boolean;           // true/false
}

export interface MonthFinancialSummary {
  yearMonth: string;                  // "2026-09"
  activeOrdersCount: number;          // 8
  projectedRevenueRub: number;        // 38400.00
  collectedDepositsRub: number;       // 21600.00
  pendingReceivablesRub: number;      // 16800.00
}

export interface CalendarFilterState {
  viewMode: CalendarViewMode;
  selectedMonth: string;              // "2026-09"
  selectedDate?: string;              // "2026-09-26"
  statusFilter: string;               // 'all'
}
```

---

## Out of Scope
- Two-way synchronization with external calendar ecosystems (Google Calendar, Apple iCal, Outlook) — MVP schedule is 100% locally managed in SQLite.
- Direct self-service customer appointment booking web widgets.

---

## Technical Notes
- Daily workload objects `WorkloadDay` are memoized in Zustand state and recomputed only on SQLite `orders` table mutation events (`INSERT / UPDATE / DELETE`).
- Dynamic capacity overload calculation:
  ```typescript
  function evaluateDayLoad(
    ordersCount: number,
    totalWeightKg: number,
    totalLaborHours: number,
    capacity: BakeryCapacitySettings
  ): WorkloadLevel {
    const isOver = 
      ordersCount > capacity.maxDailyOrders ||
      totalWeightKg > capacity.maxDailyWeightKg ||
      (capacity.trackLaborHoursEnabled && totalLaborHours > capacity.maxDailyLaborHours);

    if (isOver) return 'overload';
    if (ordersCount > capacity.maxDailyOrders / 2 || totalWeightKg > capacity.maxDailyWeightKg / 2) {
      return 'medium';
    }
    return 'low';
  }
  ```
- SQL query for month aggregations:
  ```sql
  SELECT 
    due_date,
    COUNT(id) AS orders_count,
    SUM(target_weight_kg) AS total_weight_kg
  FROM orders
  WHERE due_date LIKE '2026-09%' AND status != 'cancelled'
  GROUP BY due_date;
  ```

---

## Related
- `[Screen 4.1] Orders Ledger & Production Calendar`: [orders-calendar-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- `[Screen 1.1] Operations Dashboard`: [daily-operations-dashboard-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)
- `[Screen 7.1] Bakery Settings`: [bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- `[Screen 7.3] BakeCost PRO Subscription Paywall`: [paywall-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)
- `[F-039] Multi-Stage Pastry Production Lifecycle & Rapid Status Stepper`: [F-039-multi-stage-order-status-stepper.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-039-multi-stage-order-status-stepper.md)
- `[F-040] Dynamic Handover Urgency Alerts & Deadline Countdown Engine`: [F-040-handover-deadline-urgency-alerts.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-040-handover-deadline-urgency-alerts.md)
