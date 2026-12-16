# "Frosted Kitchen Ledger" Design System (Serene UI) — BakeCost Pro V1 MVP

> **Status:** ✅ Approved Master Design System Specification (V1 MVP)  
> **Date:** October 2026  
> **Section:** Design (V1 MVP)  
> **Target Platforms:** iOS (App Store), Android (RuStore / Google Play)  
> **Tech Stack:** React Native (Expo SDK 52+, New Architecture), NativeWind v4 (Tailwind CSS), Lucide Icons, Expo Haptics, Expo Keep-Awake, react-native-qrcode-svg, react-native-view-shot  
> **Purpose:** Comprehensive specification of the visual identity, OKLCH design tokens, Kitchen First ergonomics (touch targets $\ge 48–56$ dp), reusable UI component library, and registry of all core V1 MVP screen design specifications (5 bottom tabs Serene UI + calculation, quote, and settings modals).

---

## 1. Philosophy and Visual Concept: "Frosted Kitchen Ledger"

The **BakeCost Pro (V1 MVP)** interface is built specifically for real kitchen environments: pastry chefs operating with wet or flour-dusted hands, gloves, changing bakery lighting, and flour-dusted kitchen counters.

The **"Frosted Kitchen Ledger" (Serene UI)** concept unites:
1. **Artisan Ledger Aesthetics:** Warm, natural tones reminiscent of baking parchment, fresh sponge cake, caramel, and sage. Rejection of harsh pure black `#000000` and sterile corporate high-tech in favor of a tactile craft workshop.
2. **Frosted Glassmorphism:** Translucent matte cards (`bg-surface/75` with `backdrop-blur-xl`) floating above soft ambient light emitters (Ambient Orbs), creating physical visual depth without clutter.
3. **Strict Functionality without Noise:** Color is strictly semantic:
   - **Warm Terracotta / Caramel (`--primary`):** Main focus of attention, primary CTA buttons ($\ge 56$ dp), ingredient inflation alerts, urgent "Today" order deadlines.
   - **Sage Green (`--success`):** Net take-home profit, margin percentage, deposit confirmed / order ready status.
   - **Warm Sand / Apricot (`--secondary`):** Muted accent badges and inflation notification cards.
   - **Espresso Slate (`--foreground`):** High-contrast, eye-friendly dark tone replacing harsh black.
4. **Disciplined Geometry:** Outer cards feature a strict **8 px** corner radius (`rounded-lg`), while inner controls and inputs use **6 px** (`rounded-md`).
5. **V1 MVP Scope:** Zero-Auth, zero multi-level menus, 100% Offline-First. The interface is laser-focused on **5 bottom tabs** («Home», «Desserts», «Pantry», «Orders», «Settings») and core utility modals (calculator, pan scaler, quote generator, paywall).

---

## 2. Design Token Palette (Color Tokens)

Built on the **OKLCH** color model for uniform perceptual lightness across mobile screens:

| Token | OKLCH Value | HEX Approx | Name / Role in Interface |
| :--- | :--- | :--- | :--- |
| `--background` | `oklch(0.976 0.012 72)` | `#FAF7F2` | **Warm Cream / Light Dough** — main application background |
| `--foreground` | `oklch(0.29 0.025 55)` | `#34302B` | **Dark Cocoa / Espresso** — primary text, headings, numbers |
| `--surface` | `oklch(1 0 0 / 72%)` | `rgba(255,255,255,0.72)` | **Frosted Glass** — semi-transparent card surface with blur |
| `--primary` | `oklch(0.59 0.14 35)` | `#C4552D` | **Warm Terracotta / Caramel** — primary CTA, price alert, timers |
| `--primary-foreground` | `oklch(0.99 0.006 72)` | `#FCFBF9` | **Soft White** — text on primary action buttons |
| `--secondary` | `oklch(0.82 0.075 50 / 55%)`| `#E8CBB5` | **Warm Sand / Apricot Glass** — subtle badges, warnings |
| `--secondary-foreground`| `oklch(0.40 0.08 35)` | `#6E331A` | **Deep Terracotta** — contrasting text on sand badges |
| `--success` | `oklch(0.54 0.10 135)` | `#4E8657` | **Sage Green** — margins, net profit, "Ready" status |
| `--success-foreground` | `oklch(0.99 0.006 72)` | `#FCFBF9` | **Soft White** — text on sage green surfaces |
| `--accent` | `oklch(0.85 0.07 135 / 34%)`| `rgba(202,230,207,0.34)` | **Mint Sage Tint** — subtle ambient lighting, chips |
| `--accent-foreground` | `oklch(0.42 0.08 135)` | `#2E5E37` | **Deep Sage** — text on mint-tinted elements |
| `--destructive` | `oklch(0.59 0.17 27)` | `#CF382B` | **Berry Red / Carmine** — deletion, critical price spikes |
| `--muted` | `oklch(0.94 0.018 75)` | `#EEEAE3` | **Oatmilk** — segment tracks, neutral backgrounds |
| `--muted-foreground` | `oklch(0.53 0.025 60)` | `#7F776E` | **Warm Slate** — field captions, secondary metadata (`g`, `₽`) |
| `--border` | `oklch(0.40 0.02 55 / 12%)` | `rgba(88,80,72,0.12)` | **Subtle Border** — delicate glass borders and dividers |
| `--input` | `oklch(0.40 0.02 55 / 14%)` | `rgba(88,80,72,0.14)` | **Input Outline** — input field focus borders |

