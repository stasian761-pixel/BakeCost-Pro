# Screen Design: «Создание и редактирование десерта» (Create & Edit Dessert (Screen 2.3))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [dessert-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)  
> **Expo Router Route:** `app/(modals)/dessert-edit.tsx` (Modal)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the new dessert profile form: pastry categories, base target weight, mold dimension selectors, and allergen warning badges.

---

## 1. Art Direction & Visual Concept

Initial metadata configuration prior to calculating layers and costs. The **Frosted Kitchen Ledger** style ensures the form feels lightweight and uncluttered.

- **Ambient Atmosphere:** Warm apricot glow `bg-secondary/45 blur-3xl` invokes the creative warmth of a craft bakery workshop.
- **Frosted Input Cards:** Input fields feature frosted glass backing `bg-surface/65`, high-contrast top labels, and fixed unit suffixes (`kg`, `cm`, `servings`).
- **Allergen Tags:** Rendered in gentle terracotta tones `bg-primary/10 text-primary border-primary/20` for immediate visibility.

---

## 2. Component Anatomy & Layout Hierarchy

```
Dessert Edit View (space-y-4 px-5 pb-8)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   └── TitleGroup: Eyebrow ("Новый рецепт") + Title ("Карточка десерта")
├── Form Container (Glass p-5 space-y-4)
│   ├── Field: Название изделия ("Малиновый шёлк")
│   ├── Category Selector (Горизонтальные чипы: Торт, Бенто, Муссовый, Капкейки)
│   ├── Weight & Servings Grid (grid grid-cols-2 gap-3)
│   │   ├── Field: Целевой вес (value: "2,2", suffix: "кг")
│   │   └── Field: Количество порций (value: "10-12", suffix: "чел")
│   ├── Mold Size Selector (Field: Базовая форма, value: "Круг d=18 см")
│   └── Allergens Section
│       ├── Label ("Опасные аллергены в составе")
│       └── AllergenChipsGrid (flex flex-wrap gap-2: Молоко, Орехи, Глютен, Яйца)
└── Action Footer
    └── PrimaryCTAButton ("Продолжить к расчету ➔" h-13 bg-primary text-white)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Form Glass Container:** `rounded-lg border border-border bg-surface/75 p-5 shadow-soft backdrop-blur-xl space-y-4`
- **Field Component:**  
  `label: block`  
  `caption: text-xs font-medium text-muted-foreground mb-1.5`  
  `input-box: flex h-11 items-center rounded-md border border-input bg-surface/65 px-3 text-sm font-semibold text-foreground`
- **Active Allergen Chip:** `h-8 px-3 rounded-full text-xs font-semibold bg-primary/12 text-primary border border-primary/30 flex items-center gap-1.5`
- **Continue CTA Button:** `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2 mt-6`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Input Height `h-11` (44 px):** Effortless activation while moving around.
2. **One-Tap Category Selectors:** Horizontal scrollable pills replace clunky dropdowns.
3. **Sticky Action Bar:** Pinned at bottom of viewport.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  Новый рецепт                              │
│        Карточка десерта                          │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Название десерта                             │ │
│ │ [ Малиновый шёлк                           ] │ │
│ │                                              │ │
│ │ Категория десерта                            │ │
│ │ ( [Торт] )  ( [Муссовый] )  ( Бенто )        │ │
│ │                                              │ │
│ │ ┌──────────────────────┐ ┌─────────────────┐ │ │
│ │ │ Целевой вес          │ │ Число порций    │ │ │
│ │ │ [ 2.2         кг ]   │ │ [ 10-12   чел ] │ │ │
│ │ └──────────────────────┘ └─────────────────┘ │ │
│ │                                              │ │
│ │ Базовая форма для выпечки                    │ │
│ │ [ Круг d = 18 см (кольцо)                  ] │ │
│ │                                              │ │
│ │ Аллергены в изделии                          │ │
│ │ [• Молоко]  [• Орехи]  [ Глютен ]  [ Яйца ]  │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ Продолжить к расчету себестоимости       ➔ ]   │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Focus Ring:** Inputs highlight with warm caramel glow `ring-2 ring-primary/30 border-primary`.
- **Allergen Selection:** Pill smoothly transitions into active state with light haptics `Haptics.impactAsync(Light)`.
