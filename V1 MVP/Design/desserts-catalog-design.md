# Screen Design: «Каталог десертов» (Desserts Catalog (Screen 2.1))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** Сентябрь 2026 / Обновлено: Ноябрь 2026  
> **Section:** Design  
> **Associated Screen:** [desserts-catalog-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/desserts-catalog-screen.md)  
> **Expo Router Route:** `app/(tabs)/desserts.tsx` (Tab 2)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Визуальная и компонентная спецификация каталога десертов и заготовок в 100% соответствии с serene-ui-main: переключатель сегментов «Десерты / Заготовки», поиск с фильтрами, чипсы категорий (Все, Торты, Бенто, Муссовые), карточки десертов с маржой, себестоимостью и ценой, карточки полуфабрикатов.

---

## 1. Art Direction & Visual Concept

The pastry showcase screen. Its main objective is granting instantaneous access to any cake, roll, or dessert card while immediately revealing financial viability (gross margin and batch cost).

- **Ambient Atmosphere:** Delicate mint-sage lighting `bg-accent/40 blur-3xl` highlights craft freshness.
- **Category Tone Badges:** Each item in the catalog receives a pastel tint block under its pastry icon:
  - Mousse cakes: gentle apricot `bg-secondary` (`oklch(0.82 0.075 50 / 55%)`).
  - Layer cakes: mint sage `bg-accent` (`oklch(0.85 0.07 135 / 34%)`).
  - Bento cakes: caramel tint `bg-primary/12`.
- **Financial Viability Markers:** Gross margin percentage is rendered in vivid sage green `text-success font-bold text-xs` (e.g., `61%`, `65%`).

---

## 2. Component Anatomy & Layout Hierarchy

```
Desserts Catalog View (pb-24)
├── AppHeader
│   ├── Eyebrow ("5 рецептов")
│   ├── Title ("Каталог десертов")
│   └── Action: Button size="icon" (Plus)
├── Controls Area (px-5)
│   ├── Segment Switch (grid-cols-2: [Десерты] / [Заготовки])
│   ├── SearchBar (h-11 rounded-md bg-surface/70 with Search & ListFilter icons)
│   └── Chips Row (flex gap-2 overflow-x-auto pb-1 mt-3)
│       ├── Chip (active: "Все")
│       ├── Chip ("Торты")
│       ├── Chip ("Бенто")
│       └── Chip ("Муссовые")
├── Desserts List (space-y-3 mt-4 px-5)
│   └── DessertItem (Glass grid grid-cols-[64px_1fr] gap-3 p-3 active:scale-[0.98])
│       ├── ToneIconBox (size-16 rounded-md bg-secondary/accent/primary)
│       └── DetailsColumn
│           ├── TitleRow: Name (font-display text-sm font-semibold) + MarginBadge (text-success)
│           ├── MetaText ("2,2 кг · Муссовый" text-xs text-muted-foreground)
│           └── PriceRow (Себест: 1 380 ₽ · Цена: 3 500 ₽)
└── BottomNav (Вкладка 2 «Десерты» активна — text-primary)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Segment Switcher:** `grid grid-cols-2 rounded-md bg-muted p-1 mb-3`  
  Active state: `bg-surface shadow-soft text-foreground font-semibold h-8 rounded`
- **Search Bar:** `flex h-11 items-center gap-2 rounded-md border border-input bg-surface/70 px-3 shadow-sm`
- **Filter Chip:**  
  Active: `h-8 rounded-full px-3 text-[11px] font-semibold bg-primary text-primary-foreground`  
  Inactive: `h-8 rounded-full px-3 text-[11px] font-semibold border border-border bg-surface text-muted-foreground`
- **Dessert Glass Card:** `rounded-lg border border-border bg-surface/75 shadow-soft backdrop-blur-xl p-3 grid grid-cols-[64px_minmax(0,1fr)] gap-3`
- **Dessert Tone Icon Box:** `size-16 rounded-md grid place-items-center text-primary`
- **Cost & Price Figures:** `flex gap-4 text-xs mt-2 text-foreground font-bold`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Expansive Card Hitbox & Action Controls:** The card header opens the recipe detail screen, while all footer action buttons (`В шаблоны` / `В шаблонах` with single `<Star />` icon, `Правка`, `Удалить`, `Настроить потери и выход`) enforce `min-h-[48px]` (`>= 48×48` dp) and `active:scale-95` feedback.
2. **Contextual Header `+` Button (`w-12 h-12` = 48×48 dp):** Pinned to top-right: opens `/(tabs)/calculator?mode=new` on the «Десерты» tab and opens the **«Новая заготовка»** modal (`createSubRecipe`) on the «Заготовки» tab, with `min-h-[56px]` modal submit CTA and zero `#000000` backdrops (`bg-[#34302B]/50`). When creating or editing sub-recipes (including deep-linking via `editSubRecipeId`), all fields (name, raw weight, raw cost, category, 0–30% sliders & `48×48` dp steppers) are editable with dynamic culinary labels (`Испарение влаги` + `Усадка и остатки на посуде` for creams/fillings).
3. **Horizontal Filter Chips:** Touch targets `min-h-[48px]` with smooth horizontal scrolling.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ 5 рецептов                         ┌───────────┐ │
│ Каталог десертов                   │    [➕]    │ │
│                                    └───────────┘ │
│ ┌──────────────────────┬───────────────────────┐ │
│ │   [ Десерты ]        │      Заготовки        │ │
│ └──────────────────────┴───────────────────────┘ │
│                                                  │
│ [ 🔍 Найти рецепт                        [ ⚙️ ] ]│
│                                                  │
│ ( [Все] )  ( Торты )  ( Бенто )  ( Муссовые )    │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ ┌──────┐  Малиновый шёлк             61% маржа│ │
│ │ │  🎂  │  2,2 кг · Муссовый                  │ │
│ │ └──────┘  Себест. 1 380 ₽     Цена 3 500 ₽   │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ ┌──────┐  Медовик с грушей           64% маржа│ │
│ │ │  🍰  │  3 кг · Классический торт           │ │
│ │ └──────┘  Себест. 1 760 ₽     Цена 4 900 ₽   │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ ┌──────┐  Бенто «Фисташка»           65% маржа│ │
│ │ │  🧁  │  450 г · Бенто-бокс                 │ │
│ │ └──────┘  Себест. 510 ₽       Цена 1 450 ₽   │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│   [🏠]       [🎂]       [🧺]       [📅]      [⚙️]  │
│ Главная   Десерты   Кладовая    Заказы    Настройки│
└──────────────────────────────────────────────────┘
```
