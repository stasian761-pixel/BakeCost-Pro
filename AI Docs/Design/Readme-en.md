# "Frosted Kitchen Ledger" Design System (Serene UI) — BakeCost Pro

> **Status:** Approved (Master Design Standard)  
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

The system is built on the **OKLCH** color space, guaranteeing uniform perceptual lightness and optimal contrast on all displays.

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

### 2.2. Ambient Lighting Emitters
- Orb 1 (Top Left): `size-72 rounded-full bg-secondary/55 blur-3xl -top-24 -left-24`
- Orb 2 (Right Center): `size-80 rounded-full bg-accent/60 blur-3xl top-52 -right-28`
- Orb 3 (Bottom Left): `size-64 rounded-full bg-primary/10 blur-3xl bottom-20 left-20`

### 2.3. High-Contrast Dark Theme (Hands-Free Kitchen Mode)
- Screen background: `--foreground` (`oklch(0.29 0.025 55)` / deep espresso `#24201D`).
- Cards: `bg-white/10 border-white/15 backdrop-blur-xl`.
- Text: `text-white` and `text-white/70`.
- Pulsing mic: `bg-success` (Sage Green) with outer pulse `bg-success/60`.

---

## 3. Typography System

The design system pairs **Sora** for expressive numbers and headers with **Manrope** for legible interface copy.

| Role | Font | Size / Leading | Weight | Tailwind / NativeWind Class | Usage Example |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Metric** | Sora | 38px / 1.0 | 600 SemiBold | `font-display text-[38px] font-semibold leading-none` | «84 300 ₽» on dashboard |
| **Display 1** | Sora | 26–28px / 1.15 | 600 SemiBold | `font-display text-[26px] font-semibold leading-tight` | «Good morning, Anna» |
| **Display 2** | Sora | 22–24px / 1.2 | 600 SemiBold | `font-display text-2xl font-semibold` | Screen & modal titles |
| **Display 3** | Sora | 18–20px / 1.25 | 600 SemiBold | `font-display text-xl font-semibold` | Order timers, summary totals |
| **Card Heading**| Sora | 15–16px / 1.3 | 600 SemiBold | `font-display text-base font-semibold` | Recipe names in cards |
| **Section Title**| Sora | 14px / 1.3 | 600 SemiBold | `font-display text-sm font-semibold` | "Quick Actions", "Orders" |
| **Body Bold** | Manrope | 14px / 1.4 | 700 Bold | `font-sans text-sm font-bold` | Prices, table figures |
| **Body Regular**| Manrope | 14px / 1.4 | 500 Medium | `font-sans text-sm font-medium` | Field text, descriptions |
| **UI Caption** | Manrope | 12px / 1.3 | 500 Medium | `font-sans text-xs text-muted-foreground` | Brand info, order dates |
| **Eyebrow / Tag**| Manrope | 11–12px / 1.0 | 700 Bold | `font-sans text-xs font-semibold text-success` | Date headers, screen eyebrows |
| **Micro Badge** | Manrope | 10–11px / 1.0 | 700 Bold | `font-sans text-[10px] font-bold tracking-wide` | Status chips: "In Progress" |

---

## 4. Kitchen UI Ergonomics & Standards

1. **Touch Targets $\ge 48$ dp:**
   - Standard button height: `h-11` (44px) + padding = effective target $\ge 48$ dp.
   - Primary CTA height: `h-13` (52px).
   - Quick action tiles: `h-[76px]`.
   - Voice assistant mic button: `size-12` (48px) in header, `size-40` (160px) in full-screen kitchen mode.
2. **Tolerant to Sticky Hands & Flour:**
   - Generous spacing (gap $\ge 8$–12px) preventing accidental mis-taps.
   - Large dual-steppers ($\pm 25$ g / $\pm 0.5$ h) with $\ge 48$ dp hitboxes.
3. **Haptic Feedback (Expo Haptics):**
   - Light tap (`Haptics.impactAsync(Light)`) on tab and segment switching.
   - Medium tap (`Haptics.impactAsync(Medium)`) on steppers and margin sliders.
   - Success pattern (`Haptics.notificationAsync(Success)`) upon saving calculations or completing orders.
4. **Keep-Awake Integration:**
   - Screen stays awake automatically in calculation cores, recipe cards, and Hands-Free mode.

---

## 5. Reusable Component Registry

- **`Glass`:** `rounded-lg border border-border bg-surface/75 shadow-soft backdrop-blur-xl`
- **`AppHeader`:** Responsive header with eyebrow, Sora title, back button, and optional right action.
- **`Field`:** Form label with white frosted input container and unit suffix (`₽`, `g`, `cm`, `kg`).
- **`MiniMetric`:** 2 or 3-column compact summary metric box.
- **`Quick`:** Vertical action tile with Terracotta Lucide icon.
- **`Segment`:** Pill segmented switch with oatmilk track and elevated glass thumb.
- **`BottomNav`:** 5-tab fixed frosted bar with backdrop blur and safe area insets.

