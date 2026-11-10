# Screen Design: Create & Edit Order (Screen 4.2)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [order-edit-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)  
> **Expo Router Route:** `app/(modals)/order-edit.tsx` (Modal)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for order booking: customer binding, recipe catalog selection, delivery deadline scheduling, advance payment recording, and balance calculation.

---

## 1. Art Direction & Visual Concept

Booking commercial orders binds expectations with customers. The **Frosted Kitchen Ledger** aesthetic ensures clear financial accounting and eliminates forgotten pickup times.

- **Ambient Lighting:** Amber glow `bg-secondary/40 blur-3xl` invokes the anticipation of a celebratory cake.
- **Deposit Split Tracking:** Order total and advance deposit are isolated inside frosted cards with currency suffixes.
- **Due Balance Indicator:** Automatically calculated remaining balance is highlighted with a green badge for instant clarity during customer pickup.

---

## 2. Component Anatomy & Layout Hierarchy

```
Order Edit Modal (space-y-4 px-5 pb-8)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   └── TitleGroup: Eyebrow ("Order #124") + Title ("Order Details")
├── Form Container (Glass p-5 space-y-4)
│   ├── Field: Dessert Selection ("Raspberry Silk Cake")
│   ├── Field: Customer Contact ("Marina Volkova")
│   ├── Field: Handover Date & Time ("Sep 23 · 18:30")
│   ├── Financial Split Grid (grid grid-cols-2 gap-3)
│   │   ├── Field: Total Order Price (value: "3 500", suffix: "₽")
│   │   └── Field: Advance Deposit (value: "1 750", suffix: "₽")
│   └── BalanceDueCard (rounded-md bg-accent/25 border border-success/30 p-3 flex justify-between)
│       ├── Label ("Remaining Balance Upon Handover" text-xs text-muted-foreground)
│       └── BalanceValue ("1 750 ₽" font-display text-base font-bold text-success)
└── Action Footer
    └── PrimaryCTAButton ("Save Order" h-13 bg-primary text-white)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Order Glass Card:** `rounded-lg border border-border bg-surface/75 p-5 shadow-soft backdrop-blur-xl space-y-4`
- **Input Fields:** `flex h-11 items-center rounded-md border border-input bg-surface/65 px-3 text-sm font-semibold text-foreground`
- **Balance Due Pill:** `rounded-md bg-accent/25 border border-success/30 p-3 flex items-center justify-between`
- **Save Button:** `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2 mt-4`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Integrated Contact Selection:** Customer field features a contact book icon for one-tap auto-fill.
2. **Drum Date & Time Wheel:** Oversized date-time picker numbers for effortless scheduling.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  Order #124                                │
│        Order Details                             │
│ ┌──────────────────────────────────────────────┐ │
│ │ Selected Dessert                             │ │
│ │ [ Raspberry Silk Cake (2.2 kg)             ] │ │
│ │                                              │ │
│ │ Customer (CRM / Phone)                       │ │
│ │ [ Marina Volkova (+7 913 ...)              ] │ │
│ │                                              │ │
│ │ Delivery / Handover Deadline                 │ │
│ │ [ 📅 Wednesday, Sep 23 · 18:30             ] │ │
│ │                                              │ │
│ │ ┌──────────────────────┐ ┌─────────────────┐ │ │
│ │ │ Total Price          │ │ Advance Deposit │ │ │
│ │ │ [ 3 500          ₽ ] │ │ [ 1 750       ₽ ] │ │
│ │ └──────────────────────┘ └─────────────────┘ │ │
│ │                                              │ │
│ │ ┌──────────────────────────────────────────┐ │ │
│ │ │ REMAINING BALANCE DUE        1 750 ₽     │ │ │
│ │ └──────────────────────────────────────────┘ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ ✓ Save Order Booking                        ]  │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Deposit Deduction:** Changing deposit values dynamically updates the remaining balance in real time.
- **Save Feedback:** Order seamlessly animates into the ledger with a success vibration.
