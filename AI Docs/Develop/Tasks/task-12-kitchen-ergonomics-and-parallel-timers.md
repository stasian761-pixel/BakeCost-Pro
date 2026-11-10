# Task 12: Kitchen UI Ergonomics, Keep-Awake & Parallel Baking Timers

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Implement specialized Kitchen UI standards (touch targets $\ge 48 \times 48$ dp, key actions $\ge 56$ dp, gloved-hand padding), continuous display wake-lock via `expo-keep-awake`, multi-stage parallel baking timers with `endTimestamp` in Zustand, background push alerts via `expo-notifications`, high-volume loop audio via `expo-audio`, floating sticky timer HUD widget, and Reanimated swipe gestures.  
> **Related Documents:**  
> * 📄 [Technical Stack Specification: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [PRD F-022 (Baking Timers & Audio Alerts): Features/F-022-baking-timers-alerts.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-022-baking-timers-alerts.md)  
> * 📄 [Kitchen Timers Patch Plan: Task new patch/kitchen-timers-live-activities-patch.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Task%20new%20patch/kitchen-timers-live-activities-patch.md)  
> * 📄 [Non-Functional Usability & Ergonomics: Develop/Non-functional-Requirements/usability-and-ergonomics.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Non-functional-Requirements/usability-and-ergonomics.md)  

---

## 1. Goal & Business Context

Operating a culinary application inside an active pastry kitchen presents physical conditions vastly different from standard mobile usage:
1. **Gloved & Flour-Dusted Hands:** Pastry chefs wear latex or nitrile gloves dusted with starch, flour, or chocolate glaze. Standard mobile touch targets ($32 \times 32$ dp) cause constant misclicks, input frustration, and destroyed work;
2. **Aggressive Screen Sleep Dimming:** Standard mobile OS battery saving dims screens after 30 seconds. A chef with hands immersed in dough cannot touch the screen to wake it up to check recipe gram weights or countdowns;
3. **Multiple Parallel Thermal Operations:** Confectioners juggle simultaneous tasks: Sponge 1 is in the oven (35 min), Fruit Confit is simmering on the induction hob (8 min), and Gelatin Ganache is stabilizing in the freezer (20 min). Missing an oven timer by 3 minutes ruins an entire batch of expensive Madagascar vanilla sponges;
4. **Noisy Ambient Exhaust Hoods:** Ambient kitchen noise drowns out gentle system chimes; the timer alarm must be penetrating, loud, and loop indefinitely until explicitly acknowledged.

The mission of Task 12 is to implement the comprehensive **Kitchen UI Ergonomics & Multi-Stage Timers Subsystem**:
- Enforce strict touch target sizing across all components ($\ge 48 \times 48$ dp, primary triggers $\ge 56$ dp);
- Integrate persistent wake lock via `expo-keep-awake`;
- Build the **Parallel Kitchen Timers Engine** managing multiple concurrent baking stages with absolute timestamp persistence (`endTimestamp`) in Zustand;
- Deliver background push notifications via `expo-notifications` ensuring alarms fire even if the device is locked in a pocket;
- Implement looping alarm playback via `expo-audio` (`baking_timer.wav`);
- Provide a global floating sticky widget floating over all application screens;
- Implement smooth swipe actions via `react-native-gesture-handler` and `react-native-reanimated`.

---

## 2. Architectural Solution & Technical Specification

```mermaid
flowchart TD
    subgraph ERGONOMICS ["Kitchen UI Ergonomics Layer"]
        TOUCH["Touch Targets >= 48dp (Primary >= 56dp)"]
        WAKE["expo-keep-awake (Active Timer / Screen Lock)"]
        HAPTIC["expo-haptics (Heavy / Warning Feedback)"]
        GESTURE["react-native-gesture-handler + Reanimated"]
    end

    subgraph TIMER_ENGINE ["Parallel Timers Engine (Zustand)"]
        TIMERS_STATE["useKitchenTimerStore"]
        TIMESTAMP["Absolute endTimestamp Paradigm"]
        LOCAL_NOTIF["expo-notifications (Scheduled Push Alarms)"]
    end

    subgraph AUDIO_HUD ["Audio & Floating HUD Presentation"]
        AUDIO["expo-audio (High-Volume Loop baking_timer.wav)"]
        HUD_WIDGET["Floating Sticky Timer Bar (All Screens)"]
    end

    TIMERS_STATE --> TIMESTAMP
    TIMESTAMP --> LOCAL_NOTIF
    LOCAL_NOTIF --> AUDIO
    TIMERS_STATE --> HUD_WIDGET
    TIMERS_STATE --> WAKE
    GESTURE --> HAPTIC
```

---

### 2.1. Absolute `endTimestamp` Architecture

A critical architectural pitfall in mobile timer development is relying on active `setInterval` tick intervals. When the phone screen turns off or the OS backgrounds the application, JavaScript execution is throttled or suspended, corrupting countdowns.

BakeCost Pro solves this using **Absolute End Timestamps**:
$$\text{endTimestamp} = \text{Date.now}() + \text{durationSeconds} \times 1000$$
1. The timer state in Zustand stores only `endTimestamp`;
2. When the app returns from the background, the UI simply computes:
   $$\text{remainingSeconds} = \text{Math.max}\left(0, \text{Math.round}\left(\frac{\text{endTimestamp} - \text{Date.now}()}{1000}\right)\right)$$
3. Concurrently, an exact system push notification is scheduled via `expo-notifications` with high priority (`PRIORITY_MAX`) and sound.

---

### 2.2. Parallel Timers Zustand Store (`useKitchenTimerStore`)

```typescript
// src/store/useKitchenTimerStore.ts
import { create } from 'zustand';
import * as Notifications from 'expo-notifications';
import { activateKeepAwakeAsync, deactivateKeepAwakeAsync } from 'expo-keep-awake';

export interface KitchenTimerItem {
  id: string;
  label: string;
  totalDurationSeconds: number;
  endTimestamp: number;
  notificationId: string | null;
  status: 'running' | 'paused' | 'ringing' | 'completed';
  colorTag: string; // Hex color for visual distinction
}

interface KitchenTimerState {
  timers: KitchenTimerItem[];
  isRinging: boolean;
  addTimer: (label: string, minutes: number, colorTag?: string) => Promise<void>;
  dismissTimer: (id: string) => Promise<void>;
  pauseTimer: (id: string) => void;
  resumeTimer: (id: string) => Promise<void>;
  stopRinging: () => void;
}

export const useKitchenTimerStore = create<KitchenTimerState>((set, get) => ({
  timers: [],
  isRinging: false,

  addTimer: async (label, minutes, colorTag = '#F59E0B') => {
    const totalDurationSeconds = minutes * 60;
    const endTimestamp = Date.now() + totalDurationSeconds * 1000;
    const id = crypto.randomUUID();

    // Schedule native OS local push notification
    let notificationId: string | null = null;
    try {
      notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `🔔 Таймер готов: ${label}`,
          body: `Время выпечки (${minutes} мин) истекло! Проверьте духовку.`,
          sound: 'baking_timer.wav',
          priority: Notifications.AndroidNotificationPriority.MAX,
          vibrate: [0, 500, 200, 500],
        },
        trigger: {
          seconds: totalDurationSeconds,
          channelId: 'kitchen-timers',
        },
      });
    } catch (e) {
      console.warn('Failed to schedule local notification', e);
    }

    // Keep screen awake while timers are running
    await activateKeepAwakeAsync('kitchen-timers-tag');

    const newTimer: KitchenTimerItem = {
      id,
      label,
      totalDurationSeconds,
      endTimestamp,
      notificationId,
      status: 'running',
      colorTag,
    };

    set((state) => ({ timers: [...state.timers, newTimer] }));
  },

  dismissTimer: async (id) => {
    const target = get().timers.find((t) => t.id === id);
    if (target?.notificationId) {
      await Notifications.cancelScheduledNotificationAsync(target.notificationId);
    }

    set((state) => {
      const remaining = state.timers.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        deactivateKeepAwakeAsync('kitchen-timers-tag');
      }
      return { timers: remaining };
    });
  },

  pauseTimer: (id) => {
    // Pauses and records remaining seconds
    set((state) => ({
      timers: state.timers.map((t) => {
        if (t.id !== id) return t;
        const remaining = Math.max(0, Math.round((t.endTimestamp - Date.now()) / 1000));
        if (t.notificationId) Notifications.cancelScheduledNotificationAsync(t.notificationId);
        return {
          ...t,
          status: 'paused',
          totalDurationSeconds: remaining,
          endTimestamp: Date.now() + remaining * 1000,
        };
      }),
    }));
  },

  resumeTimer: async (id) => {
    const target = get().timers.find((t) => t.id === id);
    if (!target) return;

    const endTimestamp = Date.now() + target.totalDurationSeconds * 1000;
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `🔔 Таймер готов: ${target.label}`,
        body: 'Время истекло!',
        sound: 'baking_timer.wav',
      },
      trigger: { seconds: target.totalDurationSeconds, channelId: 'kitchen-timers' },
    });

    set((state) => ({
      timers: state.timers.map((t) =>
        t.id === id ? { ...t, endTimestamp, notificationId, status: 'running' } : t
      ),
    }));
  },

  stopRinging: () => set({ isRinging: false }),
}));
```

---

### 2.3. Looping Audio Alert Controller (`expo-audio`)

```typescript
// src/services/audio/kitchenAudioService.ts
import { createAudioPlayer, AudioPlayer } from 'expo-audio';

export class KitchenAudioService {
  private static player: AudioPlayer | null = null;
  private static isPlaying = false;

  static async init(): Promise<void> {
    if (!this.player) {
      // Load high-penetration oven alert sound
      this.player = createAudioPlayer(require('@/assets/sounds/baking_timer.wav'));
      this.player.loop = true;
      this.player.volume = 1.0;
    }
  }

  static async startLoopingAlarm(): Promise<void> {
    await this.init();
    if (this.player && !this.isPlaying) {
      this.isPlaying = true;
      this.player.play();
    }
  }

  static async stopAlarm(): Promise<void> {
    if (this.player && this.isPlaying) {
      this.isPlaying = false;
      this.player.pause();
      this.player.seekTo(0);
    }
  }
}
```

---

### 2.4. Global Floating Sticky Timer HUD Widget

This component mounts in root `app/_layout.tsx`, rendering above all tabs and modals whenever 1 or more timers are active:

```tsx
// src/components/kitchen/FloatingKitchenTimerBar.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useKitchenTimerStore } from '@/store/useKitchenTimerStore';
import * as Haptics from 'expo-haptics';
import { Bell, X, Check } from 'lucide-react-native';
import { KitchenAudioService } from '@/services/audio/kitchenAudioService';

export const FloatingKitchenTimerBar: React.FC = () => {
  const { timers, dismissTimer } = useKitchenTimerStore();
  const [, setTick] = useState(0);

  // 1-second UI refresh tick
  useEffect(() => {
    if (timers.length === 0) return;
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [timers.length]);

  if (timers.length === 0) return null;

  const activeTimer = timers[0];
  const remainingSec = Math.max(0, Math.round((activeTimer.endTimestamp - Date.now()) / 1000));
  const isFinished = remainingSec === 0;

  const minutes = Math.floor(remainingSec / 60);
  const seconds = remainingSec % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const handleDismiss = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await KitchenAudioService.stopAlarm();
    await dismissTimer(activeTimer.id);
  };

  return (
    <View className="absolute top-12 left-4 right-4 z-50">
      <View
        className={`rounded-2xl p-3.5 shadow-2xl flex-row items-center justify-between border ${
          isFinished ? 'bg-red-600 border-red-400 animate-pulse' : 'bg-neutral-900/95 border-amber-500/50'
        }`}
      >
        <View className="flex-row items-center flex-1">
          <View
            className={`w-11 h-11 rounded-xl items-center justify-center mr-3 ${
              isFinished ? 'bg-white' : 'bg-amber-500/20'
            }`}
          >
            <Bell size={22} color={isFinished ? '#DC2626' : '#F59E0B'} />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-bold text-neutral-300 uppercase truncate">
              {activeTimer.label} {timers.length > 1 && `(+${timers.length - 1})`}
            </Text>
            <Text className={`text-2xl font-black ${isFinished ? 'text-white' : 'text-amber-400'}`}>
              {isFinished ? 'ГОТОВО! ВЫНИМАЙТЕ' : timeFormatted}
            </Text>
          </View>
        </View>

        {/* 56x56 dp Dismiss Button for Gloved Hands */}
        <TouchableOpacity
          onPress={handleDismiss}
          className={`w-14 h-14 rounded-xl items-center justify-center ${
            isFinished ? 'bg-white' : 'bg-neutral-800'
          }`}
          accessibilityLabel="Остановить таймер"
        >
          {isFinished ? <Check size={28} color="#DC2626" /> : <X size={24} color="#FFFFFF" />}
        </TouchableOpacity>
      </View>
    </View>
  );
};
```

---

### 2.5. Reanimated Swipe Gestures (`react-native-gesture-handler`)

```tsx
// src/components/kitchen/SwipeableIngredientRow.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, runOnJS } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

interface Props {
  title: string;
  weightG: number;
  onQuickEdit: () => void;
  onArchive: () => void;
}

export const SwipeableIngredientRow: React.FC<Props> = ({ title, weightG, onQuickEdit, onArchive }) => {
  const translateX = useSharedValue(0);

  const triggerHaptic = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = e.translationX;
    })
    .onEnd((e) => {
      if (e.translationX < -90) {
        runOnJS(triggerHaptic)();
        runOnJS(onArchive)();
      } else if (e.translationX > 90) {
        runOnJS(triggerHaptic)();
        runOnJS(onQuickEdit)();
      }
      translateX.value = withSpring(0);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View className="relative my-1 bg-neutral-900 rounded-xl overflow-hidden">
      {/* Background Action Indicators */}
      <View className="absolute inset-0 flex-row justify-between items-center px-4 bg-neutral-800">
        <Text className="text-xs font-bold text-emerald-400">✏️ БЫСТРЫЙ ВВОД</Text>
        <Text className="text-xs font-bold text-red-400">🗑️ АРХИВ</Text>
      </View>

      <GestureDetector gesture={panGesture}>
        <Animated.View style={[animatedStyle]} className="bg-neutral-800 p-4 rounded-xl border border-neutral-700 flex-row justify-between items-center min-h-[56px]">
          <Text className="text-base font-bold text-white">{title}</Text>
          <Text className="text-lg font-black text-amber-400">{weightG} г</Text>
        </Animated.View>
      </GestureDetector>
    </View>
  );
};
```

---

## 3. Step-by-Step Implementation Steps

1. **Step 1: Kitchen UI Component Standardization**
   - Configure Tailwind NativeWind tokens enforcing minimum button heights: `min-h-[48px]` for secondary and `min-h-[56px]` for primary triggers.
   - Set touch padding buffers to prevent adjacent trigger overlap with gloved hands.

2. **Step 2: Keep-Awake Screen Lock Prevention**
   - Integrate `expo-keep-awake` into `_layout.tsx` and tie lifecycle to active timers and Screen 5.1.

3. **Step 3: Parallel Timers Zustand Store**
   - Implement `useKitchenTimerStore` with `endTimestamp` logic.
   - Configure native OS push notifications with `expo-notifications` for scheduled alarms.

4. **Step 4: Penetrating Audio Alarm via `expo-audio`**
   - Bundle `baking_timer.wav` in `@/assets/sounds/`.
   - Implement `KitchenAudioService` with looping playback at max volume.

5. **Step 5: Floating Persistent HUD Widget**
   - Mount `FloatingKitchenTimerBar` in root app container with high z-index.
   - Include 1-second refresh ticks and large $56 \times 56$ dp dismiss button.

6. **Step 6: Gesture Handler Swipe Rows**
   - Implement `SwipeableIngredientRow` using `react-native-gesture-handler` and Reanimated 3 with spring physics and tactile clicks.

---

## 4. Edge Cases & Error Handling

1. **App Terminated or Smartphone Reboots During Baking:**
   - *Condition:* Phone runs out of battery or iOS terminates app while sponge is in oven.
   - *Handling:* Because local push notifications are scheduled at the native OS kernel level via `expo-notifications`, the alarm fires even if the JavaScript engine is dead.
2. **Audio Collision with Incoming Call:**
   - *Condition:* Client calls baker while the oven timer is ringing.
   - *Handling:* `expo-audio` respects standard OS audio focus rules, momentarily ducking or pausing during active phone calls.
3. **Simultaneous Multi-Timer Expiration:**
   - *Condition:* Two timers finish at the exact same second.
   - *Handling:* UI displays aggregated alert card listing both recipes without crashing.

---

## 5. Acceptance Criteria (AC)

- **AC-1:** All interactive elements on kitchen screens have minimum dimensions of $\ge 48 \times 48$ dp, with critical action buttons $\ge 56 \times 56$ dp.
- **AC-2:** Active timers prevent display sleep via `expo-keep-awake` until cancelled or completed.
- **AC-3:** Timer state persists across app closures using absolute `endTimestamp`; countdown calculates accurately upon app reopening.
- **AC-4:** Push notifications fire with sound when app is minimized or phone is locked.
- **AC-5:** Audio alarm plays in a continuous loud loop until dismissed by user.
- **AC-6:** Floating HUD displays active countdown across all application screens.

---

## 6. Definition of Done (DoD)

- [ ] Tested on physical Android and iOS devices with device locked in pocket; alarm fires precisely on schedule.
- [ ] Audio loops continuously without memory leaks or audio session crashes.
- [ ] Gloved-hand usability verified on physical device with kitchen silicone gloves.
- [ ] Gesture swiping runs at 60 FPS without frame drops.
- [ ] Architectural alignment with `Develop/Stack.md`.
