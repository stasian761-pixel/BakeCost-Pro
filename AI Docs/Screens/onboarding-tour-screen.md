# Screen 0.2. Quick Feature Highlights Tour

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens (Section 0: First Launch & Initialization)  
> **Expo Router Route:** `app/(onboarding)/tour.tsx` (Fullscreen interactive carousel)  
> **URL Parameters:** `?origin=cold_start` (initial run) or `?origin=replay` (re-invoked from Settings or Dashboard)  
> **Purpose:** Lightweight visual onboarding tour introducing new bakers to the 4 core superpowers of BakeCost Pro in 20–30 seconds without cognitive fatigue. Provides a prominent, accessible `[ Пропустить ]` button on every slide, instantly moving the baker into the workspace, and records completion status to allow on-demand replay at any time.

---

## 1. Problem Statement & Business Value

* **Accelerating the "Aha!" Moment:** Standard recipe accounting apps greet users with blank tables or complex forms. The baker fails to see how BakeCost Pro differs from standard Excel or paper notes. The quick 4-slide visual tour showcases the foundational differentiators: factoring oven shrinkage and manual labor, cascading price updates during inflation, hands-free kitchen voice logging, and 1-tap client estimates for Max Messenger.
* **Zero Coercion (Frictionless Skip):** If a baker opened the app on the kitchen counter in the middle of baking to urgently compute a price, forced tutorials cause irritation and app uninstalls. The `[ Пропустить ]` button is prominently placed on all slides and dismisses immediately without confirmation prompts.
* **Preventing Cognitive Fatigue (Rule of 4 Slides):** The tour is strictly limited to 4 cards. No long walls of text, instructions, or questionnaires. Each slide features a clear illustration, 1 concise headline (up to 4 words), and 2 explanatory lines focused on financial and time savings.
* **Full Replayability:** Skipping the tour does not permanently lose it. State is persisted in `MMKV` (`has_seen_feature_tour: true`), while [Settings 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md) and [Dashboard 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md) provide a 1-tap shortcut to replay the tour at any time.

---

## 2. Kitchen UI Ergonomics & Core System Rules

* **Native Swipe Gestures:** Smooth card paging with spring physics (`react-native-reanimated` + `react-native-gesture-handler`) and a page indicator `[ ● ── ○ ── ○ ── ○ ]`.
* **Large Touch Targets $\ge 48 	imes 48$ dp:** The `[ Пропустить ]` button in the top-right corner features an expanded touch target ($52 	imes 48$ dp) for effortless thumb tapping with either hand.
* **Tactile Haptic Feedback (`expo-haptics`):** Subtle `selectionAsync()` feedback on slide transitions and distinct `notificationAsync(Success)` upon pressing the final start button.
* **100% Offline-First:** All vector illustrations and animations are bundled locally within the app (SVG / Lottie), requiring zero internet connection.

---

## 3. ASCII Interface Wireframe

### 3.1. Slide 1 of 4: "True Cake Food Costing"
```
┌──────────────────────────────────────────────────┐
│  BakeCost Pro                     [ Пропустить ] │
├──────────────────────────────────────────────────┤
│                                                  │
│                     🎂 ⚖️                         │
│           [ Иллюстрация: Торт на весах ]         │
│          +10% упёк • коробка • 400 ₽/час         │
│                                                  │
│         СЧИТАЙТЕ ЧЕСТНУЮ СЕБЕСТОИМОСТЬ           │
│                                                  │
│   Учитывайте технологический упёк в духовке,    │
│   коробку, ленту и стоимость вашего ручного      │
│   труда. Больше никакой работы «в ноль»!         │
│                                                  │
│              [ ● ── ○ ── ○ ── ○ ]                │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │              Далее: Инфляция ➔               │ │
│ └──────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

### 3.2. Slide 2 of 4: "Cascading Recalculation on Inflation"
```
┌──────────────────────────────────────────────────┐
│  BakeCost Pro                     [ Пропустить ] │
├──────────────────────────────────────────────────┤
│                                                  │
│                     📈 ⚡                         │
│       [ Иллюстрация: Пачка масла 82.5% ]         │
│       850 ₽ ➔ 980 ₽ ──▶ 15 десертов обновлено    │
│                                                  │
│         ЗАЩИТА ОТ ИНФЛЯЦИИ В 1 КЛИК              │
│                                                  │
│   Подорожало масло или сливки? Обновите цену     │
│   в Кладовой — приложение за 1 секунду           │
│   пересчитает себестоимость всех ваших десертов. │
│                                                  │
│              [ ○ ── ● ── ○ ── ○ ]                │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │             Далее: Голос на кухне ➔          │ │
│ └──────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

