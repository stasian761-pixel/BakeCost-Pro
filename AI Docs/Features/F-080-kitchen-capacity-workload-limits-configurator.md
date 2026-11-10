# [F-080] «Конфигуратор мощности цеха, лимитов холодильника и сменной нагрузки» (Kitchen Capacity, Refrigerator Storage & Shift Workload Limits Configurator)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 4.1 (Orders Calendar & Production Schedule)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md), [Screen 1.1 (Daily Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 4.2 (Order Edit Screen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)

---

## Intent
Enables pastry chefs to configure physical studio capacity thresholds (refrigerator shelf space in units of finished cakes, maximum aggregate cake weight per shift in kg, and optional recipe labor hour limits) to automatically calibrate traffic-light overload warnings across the Orders Calendar [ Экран 4.1 ] and Operations Dashboard [Screen 1.1], preventing dessert chilling defects and artisan burnout.

---

## Flow

**Trigger 1:** Selecting refrigerator cake capacity chips or inputting a custom count on [Screen 7.1].  
**Trigger 2:** Selecting maximum aggregate batch weight chips or toggling shift labor hour monitoring.

**Happy Path 1 (Configuring Refrigerator Shelves & Aggregate Weight Limits):**
1. **User:** taps the refrigerator capacity chip `[ ● 4 торта ]` (or taps `[ Своё: _ ]` and inputs `5`).
2. **User:** selects maximum aggregate weight chip `[ ● 12 кг ]` (or types `15` kg).
3. **System:** reactively persists parameters to the SQLite `settings` table (`kitchenCapacity.maxDailyOrders = 4`, `kitchenCapacity.maxDailyWeightKg = 12.0`).
4. **System:** acknowledges selection with tactile vibration `Haptics.selectionAsync()`.
5. **System:** immediately recomputes traffic-light thresholds for the Orders Calendar [ Экран 4.1 ]:
   - Green (comfortable capacity): $\le 2$ cakes and $\le 6$ kg;
   - Yellow (near capacity): $3$–$4$ cakes or $6.1$–$12$ kg;
   - Red (studio overload): $> 4$ cakes or $> 12$ kg.

**Happy Path 2 (Enabling Shift Labor Hours Monitoring):**
1. **User:** flips the toggle switch `[ Включить контроль часов работы ]`.
2. **System:** animates open a shift duration selector defaulted to `[ 8.0 ч/смена ▼ ]` (options: 6.0h, 8.0h, 10.0h, 12.0h).
3. **User:** selects `8.0 h/day`.
4. **System:** saves `trackLaborHoursEnabled = true` and `maxDailyLaborHours = 8.0`.
5. **System:** when computing scheduled dates, sums estimated manual prep hours (`labor_hours`) from recipe cards [ Экрана 2.2 ] across all orders assigned to that day, flagging shifts exceeding 8.0 hours.

**Error Paths:**
- User enters zero or negative cake count $\rightarrow$ System: blocks value, resets field to minimum threshold `1 cake`, and accents input in amber.
- Unrealistic daily weight entered ($> 150$ kg for micro-bakery) $\rightarrow$ System: presents confirmation dialog: *«Вы указали лимит веса свыше 150 кг. Проверьте правильность введенного значения»*, saving only upon explicit confirmation.
- Minimum shift duration set below 1.0 hour $\rightarrow$ System: enforces a floor value of `2.0 h/day`.

**Post-conditions:**
- Studio capacity limits are synchronized in Zustand and persisted in SQLite.
- Calendar heatmaps [ Экран 4.1 ] and Dashboard metrics [Screen 1.1] dynamically update status badges without requiring an app reboot.

---

## Preconditions
- Screen 7.1 is open in the application.

---

## Acceptance Criteria
- [ ] **AC-1 (Rapid Refrigerator Presets):** Provides high-contrast chips `[ 2 ]`, `[ 3 ]`, `[ 4 cakes ]`, `[ 6 ]` plus an integer custom input field `[ Custom ]`.
- [ ] **AC-2 (Aggregate Weight Thresholds):** Features quick chips `[ 8 kg ]`, `[ 12 kg ]`, `[ 16 kg ]` and numeric input with 0.5 kg stepping.
- [ ] **AC-3 (Dual Overload Trigger Logic):** A calendar date marks red if EITHER constraint is violated (unit cake capacity OR aggregate weight).
- [ ] **AC-4 (Optional Labor Tracking):** Labor tracking toggle defaults to `false`. When enabled, sums prep duration from linked recipe cards.
- [ ] **AC-5 (Real-Time Reactive Cascade):** Threshold adjustments immediately reflect on active calendar instances via unified Zustand selectors.
- [ ] **AC-6 (Kitchen Ergonomics):** All preset touch targets meet or exceed $48 \times 48$ dp with high-contrast active states.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- Section 5: Studio Capacity & Calendar Limits (Block 4.5):
  - Card container: `mt-4 p-4 rounded-2xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-sm`.
  - Section header: `text-sm font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3`.
  - Refrigerator chips row: `flex-row gap-2 mt-1.5 flex-wrap`.
  - Active chip: `h-12 px-4 rounded-xl bg-primary-600 text-white font-semibold items-center justify-center`.
  - Inactive chip: `h-12 px-4 rounded-xl bg-neutral-100 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-600 items-center justify-center`.
  - Shift duration container: `flex-row items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 mt-3`.

---

## Data Contract

```typescript
export interface BakeryCapacitySettingsDTO {
  maxDailyOrders: number;             // 4 (refrigerator shelf limit)
  maxDailyWeightKg: number;           // 12.0 (maximum aggregate weight per shift)
  trackLaborHoursEnabled: boolean;    // false (track labor hours)
  maxDailyLaborHours: number;         // 8.0 (maximum shift duration in hours)
}

export interface UpdateBakeryCapacityRequest {
  maxDailyOrders?: number;
  maxDailyWeightKg?: number;
  trackLaborHoursEnabled?: boolean;
  maxDailyLaborHours?: number;
}

export interface WorkloadCapacityStatusDTO {
  targetDate: string;                 // "2026-09-28"
  scheduledOrdersCount: number;       // 3
  scheduledTotalWeightKg: number;     // 8.5
  scheduledLaborHours: number;        // 6.2
  trafficLightStatus: 'green' | 'yellow' | 'red';
  overloadReasons: Array<'orders_limit_exceeded' | 'weight_limit_exceeded' | 'shift_hours_exceeded'>;
}
```

---

## Out of Scope
- Interactive dual calendar UI rendering — specified in [F-038].
- Recipe prep time benchmarking in dessert calculator — specified in [F-005].
- Hard blocking order creation when capacity is reached (system advises and warns, but does not prohibit baker intake).

---

## Technical Notes
- Stored in SQLite as JSON column `kitchen_capacity_json` within the `settings` table.
- Calendar indicator employs a memoized Zustand selector `selectDayWorkload(date, capacitySettings)` to prevent redundant re-renders of 35 grid cells.

---

## Related
- [`[F-038] Dual-View Production Calendar & Kitchen Workload Capacity Monitor`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-038-orders-dual-calendar-workload.md)
- [`[F-046] Commercial Order Draft Lifecycle, Form Validation & Atomic Booking Commit`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-046-order-draft-validation-atomic-commit.md)
- [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- [Screen 4.1 (Orders Calendar Screen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
