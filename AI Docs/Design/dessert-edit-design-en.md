# Screen Design: Create & Edit Dessert (Screen 2.3)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [dessert-edit-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen-en.md)  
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
│   └── TitleGroup: Eyebrow ("New Recipe") + Title ("Dessert Card")
├── Form Container (Glass p-5 space-y-4)
│   ├── Field: Dessert Name ("Raspberry Silk Cake")
│   ├── Category Selector (Horizontal chips: Layer Cake, Bento, Mousse, Cupcakes)
│   ├── Weight & Servings Grid (grid grid-cols-2 gap-3)
│   │   ├── Field: Target Weight (value: "2.2", suffix: "kg")
│   │   └── Field: Serving Count (value: "10-12", suffix: "people")
│   ├── Mold Size Selector (Field: Base Mold, value: "Round d=18 cm ring")
│   └── Allergens Section
│       ├── Label ("Contains Potential Allergens")
│       └── AllergenChipsGrid (flex flex-wrap gap-2: Milk, Nuts, Gluten, Eggs)
└── Action Footer
    └── PrimaryCTAButton ("Continue to Cost Calculator ➔" h-13 bg-primary text-white)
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
│ [ ‹ ]  New Recipe                                │
│        Dessert Card                              │
│ ┌──────────────────────────────────────────────┐ │
│ │ Dessert Name                                 │ │
│ │ [ Raspberry Silk Cake                      ] │ │
│ │                                              │ │
│ │ Pastry Category                              │ │
│ │ ( [Cake] )  ( [Mousse] )  ( Bento )          │ │
│ │                                              │ │
│ │ ┌──────────────────────┐ ┌─────────────────┐ │ │
│ │ │ Target Net Weight    │ │ Serving Count   │ │ │
│ │ │ [ 2.2         kg ]   │ │ [ 10-12  people]│ │ │
│ │ └──────────────────────┘ └─────────────────┘ │ │
│ │                                              │ │
│ │ Base Baking Mold / Ring                      │ │
│ │ [ Round Ring d = 18 cm                     ] │ │
│ │                                              │ │
│ │ Contained Allergens                          │ │
│ │ [• Dairy]  [• Tree Nuts]  [ Gluten ] [ Eggs] │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ Continue to Costing Engine               ➔ ]   │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Focus Ring:** Inputs highlight with warm caramel glow `ring-2 ring-primary/30 border-primary`.
- **Allergen Selection:** Pill smoothly transitions into active state with light haptics `Haptics.impactAsync(Light)`.
