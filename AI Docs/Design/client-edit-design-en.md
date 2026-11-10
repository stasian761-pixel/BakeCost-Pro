# Screen Design: Create & Edit Client (Screen 6.3)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [client-edit-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen-en.md)  
> **Expo Router Route:** `app/clients/edit.tsx` (CRM Stack)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for editing client records: phone number validation, MAX messenger binding, anniversary date pickers, and allergy preferences.

---

## 1. Art Direction & Visual Concept

Client credential entry form. The **Frosted Kitchen Ledger** framework makes saving contacts swift, error-free, and delightful.

- **Ambient Lighting:** Cream background `bg-background` with soft amber glow `bg-secondary/40 blur-3xl`.
- **Frosted Input Cards:** Input fields feature frosted glass backing `bg-surface/65 border-input` with clear gray hint captions.
- **MAX Messenger Integration:** Messenger selector features a green badge confirming direct quote sharing capability.

---

## 2. Component Anatomy & Layout Hierarchy

```
Client Edit View (space-y-4 px-5 pb-8)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   └── TitleGroup: Eyebrow ("Contact") + Title ("New Client")
├── Form Container (Glass p-5 space-y-4)
│   ├── Field: Customer Full Name ("Elena Smirnova")
│   ├── Field: Phone Number ("+7 913 000-00-00")
│   ├── Messenger Selector (Field: Messenger for Quotes, value: "MAX Messenger")
│   ├── Field: Important Date ("Son's Birthday · September 28")
│   └── Field: Preferences & Allergies ("Strictly peanut-free, loves passionfruit")
└── Action Footer
    └── PrimaryCTAButton ("Save Client Record" h-13 bg-primary text-white)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Form Glass Container:** `rounded-lg border border-border bg-surface/75 p-5 shadow-soft backdrop-blur-xl space-y-4`
- **Field Component:**  
  `label: block`  
  `caption: text-xs font-medium text-muted-foreground mb-1.5`  
  `input-box: flex h-11 items-center rounded-md border border-input bg-surface/65 px-3 text-sm font-semibold text-foreground`
- **Save Button:** `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2 mt-4`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Auto-formatted Mask:** Prevents typographical errors when entering customer digits.
2. **Contact Book Import:** Icon inside the name field allows importing details from the device's native address book.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  Contact                                   │
│        New Client                                │
│ ┌──────────────────────────────────────────────┐ │
│ │ Customer Full Name                           │ │
│ │ [ Elena Smirnova                         📇 ] │ │
│ │                                              │ │
│ │ Phone Number (for calls & payments)          │ │
│ │ [ +7 913 000-00-00                         ] │ │
│ │                                              │ │
│ │ Preferred Messenger for Quotes               │ │
│ │ [ MAX Messenger                           ▾ ] │ │
│ │                                              │ │
│ │ Important Date (Birthday, Anniversary)       │ │
│ │ [ 🎂 September 28 · Son's Birthday         ] │ │
│ │                                              │ │
│ │ Preferences & Allergies                      │ │
│ │ [ Strictly peanut-free. Loves vanilla      ] │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ ✓ Save Client Record                        ]  │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Input Focus:** Caramel focus ring `border-primary ring-2 ring-primary/20`.
- **Save Confirmation:** Success vibration returns view to client profile automatically.
