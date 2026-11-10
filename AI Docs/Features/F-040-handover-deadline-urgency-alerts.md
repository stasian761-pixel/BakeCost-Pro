# [F-040] «Динамические алерты дедлайнов и таймер обратного отсчета сдачи» (Dynamic Handover Urgency Alerts & Deadline Countdown Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 4.1 (Orders Ledger & Production Calendar)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 4.2 (Order Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)

---

## Intent
Automatically monitors the time remaining until dessert handover to client or courier, triggers high-visibility urgency badges («🔥 Urgent») when $<2$ hours remain, automatically elevates urgent orders to the top of the schedule, and issues local system notifications to eliminate missed deadlines.

---

## Flow

**Trigger:** Device background timer evaluates today's scheduled order deadlines or the baker opens the Orders tab when less than 120 minutes remain until customer handover.

**Happy Path (Urgency Warning 1 Hour 15 Minutes Ahead):**
1. **System:** periodically (every 60 seconds) evaluates device local time against `due_date` and `due_time` across all non-ready and non-completed orders.
2. **System:** detects that Anna Smirnova's order (Mango Passion Cake, handover today at 14:00) has 75 minutes remaining ($< 120$ minutes).
3. **System:** sets reactive flag `isUrgentToday = true` and `remainingMinutes = 75`.
4. **User:** glances at the phone lying on the kitchen countertop.
5. **System:** on [ Экране 4.1 ], elevates Anna Smirnova's order to the top of the "Today" list and mounts a pulsing urgency badge:  
   *`🔥 14:00 (in 1 hr 15 mins)`*  
   with high-contrast amber-red styling.
6. **System (Local Notification):** at 60 minutes and 30 minutes before deadline, local notification scheduler (`expo-notifications`) fires a high-priority heads-up banner on the lockscreen:  
   *«🔥 Handover in 30 minutes! Anna Smirnova: Mango Passion Cake (2.2 kg). Time to box and check toppers!»*.
7. **User:** packs the cake into a carrier box, fastens the satin ribbon, and marks status as `[ ✅ Готов к выдаче ]`.
8. **System:** clears the urgency countdown and replaces the flame badge with a calm green ready badge.

**Error Paths:**
- Deadline reached but order is still not marked ready (`remainingMinutes <= 0`) → badge shifts to deep crimson alert mode: *`🚨 Overdue by 12 mins!`*, prompting the baker to immediately contact the client.
- User denied notification permissions in Android / iOS settings → in-app visual badges and schedule re-ordering continue to work reliably; settings screen renders an unobtrusive recommendation to enable notifications.
- Manual device system clock adjustments → system verifies monotonic time progression and recalculates countdown offsets.

**Post-conditions:**
- Urgency status `isUrgentToday` surfaces on the Operations Dashboard ([Screen 1.1]) urgent task list.
- Scheduled local notifications are cancelled automatically when order moves to `ready` or `completed`.

---

## Preconditions
- The order specifies exact delivery date `dueDate` (today) and target time `dueTime` (HH:MM).
- Order status is not `ready`, `completed`, or `cancelled`.

---

## Acceptance Criteria
- [ ] **AC-1 (Dynamic 120-Minute Urgency Trigger):** If an order is scheduled for today and the countdown to `dueTime` is between 1 and 120 minutes, the order card receives urgency flags and flame badge `🔥`.
- [ ] **AC-2 (Priority Re-Ordering):** Within the "TODAY" section, urgent orders automatically sort to the top above non-urgent items.
- [ ] **AC-3 (Human-Readable Countdown Formatting):** The countdown badge presents clear intervals: *«in 1 hr 45 mins»*, *«in 50 mins»*, *«in 5 mins»*.
- [ ] **AC-4 (Overdue Indication):** When current time exceeds `dueTime`, the badge transitions to emergency style: *«🚨 Overdue by N mins»* with deep red background (`#991B1B`).
- [ ] **AC-5 (Offline Local Push Notifications):** Local push notifications via `expo-notifications` trigger at 60 and 30 minutes prior to deadline even if the screen is locked and without cellular internet.
- [ ] **AC-6 (Automatic Alert Dismissal):** Updating order status to `ready` or `in_delivery` immediately silences the urgency timer and de-schedules queued push alerts.
- [ ] **AC-7 (Dashboard Synchronization):** Urgent order counts synchronize in real-time with the alert card on [Screen 1.1].

---

## UI / UX Behavior
Screen: [AI Docs/Screens/orders-calendar-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- Urgent deadline badge:
  `bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700/60 px-2.5 py-1 rounded-lg flex-row items-center gap-1.5`.
  - Flame icon: `lucide: Flame` (`text-rose-600 dark:text-rose-400 animate-pulse`).
  - Text: `text-rose-800 dark:text-rose-200 font-extrabold text-xs tracking-tight`.
- Standard time badge (non-urgent):
  `bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 px-2 py-0.5 rounded-md font-semibold text-xs`.
- Overdue badge:
  `bg-red-600 text-white font-black text-xs px-2.5 py-1 rounded-lg shadow-sm`.

---

## Data Contract

```typescript
export interface DeadlineUrgencyInfo {
  orderId: string;
  orderNumber: string;
  dueDate: string;                    // "2026-09-22"
  dueTime: string;                    // "14:00"
  remainingMinutes: number;           // 75
  isUrgentToday: boolean;             // true (<120 min)
  isOverdue: boolean;                 // false
  formattedCountdown: string;         // "in 1 hr 15 mins"
}

export interface ScheduledUrgencyNotification {
  notificationId: string;
  orderId: string;
  triggerTimestamp: number;          // epoch ms
  minutesBeforeDeadline: number;      // 60 | 30
  title: string;
  body: string;
}
```

---

## Out of Scope
- Automated external SMS/WhatsApp notifications sent to customers via paid commercial telecommunications gateways (all push alerts are local to the baker).
- Smartwatch companion applications (WearOS / watchOS slated for v2.0).

---

## Technical Notes
- Real-time countdowns utilize a lightweight React Hook `useOrderCountdown()`, evaluating tick state every 60 seconds. When app enters background, interval pauses, resuming immediate recalculation via `AppState` upon foregrounding.
- Local notification scheduling routine:
  ```typescript
  import * as Notifications from 'expo-notifications';

  async function scheduleDeadlineAlert(order: OrderLedgerItem) {
    const deadline = new Date(`${order.dueDate}T${order.dueTime}:00`);
    const trigger30m = new Date(deadline.getTime() - 30 * 60 * 1000);
    
    if (trigger30m > new Date()) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `🔥 Handover in 30 minutes!`,
          body: `${order.clientName}: ${order.dessertName} (${order.targetWeightKg} kg)`,
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: trigger30m,
      });
    }
  }
  ```

---

## Related
- `[ Экране 4.1 ] Orders Ledger & Production Calendar`: [orders-calendar-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- `[Screen 1.1] Operations Dashboard`: [daily-operations-dashboard-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)
- `[F-038] Dual-View Production Calendar & Kitchen Workload Capacity Monitor`: [F-038-orders-dual-calendar-workload.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-038-orders-dual-calendar-workload.md)
- `[F-039] Multi-Stage Pastry Production Lifecycle & Rapid Status Stepper`: [F-039-multi-stage-order-status-stepper.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-039-multi-stage-order-status-stepper.md)
- `[F-041] One-Tap Customer Communications & Handover Logistics Dispatcher`: [F-041-one-tap-client-comms-logistics.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-041-one-tap-client-comms-logistics.md)
