# Patch Proposal: OS-Level Kitchen Timers with iOS Live Activities & Android Ongoing Notifications

> **Status:** Proposal / Architectural Draft (Draft Proposal — no changes to core codebase)  
> **Date:** September 2026  
> **Section:** Develop / Architecture / Task new patch  
> **Target Modules:** `app/components/timers/`, `modules/kitchen-timer-native/`, `useKitchenTimerStore`, `ios/KitchenTimerWidget/`, `android/app/src/main/java/.../KitchenTimerService.kt`  
> **Related Features & Screens:** [F-022 (Sticky Kitchen Timers & Proofing Overlay)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-022-sticky-kitchen-timers-overlay-en.md), [Screen 2.4 (Sub-Recipes Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md), [Screen 5.1 (Hands-Free Kitchen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md)  
> **Purpose:** Detailed architectural specification for native background kitchen timer implementations on iOS (ActivityKit, Dynamic Island, Lock Screen Live Activities) and Android (Foreground Service, persistent `setOngoing(true)` notification, hardware `Chronometer`), eliminating timer cancellation or throttling when the device is locked or memory-constrained.

---

## 1. Problem Statement & Strategic Goals

### 1.1. Confectionery Bakery Operating Reality
In an active bakery, pastry chefs multitask continuously: baking sponges, caramelizing sugars to $118^\circ\text{C}$, pasteurizing egg yolks, and proofing mousse inserts in blast chillers. During these critical steps, chefs routinely:
1. Minimize the app to answer customer inquiries on WhatsApp or Telegram;
2. Lock the device with flour-dusted hands or leave the phone on a side bench;
3. Launch memory-intensive camera apps to photograph freshly finished cakes.

### 1.2. React Native Technical Bottlenecks:
- **JavaScript Runtime Throttling:** When an app is backgrounded or the display powers off, mobile operating systems freeze the JavaScript thread within 10–30 seconds to conserve battery.
- **Low Memory Killer (LMK) Eviction:** When a chef launches a camera app (allocating 400–600 MB RAM), background calculator apps are frequently terminated by the Android LMK. Standard JavaScript `setInterval` timers instantly die, leading to incinerated cakes in the oven.
- **Countdown-Free Push Notifications:** Standard notifications (`expo-notifications`) only fire upon timer completion. The baker cannot glance at remaining time (e.g. 12 minutes vs 3 minutes) without unlocking the device and reopening the app.

### 1.3. Solution: Native Hardware-Accelerated OS Widgets
- **Apple iOS 16.1+ ActivityKit (Dynamic Island & Lock Screen):** Live widget rendered inside the Dynamic Island pill and on the Lock Screen. Driven directly by the iOS window manager using absolute timestamps with zero JavaScript thread battery drain.
- **Google Android Foreground Service & Chronometer Notification:** A high-priority, non-dismissible notification (`setOngoing(true)`) hosting a ticking native system `Chronometer`, elevating process priority and safeguarding against LMK eviction.

---

## 2. Background Timer Execution Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor Chef as Pastry Chef
    participant App as React Native UI ([2.4] / [5.1])
    participant Store as useKitchenTimerStore (Zustand)
    participant Bridge as KitchenTimerNativeModule
    participant iOS as iOS ActivityKit (Dynamic Island)
    participant Android as Android Foreground Service
    participant OSAlarm as Audio & Haptic Alarm Engine

    Chef->>App: Start Timer: "Chocolate Chiffon" (35 mins)
    App->>Store: startTimer({ label, durationSeconds: 2100 })
    Store->>Store: targetTimestamp = Date.now() + 2100*1000
    Store->>Bridge: startNativeTimerSession(id, label, targetTimestamp)

    alt Platform iOS (iOS 16.1+)
        Bridge->>iOS: Activity<KitchenTimerAttributes>.request()
        iOS-->>Chef: Dynamic Island: [ ⏳ Sponge 34:59 ]
        Note over iOS: Native Text(targetDate, style: .timer)<br/>Ticks on Lock Screen and Always-On Display
    else Platform Android (API 26+)
        Bridge->>Android: startForegroundService(ACTION_START_TIMER)
        Android->>Android: NotificationCompat.Builder.setUsesChronometer(true)
        Android-->>Chef: Ongoing Notification: [ ⏳ Sponge 34:59 | +5 min | STOP ]
        Note over Android: Shielded against LMK (Foreground Service Priority)
    end

    Chef->>App: Minimizes app / locks phone screen
    Note over App: JavaScript thread sleeps, battery conserved

    Chef->>Chef: Glances at device screen
    Note over Chef,iOS: Observes real-time countdown: 12:15 without unlocking!

    alt Tapping "+5 Minutes" on Lock Screen
        Chef->>iOS: Tap Activity action [+5 min]
        iOS->>Bridge: Intent: addMinutes(5)
        Bridge->>Store: syncTimestamp(+300s)
    end

    Note over Store,OSAlarm: Timer expired: targetTimestamp reached
    OSAlarm->>Chef: Loud looped alarm 'kitchen_alarm.wav' + Pattern Haptics (Screen Wake-Up)
```

---

## 3. iOS Platform Implementation (ActivityKit & Swift)

### 3.1. Activity Attributes Contract (`KitchenTimerAttributes.swift`)

```swift
import ActivityKit
import Foundation

public struct KitchenTimerAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        public var endTimestamp: Date
        public var isPaused: Bool
        public var title: String
        public var stepHint: String // "Bake at 175°C"
    }

    public var timerId: String
    public var totalDurationSeconds: Int
}
```

### 3.2. Dynamic Island & Lock Screen Widget (`KitchenTimerLiveActivity.swift`)

```swift
import ActivityKit
import WidgetKit
import SwiftUI

