# Screen Design: Daily Operations Dashboard (Screen 1.1)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [daily-operations-dashboard-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md)  
> **Expo Router Route:** `app/(tabs)/index.tsx` (Tab 1)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the chef's morning command center: revenue & net profit summary, urgent orders with countdown timers, floating Hands-Free voice mic button, and quick action shortcuts.

---

## 1. Art Direction & Visual Concept

The dashboard serves as the daily workbench, frequently resting on a kitchen stand 0.5–1 meter away from the pastry chef. Design prioritizes high legibility and immediate data grasp.

- **Ambient Lighting:** Soft peach (`bg-secondary/55`) and sage (`bg-accent/60`) glow emitters produce the feeling of diffuse daylight filtering through frosted glass.
- **Hero Revenue Display:** Weekly revenue is rendered in **Sora** font at `text-[38px]` using the rich dark cocoa hue `text-foreground`.
- **Pulsing Voice Assistant Button:** Positioned in the header's top right. Displays a cycling `mic-pulse` ring in caramel amber (`bg-primary/20`), signaling hands-free readiness without visual annoyance.
- **Urgency Markers:**
  - 🔴 Urgent (Today): `text-primary font-bold` badge with live countdown timer in Sora.
  - 🟢 Tomorrow: `text-success font-bold` badge in calming sage green.

---

## 2. Component Anatomy & Layout Hierarchy

```
Dashboard View (px-5 pt-7 pb-24)
├── AppHeader Area (grid grid-cols-[1fr_auto] items-start)
│   ├── Left Column: Eyebrow ("Wednesday, Sep 23") + Title ("Good morning, Anna")
│   └── Right Column: HandsFreeButton (size-11 rounded-full outline relative with mic-pulse)
├── Weekly Summary Card (Glass p-5 mt-6 float-in)
│   ├── Top Row: Caption ("Weekly Ledger") + TrendBadge ("● +12%" text-success)
│   ├── HeroMetric ("84 300 ₽" font-display text-[38px])
│   └── MetricsGrid (grid grid-cols-2 gap-3 mt-5)
│       ├── MiniMetric ("Orders" -> "8 · 61 200 ₽")
│       └── MiniMetric ("Net Profit" -> "23 100 ₽")
├── Urgent Orders Section (grid grid-cols-2 gap-3 mt-5)
│   ├── TodayOrderCard (Glass p-4 border-l-4 border-l-primary)
│   │   ├── Badge ("● TODAY" text-primary)
│   │   ├── Title ("Raspberry Silk Cake" font-display text-base)
│   │   ├── Subtitle ("Marina · 18:30")
│   │   ├── Countdown ("00:24:10" font-display text-xl text-primary)
│   │   └── ActionRow (grid grid-cols-[1fr_auto] gap-2: [Ready] + [📞])
│   └── TomorrowOrderCard (Glass p-4 border-l-4 border-l-success)
│       ├── Badge ("● TOMORROW" text-success)
│       ├── Title ("Medovik Cake, 3 kg" font-display text-base)
│       ├── Subtitle ("cafe Lume · 14:00")
│       ├── Time ("14:00" font-display text-xl text-success)
│       └── ActionButton ([Open] variant="sage" w-full)
├── Quick Actions Section (mt-5)
│   ├── SectionTitle ("Quick Actions")
│   └── QuickGrid (grid grid-cols-4 gap-2)
│       ├── QuickItem (icon: Plus, label: "Order")
│       ├── QuickItem (icon: CookingPot, label: "Dessert")
│       ├── QuickItem (icon: Receipt, label: "Receipt")
│       └── QuickItem (icon: Maximize2, label: "Scaler")
├── Inflation Alert Banner (mt-5 rounded-lg border border-secondary bg-secondary/35 p-4)
│   ├── IconBox (size-9 rounded-md bg-primary/12 text-primary)
│   ├── TextBox ("3 ingredients increased in price", "Cream, butter and chocolate need review")
│   └── ChevronRight
└── BottomNav (5 tabs fixed, Tab 1 active)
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
│ Wednesday, Sep 23                  ┌───────────┐ │
│ Good morning, Anna                 │ 🎙  ((•)) │ │
│                                    └───────────┘ │
│ ┌──────────────────────────────────────────────┐ │
│ │ Weekly Ledger                        ● +12%  │ │
│ │ 84 300 ₽                                     │ │
│ │                                              │ │
│ │ ┌──────────────────────┐ ┌─────────────────┐ │ │
│ │ │ Orders               │ │ Net Profit      │ │ │
│ │ │ 8 · 61 200 ₽         │ │ 23 100 ₽        │ │ │
│ │ └──────────────────────┘ └─────────────────┘ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────┐ ┌─────────────────────┐ │
│ │ ● TODAY              │ │ ● TOMORROW          │ │
│ │ Raspberry Silk Cake  │ │ Medovik Cake, 3 kg  │ │
│ │ Marina · 18:30       │ │ cafe Lume · 14:00   │ │
│ │ 00:24:10             │ │ 14:00               │ │
│ │ [Ready] [ 📞 ]       │ │ [ Open            ] │ │
│ └──────────────────────┘ └─────────────────────┘ │
│                                                  │
│ Quick Actions                                    │
│ ┌───────┐   ┌───────┐   ┌───────┐   ┌───────┐    │
│ │   ➕   │   │   🎂   │   │   🧾   │   │   📐   │    │
│ │ Order │   │Dessert│   │Receipt│   │Scaler │    │
│ └───────┘   └───────┘   └───────┘   └───────┘    │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🔔  3 ingredients increased in price         │ │
│ │     Cream, butter and chocolate need review ➔│ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│   [🏠]       [🎂]       [🧺]       [📅]      [⚙️]  │
│  Home      Desserts    Pantry     Orders   Settings│
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Mic Breathing Animation:** Subtle scale animation cycling `scale(1)` to `scale(1.35)` every 2.4 seconds.
- **Card Tap:** Quick transition to order details accompanied by a soft haptic click.
- **Floating Toast Notification:** Finishing an order triggers a dark matte toast `bg-foreground text-background px-4 py-3 rounded-md shadow-soft` stating *"Order marked as ready"* for 2.2 seconds.
