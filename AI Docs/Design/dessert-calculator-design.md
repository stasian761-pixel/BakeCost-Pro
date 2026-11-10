# Screen Design: «Конструктор десерта» (Recipe Costing Calculator (Screen 2.2))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [dessert-calculator-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)  
> **Expo Router Route:** `app/(modals)/dessert-calculator.tsx` (Modal)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the costing engine: cascading recipe breakdowns, $\pm 25$ g steppers, margin slider, sticky summary footer with MiniMetrics, and quick tool shortcuts (Quote, Kitchen Mode, Scaler).

---

## 1. Art Direction & Visual Concept

The computational heartbeat of the application. The **Frosted Kitchen Ledger** framework manages high-density financial data into clean frosted surfaces without cognitive clutter.

- **Ambient Lighting:** Subtle caramel underglow `bg-secondary/40 blur-3xl` lends warmth beneath the semi-transparent cards.
- **Z-Index Layer Hierarchy:**
  - Scrollable canvas: tiered `Glass` cards (Sub-recipes, Decor, Packaging, Labor, Taxes).
  - Sticky Ledger Footer: floating frosted bar `bg-surface/85 backdrop-blur-xl border-t border-border` displaying core totals in real-time.
- **Number Color Semantics:**
  - Cost: neutral `text-foreground font-display`.
  - Selling Price: warm terracotta `text-primary font-display`.
  - Net Profit: vivid sage green `text-success font-display`.

---

## 2. Component Anatomy & Layout Hierarchy

```
Dessert Calculator Modal (space-y-4 px-5 pb-8)
├── AppHeader (grid grid-cols-[auto_1fr_auto])
│   ├── BackButton (ArrowLeft size-5)
│   ├── TitleGroup: Eyebrow ("Расчет себестоимости") + Title ("Малиновый шёлк")
│   └── HeaderAction ([Сохранить] text-sm font-semibold text-primary)
├── Calculation Sections (space-y-4)
│   ├── Section 1: Sub-recipes (Glass p-4 space-y-3)
│   │   ├── SectionHeader ("1. Составные полуфабрикаты" + [+ Заготовка])
│   │   ├── RecipeRow ("Шоколадный шифон" · 550 г · 270.77 ₽)
│   │   │   └── StepperControl ([- 25г] [550 г] [+ 25г])
│   │   └── RecipeRow ("Крем-чиз на сливках 33%" · 750 г · 585.00 ₽)
│   ├── Section 2: Decor & Extras (Glass p-4)
│   │   └── Field ("Декор и ягоды", value: "240 г", suffix: "310 ₽")
│   ├── Section 3: Packaging (Glass p-4)
│   │   └── Field ("Комплект коробка + подложка", value: "Стандарт Премиум", suffix: "280 ₽")
│   └── Section 4: Labor & Utilities (Glass p-4)
│       └── Field ("Ручной труд мастера", value: "3,5 часа (400 ₽/ч)", suffix: "1 400 ₽")
├── Financial Summary Box (Glass p-4 shadow-soft)
│   └── MetricsGrid (grid grid-cols-3 gap-2 text-center)
│       ├── MiniMetric ("Себестоимость" -> 2 850 ₽)
│       ├── MiniMetric ("Цена продажи" -> 4 900 ₽)
│       └── MiniMetric ("Чистая прибыль" -> 1 854 ₽ text-success)
├── Quick Utility Bar (grid grid-cols-3 gap-2 mt-3)
│   ├── QuickItem (icon: Mic, label: "Кухня Hands-Free")
│   ├── QuickItem (icon: Share2, label: "Смета в MAX")
│   └── QuickItem (icon: Maximize2, label: "Пересчет формы")
└── PrimaryCTAButton (h-13 w-full bg-primary text-primary-foreground font-semibold text-base)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Section Glass Card:** `rounded-lg border border-border bg-surface/75 p-4 shadow-soft backdrop-blur-xl space-y-3`
- **Dual-Input Stepper ($\pm 25$ g):**  
  Minus Button: `h-11 w-11 rounded-md border border-border bg-surface/80 grid place-items-center font-bold text-base text-foreground active:bg-secondary/40`  
  Center Weight Pill: `h-11 px-3 rounded-md border border-input bg-surface font-display text-sm font-semibold grid place-items-center text-foreground`  
  Plus Button: `h-11 w-11 rounded-md border border-border bg-surface/80 grid place-items-center font-bold text-base text-foreground active:bg-secondary/40`
- **3-Column Financial Grid:** `grid grid-cols-3 gap-2 p-3 rounded-md bg-surface/60 border border-border text-center`
- **Gross Margin Slider:** `w-full accent-primary h-2 bg-muted rounded-lg`
- **Save Calculation Button:** `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft flex items-center justify-center gap-2 mt-4`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Generous Stepper Hitboxes:** $44 \times 44$ px minimum button size with 6 px gap for reliable adjustment with dusted hands.
2. **Direct Typing Mode:** Tapping the weight value opens an oversized kitchen numeric keypad ($56 \times 56$ dp targets) for entering scale readings.
3. **Safe Area Insets:** Fixed footer respects `env(safe-area-inset-bottom)` to avoid native navigation gesture conflicts.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  Расчет себестоимости        [ Сохранить ] │
│        Малиновый шёлк                            │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🥣 1. ПОЛУФАБРИКАТЫ И ЗАГОТОВКИ    [+ Добавить]│ │
│ │                                              │ │
│ │ Шоколадный шифон (бисквит)          270.77 ₽ │ │
│ │ [ - 25г ]     [ 550 г ✏️ ]     [ + 25г ]      │ │
│ │                                              │ │
│ │ Крем-чиз на сливках 33%             585.00 ₽ │ │
│ │ [ - 25г ]     [ 750 г ✏️ ]     [ + 25г ]      │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍓 2. ДЕКОР И ЯГОДЫ                 [ 310 ₽ ] │ │
│ │ Свежая малина 180г, велюр 60г                │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 📦 3. УПАКОВКА И ЛЕНТА              [ 280 ₽ ] │ │
│ │ Коробка с окном 26x26, подложка 3.2 мм       │ │
│ ├──────────────────────────────────────────────┤ │
│ │ ⏱ 4. ТРУД И АМОРТИЗАЦИЯ          [ 1 400 ₽ ] │ │
│ │ 3.5 часа × 400 ₽/час                         │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ ┌──────────────┐ ┌──────────────┐ ┌────────┐ │ │
│ │ │ Себестоимость│ │ Цена продажи │ │ Прибыль│ │ │
│ │ │ 2 850 ₽      │ │ 4 900 ₽      │ │ 1 854 ₽│ │ │
│ │ └──────────────┘ └──────────────┘ └────────┘ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────┐ ┌──────────────┐ ┌────────────┐ │
│ │   🎙 КУХНЯ   │ │   💬 СМЕТА   │ │  📐 ФОРМА  │ │
│ │  Hands-Free  │ │    в MAX     │ │ 16 ➔ 22 см │ │
│ └──────────────┘ └──────────────┘ └────────────┘ │
│                                                  │
│ [ ✓ Сохранить расчет десерта                  ]  │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Real-Time Recalculations:** Tapping steppers triggers instantaneous updates across cost, retail price, and profit figures with haptic feedback `Haptics.impactAsync(Light)`.
- **Healthy Margin Glow:** If margin exceeds 50%, profit pill displays a soft sage halo `border-success/40`.
- **Low Margin Warning:** If margin drops below 30%, border turns warm amber `border-primary` with a friendly suggestion.
