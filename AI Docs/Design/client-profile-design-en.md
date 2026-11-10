# Screen Design: Client Profile & History (Screen 6.2)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [client-profile-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen-en.md)  
> **Expo Router Route:** `app/clients/[id].tsx` (Stack Screen)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the customer detail view: phone & MAX messenger with direct dial button, flavor preference notes, family anniversary calendar, and previous cake order history.

---

## 1. Art Direction & Visual Concept

Consolidating relationship history from favorite sponge cake layers to family birthdays. The design maintains a structured, modular card approach.

- **Ambient Lighting:** Cream background `bg-background` with subtle amber warmth `bg-secondary/40 blur-3xl`.
- **Integrated Comms Box:** Phone number and MAX handle framed in a frosted card with an oversized call button `size-11 rounded-md border border-border`.
- **Allergen Alert Emphasis:** Allergy text stands out in bold terracotta `text-primary font-bold`.

---

## 2. Component Anatomy & Layout Hierarchy

```
Client Profile View (space-y-4 px-5 pb-8)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   ├── TitleGroup: Eyebrow ("Loyal Customer") + Title ("Elena Smirnova")
│   └── Action: Button variant="ghost" size="sm" ("Edit")
├── Contact Box (Glass p-4)
│   ├── Caption ("Phone & MAX Messenger" text-xs text-muted-foreground)
│   └── ContactRow (flex justify-between items-center mt-2)
│       ├── PhoneValue ("+7 913 000-00-00" font-bold text-base text-foreground)
│       └── CallButton (size-11 rounded-md border border-border bg-surface grid place-items-center with Phone icon)
├── Preferences Box (Glass p-4 space-y-2)
│   ├── SectionTitle ("Taste Preferences")
│   └── BodyText ("Loves passionfruit and vanilla. Peanut allergy.")
├── Important Dates Box (Glass p-4 space-y-2)
│   ├── SectionTitle ("Important Family Dates")
│   └── DateRow ("🎂 September 28 · Son's Birthday (Mikhail, 7 y/o)")
├── Orders History Section (Glass p-4 space-y-2)
│   ├── SectionTitle ("Order History")
│   ├── HistoryItem ("Pear Medovik · Aug 14" · 4 900 ₽ font-bold)
│   └── HistoryItem ("Raspberry Bento · May 02" · 1 450 ₽ font-bold)
└── Action Footer
    └── PrimaryCTAButton ("Book New Order" h-13 bg-primary text-white with Plus icon)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Section Glass Card:** `rounded-lg border border-border bg-surface/75 p-4 shadow-soft backdrop-blur-xl space-y-2`
- **Section Heading (SectionTitle):** `font-display text-sm font-semibold text-foreground mb-1`
- **Allergy Warning Text:** `text-primary font-bold`
- **Call Button:** `size-11 rounded-md border border-border bg-surface/80 grid place-items-center text-foreground active:bg-secondary/40 shadow-sm`
- **New Order Button:** `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2 mt-4`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **One-Tap Direct Dial:** $44 \times 44$ px target connects to the customer before the courier leaves.
2. **Re-order Action:** "Book New Order" pre-fills the customer's name and contact information into the order modal (Screen 4.2).

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  Loyal Customer                       [Edit]│
│        Elena Smirnova                            │
│ ┌──────────────────────────────────────────────┐ │
│ │ Phone & MAX Messenger                        │ │
│ │ +7 913 000-00-00                ┌──────────┐ │ │
│ │                                 │   [📞]   │ │ │
│ │                                 └──────────┘ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Taste Preferences                            │ │
│ │ Loves passionfruit and vanilla. Dislikes     │ │
│ │ heavy cream. ⚠️ PEANUT ALLERGY.              │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Important Family Dates                       │ │
│ │ 🎂 September 28 · Son's Birthday (Mikhail)   │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Order History                                │ │
│ │ Pear Medovik · Aug 14                4 900 ₽ │ │
│ │ Raspberry Bento · May 02             1 450 ₽ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ ➕ Book New Order                            ] │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Edit Action:** Navigates to edit form (Screen 6.3).
- **History Repeat:** Tapping an order from history prompts to duplicate the recipe into a new order.
