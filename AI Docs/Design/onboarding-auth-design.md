# Screen Design: «Онбординг и первичная настройка» (Onboarding & Initial Setup (Screen 0.1))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [onboarding-auth-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)  
> **Expo Router Route:** `app/(onboarding)/index.tsx`  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the first launch onboarding wizard: visual hierarchy, frosted glass parameter cards, color tokens, and fast startup ergonomics.

---

## 1. Art Direction & Visual Concept

The initial screen establishes the first emotional touchpoint: the pastry chef opens not a cold accounting spreadsheet, but an inviting, warm, and professional digital workshop.

- **Ambient Lighting:** 
  - Top-left corner: soft apricot glow `bg-secondary/55 blur-3xl size-72`.
  - Bottom-right corner: subtle sage accent `bg-accent/60 blur-3xl size-80`.
  - Main background: silky warm cream parchment `oklch(0.976 0.012 72)`.
- **Accent Brand Monogram:** Square rounded badge `size-14 rounded-lg bg-primary text-primary-foreground` with a bold "B" glyph in Sora font.
- **Hero Statement:** Large bakery manifesto in Sora font (`text-4xl font-semibold leading-tight`): *"Bake. Calculate. Profit."*

---

## 2. Component Anatomy & Layout Hierarchy

```
Screen Container (min-h-screen p-6 flex flex-col justify-between)
├── Header Area
│   ├── LogoBadge (size-14 bg-primary text-white font-display text-2xl font-bold)
│   └── EyebrowTag ("BAKECOST PRO" text-xs font-bold text-success)
├── Content Core
│   ├── HeroHeading ("Готовьте. Считайте. Зарабатывайте.")
│   ├── LeadText ("Настроим валюту, ставку часа и стартовую кладовую за пару минут.")
│   └── GlassWizardCard (rounded-lg border border-border bg-surface/75 p-5 backdrop-blur-xl)
│       ├── StepIndicator (3 точки или шаговые сегменты)
│       ├── Field ("Рабочая валюта" -> ₽ / ₸ / $ / €)
│       ├── Field ("Налог" -> Самозанятый 4% / Без налога)
│       ├── Field ("Стоимость 1 часа труда" -> 400 ₽)
│       └── CheckboxRow ("Загрузить базу 30 кондитерских продуктов")
└── Action Footer
    └── PrimaryCTAButton ("Начать настройку" / "Начать готовить и считать" h-13 text-base)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Screen Container:** `flex min-h-screen flex-col justify-between p-6 bg-background relative overflow-hidden`
- **Logo Badge:** `grid size-14 place-items-center rounded-lg bg-primary text-primary-foreground font-display text-2xl font-bold shadow-soft`
- **Eyebrow Tag:** `text-xs font-bold text-success tracking-wider uppercase mt-4`
- **Hero Heading H1:** `mt-2 font-display text-3xl sm:text-4xl font-semibold text-foreground leading-[1.15]`
- **Lead Description:** `mt-3 text-sm font-medium text-muted-foreground leading-relaxed max-w-sm`
- **Glass Wizard Card:** `rounded-lg border border-border bg-surface/75 p-5 shadow-soft backdrop-blur-xl space-y-4 my-6`
- **Input Field Container:** `flex h-11 items-center justify-between rounded-md border border-input bg-surface/65 px-4 text-sm font-semibold text-foreground`
- **Primary CTA Button:** `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Full-Size Primary CTA:** Button height `h-13` (52 px) guarantees an effortless tap while holding tools or moving around.
2. **Horizontal Currency & Tax Selectors:** Large pill segments with minimum height `h-11` (44 px) and 8 px spacing.
3. **Pantry Checkbox Touch Area:** Tap target expanded across the entire row `p-3 rounded-md active:bg-secondary/20`.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [B]                                              │
│                                                  │
│ BAKECOST PRO                                     │
│ Готовьте.                                        │
│ Считайте.                                        │
│ Зарабатывайте.                                   │
│                                                  │
│ Настроим валюту, ставку часа и стартовую         │
│ кладовую за пару минут.                          │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🌟 БЫСТРЫЙ СТАРТ                             │ │
│ │                                              │ │
│ │ Рабочая валюта                   [  ₽ (Рубль) ]│ │
│ │                                              │ │
│ │ Налоговый статус           [ Самозанятый 4% ]│ │
│ │                                              │ │
│ │ Стоимость 1 часа ручного труда      [ 400 ₽ ]│ │
│ │                                              │ │
│ │ [✓] Загрузить стартовый справочник 30 сырья  │ │
│ │     (Сливки 33%, творожный сыр, шоколад...)  │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ Начать готовить и считать               ➔ ]    │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Primary Button:** `bg-primary hover:bg-primary/90 active:scale-[0.98] transition-all`.
- **Currency Toggles:** Inactive `border border-border bg-surface text-muted-foreground`, active `bg-primary text-primary-foreground font-semibold`.
- **Haptic Feedback:** Subtle `impactAsync(Light)` upon toggling options; `notificationAsync(Success)` upon tapping the primary button.