@main
struct KitchenTimerLiveActivityWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: KitchenTimerAttributes.self) { context in
            // Lock Screen and Notification Center View
            LockScreenTimerView(context: context)
        } dynamicIsland: { context in
            DynamicIsland {
                // Expanded View on Long Press
                DynamicIslandExpandedRegion(.leading) {
                    Label(context.state.title, systemImage: "timer")
                        .font(.headline)
                        .foregroundColor(.orange)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(timerInterval: Date()...context.state.endTimestamp, countsDown: true)
                        .font(.system(.title2, design: .monospaced))
                        .fontWeight(.bold)
                        .foregroundColor(.green)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack {
                        Text(context.state.stepHint)
                            .font(.caption)
                            .foregroundColor(.secondary)
                        Spacer()
                        // Fast +5 min extension button via AppIntent
                        Button(intent: AddTimeIntent(timerId: context.attributes.timerId, minutes: 5)) {
                            Label("+5 min", systemImage: "plus.circle.fill")
                                .font(.caption.bold())
                        }
                        .buttonStyle(.borderedProminent)
                        .tint(.orange)
                    }
                }
            } compactLeading: {
                // Compact Leading Pill
                Image(systemName: "flame.fill")
                    .foregroundColor(.orange)
            } compactTrailing: {
                // Compact Trailing Pill: Hardware timer countdown
                Text(timerInterval: Date()...context.state.endTimestamp, countsDown: true)
                    .multilineTextAlignment(.trailing)
                    .frame(width: 44)
                    .font(.system(.footnote, design: .monospaced))
                    .foregroundColor(.green)
            } minimal: {
                // Minimalist Pill (when multiple Activities compete)
                Image(systemName: "timer")
                    .foregroundColor(.orange)
            }
        }
    }
}

struct LockScreenTimerView: View {
    let context: ActivityViewContext<KitchenTimerAttributes>

    var body: some View {
        HStack(spacing: 16) {
            Image(systemName: "flame.circle.fill")
                .resizable()
                .frame(width: 40, height: 40)
                .foregroundColor(.orange)
            
            VStack(alignment: .leading, spacing: 4) {
                Text(context.state.title)
                    .font(.headline)
                    .foregroundColor(.primary)
                Text(context.state.stepHint)
                    .font(.subheadline)
                    .foregroundColor(.secondary)
            }
            
            Spacer()
            
            VStack(alignment: .trailing, spacing: 4) {
                Text(timerInterval: Date()...context.state.endTimestamp, countsDown: true)
                    .font(.system(.title, design: .monospaced))
                    .fontWeight(.bold)
                    .foregroundColor(.green)
                Text("remaining")
                    .font(.caption2)
                    .foregroundColor(.secondary)
            }
        }
        .padding()
        .background(Color(UIColor.secondarySystemBackground))
    }
}
```

---

## 4. Android Platform Implementation (Foreground Service & Chronometer)

### 4.1. Foreground Service Architecture (`KitchenTimerForegroundService.kt`)

```kotlin
package com.pastrycalc.app.timers

