# Screen 1.1. Daily Operations Dashboard

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Route:** `app/(tabs)/index.tsx` (Tab 1: «Главная»)  
> **Purpose:** The baker's central command post for each working day. Provides instant visibility over pressing orders with deadline countdowns, one-tap voice mode activation («🎙 КУХНЯ Hands-Free»), raw material inflation alerts, and fast shortcuts to core costing calculators and tools.

---

## 1. Kitchen UI Concept & Operational Ergonomics

The Daily Operations Dashboard is the first screen the baker encounters upon opening the application in the morning or during active kitchen operations.

### Practical Kitchen Constraints:
1. **Distance & Angle:** The smartphone frequently sits on a countertop stand 0.5–1 meter away from the baker, surrounded by bowls, scales, and flour.
2. **Soiled Hands / Latex Gloves:** The baker's hands may be covered in powdered sugar, batter, melted chocolate, or disposable nitrile gloves.
3. **Ergonomic Imperatives:**
   - **Touch Target Sizing:** Minimum clickable dimensions of **$48 \times 48$ dp** across all interactive tiles, cards, and buttons.
   - **Prominent Hands-Free Voice Button:** Dedicated mic trigger ($56 \times 56$ dp) styled with high contrast and pulsating accent, accessible with the back of a wrist or gloved knuckle.
   - **High Visual Contrast:** Distinct urgency markers for upcoming deadlines (🔴 Critical today, 🟡 Tomorrow, 🟢 Ready).
   - **Zero Deep Menus:** Daily briefing and vital tools are reachable directly in 1 tap without nested navigation trees.

---

## 2. ASCII Interface Wireframe

### 2.1. Primary State: Active Production Day (Urgent Orders & Inflation Alert)

```
┌──────────────────────────────────────────────────┐
│ 09:41                        📶 5G  🔋 98%       │
├──────────────────────────────────────────────────┤
│ 👋 Доброе утро, Анна!             ┌────────────┐ │
│ 📅 Вторник, 22 сентября           │ 🎙 КУХНЯ   │ │
│ BakeCost PRO                      │  Hands-Free│ │
│                                   └────────────┘ │
├──────────────────────────────────────────────────┤
│ ⚠️ ИНФЛЯЦИЯ СЫРЬЯ                      [ Обзор ] │
│ Подорожало 3 ингредиента (Масло 82.5%, Сливки)   │
│ 4 десерта требуют пересчета себестоимости!       │
├──────────────────────────────────────────────────┤
│ ⏰ ГОРЯЩИЕ ЗАКАЗЫ (СЕГОДНЯ И ЗАВТРА)    [ Все (5) ]│
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🔴 СЕГОДНЯ к 16:00  •  Осталось: 2 ч 15 мин  │ │
│ │ 🎂 Торт «Сникерс Карамельный»  (2.2 кг)       │ │
│ │ 👤 Елена Смирнова  •  📞 +7 913 892-XX-XX    │ │
│ │ Сумма: 3 600 ₽ | Оплачено: 1 500 ₽           │ │
│ │ ❗️ Доплата при получении: 2 100 ₽            │ │
│ │ ──────────────────────────────────────────── │ │
│ │ [ 📞 Позвонить ]        [ ✅ Отметить готовым ]│ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🟡 ЗАВТРА к 11:30   •  Утро                  │ │
│ │ 🧁 Набор бенто + 5 капкейков                 │ │
│ │ 👤 Дарья М.  •  3 100 ₽ (Полная предоплата) │ │
│ │ ──────────────────────────────────────────── │ │
│ │ [ 💬 Чат в Max ]        [ 📋 Карточка заказа ]│ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ 📊 ФИНАНСОВАЯ СВОДКА      [ [НЕДЕЛЯ] |  Месяц  ] │
│ ┌──────────────────────┬───────────────────────┐ │
│ │ Заказов на неделю: 7 │ Оборот: 24 800 ₽      │ │
│ │ Себестоимость: 9 920₽│ Прибыль: 14 880 ₽ (60%)│ │
│ └──────────────────────┴───────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ⚡ БЫСТРЫЕ ДЕЙСТВИЯ                              │
│ ┌──────────────────────┐ ┌─────────────────────┐ │
│ │ 🎂                   │ │ ➕                   │ │
│ │ Рассчитать десерт    │ │ Новый заказ         │ │
│ │ (Калькулятор цены)   │ │ (Клиент + дата)     │ │
│ ├──────────────────────┤ ├─────────────────────┤ │
│ │ 📐                   │ │ 🛒                  │ │
│ │ Пересчитать форму    │ │ Чек из магазина     │ │
│ │ (16 ➔ 20 / 22 см)    │ │ (Обновить цены)     │ │
│ └──────────────────────┘ └─────────────────────┘ │
├──────────────────────────────────────────────────┤
│        [ ТАЙМЕРЫ: Бисквит 18:24 ⏳ ]             │
├──────────────────────────────────────────────────┤
│   [🏠]       [🎂]       [📦]       [📋]      [⚙️]  │
│ Главная   Десерты   Кладовая    Заказы    Настройки│
└──────────────────────────────────────────────────┘
```

