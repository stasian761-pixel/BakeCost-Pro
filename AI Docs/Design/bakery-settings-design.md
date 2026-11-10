# Screen Design: «Настройки кондитерской» (Bakery Settings & Profile (Screen 7.1))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> **Expo Router Route:** `app/(tabs)/settings.tsx` (Tab 5)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the bakery control center: chef profile, economic constants (hourly rate, tax, utilities), production defaults, and data export/backup shortcuts.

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
│   ├── Eyebrow ("Кондитерская")
│   └── Title ("Настройки")
├── Chef Profile Box (Glass p-4 flex items-center gap-3)
│   ├── MonogramAvatar (size-12 rounded-full bg-secondary text-primary font-display font-semibold)
│   ├── ChefMeta (Name: "Анна Воронцова" + Subtitle: "Домашняя кондитерская · Free")
│   └── UpgradeButton (variant="secondary" size="sm" ml-auto: [PRO] text-primary)
├── Financial Settings Group (SettingsGroup title="Финансы")
│   └── Glass (divide-y divide-border)
│       ├── SettingsRow (icon: CircleDollarSign, label: "Стоимость часа", value: "400 ₽")
│       ├── SettingsRow (icon: CreditCard, label: "Налог НПД (самозанятый)", value: "4%")
│       └── SettingsRow (icon: Calculator, label: "Накладные расходы и печь", value: "8%")
├── Production Settings Group (SettingsGroup title="Производство")
│   └── Glass (divide-y divide-border)
│       ├── SettingsRow (icon: Package, label: "Пакеты упаковки", value: "3 пресета")
│       └── SettingsRow (icon: Mic, label: "Режим кухни", value: "Голос Алёна")
├── Data & CRM Section (SettingsGroup title="Данные")
│   └── Glass (divide-y divide-border)
│       ├── ActionRow (icon: Cloud text-success, label: "Резервное копирование", on: OpenBackup)
│       ├── ActionRow (icon: Download text-success, label: "Экспорт в Excel", on: ExportExcel)
│       └── ActionRow (icon: Users text-success, label: "Мои клиенты", on: OpenClients)
└── BottomNav (Вкладка 5 «Настройки» активна — text-primary)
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

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ Кондитерская                                     │
│ Настройки                                        │
│ ┌──────────────────────────────────────────────┐ │
│ │ ╭────╮  Анна Воронцова             ┌───────┐ │ │
│ │ │ АВ │  Домашняя кондитерская · Free│ [PRO] │ │ │
│ │ ╰────╯                             └───────┘ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ Финансы                                          │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🪙  Стоимость часа труда             400 ₽ › │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 💳  Налог НПД (самозанятый)             4% › │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🧮  Накладные расходы и печь            8% › │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ Производство                                     │
│ ┌──────────────────────────────────────────────┐ │
│ │ 📦  Шаблоны упаковки              3 набора › │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🎙  Голос ассистента «Кухня»        Алёна  › │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ Данные                                           │
│ ┌──────────────────────────────────────────────┐ │
│ │ ☁️  Резервное копирование (S3)       Авто  › │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 📥  Экспорт расчетов в Excel          XLSX › │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 👥  Мои клиенты (CRM)          12 записей  › │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│   [🏠]       [🎂]       [🧺]       [📅]      [⚙️]  │
│ Главная   Десерты   Кладовая    Заказы    Настройки│
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Tapping "Hourly Labor Rate":** Opens modal with kitchen rate slider ($200 \to 1 500$ ₽/h).
- **Tapping [PRO]:** Navigates smoothly to paywall (Screen 7.3).