import android.app.*
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import androidx.core.app.NotificationCompat
import com.pastrycalc.app.MainActivity
import com.pastrycalc.app.R

class KitchenTimerForegroundService : Service() {

    companion object {
        const val CHANNEL_ID = "kitchen_timers_channel_v1"
        const val NOTIFICATION_ID = 4001
        
        const val ACTION_START = "ACTION_START_TIMER"
        const val ACTION_STOP = "ACTION_STOP_TIMER"
        const val ACTION_ADD_5_MIN = "ACTION_ADD_5_MIN"
        
        const val EXTRA_TITLE = "extra_title"
        const val EXTRA_DURATION_MS = "extra_duration_ms"
        const val EXTRA_END_TIMESTAMP = "extra_end_timestamp"
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> {
                val title = intent.getStringExtra(EXTRA_TITLE) ?: "Kitchen Timer"
                val endTimestamp = intent.getLongExtra(EXTRA_END_TIMESTAMP, System.currentTimeMillis() + 60000)
                startForegroundTimer(title, endTimestamp)
            }
            ACTION_ADD_5_MIN -> {
                // Add 5 minutes to current countdown
            }
            ACTION_STOP -> {
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
            }
        }
        return START_NOT_STICKY
    }

    private fun startForegroundTimer(title: String, endTimestamp: Long) {
        createNotificationChannel()

        val remainingMs = endTimestamp - System.currentTimeMillis()
        val baseSystemClock = SystemClock.elapsedRealtime() + remainingMs

        // Intent to return to app upon tapping notification
        val openAppIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val pendingOpenApp = PendingIntent.getActivity(
            this, 0, openAppIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // Intent for "+5 min" shortcut action button
        val add5Intent = Intent(this, KitchenTimerForegroundService::class.java).apply {
            action = ACTION_ADD_5_MIN
        }
        val pendingAdd5 = PendingIntent.getService(
            this, 1, add5Intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("⏳ $title")
            .setContentText("Baking in progress • Tap to open")
            .setSmallIcon(R.drawable.ic_kitchen_timer)
            .setContentIntent(pendingOpenApp)
            .setOngoing(true)                                   // Non-dismissible by swipe!
            .setPriority(NotificationCompat.PRIORITY_HIGH)       // Pinned high priority in shade
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setUsesChronometer(true)                           // Hardware ticking Chronometer
            .setChronometerCountDown(true)                      // Reverse countdown mode
            .setWhen(baseSystemClock)                           // Target completion timestamp
            .addAction(R.drawable.ic_plus_5, "+5 min", pendingAdd5)
            .build()

        startForeground(NOTIFICATION_ID, notification)
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Kitchen Timers (Active Processes)",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Uninterrupted baking and proofing countdowns"
                setSound(null, null) // Silent ticking (alarm audio plays at finish)
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            }
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    override fun onBind(intent: Intent?) = null
}
```

---

## 5. TypeScript Native Bridge & Zustand Synchronization

### 5.1. Typed Native Interface (`KitchenTimerNative.ts`)

```typescript
import { NativeModules, Platform } from 'react-native';

interface NativeKitchenTimerBridge {
  startTimer(id: string, title: string, hint: string, endTimestampMs: number): Promise<boolean>;
  updateTimer(id: string, newEndTimestampMs: number): Promise<boolean>;
  stopTimer(id: string): Promise<boolean>;
  isLiveActivitiesSupported(): Promise<boolean>;
}

const { KitchenTimerNative } = NativeModules;

export const NativeTimerEngine = {
  start: async (id: string, title: string, hint: string, durationSeconds: number) => {
    const endTimestampMs = Date.now() + durationSeconds * 1000;
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      return await KitchenTimerNative?.startTimer(id, title, hint, endTimestampMs);
    }
    return false;
  },

  addMinutes: async (id: string, currentEndMs: number, extraMinutes: number) => {
    const newEndTimestampMs = currentEndMs + extraMinutes * 60 * 1000;
    return await KitchenTimerNative?.updateTimer(id, newEndTimestampMs);
  },

  stop: async (id: string) => {
    return await KitchenTimerNative?.stopTimer(id);
  }
};
```

### 5.2. Zustand Store with Automatic Native Synchronization (`useKitchenTimerStore.ts`)

```typescript
import { create } from 'zustand';
import { NativeTimerEngine } from './KitchenTimerNative';

