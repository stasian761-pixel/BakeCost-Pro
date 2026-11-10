# Screen 0.2. Quick Feature Highlights Tour

> **Status:** Approved (UI & Architecture Specification)  
> **Date:** September 2026  
> **Section:** Screens (Section 0: First Launch & Initialization)  
> **Expo Router Path:** `app/(onboarding)/tour.tsx` (Fullscreen interactive carousel)  
> **URL Parameters:** `?origin=cold_start` (initial run) or `?origin=replay` (re-invoked from Settings or Dashboard)  
> **Intent:** A lightweight, high-contrast visual onboarding tour introducing new bakers to the 4 core superpowers of BakeCost Pro within 20–30 seconds without cognitive fatigue. Features a prominent, frictionless `[ Skip ]` button on every slide and persists completion status to allow on-demand replay at any time.

---

## 1. Problem Statement & Business Value

* **Zero Cognitive Fatigue:** Avoids lengthy tutorials and questionnaires. Presents exactly 4 focused visual cards highlighting food cost with labor & oven loss, cascading inflation repricing, hands-free kitchen voice mode, and 1-tap client quote card generation for Max.
* **Frictionless Skip Option:** Every slide contains a large, prominent `[ Skip ]` button ($\ge 48 \times 48$ dp) enabling immediate progression into the application workspace.
* **Replayable on Demand:** Skipping or finishing the tour records `has_seen_feature_tour: true` in local storage, while keeping the full tour accessible in [Settings 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md) and through an optional [Dashboard 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md) banner.

---

## 2. Kitchen UI Ergonomics & Core Rules

* **Native Swipe Gestures:** Smooth 60 FPS transitions between cards with spring physics.
* **Touch Targets $\ge 48 \times 48$ dp:** Easy single-hand operation on kitchen countertops.
* **Haptic Feedback:** `expo-haptics` selection feedback on pagination and success feedback on completion.
* **100% Offline-First:** All assets and vectors bundled locally.

---

## 3. Screen Structure & Slide Wireframes

### Slide 1: True Food Costing & Baking Losses
- Focus: Shrinkage loss ($+10\%$), cake board, box, and hourly labor rate ($400$ RUB/h).
- Action: `[ Next: Inflation ➔ ]` or `[ Skip ]`.

### Slide 2: 1-Click Cascading Repricing
- Focus: Updating butter price in Pantry instantly updates 15 dessert selling prices.
- Action: `[ Next: Kitchen Voice ➔ ]` or `[ Skip ]`.

### Slide 3: Hands-Free Kitchen Voice Assistant
- Focus: Dictating ingredient weights hands-free without greasy smudges on the screen.
- Action: `[ Next: Client Quote ➔ ]` or `[ Skip ]`.

### Slide 4: Instant Client Quote Card in Max
- Focus: Aesthetic PNG quote card with 50% SBP deposit calculation and safe transport guidelines.
- Action: `[ 🚀 Try with Demo Cake (1-Tap) ]`.

---

## 4. TypeScript State Definition (`FeatureTourState`)

```typescript
export interface FeatureTourState {
  currentSlide: number;
  totalSlides: 4;
  isSkipped: boolean;
  isCompleted: boolean;
  origin: 'cold_start' | 'settings_replay' | 'dashboard_banner';
  nextSlide: () => void;
  prevSlide: () => void;
  skipTour: () => void;
  completeTour: () => void;
}
```

---

## 5. Acceptance Criteria

* **AC-1 (Frictionless Skip):** `[ Skip ]` button present on slides 1–3, $\ge 48 \times 48$ dp, skipping immediately without modal prompts.
* **AC-2 (Persistence):** Local flag `has_seen_feature_tour = true` saved in `MMKV`.
* **AC-3 (Safe Replay):** When opened with `?origin=replay`, closing returns the baker back to Settings.
* **AC-4 (Demo Cake Bridge):** Tapping `[ 🚀 Try with Demo Cake ]` navigates directly into the Dessert Calculator with the pre-seeded sample recipe.

---

## 6. Features

- [`[F-097] Interactive Feature Highlights Tour with Skip Flow`](../features/F-097-interactive-feature-highlights-tour-en.md) — 4-slide visual USP tour with instant skip and calculator navigation.
- [`[F-098] Tutorial Replay & On-Demand Help Hub`](../features/F-098-tutorial-replay-help-center-hub-en.md) — Persistent re-access to the tour and quick guides in Settings.
- [`[F-100] Interactive Sandbox Demo Dessert Walkthrough`](../features/F-100-interactive-sandbox-demo-dessert-en.md) — Hands-on pre-seeded cake to safely explore cascading recalculations.