### 3.3. Slide 3 of 4: "Hands-Free Kitchen: Voice Assistant"
```
┌──────────────────────────────────────────────────┐
│  BakeCost Pro                     [ Пропустить ] │
├──────────────────────────────────────────────────┤
│                                                  │
│                     🎙 🧤                         │
│       [ Иллюстрация: Руки в муке + микрофон ]    │
│       « Добавь маскарпоне 250 грамм »            │
│                                                  │
│         ГОТОВЬТЕ С ЧИСТЫМ ЭКРАНОМ                │
│                                                  │
│   Диктуйте граммовки голосом прямо во время      │
│   замеса. Телефон не погаснет, а экран останется │
│   абсолютно чистым.                              │
│                                                  │
│              [ ○ ── ○ ── ● ── ○ ]                │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │             Далее: Смета клиенту ➔           │ │
│ └──────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

### 3.4. Slide 4 of 4: "1-Click Client Estimate in Max"
```
┌──────────────────────────────────────────────────┐
│  BakeCost Pro                                    │
├──────────────────────────────────────────────────┤
│                                                  │
│                     📲 🧾                         │
│       [ Иллюстрация: Красивая карточка сметы ]   │
│       Торт 2 кг • 3 600 ₽ • Задаток 50% по СБП   │
│                                                  │
│         КРАСИВАЯ СМЕТА В MAX В 1 ТАП             │
│                                                  │
│   Формируйте стильную карточку с весом, составом │
│   и QR-кодом задатка по СБП. Клиенты оценят ваш   │
│   профессиональный подход!                       │
│                                                  │
│              [ ○ ── ○ ── ○ ── ● ]                │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │    🚀 ПОПРОБОВАТЬ НА ДЕМО-ДЕСЕРТЕ (1 КЛИК)   │ │
│ └──────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

---

## 4. Slide & Content Breakdown

| # | Slide Title | Icon / Visual | Core Value for the Baker | Primary CTA Button |
|:---:|---|:---:|---|---|
| **1** | **Calculate True Cost** | 🎂 ⚖️ Scale & cake | Factoring hidden overheads: sponge shrinkage ($10\%$), crust trimming ($12\%$), packaging ($280$ ₽), and labor ($400$ ₽/h). | `[ Далее: Инфляция ➔ ]` |
| **2** | **Protect Margin from Inflation** | 📈 ⚡ Lightning & butter | Cascading repricing: a price hike on 1 pack of butter recalculates selling prices for 15 cakes in $1$ second. | `[ Далее: Голос на кухне ➔ ]` |
| **3** | **Bake with a Clean Screen** | 🎙 🧤 Flour-dusted hands | Hands-Free voice mode: dictate weights without touching the phone with messy or gloved hands. | `[ Далее: Смета клиенту ➔ ]` |
| **4** | **1-Click Client Estimate** | 📲 🧾 Receipt & Max | Sales: generates a PNG quote with 50% SBP deposit calculation and car transport guidelines. | `[ 🚀 Попробовать на демо-десерте ]` |

---

## 5. TypeScript Data Model (`FeatureTourState`)

