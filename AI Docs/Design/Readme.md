# "Frosted Kitchen Ledger" Design System (Serene UI) — BakeCost Pro

> **Status:** Approved (Master Design System Specification)  
> **Updated:** September 2026  
> **Section:** Design  
> **Target Platforms:** iOS (App Store), Android (RuStore / Google Play)  
> **Tech Stack:** React Native (Expo SDK 52+), NativeWind v4 (Tailwind CSS), Lucide Icons, Expo Haptics, Expo Keep-Awake  
> **Purpose:** Comprehensive specification of the design system, visual elements, design tokens, Kitchen UI ergonomics, and registry of design specifications for all 21 screens of the app.

---

## 1. Philosophy and Visual Concept: "Frosted Kitchen Ledger"

The **BakeCost Pro** interface is engineered specifically for real-world kitchen environments: surrounded by flour, powdered sugar, active baking ovens, wet hands, and varying kitchen lighting.

The **"Frosted Kitchen Ledger" (Serene UI)** concept unites:
1. **Artisan Ledger Aesthetics:** Warm, natural tones reminiscent of baking parchment, fresh sponge cake, caramel, and sage. Rejection of cold, sterile office high-tech in favor of an inviting, cozy yet rigorous craft workshop.
2. **Frosted Glassmorphism:** Lightweight translucent cards (`bg-surface/75` with `backdrop-blur-xl`) floating over subtle ambient glow spheres (Ambient Orbs). This creates physical depth and weightlessness without decorative visual clutter.
3. **Strict Functionality without Noise:** Decorative embellishments are minimized. Color is strictly semantic:
   - **Warm Terracotta / Caramel:** focus of attention, primary CTA, urgent deadlines, rising ingredient costs.
   - **Sage Green:** completion, net profit, healthy margins, active Hands-Free mode.
   - **Warm Sand / Apricot:** accent chips, secondary badges, gentle notices.
   - **Espresso Slate:** high-contrast, eye-friendly text replacing aggressive harsh pure black.
4. **Disciplined Geometry:** Cards feature a strict **8 px** corner radius (`rounded-lg`), while internal elements use **6 px** (`rounded-md`). Rejecting overly bubbled shapes preserves data density, clean structure, and professional utility.

---

## 2. Design Token Palette (Color Tokens)

The system is built on the **OKLCH** color space, guaranteeing uniform perceptual lightness and optimal contrast on all displays (from OLED smartphones to budget workshop tablets).

### 2.1. Light Theme (Day Kitchen Mode)

| Token | OKLCH Value | HEX Approx | Name / Role in Interface |
| :--- | :--- | :--- | :--- |
| `--background` | `oklch(0.976 0.012 72)` | `#FAF7F2` | **Warm Cream / Light Dough** — main application background |
| `--foreground` | `oklch(0.29 0.025 55)` | `#34302B` | **Dark Cocoa / Espresso** — primary text, headings, numbers |
| `--surface` | `oklch(1 0 0 / 66%..75%)` | `rgba(255,255,255,0.72)` | **Frosted Glass** — semi-transparent card surface with blur |
| `--primary` | `oklch(0.59 0.14 35)` | `#C4552D` | **Warm Terracotta / Caramel** — primary accent, CTA, timers |
| `--primary-foreground` | `oklch(0.99 0.006 72)` | `#FCFBF9` | **Soft White** — text on primary action buttons |
| `--secondary` | `oklch(0.82 0.075 50 / 55%)`| `#E8CBB5` | **Warm Sand / Apricot Glass** — subtle badges, warnings |
| `--secondary-foreground`| `oklch(0.40 0.08 35)` | `#6E331A` | **Deep Terracotta** — contrasting text on sand badges |
| `--success` | `oklch(0.54 0.10 135)` | `#4E8657` | **Sage Green** — margins, profit, "Ready" status, mic button |
| `--success-foreground` | `oklch(0.99 0.006 72)` | `#FCFBF9` | **Soft White** — text on sage green surfaces |
| `--accent` | `oklch(0.85 0.07 135 / 34%)`| `rgba(202,230,207,0.34)` | **Mint Sage Tint** — subtle ambient lighting, chips |
| `--accent-foreground` | `oklch(0.42 0.08 135)` | `#2E5E37` | **Deep Sage** — text on mint-tinted elements |
| `--destructive` | `oklch(0.59 0.17 27)` | `#CF382B` | **Berry Red / Carmine** — deletion, critical warnings, deficits |
| `--muted` | `oklch(0.94 0.018 75)` | `#EEEAE3` | **Oatmilk** — segment tracks, neutral backgrounds |
| `--muted-foreground` | `oklch(0.53 0.025 60)` | `#7F776E` | **Warm Slate** — field captions, secondary metadata |
| `--border` | `oklch(0.40 0.02 55 / 12%)` | `rgba(88,80,72,0.12)` | **Subtle Border** — delicate glass borders and dividers |
| `--input` | `oklch(0.40 0.02 55 / 14%)` | `rgba(88,80,72,0.14)` | **Input Outline** — input field focus borders |