export interface ActiveTimer {
  id: string;
  title: string;
  hint: string;
  durationSeconds: number;
  endTimestamp: number;
  isRunning: boolean;
}

interface KitchenTimerStore {
  activeTimers: ActiveTimer[];
  startTimer: (title: string, hint: string, durationSeconds: number) => Promise<string>;
  addMinutesToTimer: (id: string, minutes: number) => Promise<void>;
  stopTimer: (id: string) => Promise<void>;
}

export const useKitchenTimerStore = create<KitchenTimerStore>((set, get) => ({
  activeTimers: [],

  startTimer: async (title, hint, durationSeconds) => {
    const id = `timer_${Date.now()}`;
    const endTimestamp = Date.now() + durationSeconds * 1000;

    const newTimer: ActiveTimer = {
      id,
      title,
      hint,
      durationSeconds,
      endTimestamp,
      isRunning: true,
    };

    set((state) => ({ activeTimers: [...state.activeTimers, newTimer] }));

    // Mount native OS widget
    await NativeTimerEngine.start(id, title, hint, durationSeconds);
    return id;
  },

  addMinutesToTimer: async (id, minutes) => {
    const timer = get().activeTimers.find((t) => t.id === id);
    if (!timer) return;

    const updatedEndTimestamp = timer.endTimestamp + minutes * 60 * 1000;

    set((state) => ({
      activeTimers: state.activeTimers.map((t) =>
        t.id === id ? { ...t, endTimestamp: updatedEndTimestamp } : t
      ),
    }));

    await NativeTimerEngine.addMinutes(id, timer.endTimestamp, minutes);
  },

  stopTimer: async (id) => {
    set((state) => ({
      activeTimers: state.activeTimers.filter((t) => t.id !== id),
    }));

    await NativeTimerEngine.stop(id);
  },
}));
```

---

## 6. Screen & Feature Cross-Integration

1. **[Screen 2.4 (Sub-Recipes Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md):**
   - In-app, the timer renders as a sticky floating pill `[ ⏳ TIMER: Sponge 34:59 ]` docked right above the bottom navigation tabs.
   - When the baker backgrounds the app or turns off the screen, the native Live Activity / Ongoing Notification takes over seamlessly.
2. **[Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md):**
   - Tapping `[ ⏱ Start Baking Timer (35 min) ]` invokes `startTimer()` in the store, synchronizing both the in-app overlay and the native OS widget.
3. **[Screen 5.1 (Hands-Free Kitchen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md):**
   - The voice command *"Set a timer for sponge cake 35 minutes"* is processed by the local STT engine and directly invokes `startTimer()`. The baker continues kneading dough while glancing at the Dynamic Island countdown.

---

## 7. Patch Acceptance Criteria (AC)

* **AC-1 (iOS Dynamic Island Compact View):** On compatible iPhones (14 Pro, 15, 16), an active timer fits cleanly inside the Dynamic Island: flame icon on the leading edge and hardware countdown on the trailing edge.
* **AC-2 (iOS Lock Screen Live Activity):** The locked screen renders a dedicated timer card highlighting the sub-recipe name, temperature, and a prominent `[ +5 min ]` button that extends the timer without requiring FaceID or device unlock.
* **AC-3 (Android Ongoing Notification):** On Android 8.0+, the timer notification remains permanently pinned (`setOngoing(true)`), cannot be dismissed via swipe, and displays a live-ticking system `Chronometer`.
* **AC-4 (LMK Memory Eviction Immunity):** If the React Native JavaScript thread is terminated by memory-intensive third-party apps (e.g. 4K camera capture), the Foreground Service survives and reliably triggers the audio alarm at $T_{end}$.
* **AC-5 (Energy Efficiency):** Background power consumption does not exceed $<0.5\%$ battery per hour, as widget rendering is managed by the OS hardware compositor without waking the app processor.