---

### 2.2. Alternative State: Day Off / Empty Orders Queue (Empty State)

```
┌──────────────────────────────────────────────────┐
│ 10:15                        📶 5G  🔋 95%       │
├──────────────────────────────────────────────────┤
│ 👋 Добрый день, Анна!             ┌────────────┐ │
│ 📅 Понедельник, 28 сентября       │ 🎙 КУХНЯ   │ │
│ BakeCost PRO                      │  Hands-Free│ │
│                                   └────────────┘ │
├──────────────────────────────────────────────────┤
│ ⏰ ГОРЯЩИЕ ЗАКАЗЫ                                │
│ ┌──────────────────────────────────────────────┐ │
│ │               ✨ На сегодня заказов нет       │ │
│ │    Отличное время проработать новые рецепты  │ │
│ │         или пополнить запасы кладовой!       │ │
│ │                                              │ │
│ │         [ ➕ Оформить новый заказ ]           │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ 📊 ФИНАНСОВАЯ СВОДКА      [ [НЕДЕЛЯ] |  Месяц  ] │
│ ┌──────────────────────┬───────────────────────┐ │
│ │ Заказов: 3           │ Оборот: 11 200 ₽      │ │
│ │ Себестоимость: 4 500₽│ Прибыль: 6 700 ₽      │ │
│ └──────────────────────┴───────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ⚡ БЫСТРЫЕ ДЕЙСТВИЯ                              │
│ ┌──────────────────────┐ ┌─────────────────────┐ │
│ │ 🎂 Рассчитать десерт │ │ ➕ Новый заказ      │ │
│ ├──────────────────────┤ ├─────────────────────┤ │
│ │ 📐 Пересчитать форму │ │ 🛒 Чек из магазина  │ │
│ └──────────────────────┘ └─────────────────────┘ │
├──────────────────────────────────────────────────┤
│   [🏠]       [🎂]       [📦]       [📋]      [⚙️]  │
│ Главная   Десерты   Кладовая    Заказы    Настройки│
└──────────────────────────────────────────────────┘
```

---

## 3. UI Block & Component Breakdown