### 2.2. Ambient Lighting Emitters (Ambient Glow)
To provide depth under frosted cards, blurred light emitters are placed on the background:
- Orb 1 (Top Left): `size-72 rounded-full bg-secondary/55 blur-3xl -top-24 -left-24`
- Orb 2 (Right Center): `size-80 rounded-full bg-accent/60 blur-3xl top-52 -right-28`
- Orb 3 (Bottom Left): `size-64 rounded-full bg-primary/10 blur-3xl bottom-20 left-20`

### 2.3. High-Contrast Dark Theme (Night Shift / Hands-Free Mode)
For late-night bakery shifts and the specialized «Hands-Free Кухня» mode, an inverted palette is used:
- Screen background: `--foreground` (`oklch(0.29 0.025 55)` / dark espresso `#24201D`).
- Cards: `bg-white/10 border-white/15 backdrop-blur-xl`.
- Text: `text-white` and `text-white/70`.
- Pulsing mic: `bg-success` (vibrant sage green) with outer pulse glow `bg-success/60`.

---

## 3. Typography System

The design system pairs **Sora** for expressive numbers and headers with **Manrope** for legible interface copy.

```
                  ┌──────────────────────────────────────────────┐
                  │          Sora (Display / Numbers)            │
                  │   Large metrics, cost figures, timers        │
                  └──────────────────────┬───────────────────────┘
                                         │
                  ┌──────────────────────┴───────────────────────┐
                  │           Manrope (Sans / Body)              │
                  │   Input fields, labels, ingredient lists     │
                  └──────────────────────────────────────────────┘
```

### 3.1. Style Hierarchy

| Role | Font | Size / Leading | Weight | Tailwind / NativeWind Class | Usage Example |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Metric** | Sora | 38px / 1.0 | 600 SemiBold | `font-display text-[38px] font-semibold leading-none` | «84 300 ₽» on dashboard |
| **Display 1** | Sora | 26–28px / 1.15 | 600 SemiBold | `font-display text-[26px] font-semibold leading-tight` | «Добрый день, Анна» |
| **Display 2** | Sora | 22–24px / 1.2 | 600 SemiBold | `font-display text-2xl font-semibold` | Screen & modal titles |
| **Display 3** | Sora | 18–20px / 1.25 | 600 SemiBold | `font-display text-xl font-semibold` | Order timers, summary totals |
| **Card Heading**| Sora | 15–16px / 1.3 | 600 SemiBold | `font-display text-base font-semibold` | Recipe names in cards |
| **Section Title**| Sora | 14px / 1.3 | 600 SemiBold | `font-display text-sm font-semibold` | «Быстрые действия», «Заказы» |
| **Body Bold** | Manrope | 14px / 1.4 | 700 Bold | `font-sans text-sm font-bold` | Prices, table figures |
| **Body Regular**| Manrope | 14px / 1.4 | 500 Medium | `font-sans text-sm font-medium` | Field text, descriptions |
| **UI Caption** | Manrope | 12px / 1.3 | 500 Medium | `font-sans text-xs text-muted-foreground` | Brand info, order dates |
| **Eyebrow / Tag**| Manrope | 11–12px / 1.0 | 700 Bold | `font-sans text-xs font-semibold text-success` | «Среда, 23 сентября», overlines |
| **Micro Badge** | Manrope | 10–11px / 1.0 | 700 Bold | `font-sans text-[10px] font-bold tracking-wide` | Status chips: «В работе», «Оплачен» |

