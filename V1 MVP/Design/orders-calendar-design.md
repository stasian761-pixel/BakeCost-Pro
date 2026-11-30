# Screen Design: «Журнал и календарь заказов» (Orders Ledger & Calendar (Screen 4.1))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** Сентябрь 2026 / Обновлено: Ноябрь 2026  
> **Section:** Design  
> **Associated Screen:** [orders-calendar-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> **Expo Router Route:** `app/(tabs)/orders.tsx` (Tab 4, поддерживает `?openCreate=true` и `?orderId=<id>`)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Визуальная и компонентная спецификация журнала заказов и календаря выдачи в 100% соответствии с serene-ui-main: переключатель режимов «Список / Календарь», карточки заказов со статусами («В работе», «Новый», «Оплачен»), редактированием даты/времени и статуса, управляемыми быстрыми шаблонами десертов (персистентными в SQLite `usage_events` и Web `localStorage`, с полным удалением через `✕` и назначением из каталога через «Назначить»), выбором весового буфера (`±10..200 г`), дедлайнами, итоговой суммой и остатком к доплате, кнопками прямого звонка [📞 Звонок] и сметы [💬 Смета].

---

## 1. Art Direction & Visual Concept

Pastry orders require tight coordination between sponge baking, cooling, and final decoration. The **Frosted Kitchen Ledger** style structures deadlines and keeps advance deposits visible.

- **Ambient Lighting:** Cream background `bg-background` with subtle caramel and apricot glow spheres.
- **Deadline Indicators:**
  - Today / Urgent: high-priority badge `text-xs font-bold text-primary` highlighting pickup hour.
  - Future dates: relaxed neutral coloring with sage green completion badges.
- **Monthly Workload Grid:** Dates rendered in **Sora**. Light load days are badged in soft sage `bg-accent text-success`, while the selected active day receives a solid terracotta pill `bg-primary text-primary-foreground`.

---

## 2. Component Anatomy & Layout Hierarchy

```
Orders View (px-5 pb-24)
├── AppHeader
│   ├── Eyebrow ("Сентябрь 2026")
│   ├── Title ("Журнал заказов")
│   └── Action: Button size="icon" (Plus)
├── Controls Area
│   └── Segment Switch ([Список] / [Календарь])
├── View Content
│   ├── If Calendar: CalendarMockCard (Glass p-4)
│   │   ├── DaysHeader (Пн Вт Ср Чт Пт Сб Вс)
│   │   └── DaysGrid (35 ячеек с цветовыми бейджами загрузки)
│   └── If List: OrdersList (space-y-3 mt-4)
│       └── OrderCard (Glass p-4 active:scale-[0.98])
│           ├── HeaderRow: DeadlineBadge (text-primary) + StatusBadge (text-success)
│           ├── Title: Name ("Малиновый шёлк" font-display text-base font-semibold)
│           ├── Client: ClientName ("Марина Волкова" text-xs text-muted)
│           ├── MoneyRow: Итого (3 500 ₽) + Остаток к доплате (1 750 ₽ font-bold)
│           └── ActionRow (flex gap-2 mt-3)
│               ├── CallButton (variant="outline" size="sm" with Phone icon)
│               └── QuoteButton (variant="secondary" size="sm" with Share2 icon)
└── BottomNav (Вкладка 4 «Заказы» активна — text-primary)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Order Glass Card:** `rounded-lg border border-border bg-surface/75 shadow-soft backdrop-blur-xl p-4 space-y-3`
- **Deadline Badge:** `text-xs font-bold text-primary`
- **Status Tag:** `text-[10px] font-bold text-success uppercase tracking-wider`
- **Balance Due Cluster:** `flex items-end justify-between mt-3 text-xs` with balance in `font-bold text-foreground`
- **Calendar Grid:** `grid grid-cols-7 gap-y-3 text-center text-xs mt-4`  
  Day Cell: `grid h-8 place-items-center rounded-md font-display font-medium`  
  Active Day: `bg-primary text-primary-foreground font-semibold shadow-soft`  
  Capacity Dot: `bg-accent text-success font-semibold`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Integrated Comms Buttons:** Quick call and quote sharing actions sit directly inside the card. Chefs never need to open sub-screens just to phone the courier.
2. **Spacious Calendar Targets:** Calendar cell height $\ge 36$ px with generous padding.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ Сентябрь 2026                      ┌───────────┐ │
│ Журнал заказов                     │    [➕]    │ │
│                                    └───────────┘ │
│ ┌──────────────────────┬───────────────────────┐ │
│ │     [ Список ]       │       Календарь       │ │
│ └──────────────────────┴───────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Сегодня · 18:30                     В РАБОТЕ │ │
│ │ Малиновый шёлк                               │ │
│ │ Марина Волкова                               │ │
│ │                                              │ │
│ │ Итого 3 500 ₽            Остаток: 1 750 ₽    │ │
│ │ ──────────────────────────────────────────── │ │
│ │ [ 📞 Звонок ]             [ 💬 Смета в MAX ] │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Завтра · 14:00                         НОВЫЙ │ │
│ │ Медовик с грушей, 3 кг                       │ │
│ │ cafe Lume                                    │ │
│ │                                              │ │
│ │ Итого 4 900 ₽            Остаток: 2 450 ₽    │ │
│ │ ──────────────────────────────────────────── │ │
│ │ [ 📞 Звонок ]             [ 💬 Смета в MAX ] │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│   [🏠]       [🎂]       [🧺]       [📅]      [⚙️]  │
│ Главная   Десерты   Кладовая    Заказы    Настройки│
└──────────────────────────────────────────────────┘
```
