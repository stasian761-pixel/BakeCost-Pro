# [F-022] «Кухонный оверлей параллельных таймеров выпечки и созревания» (Sticky Kitchen Timers & Proofing Overlay)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 2.4 (Sub-Recipes Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md), [Screen 5.1 (Hands-Free Kitchen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 1.1 (Daily Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md)

---

## Intent
Provides bakers with an omnipresent floating timer widget (sponge baking, caramel boiling, chocolate tempering, confit stabilization) pinned across catalog and work screens, backed by persistent background OS push alarms and haptic feedback, preventing burnt batches and ruined stock.

---

## Flow

**Trigger:** The baker initiates a sub-recipe cooking process (from tech card [Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md), hands-free voice command via [F-010](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md), or quick timer button).

**Happy Path (Monitoring chocolate chiffon sponge in oven):**
1. **User:** starts a 35-minute baking timer (175°C).
2. **System:** registers the timer in global Zustand state, schedules an immutable OS notification via `expo-notifications` at exact target time ($T_{now} + 35\text{ mins}$), engages Keep-Awake screen mode, and mounts OS background widgets:
   - **iOS:** ActivityKit Live Activity with live ticking timer in Dynamic Island and on Lock Screen;
   - **Android:** Foreground Service Ongoing Notification (`setOngoing(true)`) with native system `Chronometer`.
3. **System:** mounts a high-contrast sticky pill above the bottom tab bar on [Screen 2.4 (Sub-Recipes)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md): `[ ⏳ ТАЙМЕР: Бисквит 34:59 ]`.
4. **User:** browses sub-recipe catalog, checks frosting recipes — timer pill remains persistently docked, displaying smooth live countdown.
5. **User:** taps timer pill.
6. **System:** expands compact quick-control drawer:
   - Action `[ +5 мин ]` (extend bake if sponge center is wet);
   - Action `[ ⏸ Pause ]`;
   - Action `[ ✕ Отмена ]`.
7. **User:** taps `[ +5 мин ]` ➔ timer advances to `39:59`, background notification, Live Activity, and Ongoing Notification automatically resynchronize for +5 minutes.
8. **User:** minimizes app or locks phone screen. Timer continues ticking on iOS Lock Screen and Android notification drawer without consuming React Native rendering cycles.
9. **System:** upon expiry, OS wakes device, plays looping high-priority alarm sound (`baking_timer.wav`), delivers intensive vibration sequence, and displays heads-up banner: *«🔥 Бисквит готов! Пора вынимать форму из духовки!»*.
10. **User:** dismisses notification or taps «Ок» ➔ alarm silences, timer pill dismounts, Live Activity concludes.

**Error Paths:**
- App process terminated by OS memory manager → timer remains fully intact: end timestamp is persisted as Unix epoch milliseconds, and native OS notification fires on schedule.
- OS notification permissions denied by user → displays warning banner: *«Внимание: уведомления отключены. Таймер будет звенеть только при открытом приложении»*.
- Simultaneous launch of $>3$ timers → pill groups indicators: `[ ⏳ 2 Timers: Sponge (12:00) | Confit (04:30) ]` with swipe paging.

**Post-conditions:**
- Baker prevents burnt sponge cakes or overcooked caramel while juggling kitchen multi-tasking.

---

## Preconditions
- Local notification permissions granted on initial setup.
- High-priority alarm audio channel configured in app manifest.

---

## Acceptance Criteria
- [ ] **AC-1 (Sticky placement):** Timer pill docks at `bottom: 64 dp` (above bottom tab bar) with `z-index: 50` without obstructing FAB button `[ ➕ New Batch ]`.
- [ ] **AC-2 (Minimal friction):** Tapping pill opens `+5 min`, `Pause`, and `Cancel` with generous $\ge 48 \times 48$ dp touch targets.
- [ ] **AC-3 (Background reliability):** Timer relies on absolute `endTimestamp` (Unix ms) and OS push trigger via `expo-notifications`, ensuring alarm triggers even if phone is locked.
- [ ] **AC-4 (Parallel tasks):** Supports up to 3 concurrent timers (e.g., baking, pectin boiling, blast chiller stabilization).
- [ ] **AC-5 (Cross-tab persistence):** Pill remains visible across [Screen 2.4 (Sub-Recipes)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md), [Screen 2.1 (Desserts)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md), [Screen 3.1 (Pantry)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), and [Screen 4.1 (Orders)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md).
- [ ] **AC-6 (Intensive alarm):** Expiry triggers audible alarm sound looping for at least 30 seconds accompanied by pattern vibration `[0, 500, 200, 500]`.
- [ ] **AC-7 (iOS Dynamic Island & Live Activities):** Minimizing the app automatically starts an ActivityKit Live Activity on Dynamic Island and Lock Screen with native hardware-accelerated countdown.
- [ ] **AC-8 (Android Ongoing Notification):** On Android, the timer mounts as a non-dismissible pinned notification (`setOngoing(true)`) leveraging the system `Chronometer` widget, shielded against OS process eviction.

---

## UI / UX Behavior
Screen: [sub-recipes-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md)
- Pill style: translucent blurred surface `bg-neutral-900/90 dark:bg-neutral-100/90 text-white dark:text-neutral-900 px-4 py-2 rounded-full shadow-xl flex-row items-center space-x-2`.
- Status pulse: `animate-ping bg-amber-400 w-2 h-2 rounded-full`.
- Monospace digits: `font-mono font-bold text-sm tracking-wider` preventing layout jitter during second-by-second ticks.

---

## Data Contract

```typescript
export type KitchenTimerType = 'baking' | 'boiling' | 'chilling' | 'proofing' | 'custom';

export interface KitchenTimerState {
  id: string;
  label: string;
  type: KitchenTimerType;
  durationSeconds: number;
  startTimestamp: number;              // Date.now()
  endTimestamp: number;                // Unix ms
  isRunning: boolean;
  notificationId?: string;
}

export interface TimerQuickActionPayload {
  timerId: string;
  action: 'add_time' | 'pause' | 'resume' | 'cancel';
  extraSeconds?: number;               // 300 for +5 minutes
}
```

---

## Out of Scope
- IoT integration with smart connected ovens (Matter / Bluetooth).
- Camera-based video monitoring of oven browning.

---

## Technical Notes
- Notification trigger configuration:
  ```typescript
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: '🔥 Oven Timer Complete!',
      body: `${label} has finished baking/stabilizing`,
      sound: 'kitchen_alarm.wav',
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: { date: new Date(endTimestamp) },
  });
  ```
- Uses `expo-keep-awake` while timer is actively counting down on foreground screen.
- **Native OS Background Bridge (OS Background Engine):**
  - **iOS (ActivityKit & Dynamic Island):** Powered by native Swift module `KitchenTimerActivity`. Starting a timer invokes `Activity.request(attributes:content:)`. The Dynamic Island widget natively renders `Text(timer.endDate, style: .timer)` without requiring battery-draining JS thread wakeups.
  - **Android (Foreground Service & Ongoing Notification):** Launches a Foreground Service with notification flags `setOngoing(true)`, `setUsesChronometer(true)`, and `setChronometerCountDown(true)`, enabling the Android system UI to render the hardware countdown directly in the notification shade and on Always-On Displays.

---

## Related
- `[F-010] Hands-Free Kitchen Voice Assistant`: [F-010-voice-kitchen-assistant.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md)
- `Screen 2.4`: [sub-recipes-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md)
- `Screen 5.1`: [hands-free-kitchen-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)