---

## 4. Geometry, Corner Radii & Shadows

- **Corner Radii:**
  - Base radius `--radius: 0.5rem` (8 px).
  - Cards `Glass`: `rounded-lg` (8 px) — creates a clean, structured ledger block.
  - Form fields, buttons, cells: `rounded-md` (6 px).
  - Micro-badges, mini-counters: `rounded-sm` (4 px).
  - Chips, filters, avatars, mic FAB button: `rounded-full` (pills and perfect circles).
- **Shadow Tokens:**
  - `shadow-soft`: `0 12px 40px color-mix(in oklab, var(--foreground) 8%, transparent)` — deep, weightless ambient diffuse shadow preventing "muddy" shadows.
  - Internal elements use zero shadow with emphasis on subtle translucent border `border border-border`.

---

## 5. Kitchen UI Ergonomics & Standards

1. **Touch Targets $\ge 48$ dp:**
   - Standard button height: `h-11` (44 px) + padding = effective target $\ge 48$ dp.
   - Primary CTA height: `h-13` (52 px).
   - Quick action tiles: `h-[76px]`.
   - Hands-Free mic button: `size-12` (48 px) in header, `size-40` (160 px) in full-screen kitchen mode.
2. **Tolerance to Sticky Hands & Flour:**
   - Generous spacing (gap $\ge 8$–12 px) preventing accidental mis-taps.
   - Large numeric steppers ($\pm 25$ g / $\pm 0.5$ h) with $\ge 48$ dp hitboxes.
3. **Tactile Haptic Feedback (Expo Haptics):**
   - Light tap (`Haptics.impactAsync(Light)`) on tab, filter, and segment switching.
   - Medium tap (`Haptics.impactAsync(Medium)`) on steppers and margin sliders.
   - Success pattern (`Haptics.notificationAsync(Success)`) upon saving calculations, receipt deductions, and order completions.
4. **Keep-Awake Integration:**
   - Automatic sleep prevention while inside dessert calculators, tech cards, and Hands-Free mode.

---

## 6. Reusable Component Library

