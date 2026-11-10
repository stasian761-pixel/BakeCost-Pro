# Screen Design: Orders Ledger & Calendar (Screen 4.1)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [orders-calendar-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen-en.md)  
> **Expo Router Route:** `app/(tabs)/orders.tsx` (Tab 4)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the commercial order calendar: "Agenda Timeline vs Monthly Workload Grid" switcher, color-coded daily capacity dots, advance deposit tracking, and fast customer communication actions.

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
│   ├── Eyebrow ("September 2026")
│   ├── Title ("Orders Ledger")
│   └── Action: Button size="icon" (Plus)
├── Controls Area
│   └── Segment Switch ([Agenda] / [Calendar])
├── View Content
│   ├── If Calendar: CalendarMockCard (Glass p-4)
│   │   ├── DaysHeader (Mon Tue Wed Thu Fri Sat Sun)
│   │   └── DaysGrid (35 cells with color-coded workload indicators)
│   └── If Agenda: OrdersList (space-y-3 mt-4)
│       └── OrderCard (Glass p-4 active:scale-[0.98])
│           ├── HeaderRow: DeadlineBadge (text-primary) + StatusBadge (text-success)
│           ├── Title: Name ("Raspberry Silk Cake" font-display text-base font-semibold)
│           ├── Client: ClientName ("Marina Volkova" text-xs text-muted)
│           ├── MoneyRow: Total (3 500 ₽) + Balance Due (1 750 ₽ font-bold)
│           └── ActionRow (flex gap-2 mt-3)
│               ├── CallButton (variant="outline" size="sm" with Phone icon)
│               └── QuoteButton (variant="secondary" size="sm" with Share2 icon)
└── BottomNav (Tab 4 "Orders" active — text-primary)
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
│ September 2026                     ┌───────────┐ │
│ Orders Ledger                      │    [➕]    │ │
│                                    └───────────┘ │
│ ┌──────────────────────┬───────────────────────┐ │
│ │     [ Agenda ]       │       Calendar        │ │
│ └──────────────────────┴───────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Today · 18:30                    IN PROGRESS │ │
│ │ Raspberry Silk Cake                          │ │
│ │ Marina Volkova                               │ │
│ │                                              │ │
│ │ Total 3 500 ₽            Due Balance: 1 750 ₽│ │
│ │ ──────────────────────────────────────────── │ │
│ │ [ 📞 Call ]               [ 💬 MAX Quote ]   │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Tomorrow · 14:00                         NEW │ │
│ │ Pear Medovik Cake, 3 kg                      │ │
│ │ cafe Lume                                    │ │
│ │                                              │ │
│ │ Total 4 900 ₽            Due Balance: 2 450 ₽│ │
│ │ ──────────────────────────────────────────── │ │
│ │ [ 📞 Call ]               [ 💬 MAX Quote ]   │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│   [🏠]       [🎂]       [🧺]       [📅]      [⚙️]  │
│  Home      Desserts    Pantry     Orders   Settings│
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **View Mode Switch:** Transition between timeline list and month grid flows smoothly with subtle haptic tap.
- **Direct Dial:** Tapping `[Call]` triggers an instantaneous system telephone dialer.