---

## 3. Typography Hierarchy

Pairing **Sora** for expressive numbers and headers with **Manrope** for legible interface copy.

- **Hero Metric:** Sora 36–38px / 600 (`font-display text-[36px] font-semibold leading-none`)
- **Display 1:** Sora 26–28px / 600 (`font-display text-[26px] font-semibold leading-tight`)
- **Display 2:** Sora 22–24px / 600 (`font-display text-2xl font-semibold`)
- **Display 3:** Sora 18–20px / 600 (`font-display text-xl font-semibold`)
- **Card Heading:** Sora 15–16px / 600 (`font-display text-base font-semibold`)
- **Section Title:** Sora 13–14px / 600 (`font-display text-sm font-semibold`)
- **Body Bold:** Manrope 14px / 700 (`font-sans text-sm font-bold`)
- **Body Regular:** Manrope 14px / 500 (`font-sans text-sm font-medium`)
- **UI Caption:** Manrope 12px / 500 (`font-sans text-xs text-muted-foreground`)
- **Eyebrow / Tag:** Manrope 11–12px / 700 (`font-sans text-xs font-semibold text-primary`)
- **Micro Badge:** Manrope 10–11px / 700 (`font-sans text-[10px] font-bold tracking-wide`)

---

## 4. Master Registry of All V1 MVP Screen Design Specifications

| № | Screen / Module | Expo Router Route | Brief Purpose | Design Specification File |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Daily Operations Dashboard** | `app/(tabs)/index.tsx` | Period-switchable net profit (`Revenue - Cost - Tax`), objective period dynamics, monthly profit card, real SQLite urgent orders (tap to edit), 3 quick actions (`Заказ`, `+ Десерт`, `Форма`), inflation alert | [daily-operations-dashboard-design-en.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/daily-operations-dashboard-design-en.md) |
| **2** | **Desserts & Sub-Recipes Catalog** | `app/(tabs)/desserts.tsx` | `[Desserts \| Sub-recipes]` segment, margin %, search, filter chips, batch cost vs retail price | [desserts-catalog-design-en.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/desserts-catalog-design-en.md) |
| **3** | **Raw Material Pantry** | `app/(tabs)/pantry.tsx` | Seeded autumn ingredients, brand subtitle, price deltas (+8%, -3%), quick receipt update, cascading repricing | [pantry-catalog-design-en.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/pantry-catalog-design-en.md) |
| **4** | **Orders Journal & Calendar** | `app/(tabs)/orders.tsx` | Chronological orders, `[List \| Calendar]` segment, deposit tracking, balance due, phone call and Max estimate trigger | [orders-calendar-design-en.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/orders-calendar-design-en.md) |
| **5** | **Bakery Settings** | `app/(tabs)/settings.tsx` | Pastry chef profile (Anna Vorontsova), PRO badge, Finance (Hourly rate 400 ₽, Self-employed tax 4%), Production, Data | [bakery-settings-design-en.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/bakery-settings-design-en.md) |
| **6** | **Dessert Calculator** | `app/(tabs)/calculator.tsx` | Single kitchen check, empty New Dessert flow (`?mode=new`), shrinkage (+10%), dome trim (+12%), packaging preset (280 ₽), margin 52% | [dessert-calculator-design-en.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/dessert-calculator-design-en.md) |
| **7** | **Pan Scaler** | `app/pan-scaler.tsx` | Express mold resizing ($K=D_2^2/D_1^2$) bound to SQLite catalog desserts (`getDessertScalingBundle`), scaled price/delta preview, whole-egg advice | [pan-scaler-design-en.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/pan-scaler-design-en.md) |
| **8** | **Max Quote Generator** | `app/(modals)/quote-preview.tsx` | Client quote card for messenger apps, themes (Minimalism, Powder, Craft), weight buffer $\pm 150$ g | [quote-preview-design-en.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/quote-preview-design-en.md) |
| **9** | **PRO Paywall** | `app/(modals)/paywall.tsx` | 7-day trial, Light PRO (290 ₽/mo) and Max PRO (490 ₽/mo), unlimited recipes and OCR receipts | [paywall-design-en.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/paywall-design-en.md) |

### External Web Acquisition Surface (Outside the 7 Core Mobile Screens)

| Surface | Route / Source | Key UX Elements | Detailed Spec |
|---|---|---|---|
| **W.1** **Alpha Club 15 Landing** | `bakecost.ru` / [pixel-perfect-screenshot-main](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/routes/index.tsx) (fallback: [landing/index.html](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/landing/index.html)) | Serene UI OKLCH, live slot badge (`GET /api/alpha/slots`), `PhoneDemo` (`+2 140 ₽`), anti-parasitism filter, zero web forms | [alpha-landing-design-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Design/alpha-landing-design-en.md) |
