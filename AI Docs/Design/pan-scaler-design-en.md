# Screen Design: Pan Scaler Cake Mold Calculator (Screen 5.3)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [pan-scaler-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md)  
> **Expo Router Route:** `app/tools/pan-scaler.tsx` (Utility Tool)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the cake ring resizing utility ($16 \to 22$ cm): interactive concentric circle visualizer, dimension slider, dynamic scaling multiplier $K = D_2^2 / D_1^2$, and live ingredient table recalculation.

---

## 1. Art Direction & Visual Concept

The most popular express kitchen tool. Replacing complicated $\pi r^2$ mental gymnastics with a tactile, visual circular mold comparator.

- **Ambient Lighting:** Warm background cream `bg-background` with soft peach glow `bg-secondary/40 blur-3xl`.
- **Concentric Mold Visualizer:**
  - Base mold ($d=16$ cm) and target mold ($d=22$ cm) are rendered as rounded rings `rounded-full border-2 border-primary/30 bg-secondary/25`.
  - Dimension figures inside rings appear in **Sora** (`text-2xl font-semibold`).
- **Multiplier Hero Card:** Multiplier coefficient (e.g.: `× 1.89`) sits within a sage green card `bg-accent p-3 text-success`.

---

## 2. Component Anatomy & Layout Hierarchy

```
Pan Scaler View (px-5 pb-8 space-y-4)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   └── TitleGroup: Eyebrow ("Tool") + Title ("Pan Scaler")
├── Interactive Scaler Card (Glass p-5 space-y-4)
│   ├── CirclesComparator (grid grid-cols-[1fr_auto_1fr] items-center gap-3)
│   │   ├── SourceCircle (CircleSize: 16 cm)
│   │   ├── ArrowDivider (ChevronRight size-5 text-muted-foreground)
│   │   └── TargetCircle (CircleSize: 22 cm)
│   ├── SliderControl
│   │   ├── SliderLabel ("New Diameter: 22 cm" text-xs font-semibold)
│   │   └── RangeInput (type="range" min="14" max="32" accent-primary w-full)
│   └── CoefficientBox (rounded-md bg-accent p-3 text-center)
│       ├── Subtitle ("Scaling Coefficient" text-xs text-muted-foreground)
│       └── FactorValue ("× 1.89" font-display text-2xl font-bold text-success)
├── Scaled Ingredients Table (Glass mt-4 divide-y divide-border)
│   ├── TableRow ("Wheat Flour" · 300 g ➔ 567 g font-bold)
│   ├── TableRow ("Large Eggs" · 240 g ➔ 454 g font-bold)
│   └── TableRow ("Granulated Sugar" · 180 g ➔ 340 g font-bold)
└── Action Footer
    └── PrimaryCTAButton ("Apply Weights to Recipe" h-13 bg-primary text-white)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Circular Ring Visualizer (CircleSize):**  
  `grid aspect-square size-24 place-items-center rounded-full border-2 border-primary/30 bg-secondary/25 shadow-inner`  
  Diameter: `font-display text-2xl font-semibold text-foreground`
- **Slider Track:** `w-full accent-primary h-2 bg-muted rounded-lg cursor-pointer mt-3`
- **Coefficient Pill:** `rounded-md bg-accent p-3 text-center border border-success/20`
- **Scaled Table Row:**  
  `grid grid-cols-3 p-3 text-sm items-center`  
  Name: `font-semibold text-foreground`  
  Base: `text-center text-muted-foreground`  
  Scaled: `text-right font-display font-bold text-foreground`
- **Apply Button:** `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2 mt-4`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Slider with Tactile Snapping:** Every 1 cm increment triggers a subtle haptic click `Haptics.impactAsync(Light)`.
2. **Direct Application to Recipe:** Tapping apply updates recipe grammages in the active calculation session without paper scribbling.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  Tool                                      │
│        Pan Scaler                                │
│ ┌──────────────────────────────────────────────┐ │
│ │     ╭──────╮                    ╭────────╮   │ │
│ │    │  16 cm │        ➔         │  22 cm   │  │ │
│ │     ╰──────╯                    ╰────────╯   │ │
│ │                                              │ │
│ │ New Ring Diameter: 22 cm                     │ │
│ │ ───●──────────────────────────────────────── │ │
│ │                                              │ │
│ │ ┌──────────────────────────────────────────┐ │ │
│ │ │ SCALING COEFFICIENT              × 1.89  │ │ │
│ │ └──────────────────────────────────────────┘ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ Scaled Recipe Weights:                           │
│ ┌──────────────────────────────────────────────┐ │
│ │ Wheat Flour          300 g            567 g  │ │
│ ├──────────────────────────────────────────────┤ │
│ │ Large Eggs           240 g            454 g  │ │
│ ├──────────────────────────────────────────────┤ │
│ │ Granulated Sugar     180 g            340 g  │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ ✓ Apply Weights to Recipe                   ]  │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Slider Scrubbing:** Target mold ring scales smoothly in size while coefficient calculates live.
- **Recipe Update Feedback:** Toast announces *"Scaled weights applied to Raspberry Silk Cake"*.
