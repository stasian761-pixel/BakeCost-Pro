# Screen Design: «Резервное копирование» (Cloud Backup & Storage (Screen 7.2))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [cloud-backup-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)  
> **Expo Router Route:** `app/backup/index.tsx` (Stack Screen)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for data protection and cloud synchronization: local SQLite database status, one-click S3 snapshot creation, automatic backup toggles, and device migration recovery.

---

## 1. Art Direction & Visual Concept

Protecting proprietary recipes and customer records against device loss or kitchen liquid spills. The design conveys reliability, peace of mind, and technical rigor.

- **Ambient Lighting:** Cream background `bg-background` with fresh sage radiance `bg-accent/45 blur-3xl`.
- **Security Indicator Orb:** Central sage icon card `size-16 rounded-full bg-accent text-success` with a `Cloud` vector icon signifying complete data integrity.
- **Auto-backup Switch:** Soft green slider toggle `bg-success` with a solid white thumb.

---

## 2. Component Anatomy & Layout Hierarchy

```
Cloud Backup View (space-y-4 px-5 pb-8)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   └── TitleGroup: Eyebrow ("Защита данных") + Title ("Резервная копия")
├── Status Container (Glass p-6 text-center space-y-3)
│   ├── StatusIconOrb (size-16 rounded-full bg-accent text-success mx-auto grid place-items-center)
│   ├── StatusTitle ("Данные сохранены" font-display text-lg font-semibold)
│   ├── StatusMeta ("Сегодня, 09:42 · Размер архива: 4,8 МБ" text-xs text-muted)
│   ├── PrimaryBackupCTA ("Скопировать сейчас" h-13 w-full bg-primary text-white with Cloud icon)
│   └── RestoreCTA ("Восстановить данные из копии" Button variant="outline" w-full with RotateCcw)
├── Auto-backup Setting Box (Glass p-4 flex justify-between items-center mt-4)
│   ├── TextColumn: Title ("Автосохранение в облако") + Subtitle ("Каждую неделю · PRO" text-xs text-muted)
│   └── SwitchToggle (h-6 w-11 rounded-full bg-success p-1)
└── Bottom Info Note
    └── NoteText ("100% Offline-First: все данные хранятся на вашем устройстве и шифруются.")
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Status Glass Card:** `rounded-lg border border-border bg-surface/75 p-6 shadow-soft backdrop-blur-xl text-center space-y-3`
- **Cloud Status Orb:** `mx-auto grid size-16 place-items-center rounded-full bg-accent text-success shadow-inner`
- **Manual Backup Button:** `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2 mt-4`
- **Restore Button:** `w-full h-11 rounded-md border border-border bg-surface/70 text-foreground font-semibold text-sm flex items-center justify-center gap-2 mt-2`
- **Toggle Switch:**  
  `h-6 w-11 rounded-full bg-success p-1 transition-colors cursor-pointer flex items-center`  
  Thumb: `size-4 rounded-full bg-background shadow-md ml-auto`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **52 px Primary Backup Button:** High-confidence tap target before wrapping up shifts.
2. **Restore Safeguard:** Tapping "Restore" triggers an explicit confirmation dialog to prevent accidental overwrites.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  Защита данных                             │
│        Резервная копия                           │
│ ┌──────────────────────────────────────────────┐ │
│ │                  ╭──────╮                    │ │
│ │                  │  ☁️  │                    │ │
│ │                  ╰──────╯                    │ │
│ │             Данные сохранены                 │ │
│ │        Сегодня, 09:42 · 4,8 МБ               │ │
│ │                                              │ │
│ │ [ ☁️ Создать копию сейчас                  ] │ │
│ │ [ ↺ Восстановить данные из архива          ] │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Автосохранение в облако S3                   │ │
│ │ Каждую неделю по Wi-Fi · PRO        (  🟢 )  │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ℹ️ Ваши рецепты и база клиентов хранятся         │
│ локально в SQLite и защищены сквозным          │
│ шифрованием при выгрузке в архив.              │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Backup in Progress:** Cloud icon rotates smoothly; button is disabled with text: *"Compressing SQLite database..."*.
- **Success Toast:** *"Snapshot bakecost.db.gz successfully saved to S3"*.
