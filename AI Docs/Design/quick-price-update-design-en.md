# Screen Design: Store Receipt OCR & Quick Price Update (Screen 3.3)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [quick-price-update-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)  
> **Expo Router Route:** `app/(modals)/quick-price-update.tsx` (Modal)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for rapid purchase price updates: QR code receipt scanning, optical character recognition (OCR), fuzzy matching to pantry stock, and batch price confirmation in a single tap.

---

## 1. Art Direction & Visual Concept

Eliminating manual receipt transcribing. The design combines an intuitive capture area with clear matched inventory rows.

- **Ambient Lighting:** Warm background cream `bg-background` with soft amber glow `bg-secondary/40 blur-3xl`.
- **Dashed Drop & Scan Area:** Central capture box features dashed caramel borders `border-dashed border-primary/40 bg-primary/5` with a terracotta `Receipt` icon.
- **In-place Price Tags:** Matched prices are framed in frosted white pills using the bold Sora typeface.

---

## 2. Component Anatomy & Layout Hierarchy

```
Quick Price Update Modal (px-5 pb-8 space-y-4)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   └── TitleGroup: Eyebrow ("Express Update") + Title ("Store Receipt")
├── Scanner Drop Area (Glass p-4)
│   └── ScanBox (h-28 rounded-md border border-dashed border-primary/40 bg-primary/5 grid place-items-center)
│       ├── Icon: Receipt (size-7 text-primary)
│       └── Caption ("Scan QR code or photograph paper receipt" text-xs text-muted-foreground)
├── Recognized Items List (space-y-2 mt-4)
│   ├── ItemRow 1 (Glass p-3 grid grid-cols-[1fr_86px] items-center gap-3)
│   │   ├── ProductInfo (Name: "Heavy Cream 33%" · Brand: "Petmol")
│   │   └── PriceBox ("690 ₽" rounded-md border border-input bg-surface p-2 text-right font-bold)
│   ├── ItemRow 2 (Glass: "Cream Cheese" · "Cremette" · Price: "480 ₽")
│   └── ItemRow 3 (Glass: "Butter 82.5%" · "Ekomilk" · Price: "260 ₽")
└── Action Footer
    └── PrimaryCTAButton ("Apply 3 Prices & Recalculate" h-13 bg-primary text-white)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Scan Drop Box:**  
  `grid h-28 place-items-center rounded-md border border-dashed border-primary/40 bg-primary/5 text-center cursor-pointer active:bg-primary/10 transition-colors`
- **Receipt Icon:** `size-7 text-primary mb-1`
- **Matched Item Glass Row:**  
  `rounded-lg border border-border bg-surface/75 shadow-soft backdrop-blur-xl p-3 grid grid-cols-[1fr_86px] items-center gap-3`
- **Editable Price Box:**  
  `rounded-md border border-input bg-surface p-2 text-right text-sm font-bold text-foreground`
- **Batch Update Button:**  
  `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2 mt-4`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Expansive 112 px Camera Zone:** Allows one-tap activation of the camera without requiring precise targeting.
2. **Inline Numerical Correction:** If OCR misreads a digit, the chef can tap directly into the row price pill to adjust without opening sub-dialogs.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  Express Update                            │
│        Store Receipt                             │
│ ┌──────────────────────────────────────────────┐ │
│ │ ┌ - - - - - - - - - - - - - - - - - - - - ┐  │ │
│ │   🧾                                         │ │
│ │   Scan QR code or capture paper receipt   │  │ │
│ │ └ - - - - - - - - - - - - - - - - - - - - ┘  │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ Matched 3 items from receipt:                    │
│ ┌──────────────────────────────────────────────┐ │
│ │ Heavy Cream 33% (Petmol)         [  690 ₽  ] │ │
│ ├──────────────────────────────────────────────┤ │
│ │ Cream Cheese (Cremette)          [  480 ₽  ] │ │
│ ├──────────────────────────────────────────────┤ │
│ │ Sweet Cream Butter 82.5%         [  260 ₽  ] │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ ✓ Apply 3 Prices & Recalculate              ]  │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **OCR In-Progress:** Frosted spinner inside the scan box reads: *"Processing fiscal data from receipt..."*.
- **Confirmation Toast:** Successful batch update dismisses the modal and displays a toast on the dashboard: *"3 prices updated, recipes recalculated"*.
