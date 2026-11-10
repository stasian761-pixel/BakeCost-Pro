# Screen Design: «Bakery Settings & Profile» (Screen 7.1)

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026 / Updated: November 2026  
> **Section:** Design  
> **Associated Screen:** [bakery-settings-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/bakery-settings-screen.md)  
> **Expo Router Route:** `app/(tabs)/settings.tsx` (Tab 5)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component specification of the bakery settings center in 100% alignment with `serene-ui-main`: chef profile card (Anna Vorontsova, monogram avatar AB, PRO status button), grouped frosted sections «Finance», «Production», and «Data» (Cloud backup, Export to Excel, My clients).

---

## 1. Art Direction & Visual Concept

Settings in the **Frosted Kitchen Ledger** paradigm serve as the cockpit for the bakery's financial health. Clean grouped frosted sections replace dull generic settings lists.

- **Ambient Lighting:** Cream background `bg-background` with peach and sage glow `bg-secondary/40 blur-3xl`.
- **Chef Profile Card:** Prominently positioned at the top with an avatar monogram `bg-secondary text-primary font-display`, tier status (Free / PRO), and a sand-amber PRO upgrade button.
- **Section Icon Color Semantics:** Financial icons use warm terracotta `text-primary`, while data and cloud security icons use calming sage green `text-success`.

---

## 2. Component Anatomy & Layout Hierarchy

```
Settings View (px-5 pb-24 space-y-5)
├── AppHeader
│   ├── Eyebrow ("Bakery")
│   └── Title ("Settings")
├── Chef Profile Box (Glass p-4 flex items-center gap-3)
│   ├── MonogramAvatar (size-12 rounded-full bg-secondary text-primary font-display font-semibold)
│   ├── ChefMeta (Name: "Anna Vorontsova" + Subtitle: "Home Bakery · Free")
│   └── UpgradeButton (variant="secondary" size="sm" ml-auto: [PRO] text-primary)
├── Financial Settings Group (SettingsGroup title="Finance")
│   └── Glass (divide-y divide-border)
│       ├── SettingsRow (icon: CircleDollarSign, label: "Hourly Labor Rate", value: "400 ₽")
│       ├── SettingsRow (icon: CreditCard, label: "Self-Employed Tax (NPD)", value: "4%")
│       └── SettingsRow (icon: Calculator, label: "Overheads & Oven Depreciation", value: "8%")
├── Production Settings Group (SettingsGroup title="Production")
│   └── Glass (divide-y divide-border)
│       ├── SettingsRow (icon: Package, label: "Packaging Presets", value: "3 presets")
│       └── SettingsRow (icon: Mic, label: "Kitchen Voice Mode", value: "Voice Alena")
├── Data & CRM Section (SettingsGroup title="Data")
│   └── Glass (divide-y divide-border)
│       ├── ActionRow (icon: Cloud text-success, label: "Cloud Backup", on: OpenBackup)
│       ├── ActionRow (icon: Download text-success, label: "Export to Excel", on: ExportExcel)
│       └── ActionRow (icon: Users text-success, label: "My Clients", on: OpenClients)
└── BottomNav (Tab 5 «Settings» active — text-primary)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Chef Profile Card:** `rounded-lg border border-border bg-surface/75 p-4 shadow-soft backdrop-blur-xl flex items-center gap-3`
- **Monogram Avatar:** `grid size-12 place-items-center rounded-full bg-secondary font-display text-lg font-semibold text-primary shadow-inner`
- **Settings Group:** `mt-5 space-y-2`  
  Title: `font-display text-sm font-semibold text-foreground px-1`
- **Settings Item Row:** `flex w-full items-center gap-3 border-b border-border/60 p-4 text-left last:border-0 active:bg-secondary/20 transition-colors`  
  Icon: `text-primary [&>svg]:size-5 shrink-0`  
  Label: `text-sm font-semibold text-foreground`  
  Value: `ml-auto text-xs font-bold text-muted-foreground`  
  Chevron: `size-4 text-muted-foreground shrink-0`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Item Row Height $\ge 52$ px:** Substantial touch area preventing mis-clicks.
2. **Instant Plan Badge:** Clear visual indicator of active subscription tier.
