# Screen Design: «Главный дашборд» (Daily Operations Dashboard (Screen 1.1))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** Сентябрь 2026 / Обновлено: Ноябрь 2026  
> **Section:** Design  
> **Associated Screen:** [daily-operations-dashboard-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)  
> **Expo Router Route:** `app/(tabs)/index.tsx` (Tab 1)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Визуальная и компонентная спецификация утреннего рабочего стола кондитера в 100% соответствии с дизайн-системой Serene UI: переключатель периода сводки («Неделя / Месяц / Полгода / Год») с отображением строго чистой прибыли и объективной динамики к прошлому периоду, карточкой «Прибыль за месяц», срочными заказами из реальной БД SQLite с редактированием по тапу, быстрыми действиями («Заказ», «+ Десерт», «Форма») и алертом инфляции.

---

## 1. Art Direction & Visual Concept

The dashboard serves as the daily workbench, frequently resting on a kitchen stand 0.5–1 meter away from the pastry chef. Design prioritizes high legibility and immediate data grasp.

- **Ambient Lighting:** Soft peach (`bg-secondary/55`) and sage (`bg-accent/60`) glow emitters produce the feeling of diffuse daylight filtering through frosted glass.
- **Hero Net Profit Display:** Clean net profit for the selected period (`Revenue - Cost - Tax`) is rendered in **Sora** font at `text-[38px]` using the rich dark cocoa hue `text-foreground` (`#34302B`).
- **Pulsing Voice Assistant Button:** Positioned in the header's top right. Displays a cycling `mic-pulse` ring in caramel amber (`bg-primary/20`), signaling hands-free readiness without visual annoyance.
- **Urgency Markers:**
  - 🔴 Urgent (Today): `text-primary font-bold` badge with pickup deadline.
  - 🟢 Ready / Next Relevant: `text-success font-bold` badge in calming sage green.

---

## 2. Component Anatomy & Layout Hierarchy

