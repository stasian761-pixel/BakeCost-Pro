# Screen Design: MAX Messenger Quote Generator (Screen 5.2)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [quote-preview-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)  
> **Expo Router Route:** `app/(modals)/quote-preview.tsx` (Modal)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the customer-facing quote postcard generator: branded visual card hiding raw ingredient costs, template style picker (Minimal, Powder, Craft), and PNG export to MAX messenger.

---

## 1. Art Direction & Visual Concept

The client quote postcard represents the pastry bakery in customer correspondence. It looks like an artisan boutique card, justifying premium craft prices.

- **Ambient Lighting:** Cream parchment background with apricot glow `bg-secondary/40 blur-3xl`.
- **Artisan Postcard Layout:**
  - Header: pastel art illustration block `bg-secondary/45`.
  - Body: frosted card displaying bakery name (`ANNA CAKES`), dessert title in **Sora** (`text-2xl`), flavor profile, and clean financial figures (Total and Advance Deposit).
  - Internal cost breakdowns and prep hours are strictly hidden.
- **Visual Style Switcher:** Horizontal chips beneath the card (*"Minimal"*, *"Powder"*, *"Craft"*).

---

## 2. Component Anatomy & Layout Hierarchy

```
Quote Preview Modal (px-5 pb-8 space-y-4)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   └── TitleGroup: Eyebrow ("Customer Postcard") + Title ("MAX Quote")
├── Quote Card Mockup (Glass overflow-hidden rounded-lg shadow-xl)
│   ├── HeroBanner (h-44 bg-secondary/45 grid place-items-center)
│   │   └── CakeIllustration (Cake/CookingPot size-14 text-primary)
│   └── CardBody (p-5 space-y-3)
│       ├── BakeryBrand ("ANNA CAKES" text-xs font-semibold text-success tracking-widest)
│       ├── DessertTitle ("Raspberry Silk Cake" font-display text-2xl font-semibold)
│       ├── Description ("Light mousse, raspberry confit and chocolate chiffon · 2.2 kg")
│       └── MoneyDivider (border-t border-border pt-4 flex justify-between items-end)
│           ├── TotalColumn: Label ("Total") + Sum ("3 500 ₽" font-display text-2xl font-bold)
│           └── AdvanceColumn: Label ("Advance Deposit") + Sum ("1 750 ₽" text-sm font-semibold)
├── Style Selector Section (mt-3)
│   └── ChipsGrid (grid grid-cols-3 gap-2)
│       ├── Chip (active: "Minimal")
│       ├── Chip ("Powder")
│       └── Chip ("Craft")
└── Action Footer
    └── PrimaryCTAButton ("Send to MAX Messenger" h-13 bg-primary text-white with Share2 icon)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Frosted Postcard Mockup:** `rounded-lg border border-border bg-surface/85 shadow-soft backdrop-blur-xl overflow-hidden`
- **Illustration Banner:** `grid h-44 place-items-center bg-secondary/45 relative`
- **Bakery Tag:** `text-xs font-bold text-success uppercase tracking-widest`
- **Dessert Heading:** `font-display text-2xl font-semibold text-foreground mt-1`
- **Style Pill:** `h-9 rounded-full px-3 text-xs font-semibold grid place-items-center cursor-pointer transition-all`  
  Active Pill: `bg-primary text-primary-foreground shadow-soft`  
  Inactive Pill: `border border-border bg-surface text-muted-foreground`
- **Share Button:** `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2 mt-4`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **One-Tap Share Action:** Launches system native share sheet / MAX messenger integration with pre-rendered PNG graphics.
2. **Instant Theme Preview:** Swapping styles updates the mockup instantly without network delays.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  Customer Postcard                         │
│        MAX Quote                                 │
│ ┌──────────────────────────────────────────────┐ │
│ │ ┌──────────────────────────────────────────┐ │ │
│ │ │                                          │ │ │
│ │ │                  🎂                      │ │ │
│ │ │            (Illustration)                │ │ │
│ │ │                                          │ │ │
│ │ └──────────────────────────────────────────┘ │ │
│ │ ANNA CAKES                                   │ │
│ │                                              │ │
│ │ Raspberry Silk Cake                          │ │
│ │ Light mousse, raspberry confit and           │ │
│ │ chocolate chiffon · 2.2 kg                   │ │
│ │ ──────────────────────────────────────────── │ │
│ │ Total                             Deposit    │ │
│ │ 3 500 ₽                           1 750 ₽    │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ Postcard Theme:                                  │
│ ( [Minimal] )      ( Powder )     ( Craft )      │
│                                                  │
│ [ 🚀 Send Quote to MAX Messenger              ]  │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Style Swapping:** Header banner color shifts smoothly (sand ➔ powdered pink ➔ craft beige).
- **PNG Generation:** Tapping send reveals a frosted spinner reading *"Generating high-resolution PNG card..."*.