```typescript
export interface TourSlideData {
  id: string;
  slideIndex: number;
  title: string;
  badge: string;
  description: string;
  bulletPoints: string[];
  ctaButtonText: string;
  accentColor: string;
}

export interface FeatureTourState {
  currentSlide: number;
  totalSlides: number;
  isSkipped: boolean;
  isCompleted: boolean;
  origin: 'cold_start' | 'settings_replay' | 'dashboard_banner';
  
  // Actions
  nextSlide: () => void;
  prevSlide: () => void;
  skipTour: () => void;
  completeTour: () => void;
}
```

---

## 6. Screen Routing Map

```mermaid
flowchart TD
    START["Cold Start (or re-entry from Settings 7.1)"] --> SLIDE1["[0.2] Slide 1: Food Cost & Shrinkage"]
    
    SLIDE1 -->|Swipe / Next| SLIDE2["[0.2] Slide 2: Inflation & Cascade"]
    SLIDE2 -->|Swipe / Next| SLIDE3["[0.2] Slide 3: Hands-Free Kitchen Mode"]
    SLIDE3 -->|Swipe / Next| SLIDE4["[0.2] Slide 4: Client Quote in Max"]
    
    %% Skip button on each slide
    SLIDE1 -->|Tap 'Пропустить'| FINISH_SKIP["Set has_seen_tour = true"]
    SLIDE2 -->|Tap 'Пропустить'| FINISH_SKIP
    SLIDE3 -->|Tap 'Пропустить'| FINISH_SKIP
    
    %% Slide 4 finish
    SLIDE4 -->|Tap 'Попробовать на демо-десерте'| FINISH_DEMO["Initialize 'Strawberry Ice Cream' Demo Cake"]
    
    FINISH_SKIP --> DESTINATION{"Route Destination?"}
    FINISH_DEMO --> DESTINATION
    
    DESTINATION -->|If origin = cold_start| ONBOARDING_AUTH["[0.1] Onboarding / Auth Setup"]
    DESTINATION -->|If profile already configured| DASHBOARD["[1.1] Operations Dashboard"]
    DESTINATION -->|If origin = settings_replay| SETTINGS["[7.1] Bakery Settings"]
```

---

## 7. Acceptance Criteria (AC)

* **AC-1 (Frictionless Skip on Any Slide):** The `[ Пропустить ]` button is available in the top-right corner on slides 1–3, has a touch area $\ge 48 	imes 48$ dp, and immediately routes the user without intermediate confirmation dialogues.
* **AC-2 (Smooth Swipe Carousel):** Slides can be advanced both by tapping the button at the bottom and via natural horizontal swipe gestures with 60 FPS spring physics.
* **AC-3 (Persistence in Local Storage):** On either outcome (skip or completion of slide 4), the flag `has_seen_feature_tour = true` is recorded in `MMKV`. On subsequent launches, the app does not show the tour automatically.
* **AC-4 (Accurate Return on Replay):** When opened with `?origin=replay` from Settings [7.1], tapping «Пропустить» or close returns the user back to Settings without reloading the profile.
* **AC-5 (Demo Dessert Integration):** Tapping the final button `[ 🚀 Попробовать на демо-десерте ]` preloads the benchmark demo cake [F-100] into the desserts catalog and opens [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) for immediate experimentation.

---

## 8. Linked Features

- [`[F-097] Интерактивный экспресс-тур ключевых возможностей`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-097-interactive-feature-highlights-tour.md) — 4-slide visual USP presentation with instant skip and calculator navigation.
- [`[F-098] Центр повторного обучения и контекстного вызова туториала`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-098-tutorial-replay-help-center-hub.md) — Persistent re-access to the tour and quick guides in Settings and via Dashboard widget.
- [`[F-100] Интерактивный демо-режим с эталонным рецептом`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-100-interactive-sandbox-demo-dessert.md) — Safe interactive sandbox with a pre-seeded bento cake to practice tour insights.
