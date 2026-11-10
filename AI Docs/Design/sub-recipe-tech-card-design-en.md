# Screen Design: Sub-recipe Tech Card (Screen 2.5)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [sub-recipe-tech-card-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md)  
> **Expo Router Route:** `app/(modals)/sub-recipe-edit.tsx` (Modal)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the semi-finished recipe card: thermal loss calculation (oven bake loss), trimming/scrap loss, net yield calculation, and unit cost per 100 grams.

---

## 1. Art Direction & Visual Concept

The tech card protects pastry professionals from unmonitored shrinkage during sponge baking or fruit reduction. Visual styling emphasizes craft lab precision.

- **Ambient Lighting:** Caramel underglow `bg-secondary/40 blur-3xl` highlights frosted cards against soft background parchment.
- **Loss Factor Indicators:** Percentage loss inputs (oven bake loss and edge trimming) are highlighted in soft amber, contrasting raw dough weight against finished net output.
- **Net Yield Hero Card:** Finished output weight and resulting cost per 100g are presented inside a sage-bordered card `border-success/30`.

---

## 2. Component Anatomy & Layout Hierarchy

```
Sub-recipe Tech Card View (space-y-4 px-5 pb-8)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   └── TitleGroup: Eyebrow ("Tech Card") + Title ("Chocolate Chiffon")
├── Formula & Loss Controls (Glass p-5 space-y-4)
│   ├── Field: Raw Batter Gross Weight (value: "1 240", suffix: "g")
│   ├── LossGrid (grid grid-cols-2 gap-3)
│   │   ├── Field: Oven Bake Loss (value: "10", suffix: "%")
│   │   └── Field: Trimming Loss (value: "12", suffix: "%")
│   └── NetYieldCard (rounded-md bg-accent/30 p-3 border border-border flex justify-between)
│       ├── Label ("Net Finished Output" text-xs text-muted-foreground)
│       └── YieldValue ("967 g" font-display text-lg font-bold text-success)
├── Ingredients Table Section (Glass p-4 space-y-2)
│   ├── SectionTitle ("Raw Ingredients")
│   ├── IngredientRow ("Wheat Flour" · 300 g · 24.00 ₽)
│   ├── IngredientRow ("Granulated Sugar" · 240 g · 19.20 ₽)
│   ├── IngredientRow ("Callebaut Cocoa Powder" · 80 g · 128.00 ₽)
│   └── IngredientRow ("Large Eggs (4 pcs)" · 220 g · 48.00 ₽)
└── Action Footer
    └── PrimaryCTAButton ("Save Sub-recipe" h-13 bg-primary text-white)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Parameters Glass Card:** `rounded-lg border border-border bg-surface/75 p-5 shadow-soft backdrop-blur-xl space-y-4`
- **Net Yield Display Card:** `rounded-md bg-accent/30 border border-success/20 p-4 flex items-center justify-between`
- **Net Yield Figure:** `font-display text-xl font-bold text-success`
- **Ingredient Table Row:** `flex items-center justify-between py-2 border-b border-border/60 last:border-0 text-sm`
- **Save Button:** `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2 mt-4`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Loss Percentage Steppers:** Quick `[-1%]` and `[+1%]` buttons allow immediate adjustments after weighing warm sponges straight out of the oven.
2. **Instant Dynamic Recalculation:** Adjusting ingredient quantities dynamically recalculates net yield without page refreshes.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  Tech Card                                 │
│        Chocolate Chiffon                         │
│ ┌──────────────────────────────────────────────┐ │
│ │ Raw Batter Gross Weight                      │ │
│ │ [ 1 240                                 g ] │ │
│ │                                              │ │
│ │ ┌──────────────────────┐ ┌─────────────────┐ │ │
│ │ │ Oven Bake Loss       │ │ Trimming Loss   │ │ │
│ │ │ [ 10               % ] │ │ [ 12             % ] │ │
│ │ └──────────────────────┘ └─────────────────┘ │ │
│ │                                              │ │
│ │ ┌──────────────────────────────────────────┐ │ │
│ │ │ NET FINISHED YIELD            967 g      │ │ │
│ │ │ Sub-recipe Unit Cost:         82 ₽/100 g │ │ │
│ │ └──────────────────────────────────────────┘ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ Raw Ingredients Composition        [+ Add]       │
│ ┌──────────────────────────────────────────────┐ │
│ │ Wheat Flour          300 g           24.00 ₽ │ │
│ │ Granulated Sugar     240 g           19.20 ₽ │ │
│ │ Callebaut Cocoa       80 g          128.00 ₽ │ │
│ │ Large Eggs (4 pcs)   220 g           48.00 ₽ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ ✓ Save Sub-recipe                           ]  │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Formula Recalculation:** Adjusting loss percentages triggers a gentle green glow pulse on the net yield figure.
- **Haptic Confirmation:** Saving triggers `Haptics.notificationAsync(Success)`.