### 6.1. `Glass` (Frosted Glass Container)
Base layout building block providing backdrop blur and contrast:
```tsx
function Glass({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-lg border border-border bg-surface/75 shadow-soft backdrop-blur-xl ${className}`}>
      {children}
    </div>
  );
}
```

### 6.2. `AppHeader` (Unified Screen Header)
Contains eyebrow, Sora title, back button, or contextual action:
```tsx
function AppHeader({ eyebrow, title, action, back }: HeaderProps) {
  return (
    <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 pb-4 pt-7">
      {back ? <Button variant="ghost" size="icon" onClick={back}><ArrowLeft className="size-5" /></Button> : <span />}
      <div className="min-w-0">
        {eyebrow && <p className="text-xs font-semibold text-success">{eyebrow}</p>}
        <h1 className="truncate font-display text-2xl font-semibold text-foreground">{title}</h1>
      </div>
      <div>{action}</div>
    </header>
  );
}
```

### 6.3. `Field` (Form Field with Unit Suffix)
Clean structure: muted label over field, white frosted input container, and fixed unit suffix (`₽`, `г`, `см`, `кг`):
```tsx
function Field({ label, value, suffix }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      <span className="flex h-11 items-center rounded-md border border-input bg-surface/65 px-3 text-sm font-semibold text-foreground">
        {value}
        {suffix && <span className="ml-auto text-muted-foreground">{suffix}</span>}
      </span>
    </label>
  );
}
```

### 6.4. `MiniMetric` (Summary Metric Tile)
Compact analytical metric container for 2 or 3-column grids:
```tsx
function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-surface/50 p-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}
```

### 6.5. `Quick` (Quick Action Square Tile)
Vertical tile with Terracotta Lucide icon and two-line caption:
```tsx
function Quick({ icon, label, onClick }: QuickProps) {
  return (
    <Button variant="outline" className="h-[76px] min-w-0 flex-col gap-2 px-1 rounded-md" onClick={onClick}>
      <span className="text-primary [&>svg]:size-5">{icon}</span>
      <span className="text-[10px] font-semibold text-foreground">{label}</span>
    </Button>
  );
}
```

### 6.6. `Segment` (Segmented Switch)
Pill segmented switch on oatmilk track with elevated white glass thumb:
```tsx
function Segment({ value, setValue, options }: SegmentProps) {
  return (
    <div className="mb-4 grid grid-cols-2 rounded-md bg-muted p-1">
      {options.map(o => (
        <Button
          key={o.v}
          variant={value === o.v ? "outline" : "ghost"}
          size="sm"
          className={value === o.v ? "bg-surface shadow-soft text-foreground font-semibold" : "text-muted-foreground"}
          onClick={() => setValue(o.v)}
        >
          {o.l}
        </Button>
      ))}
    </div>
  );
}
```

### 6.7. `BottomNav` (Bottom 5-Tab Navigation Bar)
Fixed frosted bar at bottom of screen with rounded top corners, Lucide icons, and active terracotta indicator:
```tsx
// Tabs: «Главная» (Home), «Десерты» (CookingPot), «Кладовая» (ShoppingBasket), «Заказы» (CalendarDays), «Настройки» (Settings)
// Container classes: fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-border bg-background/85 px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl
```

---

## 7. Master Registry of All 21 Screen Design Specifications

All app screens are organized across 8 functional modules. Each screen has a dedicated Serene UI design specification in `AI Docs/Design/`:

| № | Section | Screen Name | Expo Router Route | Design Specification File |
| :---: | :--- | :--- | :--- | :--- |
| **0.1** | Onboarding | Wizard & Initial Setup («Первичная настройка и визард») | `app/(onboarding)/index.tsx` | [onboarding-auth-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/onboarding-auth-design.md) |
| **1.1** | Dashboard | Daily Operations Dashboard («Главный оперативный дашборд») | `app/(tabs)/index.tsx` | [daily-operations-dashboard-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/daily-operations-dashboard-design.md) |
| **2.1** | Desserts | Finished Desserts Catalog («Каталог готовых изделий») | `app/(tabs)/desserts.tsx` | [desserts-catalog-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/desserts-catalog-design.md) |
| **2.2** | Desserts | Recipe Costing Calculator («Конструктор себестоимости») | `app/(modals)/dessert-calculator.tsx` | [dessert-calculator-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/dessert-calculator-design.md) |
| **2.3** | Desserts | Create / Edit Dessert («Создание / Редактирование десерта») | `app/(modals)/dessert-edit.tsx` | [dessert-edit-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/dessert-edit-design.md) |
| **2.4** | Desserts | Sub-recipes Catalog («Каталог полуфабрикатов») | `app/(tabs)/desserts.tsx?tab=sub` | [sub-recipes-catalog-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/sub-recipes-catalog-design.md) |
| **2.5** | Desserts | Sub-recipe Tech Card with Shrinkage («Техкарта полуфабриката с упёком») | `app/(modals)/sub-recipe-edit.tsx` | [sub-recipe-tech-card-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/sub-recipe-tech-card-design.md) |
| **3.1** | Pantry | Pantry & Price Tracker («Кладовая сырья и трекер цен») | `app/(tabs)/pantry.tsx` | [pantry-catalog-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/pantry-catalog-design.md) |
| **3.2** | Pantry | Ingredient Card & Price History («Карточка ингредиента и цены») | `app/(modals)/ingredient-edit.tsx` | [ingredient-card-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/ingredient-card-design.md) |
| **3.3** | Pantry | Store Receipt OCR / Quick Update («Чек из магазина») | `app/(modals)/quick-price-update.tsx` | [quick-price-update-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/quick-price-update-design.md) |
| **4.1** | Orders | Orders Ledger & Calendar («Журнал заказов и календарь») | `app/(tabs)/orders.tsx` | [orders-calendar-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/orders-calendar-design.md) |
| **4.2** | Orders | Create / Edit Order («Оформление / Редактирование заказа») | `app/(modals)/order-edit.tsx` | [order-edit-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/order-edit-design.md) |
| **5.1** | Tools | Hands-Free Kitchen Mode («Режим Hands-Free Кухня») | `app/kitchen-mode/index.tsx` | [hands-free-kitchen-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/hands-free-kitchen-design.md) |
| **5.2** | Tools | MAX Messenger Quote Generator («Генератор сметы для MAX») | `app/(modals)/quote-preview.tsx` | [quote-preview-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/quote-preview-design.md) |
| **5.3** | Tools | Pan Scaler («Калькулятор пересчета форм») | `app/tools/pan-scaler.tsx` | [pan-scaler-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/pan-scaler-design.md) |
| **6.1** | CRM | Clients CRM Registry («Реестр постоянных клиентов») | `app/clients/index.tsx` | [clients-registry-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/clients-registry-design.md) |
| **6.2** | CRM | Client Profile & History («Детальный профиль клиента») | `app/clients/[id].tsx` | [client-profile-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/client-profile-design.md) |
| **6.3** | CRM | Create / Edit Client («Создание / Изменение клиента») | `app/clients/edit.tsx` | [client-edit-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/client-edit-design.md) |
| **7.1** | Settings | Pastry Chef Profile & Settings («Профиль кондитера и параметры») | `app/(tabs)/settings.tsx` | [bakery-settings-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/bakery-settings-design.md) |
| **7.2** | Settings | Cloud Backup & Storage («Резервное копирование и бэкап») | `app/backup/index.tsx` | [cloud-backup-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/cloud-backup-design.md) |
| **7.3** | Settings | BakeCost PRO Paywall & Tiers («Пейволл подписки BakeCost PRO») | `app/(modals)/paywall.tsx` | [paywall-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/paywall-design.md) |

---

### 7.2. Внешний Web-контур (Web Acquisition Adaptation)

> [!NOTE]
> Внешний лендинг `bakecost.ru` **не входит** в 21 мобильный экран приложения и использует веб-адаптацию Serene UI: скругления `1.25rem–1.75rem`, CSS Grid, фоновые ambient-сферы (`.ambient-one/two/three`) и `:hover`-лифт для десктопа при сохранении палитры OKLCH, шрифтов `Sora` + `Manrope`, запрета `#000000` и высоты CTA `60px` ($\ge 56\text{ dp}$).

| Surface | Контур | Описание | Исходный макет | Детальная спецификация |
|---|---|---|---|---|
| **W.1** | Web Acquisition (`bakecost.ru`) | Лендинг закрытого альфа-теста «Alpha Club 15» (Zero-PII, 152-ФЗ, живой счетчик слотов) | [pixel-perfect-screenshot-main](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/routes/index.tsx) | [alpha-landing-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/alpha-landing-design.md) |

---

## 8. Animation Rules & Interactive States

- **Tap Active State:** Every interactive component (button, row, card) responds to tap with a gentle spring compression: `active:scale-[0.98] transition-all`.
- **Mic Breathing Animation (`mic-pulse`):**
  ```css
  @keyframes mic-pulse {
    0%, 100% { opacity: .28; transform: scale(1); }
    50% { opacity: .7; transform: scale(1.35); }
  }
  ```
  Applied to the circular mic backing in the header and the center of the kitchen mode terminal.
- **Screen Float-In (`float-in`):**
  ```css
  @keyframes float-in {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }
  ```
- **Accessibility (Reduced Motion):** When reduced motion is enabled in system accessibility settings, all animations are automatically disabled (`animation-duration: 0.01ms !important`).
