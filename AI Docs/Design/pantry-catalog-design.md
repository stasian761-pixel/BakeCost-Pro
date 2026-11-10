# Screen Design: «Кладовая сырья» (Pantry Catalog & Price Tracker (Screen 3.1))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [pantry-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)  
> **Expo Router Route:** `app/(tabs)/pantry.tsx` (Tab 3)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the raw ingredient stock and price volatility tracker: inflation delta badges (+8% / -3%), raw material category pills, stock cards, and quick store receipt scanner.

---

## 1. Art Direction & Visual Concept

The pastry chef's defense against rising dairy, chocolate, and nut costs. The design transforms dry inventory lists into an actionable financial monitor.

- **Ambient Lighting:** Warm background cream `bg-background` with soft peach and sage ambient glow spheres.
- **Price Volatility Markers:**
  - Inflation spike: bold caramel badge `text-primary font-bold` (e.g.: `▲ +8%`).
  - Price discount / drops: fresh sage badge `text-success font-bold` (e.g.: `▼ -3%`).
  - Stable cost: neutral gray `text-muted-foreground` (`0%`).
- **Store Receipt Scanner Button:** Header contains an outlined frosted button with a `Receipt` icon.

---

## 2. Component Anatomy & Layout Hierarchy

```
Pantry View (px-5 pb-24)
├── AppHeader
│   ├── Eyebrow ("18 продуктов")
│   ├── Title ("Кладовая и цены")
│   └── Action: Button variant="outline" size="icon" (Receipt)
├── Controls Area
│   ├── SearchBar ("Ингредиент или бренд...")
│   └── CategoryChips (Все, Молочные, Шоколад, Упаковка, Орехи)
├── Ingredients List (space-y-2 mt-4)
│   └── IngredientItem (Glass grid grid-cols-[1fr_auto] items-center p-4 active:scale-[0.98])
│       ├── Left Column: Name (font-display text-sm font-semibold) + Brand ("Petmol · 1 л" text-xs text-muted)
│       └── Right Column: Price ("690 ₽" text-sm font-bold) + Delta ("+8%" text-xs font-bold text-primary)
├── Bottom Actions
│   └── AddIngredientButton (Button variant="outline" w-full mt-4)
└── BottomNav (Вкладка 3 «Кладовая» активна — text-primary)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Ingredient Glass Card:** `rounded-lg border border-border bg-surface/75 shadow-soft backdrop-blur-xl p-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3`
- **Heading & Metadata:**  
  Name: `font-display text-sm font-semibold text-foreground truncate`  
  Brand/Size: `text-xs text-muted-foreground mt-1`
- **Price & Delta Cluster:**  
  Price: `font-display text-sm font-bold text-foreground`  
  Delta: `text-xs font-bold mt-1` (`text-primary` when positive, `text-success` when reduced)
- **Add Ingredient Button:** `w-full h-11 rounded-md border border-border bg-surface/70 text-foreground font-semibold text-sm flex items-center justify-center gap-2 mt-4`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Wide Hitbox Rows:** 68 px row height allows reliable single-tap selection when checking storage shelves.
2. **One-Tap Scanner Access:** The receipt icon in the top header is ready to launch OCR scanning after returning from supplier runs.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ 18 продуктов                       ┌───────────┐ │
│ Кладовая и цены                    │    [🧾]   │ │
│                                    └───────────┘ │
│ [ 🔍 Ингредиент или бренд...             [ ⚙️ ] ]│
│                                                  │
│ ( [Все] )  ( Молочные )  ( Шоколад ) ( Упаковка )│
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Сливки 33%                          690 ₽    │ │
│ │ Petmol · 1 л                        ▲ +8%    │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Творожный сыр                       480 ₽    │ │
│ │ Cremette · 800 г                    ▲ +2%    │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Шоколад темный 54%                3 920 ₽    │ │
│ │ Callebaut · 2,5 кг                  ▼ -3%    │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Миндальная мука                   1 210 ₽    │ │
│ │ Aydin · 1 кг                          0%     │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ ➕ Добавить ингредиент                      ]  │
│                                                  │
│   [🏠]       [🎂]       [🧺]       [📅]      [⚙️]  │
│ Главная   Десерты   Кладовая    Заказы    Настройки│
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Row Tap:** Opens detailed ingredient passport (Screen 3.2).
- **Swipe Row:** Swiping left opens a quick stock level counter shortcut.
