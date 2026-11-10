# Screen Design: «Карточка ингредиента» (Ingredient Card & Price History (Screen 3.2))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)  
> **Expo Router Route:** `app/(modals)/ingredient-edit.tsx` (Modal)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the ingredient passport: packaging details, automatic calculation of unit price per gram/ml, purchase price history graph, and cascading recipe cost updates.

---

## 1. Art Direction & Visual Concept

Translating bulk grocery store packaging into micro-unit pricing for recipes. The **Frosted Kitchen Ledger** framework makes unit economics immediately apparent.

- **Ambient Lighting:** Caramel glow `bg-secondary/40 blur-3xl` highlights frosted parameter panels.
- **Hero Unit Cost Card:** Automatically calculated price per 1 gram or 1 milliliter (e.g., `0.69 ₽/ml`) is highlighted in a distinct frosted card with a sage border `border-success/30`.
- **Price History Sparkline:** Clean mini-chart visualizing price movements across the last 6 months using `chart-1` (caramel) and `chart-2` (sage).

---

## 2. Component Anatomy & Layout Hierarchy

```
Ingredient Card View (space-y-4 px-5 pb-8)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   └── TitleGroup: Eyebrow ("Паспорт сырья") + Title ("Сливки 33%")
├── Specs Container (Glass p-5 space-y-4)
│   ├── Field: Производитель / Бренд ("Petmol")
│   ├── Package & Price Grid (grid grid-cols-2 gap-3)
│   │   ├── Field: Фасовка упаковки (value: "1 000", suffix: "мл")
│   │   └── Field: Цена закупки (value: "690", suffix: "₽")
│   └── UnitPriceCard (rounded-md bg-accent/25 border border-success/30 p-4 flex justify-between)
│       ├── Label ("Удельная расчетная цена" text-xs text-muted-foreground)
│       └── Value ("0,69 ₽ / мл" font-display text-lg font-bold text-success)
├── Price History Section (Glass p-4 space-y-3)
│   ├── SectionTitle ("История закупок и инфляция")
│   ├── SparklineChart (Компактный график цен)
│   └── HistoryList
│       ├── HistoryRow ("23 сентября 2026" · 690 ₽ · ▲ +8%)
│       ├── HistoryRow ("12 августа 2026" · 640 ₽ · ▲ +5%)
│       └── HistoryRow ("04 июня 2026" · 610 ₽ · 0%)
└── Action Footer
    └── PrimaryCTAButton ("Обновить цену и пересчитать десерты" h-13 bg-primary text-white)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Specifications Glass Card:** `rounded-lg border border-border bg-surface/75 p-5 shadow-soft backdrop-blur-xl space-y-4`
- **Unit Cost Banner:** `rounded-md bg-accent/25 border border-success/30 p-4 flex items-center justify-between`  
  Figure: `font-display text-lg font-bold text-success`
- **History List Row:** `flex items-center justify-between py-2 border-b border-border/60 last:border-0 text-sm`
- **Update CTA Button:** `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2 mt-4`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Quick Numpad Activation:** Tapping the purchase cost activates the custom numeric pad for rapid bulk entry.
2. **Cascading Recalculation Notice:** A footnote clarifies: *"Saving updates cost calculations across 4 active desserts"*.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  Паспорт сырья                             │
│        Сливки 33%                                │
│ ┌──────────────────────────────────────────────┐ │
│ │ Производитель / Бренд                        │ │
│ │ [ Petmol (Professional)                    ] │ │
│ │                                              │ │
│ │ ┌──────────────────────┐ ┌─────────────────┐ │ │
│ │ │ Объем фасовки        │ │ Цена пачки      │ │ │
│ │ │ [ 1 000        мл ]  │ │ [ 690         ₽ ]│ │
│ │ └──────────────────────┘ └─────────────────┘ │ │
│ │                                              │ │
│ │ ┌──────────────────────────────────────────┐ │ │
│ │ │ УДЕЛЬНАЯ ЦЕНА В РЕЦЕПТАХ     0.69 ₽ / мл │ │ │
│ │ └──────────────────────────────────────────┘ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ История закупок                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 23 сен 2026           690 ₽            ▲ +8% │ │
│ │ 12 авг 2026           640 ₽            ▲ +5% │ │
│ │ 04 июн 2026           610 ₽               0% │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ ✓ Обновить цену и пересчитать рецепты       ]  │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Dynamic Unit Costing:** Typing a new package price dynamically updates unit cost per milliliter in real time.
- **Cascading Alert Toast:** Saving triggers a notification: *"4 recipes successfully updated with new ingredient price"*.
