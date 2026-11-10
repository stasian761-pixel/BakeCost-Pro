# Screen Design: «База клиентов» (Clients CRM Registry (Screen 6.1))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [clients-registry-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)  
> **Expo Router Route:** `app/clients/index.tsx` (CRM Stack)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the repeat customer database: fast search by name or phone, monogram avatars, customer lifetime value (LTV) tracking, and flavor preference/allergen memory chips.

---

## 1. Art Direction & Visual Concept

The repeat order engine for the home bakery. The design elevates basic contact storage into a relationship-building craft ledger.

- **Ambient Lighting:** Cream background `bg-background` with soft sage radiance `bg-accent/40 blur-3xl`.
- **Monogram Avatars:** Each customer card features a round avatar with the initial letter in **Sora** against a sage backing `bg-accent text-success`.
- **Preference & Allergy Tags:** Critical customer quirks (e.g., *"Peanut allergy"*, *"Son's birthday in 5 days"*) appear on soft sand pills `bg-secondary/30 text-primary` directly within list previews.

---

## 2. Component Anatomy & Layout Hierarchy

```
Clients Registry View (px-5 pb-8 space-y-4)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   ├── TitleGroup: Eyebrow ("12 контактов") + Title ("Мои клиенты")
│   └── Action: Button size="icon" (Plus)
├── Controls Area
│   └── SearchBar ("Имя или телефон клиента...")
├── Clients List (space-y-2 mt-4)
│   └── ClientCard (Glass p-4 active:scale-[0.98])
│       ├── HeaderRow (flex items-center gap-3)
│       │   ├── MonogramAvatar (size-10 rounded-full bg-accent text-success font-display font-semibold)
│       │   ├── InfoColumn: Name (font-bold text-sm) + LTVMeta ("4 заказа · 18 200 ₽" text-xs text-muted)
│       │   └── ChevronRight (size-4 text-muted-foreground ml-auto)
│       └── PreferenceBadge (rounded-md bg-secondary/30 p-2 text-xs text-primary mt-3)
└── Bottom CTA
    └── AddClientButton (w-full h-11 border border-border bg-surface text-foreground font-semibold)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Client Glass Card:** `rounded-lg border border-border bg-surface/75 shadow-soft backdrop-blur-xl p-4 active:scale-[0.98] transition-all`
- **Monogram Avatar:** `grid size-10 place-items-center rounded-full bg-accent font-display text-base font-semibold text-success shadow-inner`
- **Preference Tag:** `mt-3 rounded-md bg-secondary/30 p-2 text-xs font-medium text-primary flex items-center gap-1.5`
- **Search Bar:** `flex h-11 items-center gap-2 rounded-md border border-input bg-surface/70 px-3 shadow-sm`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Large Contact Hitbox:** Card height $\ge 88$ px prevents mis-taps when busy.
2. **Instant Call Action:** Swiping right reveals a prominent `[ 📞 Call ]` button.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  12 контактов                ┌───────────┐ │
│        Мои клиенты                 │    [➕]    │ │
│                                    └───────────┘ │
│ [ 🔍 Имя или телефон...                          ]│
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ ╭────╮  Елена Смирнова                    ›  │ │
│ │ │ Е  │  4 заказа · 18 200 ₽                  │ │
│ │ ╰────╯                                       │ │
│ │ 📌 День рождения сына через 5 дней (28 сен)  │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ ╭────╮  Марина Волкова                    ›  │ │
│ │ │ М  │  7 заказов · 31 600 ₽                 │ │
│ │ ╰────╯                                       │ │
│ │ 🍓 Любит малину и фисташку. Без белого шок.  │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ ╭────╮  Алина Соколова                    ›  │ │
│ │ │ А  │  2 заказа · 6 900 ₽                   │ │
│ │ ╰────╯                                       │ │
│ │ ⚠️ Строго БЕЗ АРАХИСА (аллергия)             │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ ➕ Добавить нового клиента                  ]  │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Card Tap:** Instant opening of detailed profile (Screen 6.2).
- **Real-Time Search:** Instant client list filtering upon typing characters.
