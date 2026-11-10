# Screen Design: Sub-recipes Catalog (Screen 2.4)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [sub-recipes-catalog-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md)  
> **Expo Router Route:** `app/(tabs)/desserts.tsx?tab=sub` (Tab "Sub-recipes")  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for pastry semi-finished components (sponges, creams, confits, ganaches): standardized cost per 100g, dessert usage counters, and technological group filtering.

---

## 1. Art Direction & Visual Concept

Sub-recipes form the modular foundation of craft pastry. The catalog emphasizes accurate unit cost per 100g net weight, factoring in thermal loss.

- **Ambient Lighting:** Mint-sage illumination `bg-accent/35 blur-3xl` invokes the calm precision of a modern pastry laboratory.
- **Unit Cost Tag:** Distinct price per 100g in **Sora** (`text-sm font-bold text-foreground`), enabling instantaneous cost comparison across fillings.
- **Dessert Inclusions:** Soft gray metadata row `text-xs text-muted-foreground` displaying usage frequency (*"Used in 3 recipes"*).

---

## 2. Component Anatomy & Layout Hierarchy

```
Sub-recipes Catalog View (px-5 pb-24)
├── AppHeader
│   ├── Eyebrow ("12 sub-recipes")
│   ├── Title ("Base Sub-recipes")
│   └── Action: Button size="icon" (Plus)
├── Controls Area
│   ├── Segment Switch ([Desserts] / [Sub-recipes (Active)])
│   ├── SearchBar ("Search sponges, creams, fillings...")
│   └── CategoryChips (Sponges, Creams, Confits, Ganache, Syrups)
├── Sub-recipes List (space-y-3 mt-4)
│   └── SubRecipeCard (Glass p-4 active:scale-[0.98])
│       ├── TopRow: Title (font-display text-sm font-semibold) + UnitCost (text-sm font-bold)
│       └── BottomRow: UsageMeta ("Used in 3 desserts · 10% oven loss" text-xs text-muted)
└── BottomNav (Tab 2 "Desserts")
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Sub-recipe Glass Card:** `rounded-lg border border-border bg-surface/75 shadow-soft backdrop-blur-xl p-4 flex flex-col justify-between active:scale-[0.98] transition-all`
- **Sub-recipe Heading:** `font-display text-sm font-semibold text-foreground truncate`
- **Unit Cost Figure:** `font-display text-sm font-bold text-foreground shrink-0` (e.g.: `82 ₽ / 100 g`)
- **Usage Metadata:** `text-xs text-muted-foreground mt-2 flex items-center gap-1.5`
- **Add Button:** `size-11 rounded-md bg-primary text-primary-foreground grid place-items-center shadow-soft`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Optimal Card Height:** $\approx 72$ px card height guarantees precise taps even on vibrating work counters.
2. **Category Chips:** Horizontal pills enable single-tap filtering before starting prep shifts.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ 12 sub-recipes                     ┌───────────┐ │
│ Base Sub-recipes                   │    [➕]    │ │
│                                    └───────────┘ │
│ ┌──────────────────────┬───────────────────────┐ │
│ │      Desserts        │   [ Sub-recipes ]     │ │
│ └──────────────────────┴───────────────────────┘ │
│                                                  │
│ [ 🔍 Search sponges, creams, fillings...         ]│
│                                                  │
│ ( [All] )  ( Sponges )  ( Creams ) ( Confits )   │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Chocolate Chiffon (sponge)     82 ₽ / 100 g  │ │
│ │ Used in 3 desserts · 10% loss                │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Cream Cheese Frosting 33%      96 ₽ / 100 g  │ │
│ │ Used in 5 desserts · Cold process            │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Raspberry Confit              118 ₽ / 100 g  │ │
│ │ Used in 2 desserts · Pectin NH               │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│   [🏠]       [🎂]       [🧺]       [📅]      [⚙️]  │
│  Home      Desserts    Pantry     Orders   Settings│
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Card Tap:** Instant navigation to tech card (Screen 2.5) with gentle haptics.
- **Swipe Row:** Swiping left reveals duplicate (apricot) and delete (carmine) actions.