```
Dashboard View (px-5 pt-7 pb-24)
├── AppHeader Area (grid grid-cols-[1fr_auto] items-start)
│   ├── Left Column: Eyebrow ("Среда, 23 сентября") + Title ("Добрый день, Анна")
│   └── Right Column: HandsFreeButton (size-11 rounded-full outline relative with mic-pulse)
├── Period Summary Card (Glass p-5 mt-6 float-in)
│   ├── Top Row: PeriodSelector ("[Неделя][Месяц][Полгода][Год]") + TrendBadge ("[+Δ%]" tappable -> StatsModal)
│   ├── HeroMetric (Net Profit Only: Выручка − Себестоимость − Налог, font-display text-[38px])
│   └── MetricsGrid (grid grid-cols-2 gap-3 mt-5)
│       ├── MiniMetric ("Заказов" -> "N · Выручка ₽" + кнопка статистики [📊])
│       └── MiniMetric ("Прибыль за месяц" -> "<Текущий месяц чистая прибыль ₽>")
├── Urgent Orders Section (grid grid-cols-2 gap-3 mt-5, real SQLite data via selectUrgentDashboardOrders)
│   ├── PrimaryOrderCard (Glass p-4 border-l-4 border-l-primary / border-l-success, tappable -> /(tabs)/orders?orderId=id)
│   │   ├── Badge ("● СЕГОДНЯ" / "● ГОТОВ К ВЫДАЧЕ")
│   │   ├── Title ("<Dessert Name>" font-display text-base)
│   │   ├── Subtitle ("<Client> · <Time>")
│   │   ├── Countdown / Status ("<Time/Status>" font-display text-xl)
│   │   └── ActionRow (grid grid-cols-[1fr_auto] gap-2: [Готов] + [📞 tel:])
│   └── SecondaryOrderCard (Glass p-4 border-l-4 border-l-success, tappable -> /(tabs)/orders?orderId=id)
│       ├── Badge ("● БЛИЖАЙШИЙ / ЗАВТРА")
│       ├── Title ("<Dessert Name>" font-display text-base)
│       ├── Subtitle ("<Client> · <Time>")
│       ├── Time ("<Time>" font-display text-xl text-success)
│       └── ActionButton ([Открыть] -> /(tabs)/orders?orderId=id)
├── Quick Actions Section (mt-5)
│   ├── SectionTitle ("Быстрые действия")
│   └── QuickGrid (grid grid-cols-3 gap-2)
│       ├── QuickItem (icon: Plus, label: "Заказ" -> /(tabs)/orders?openCreate=true)
│       ├── QuickItem (icon: CookingPot, label: "+ Десерт" -> /(tabs)/calculator?mode=new)
│       └── QuickItem (icon: Maximize2, label: "Форма" -> /pan-scaler)
├── Inflation Alert Banner (mt-5 rounded-lg border border-secondary bg-secondary/35 p-4)
│   ├── IconBox (size-9 rounded-md bg-primary/12 text-primary)
│   ├── TextBox ("Подорожало 3 ингредиента", "Сливки, масло и шоколад требуют внимания")
│   └── ChevronRight
└── BottomNav (Фиксированная панель 5 вкладок, активна Вкладка 1)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Header Mic Button:**  
  `relative size-11 rounded-full border border-border bg-surface/75 grid place-items-center`  
  Inner pulsing layer: `absolute inset-0 rounded-full bg-primary/20 mic-pulse`  
  Icon: `relative size-5 text-primary`
- **Weekly Summary Hero Card:**  
  `rounded-lg border border-border bg-surface/75 p-5 shadow-soft backdrop-blur-xl mt-6 float-in`
- **Hero Revenue Display:**  
  `font-display text-[38px] font-semibold leading-none text-foreground mt-2`
- **Urgent Cards Grid:** `grid grid-cols-2 gap-3 mt-5`
- **Order Ready Button:** `h-9 px-3 rounded-md bg-primary text-primary-foreground text-xs font-semibold shadow-soft`
- **Quick Action Tiles:** `h-[76px] rounded-md border border-border bg-surface/70 flex flex-col items-center justify-center gap-1.5 active:scale-[0.98]`
- **Inflation Notice Banner:** `rounded-lg border border-secondary bg-secondary/35 p-4 flex items-center gap-3 text-left`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Separated Call & Completion Buttons:** 8 px buffer between `[Ready]` and `[📞]` buttons. Calling is pinned to the right edge to avoid accidental completion.
2. **Action Tiles $\approx 90 \times 76$ px:** Ample surface area for confident taps using knuckle or back of hand.
3. **High Contrast Status Tags:** Visual coding accompanied by `●` prefix for color-blind accessibility.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ Среда, 23 сентября                 ┌───────────┐ │
│ Добрый день, Анна                  │ 🎙  ((•)) │ │
│                                    └───────────┘ │
│ ┌──────────────────────────────────────────────┐ │
│ │ [Неделя][Месяц][Полгода][Год]          ● +12% ↗ │ │
│ │ Чистая прибыль                                 │ │
│ │ 23 100 ₽                                     │ │
│ │                                              │ │
│ │ ┌──────────────────────┐ ┌─────────────────┐ │ │
│ │ │ Заказов           📊 │ │ Прибыль за месяц│ │ │
│ │ │ 8 · 61 200 ₽         │ │ 23 100 ₽        │ │ │
│ │ └──────────────────────┘ └─────────────────┘ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────┐ ┌─────────────────────┐ │
│ │ ● СЕГОДНЯ / ГОТОВ    │ │ ● БЛИЖАЙШИЙ ЗАКАЗ   │ │
│ │ <Заказ из БД SQLite> │ │ <Следующий заказ>   │ │
│ │ <Клиент · Время>     │ │ <Клиент · Дата>     │ │
│ │ 18:30                │ │ 14:00               │ │
│ │ [Готов] [ 📞 ]       │ │ [ Открыть         ] │ │
│ └──────────────────────┘ └─────────────────────┘ │
│                                                  │
│ Быстрые действия                                 │
│ ┌───────────────┐ ┌───────────────┐ ┌──────────┐ │
│ │       ➕      │ │       🎂      │ │    📐    │ │
│ │     Заказ     │ │   + Десерт    │ │  Форма   │ │
│ └───────────────┘ └───────────────┘ └──────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🔔  Подорожало 3 ингредиента                 │ │
│ │     Сливки, масло и шоколад требуют внимания ➔│ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│   [🏠]       [🎂]       [🧺]       [📅]      [⚙️]  │
│ Главная   Десерты   Кладовая    Заказы    Настройки│
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Mic Breathing Animation:** Subtle scale animation cycling `scale(1)` to `scale(1.35)` every 2.4 seconds.
- **Card Tap:** Quick transition to order details accompanied by a soft haptic click.
- **Floating Toast Notification:** Finishing an order triggers a dark matte toast `bg-foreground text-background px-4 py-3 rounded-md shadow-soft` stating *"Order marked as ready"* for 2.2 seconds.
