# Screen 0.3. Feature Help Hub & Walkthrough Center

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens (Section 0: First Launch & Initialization)  
> **Expo Router Route:** `app/guide/index.tsx` (Fullscreen interactive guide & help center)  
> **Purpose:** Permanent knowledge base, interactive cheatsheets, and contextual in-app tutorials. Allows the baker to replay the feature highlights tour [0.2] at any time, launch interactive step-by-step Spotlight guides across live application screens [F-099], review kitchen voice command cheatsheets [F-010], and manage educational tooltips on operational screens.

---

## 1. Problem Statement & Business Value

* **Eliminating "How did that work again?" Anxiety:** Even after completing initial onboarding, a baker returning after a busy week may forget how to trigger cascading repricing or how to structure spoken recipe weights. Having a dedicated help hub relieves kitchen stress and curbs user churn.
* **Safe Landing for Users Who Tapped "Skip":** Bakers who rushed through or skipped the opening tour are never stranded alone with an intricate calculator. From [Settings 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), they can open the Help Hub in 1 tap and bridge knowledge gaps.
* **Learning by Doing (Interactive Walkthrough):** Rather than reading dry documentation, the baker can tap *«Launch Interactive Guide»*, and the app navigates to the target operational screen (e.g. Dessert Calculator), gently spotlighting action elements with a semi-transparent overlay.
* **Tooltip Preferences Management:** Experienced bakers can turn off contextual tooltips, while newcomers can enable them or reset tooltip display history in 1 click.

---

## 2. Kitchen UI Ergonomics & Core Rules

* **Large Topic Cards $\ge 56$ dp:** Sections are presented as high-contrast tiles with distinct icons, clearly legible in dim or glare-heavy kitchen conditions.
* **100% Offline Availability:** Zero external YouTube streams or web URLs requiring a steady internet connection. All animated schematics, cheatsheets, and walkthroughs are packaged inside the app bundle.
* **Haptic Feedback (`expo-haptics`):** Tactile confirmation on selecting guide modules and initiating interactive tours.

---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ [ ← Назад ]     Обучение и подсказки     [ ✕ ]   │
├──────────────────────────────────────────────────┤
│ 🎓 ЦЕНТР ОБУЧЕНИЯ BAKECOST PRO                   │
│ Короткие гиды и шпаргалки по всем функциям       │
├──────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────┐ │
│ │ 🚀 ЭКСПРЕСС-ТУР ПО ВОЗМОЖНОСТЯМ              │ │
│ │ Пройдите 20-секундный обзор главных фичей    │ │
│ │ [ 🎬 Смотреть экспресс-тур заново ➔ ]        │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ 📚 ПОШАГОВЫЕ ИНТЕРАКТИВНЫЕ ГИДЫ (SPOTLIGHT):     │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🎂 Как рассчитать торт за 2 минуты           │ │
│ │ Разбор сборки десерта из заготовок и маржи   │ │
│ │ [ Запустить интерактивный гид ➔ ]            │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 📈 Как победить инфляцию цен из чека         │ │
│ │ Пакетный ввод цен и мгновенный пересчет      │ │
│ │ [ Запустить интерактивный гид ➔ ]            │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🎙 Шпаргалка голосовых команд на кухне       │ │
│ │ Примеры фраз: добавление веса, формы, таймер │ │
│ │ [ Открыть список команд ➔ ]                  │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 📲 Как отправить смету и взять задаток 50%   │ │
│ │ Экспорт карточки в Max с QR-кодом СБП        │ │
│ │ [ Запустить интерактивный гид ➔ ]            │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ⚙️ НАСТРОЙКИ ПОДСКАЗОК В ИНТЕРФЕЙСЕ              │
│                                                  │
│ Показывать подсказки на экранах:     [ (●) ВКЛ ] │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🔄 Сбросить историю подсказок                │ │
│ │ (показывать обучающие тултипы как в 1-й день)│ │
│ └──────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

---

## 4. Help Hub Section Breakdown

### 4.1. "Feature Highlights Tour" Tile
* **Button:** `[ 🎬 Смотреть экспресс-тур заново ➔ ]`.
* **Action:** Launches [Screen 0.2 (Feature Tour)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-tour-screen.md) with parameter `?origin=replay`. The baker can review all 4 key slides and return seamlessly.

