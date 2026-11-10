# [F-097] «Интерактивный экспресс-тур ключевых возможностей» (Interactive Feature Highlights Tour with Skip Flow)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 0.2 (Feature Highlights Tour)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-tour-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 0.1 (Onboarding & Auth)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md), [Screen 1.1 (Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)

---

## Intent
Enables a newly onboarded baker to visually grasp the 4 core superpowers of BakeCost Pro (true food costing with baking shrinkage, cascading repricing, hands-free kitchen voice mode, and Max quote export) in under 30 seconds without cognitive overload, while providing an instant 1-tap skip button to proceed directly to active baking.

---

## Flow

**Trigger:** First app launch after installation or tapping "Watch Tour Again" in Settings [7.1] / Dashboard [1.1].

**Happy Path:**
1. **System:** displays slide 1 "True Food Costing" featuring oven loss (+10%), packaging overhead, and hourly labor rate, with a top-right `[ Пропустить ]` button.
2. **User:** swipes left or taps `[ Далее: Инфляция ➔ ]`.
3. **System:** animates pagination to slide 2 "Cascading Repricing" showing how a butter price update instantly recalculates 15 recipes.
4. **User:** taps `[ Далее: Голос на кухне ➔ ]`.
5. **System:** shows slide 3 "Cook with a Clean Screen" demonstrating voice dictation.
6. **User:** taps `[ Далее: Смета клиенту ➔ ]`.
7. **System:** displays slide 4 "Instant Max Quote Card" with SBP deposit calculation and the primary CTA `[ 🚀 Попробовать на демо-десерте (1 клик) ]`.
8. **User:** taps the CTA button.
9. **System:** sets `has_seen_feature_tour: true` in `MMKV`, loads the pre-seeded demo bento cake into SQLite, and opens [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md).

**Error Paths:**
- User taps `[ Пропустить ]` at any point $\rightarrow$ System: writes `has_seen_feature_tour: true`, dismisses carousel without confirmation dialogs, and routes directly to auth or workspace.
- Offline mode $\rightarrow$ System: functions with 100% parity as all illustrations and assets are bundled locally.
- Rapid multiple taps on skip $\rightarrow$ System: applies 300ms debounce to prevent navigation glitches.

**Post-conditions:**
- Local key `has_seen_feature_tour: true` is persisted.
- Subsequent launches bypass the tour.

---

## Preconditions
- The application is installed on an iOS or Android device.

---

## Acceptance Criteria
- [ ] **AC-1 (Frictionless Skip):** `[ Пропустить ]` button is present on slides 1–3, $\ge 48 \times 48$ dp, responding in $<100$ ms.
- [ ] **AC-2 (Zero Confirmation Prompt):** Skipping does not produce modal confirmation dialogs.
- [ ] **AC-3 (Swipe Gestures):** Smooth 60 FPS horizontal gestures duplicate bottom button navigation.
- [ ] **AC-4 (Persistence):** `has_seen_feature_tour = true` saved in `MMKV`.
- [ ] **AC-5 (Demo Bridge):** Final CTA activates the sandbox demo dessert in Screen 2.2.
- [ ] **AC-6 (Haptics):** Tactile vibration on card transition and completion.

---

## UI / UX Behavior
Screen: `ai_docs/screens/onboarding-tour-screen.md`
- Pagination dots above bottom CTA (`w-2.5 h-2.5 rounded-full`, expanding to `w-6 bg-amber-500`).
- Bottom CTA button: $56$ dp height, amber gradient `bg-amber-500 hover:bg-amber-600`.

---

## Data Contract

```typescript
export interface FeatureTourProgressDTO {
  userId?: string;
  hasSeenTour: boolean;
  isSkipped: boolean;
  completedSlideIndex: number;
  completedAtTimestamp: number;
  originTrigger: 'cold_start' | 'settings_replay' | 'dashboard_banner';
}
```

---

## Out of Scope
- Streaming external online video tutorials.
- Requesting user personal info during the tour.

---

## Technical Notes
- Implemented using `react-native-reanimated` and `react-native-gesture-handler`.
- Pre-mount state checks in `MMKV` prevent screen flickering.

---

## Related
- `ai_docs/screens/onboarding-tour-screen.md`
- `[F-098] Tutorial Replay & On-Demand Help Hub`
- `[F-100] Interactive Sandbox Demo Dessert Walkthrough`