---

## 6. Master Registry of All 21 Screen Design Specifications

| # | Section | Screen Name | Expo Router Route | Design Specification File |
| :---: | :--- | :--- | :--- | :--- |
| **0.1** | Onboarding | Wizard & Initial Setup | `app/(onboarding)/index.tsx` | [onboarding-auth-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/onboarding-auth-design.md) |
| **1.1** | Dashboard | Daily Operations Dashboard | `app/(tabs)/index.tsx` | [daily-operations-dashboard-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/daily-operations-dashboard-design.md) |
| **2.1** | Desserts | Finished Desserts Catalog | `app/(tabs)/desserts.tsx` | [desserts-catalog-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/desserts-catalog-design.md) |
| **2.2** | Desserts | Recipe Costing Calculator | `app/(modals)/dessert-calculator.tsx` | [dessert-calculator-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/dessert-calculator-design.md) |
| **2.3** | Desserts | Create / Edit Dessert | `app/(modals)/dessert-edit.tsx` | [dessert-edit-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/dessert-edit-design.md) |
| **2.4** | Desserts | Sub-recipes Catalog | `app/(tabs)/desserts.tsx?tab=sub` | [sub-recipes-catalog-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/sub-recipes-catalog-design.md) |
| **2.5** | Desserts | Sub-recipe Tech Card (Yield & Loss) | `app/(modals)/sub-recipe-edit.tsx` | [sub-recipe-tech-card-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/sub-recipe-tech-card-design.md) |
| **3.1** | Pantry | Pantry & Price Tracker | `app/(tabs)/pantry.tsx` | [pantry-catalog-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/pantry-catalog-design.md) |
| **3.2** | Pantry | Ingredient Card & Price History | `app/(modals)/ingredient-edit.tsx` | [ingredient-card-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/ingredient-card-design.md) |
| **3.3** | Pantry | Store Receipt OCR / Quick Update | `app/(modals)/quick-price-update.tsx` | [quick-price-update-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/quick-price-update-design.md) |
| **4.1** | Orders | Orders Ledger & Calendar | `app/(tabs)/orders.tsx` | [orders-calendar-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/orders-calendar-design.md) |
| **4.2** | Orders | Create / Edit Order | `app/(modals)/order-edit.tsx` | [order-edit-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/order-edit-design.md) |
| **5.1** | Tools | Hands-Free Kitchen Mode | `app/kitchen-mode/index.tsx` | [hands-free-kitchen-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/hands-free-kitchen-design.md) |
| **5.2** | Tools | MAX Messenger Quote Generator | `app/(modals)/quote-preview.tsx` | [quote-preview-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/quote-preview-design.md) |
| **5.3** | Tools | Pan Scaler (Mold Resizer) | `app/tools/pan-scaler.tsx` | [pan-scaler-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/pan-scaler-design.md) |
| **6.1** | CRM | Clients CRM Registry | `app/clients/index.tsx` | [clients-registry-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/clients-registry-design.md) |
| **6.2** | CRM | Client Profile & History | `app/clients/[id].tsx` | [client-profile-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/client-profile-design.md) |
| **6.3** | CRM | Create / Edit Client | `app/clients/edit.tsx` | [client-edit-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/client-edit-design.md) |
| **7.1** | Settings | Pastry Chef Profile & Settings | `app/(tabs)/settings.tsx` | [bakery-settings-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/bakery-settings-design.md) |
| **7.2** | Settings | Cloud Backup & Storage | `app/backup/index.tsx` | [cloud-backup-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/cloud-backup-design.md) |
| **7.3** | Settings | BakeCost PRO Paywall & Tiers | `app/(modals)/paywall.tsx` | [paywall-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/paywall-design.md) |

---

### External Web Acquisition Surface (Web Adaptation)

> [!NOTE]
> The external `bakecost.ru` landing page is **not** part of the 21 mobile app screens and applies a Serene UI Web Adaptation: `1.25rem–1.75rem` radii, CSS Grid, radial ambient spheres (`.ambient-one/two/three`), and desktop `:hover` lift while preserving OKLCH tokens, `Sora` + `Manrope` typography, zero `#000000`, and `60px` CTAs ($\ge 56\text{ dp}$).

| Surface | Scope | Description | Source Mockup | Detailed Spec |
|---|---|---|---|---|
| **W.1** | Web Acquisition (`bakecost.ru`) | Closed Alpha Landing "Alpha Club 15" (Zero-PII, 152-FZ sterile, live slots counter) | [pixel-perfect-screenshot-main](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/routes/index.tsx) | [alpha-landing-design-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/alpha-landing-design-en.md) |