### 4.2. "Interactive Spotlight Walkthroughs" Section
Launches hands-on guidance directly on target working screens with focused spotlight cutouts and explanatory tooltips:
1. **Guide 1: Dessert Costing:** Opens [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), highlighting sub-recipe additions with shrinkage, packaging selection, and margin sliders.
2. **Guide 2: Fast Store Receipt Repricing:** Opens [Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md), demonstrating receipt entry via NumPad carousel and applying cascading repricing.
3. **Cheatsheet 3: Kitchen Voice Assistant:** Expands a modal bottom sheet displaying verified command phrasing (*«Добавь маскарпоне 200 грамм»*, *«Пересчитай на форму 22 см»*, *«Поставь таймер на 35 минут»*, *«Сколько стоит торт»*).
4. **Guide 4: Client Quote in Max:** Opens [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md), highlighting theme toggling and dispatching via the native Share Sheet.

### 4.3. Tooltip Settings Block
* **Toggle `show_onboarding_tooltips`:** Enables or disables contextual floating hints across catalog, calculator, and pantry views.
* **Reset Trigger:** `[ 🔄 Сбросить историю подсказок ]`. Resets the viewed tooltip array in `MMKV` (`viewed_tooltips = []`), allowing the baker to experience all guided hints as if on day one.

---

## 5. TypeScript Data Model (`HelpHubState`)

```typescript
export interface InteractiveGuideTopic {
  id: string;
  title: string;
  category: 'costing' | 'inflation' | 'voice' | 'quote' | 'pan_scaler';
  durationSeconds: number; // 60-120 sec
  targetRoute: string;     // "app/(modals)/dessert-calculator?guide=true"
  spotlightStepsCount: number;
}

export interface HelpHubSettings {
  showContextualTooltips: boolean;
  viewedGuideIds: string[];
  viewedTooltipKeys: string[];
  lastReplayDate?: string;
}
```

---

## 6. Screen Routing Map

```mermaid
flowchart TD
    SETTINGS["[7.1] Bakery Settings<br/>('Help & Guides' row)"] --> HUB["[0.3] Help & Walkthrough Hub<br/>(app/guide/index.tsx)"]
    DASHBOARD["[1.1] Dashboard<br/>('Missed Tour?' banner)"] --> HUB
    
    HUB -->|Tap 'Watch Tour Again'| TOUR["[0.2] Feature Highlights Tour<br/>(app/(onboarding)/tour.tsx?origin=replay)"]
    
    HUB -->|Guide: Cake Costing| CALC_SPOTLIGHT["[2.2] Costing Calculator<br/>(with active Spotlight overlay)"]
    HUB -->|Guide: Receipt Repricing| RECEIPT_SPOTLIGHT["[3.3] Quick Price Update<br/>(with active Spotlight overlay)"]
    HUB -->|Guide: Max Quote| QUOTE_SPOTLIGHT["[5.2] Max Quote Generator<br/>(with active Spotlight overlay)"]
    HUB -->|Voice Cheatsheet| VOICE_MODAL["Voice Commands Bottom Sheet"]
    
    TOUR -->|Return| HUB
    CALC_SPOTLIGHT -->|Complete / Exit| HUB
```

---

## 7. Acceptance Criteria (AC)

* **AC-1 (Access from Settings & Dashboard):** The screen opens seamlessly from the dedicated settings row in Settings [7.1] and from the dashboard banner [1.1].
* **AC-2 (Integration with Quick Tour 0.2):** Launching the tour from Help Hub accurately supplies `origin=replay`, returning the baker back to Help Hub upon closure without context loss.
* **AC-3 (Spotlight Tour Launching):** Tapping any walkthrough scenario transitions to the appropriate target screen and activates background dimming focused on the first interactive element.
* **AC-4 (Offline Voice Cheatsheet):** The voice command cheatsheet renders instantly as an offline Bottom Sheet containing authentic Russian kitchen command transcripts.
* **AC-5 (Tooltip Management & Reset):** Toggling tooltip preferences immediately updates `settings.show_tooltips`. Tapping «Сбросить подсказки» triggers a confirmation Toast `[ Подсказки сброшены — они появятся снова ]` and purges the local view cache.

---

## 8. Linked Features

- [`[F-098] Центр повторного обучения и контекстного вызова туториала`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-098-tutorial-replay-help-center-hub.md) — Persistent access to training materials, tour replay, and tooltip management.
- [`[F-099] Контекстный пошаговый Spotlight-тур по живым экранам`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-099-contextual-spotlight-walkthrough-engine.md) — Interactive step-by-step element illumination across calculator, pantry, and quotes.
- [`[F-097] Интерактивный экспресс-тур ключевых возможностей`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-097-interactive-feature-highlights-tour.md) — 4-card USP visual tour.