### 3.1. Header Bar
* **Personalized Greeting:** Responsive to time of day (*«Доброе утро / день / вечер, [Имя]!»*).
* **Date Badge:** Weekday and date rendered according to the system locale.
* **Tier Status:** Clear visual pill indicator (*BakeCost PRO* vs *Free Plan*).
* **«🎙 КУХНЯ Hands-Free» Button:**
  - Placed in the prominent upper-right corner.
  - Large touch target ($56 \times 56$ dp) with soft circular gradient and glowing ripple animation.
  - Route: Launches the fullscreen voice assistant terminal `app/kitchen-mode/index.tsx` ([Экран 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#экран-51-полноэкранный-режим-hands-free-кухня-голосовой-ассистент)) with active `expo-keep-awake`.

### 3.2. Ingredient Inflation Alert Banner
* **Trigger Condition:** Renders automatically when purchase prices in the Pantry have shifted in the past 14 days and caused finished dessert margins to fall below target thresholds.
* **Key Visuals:** Amber warning badge (`AlertTriangle`), list of spiked raw commodities (e.g. *«Масло 82.5%, Сливки 33%»*), and count of affected dessert formulas (*«4 десерта требуют пересчета себестоимости!»*).
* **Action «Обзор»:** Redirects to Pantry `app/(tabs)/pantry.tsx` filtered by recently updated items or invokes the cascading recipe recalculation wizard.

### 3.3. «Горящие заказы (сегодня и завтра)» Module (Urgent Orders)
* **Purpose:** Ensures the baker stays ahead of immediate pickup deadlines without scrambling through calendars.
* **Sorting Rule:** Chronological due timestamp (`due_date ASC`).
* **Urgent Card Highlights:**
  - **Color-coded Urgency Tag:**
    - 🔴 **Red:** Due today in $<3$ hours with real-time remaining countdown (*«Осталось: 2 ч 15 мин»*).
    - 🟠 **Orange:** Due today afternoon/evening.
    - 🟡 **Yellow:** Due tomorrow morning.
  - **Financial Summary:** Total order price, paid deposit, and unpaid balance to collect at the door (*«Доплата при получении: 2 100 ₽»*).
  - **Quick Card Actions:**
    - `[ 📞 Позвонить ]` — Native phone dialer or messenger voice call.
    - `[ 💬 Чат в Max ]` — Opens customer chat thread inside the Max messenger with status preset.
    - `[ ✅ Отметить готовым ]` — One-tap status transition to `Ready` with haptic confirmation (`expo-haptics`).

### 3.4. Financial Snapshot Widget with Period Segmented Control (Week / Month)
* **Purpose:** Gives the baker instant clarity on workload and net take-home earnings without opening heavy accounting spreadsheets.
* **Period Segmented Control:**
  - Pills: `[ [НЕДЕЛЯ] | Месяц ]` offering instant recalculation with zero network roundtrips.
  - Defaults to **«Неделя»** (active Monday–Sunday cycle).
  - Toggling to **«Месяц»** calculates month-to-date cumulative totals starting from the 1st of the active calendar month (e.g. September 2026).
* **Metrics Tracked:**
  1. **Заказов на неделю (Order Count):** Total confirmed orders for the active period.
  2. **Оборот (Gross Revenue):** Total booked value.
  3. **Себестоимость (Prime Cost):** Cumulative ingredient and packaging expenses.
  4. **Прибыль (Net Baker Profit):** Earnings retained after raw ingredients, packaging, and self-employment tax (4%/6%).
  5. **Маржа (Average Margin):** Net margin percentage.

### 3.5. Quick Kitchen Actions Grid (2×2)
Four large tiles ($80+$ dp height) tailored for cooking conditions:
1. 🎂 **«Рассчитать десерт»** ➔ Opens the step-by-step calculator modal `app/(modals)/dessert-calculator.tsx` ([Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#экран-22-конструктор-десерта-ядро-калькуляции-себестоимости)).
2. ➕ **«Новый заказ»** ➔ Opens order setup modal `app/(modals)/order-edit.tsx` ([Экран 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#экран-42-карточка-оформления--редактирования-заказа)).
3. 📐 **«Пересчитать форму (16 ➔ 22 см)»** ➔ Launches the 16 ➔ 22 cm pan conversion tool `app/tools/pan-scaler.tsx` ([Экран 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#экран-53-экспресс-калькулятор-пересчета-форм-pan-scaler-16--22-см)).
4. 🛒 **«Чек из магазина»** ➔ Express batch price entry modal `app/(modals)/quick-price-update.tsx` ([Экран 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#экран-33-экспресс-обновление-цен-чек-из-магазина)).

### 3.6. Sticky Floating Kitchen Timers Bar
* **Behavior:** Anchored above the bottom navigation bar (`position: 'absolute', bottom: TAB_BAR_HEIGHT`) whenever at least one background cooking timer is running.
* **Visual Presentation:**
  - High-contrast pill capsule with frosted glass blur effect (`BlurView`).
  - Text: `[ ⏳ Бисквит: 18:24  |  Ганаш: 01:12:00 ]` ticking down every second.
  - When a timer expires, the bar pulses gently in amber-red with rhythmic haptic clicks (`Haptics`).
* **Interactivity:**
  - Tap opens an expandable BottomSheet to pause, reset, or add $+5$ minutes to any running timer.
  - Swipe right on an expired timer provides a 1-second quick dismiss for the alert chime.

### 3.7. Persistent Bottom Tab Bar
Five primary application hubs:
* `[🏠 Главная]` — Active tab (Экран 1.1).
* `[🎂 Десерты]` — Finished catalog and sub-recipes (Экран 2.1).
* `[📦 Кладовая]` — Raw ingredients inventory and prices (Экран 3.1).
* `[📋 Заказы]` — Production calendar and ledger (Экран 4.1).
* `[⚙️ Настройки]` — Financial rates, baker profile, and S3 backup (Экран 7.1).

---

## 4. Navigation Graph & Inter-Screen Transitions

```mermaid
flowchart TD
    DASH["[1.1] Главный дашборд<br/>(app/(tabs)/index.tsx)"]
    
    %% Outgoing routes
    DASH -->|"🎙 Кнопка в шапке"| S5_1["[5.1] Hands-Free Кухня<br/>(app/kitchen-mode/index.tsx)"]
    DASH -->|"🎂 Плитка «Рассчитать десерт»"| S2_2["[2.2] Калькулятор себестоимости<br/>(app/(modals)/dessert-calculator.tsx)"]
    DASH -->|"➕ Плитка «Новый заказ»"| S4_2["[4.2] Оформление заказа<br/>(app/(modals)/order-edit.tsx)"]
    DASH -->|"📐 Плитка «Пересчет формы»"| S5_3["[5.3] Калькулятор форм Pan Scaler<br/>(app/tools/pan-scaler.tsx)"]
    DASH -->|"🛒 Плитка «Чек из магазина»"| S3_3["[3.3] Экспресс-ввод цен<br/>(app/(modals)/quick-price-update.tsx)"]
    DASH -->|"⚠️ Баннер инфляции «Обзор»"| S3_1["[3.1] Кладовая сырья<br/>(app/(tabs)/pantry.tsx)"]
    DASH -->|"Тап по карточке заказа"| S4_2
    DASH -->|"Тап по имени клиента"| S6_2["[6.2] Профиль клиента в CRM<br/>(app/clients/[id].tsx)"]
    
    %% Bottom tabs
    DASH -.->|"Вкладка 2"| S2_1["[2.1] Каталог десертов"]
    DASH -.->|"Вкладка 3"| S3_1
    DASH -.->|"Вкладка 4"| S4_1["[4.1] Журнал заказов"]
    DASH -.->|"Вкладка 5"| S7_1["[7.1] Настройки"]
```

---

## 5. Screen Data Model (SQLite & Zustand Store)

```typescript
interface DashboardState {
  bakerName: string;
  isPro: boolean;

  urgentOrders: Array<{
    id: string;
    productName: string;
    weightKg: number;
    clientName: string;
    clientPhone: string;
    dueDate: string; // ISO 8601
    remainingMinutes: number;
    totalPrice: number;
    prepayment: number;
    balanceDue: number;
    status: 'New' | 'InProgress' | 'Ready' | 'Delivered';
  }>;

  financialPeriod: 'week' | 'month';
  financialSummary: {
    periodLabel: string; // "22 – 28 сент" или "Сентябрь 2026"
    ordersCount: number;
    grossRevenue: number;
    totalPrimeCost: number;
    netProfit: number;
    profitMarginPercent: number;
  };

  inflationAlert: {
    hasAlert: boolean;
    changedCount: number;
    topChangedIngredients: string[];
    affectedDessertsCount: number;
  } | null;

  activeTimers: Array<{
    id: string;
    label: string;
    remainingSeconds: number;
    isFinished: boolean;
  }>;
}
```

---

## 6. Acceptance Criteria (AC)

* **AC-1 (Instant Hands-Free Transition):** Tapping the «🎙 КУХНЯ Hands-Free» button opens [Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#экран-51-полноэкранный-режим-hands-free-кухня-голосовой-ассистент) in $<300$ ms, triggering `Keep-Awake` and speech recognition immediately.
* **AC-2 (Deadline Awareness in Vertical List):** Orders due in $<24$ hours are displayed as a vertical card stack sorted chronologically. When $<3$ hours remain, the countdown tag pulses in warning red.
* **AC-3 (Frictionless Communication):** Tapping «Позвонить» launches the native phone app directly. Tapping «Чат в Max» opens the customer conversation with an auto-drafted order update.
* **AC-4 (One-Tap Status Update):** Tapping «Отметить готовым» updates the database record to `Ready`, fires a haptic feedback click (`Haptics.notificationAsync`), and updates order counters in real-time.
* **AC-5 (Period Switcher):** Toggling between «Неделя» and «Месяц» immediately updates aggregated orders, revenue, and profit numbers from SQLite with zero network delay.
* **AC-6 (Sticky Timers Pill):** Whenever cooking timers run, a sticky floating bar docks right above the bottom tabs, refreshing seconds in real time and opening timer controls on tap.
* **AC-7 (Kitchen Ergonomics):** All touch targets strictly respect the $\ge 48 \times 48$ dp guideline to accommodate gloved or messy hands.
* **AC-8 (Offline Readiness):** Dashboard cold load from SQLite completes in $<50$ ms with zero network latency.

---

## 7. Linked Features (Features)

- [`[F-002] Мастер первичной настройки кондитерской`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md) — 4-step first run setup wizard preloading starter market prices and transitioning to the Operations Dashboard.
- [`[F-037] Асинхронная фоновая очередь чеков и быстрый захват фото`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-037-async-receipt-queue.md) — Unprocessed receipts queue widget (`pending_receipts`) on the Dashboard with on-device OCR background processing badges and 1-tap review navigation.
- [`[F-040] Динамические алерты дедлайнов и таймер обратного отсчета сдачи`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-040-handover-deadline-urgency-alerts.md) — Today's active deadlines monitor widget with urgent color highlighting ($< 2$ hours remaining) and 1-tap jump to the orders ledger.
- [`[F-064] Радар приближающихся семейных событий и проактивные повторные продажи`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md) — Customer celebration radar widget and upcoming milestone notifications on the dashboard with 1-tap navigation to the client directory.
- [`[F-098] Центр повторного обучения и контекстного вызова туториала`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-098-tutorial-replay-help-center-hub.md) — Beginner widget banner with fast jump to tutorial guide.
