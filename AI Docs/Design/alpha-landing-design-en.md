# Design Specification: Closed Alpha Landing Page ("Alpha Club 15")

**Status:** Approved (Lovable Design Mockup Implemented)  
**Date:** 2026-12-16  
**Section:** [Design](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/Readme-en.md)  
**Target Platform:** Web (Mobile-First + Desktop), external acquisition site `bakecost.ru`  
**Source Mockup:** [pixel-perfect-screenshot-main](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/routes/index.tsx)  
**Style:** Frosted Kitchen Ledger / Serene UI (Web Acquisition Adaptation)  
**Related Documents:** [Design/Readme-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/Readme-en.md) | [validation-protocol.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Validation/validation-protocol.md)

---

## 1. Purpose and Scope Boundaries

This document defines the UI/UX specification for the external **BakeCost Pro** acquisition website (`bakecost.ru`) used to select 15 participants for the closed alpha club (**"Alpha Club 15"**).

* **Isolation from Mobile Screens:** The web landing page is an **external Web Acquisition Surface** and is **not** part of the 21-screen mobile application registry (and does not expand the 7 Kitchen UI mobile screens in V1 MVP).
* **Conversion Goal:** Qualified hand-off via the single call-to-action link `https://t.me/Bake_inform_bot?start=alpha` into the 4-question qualification funnel inside the Telegram bot.
* **152-FZ Zero-PII Sterility:** The page contains **zero** `<form>` elements, **zero** `<input>` fields, no cookie banners, and no third-party analytics trackers. All candidate qualification takes place inside Telegram. [`lovable-error-reporting.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/lib/lovable-error-reporting.ts) activates only inside the Lovable editor preview (`window.__lovableEvents` / `__lovableReportRuntimeError`) and transmits no user data in production.

---

## 2. Art Direction & Web Adaptation of Serene UI

The landing page brings **Frosted Kitchen Ledger (Serene UI)** aesthetics to desktop and mobile browsers using a dedicated **Web Acquisition Adaptation**:

| Token / Rule | Mobile Ledger (App) | Web Landing (`bakecost.ru`) | Role in Mockup |
|---|---|---|---|
| `--background` | `oklch(0.9771 0.0074 80.72)` | `oklch(0.9771 0.0074 80.72)` | Warm flour/parchment background |
| `--foreground` | `oklch(0.3116 0.0105 73.53)` | `oklch(0.3116 0.0105 73.53)` | Warm graphite text (strictly no `#000000`) |
| `--primary` | `oklch(0.5849 0.1522 39.42)` | `oklch(0.5849 0.1522 39.42)` | Terracotta caramel (primary CTAs) |
| `--sage` | `oklch(0.5683 0.0934 148.08)` | `oklch(0.5683 0.0934 148.08)` | Approval / margin / "Who this is for" card |
| `--carmine` | `oklch(0.5683 0.1899 29.28)` | `oklch(0.5683 0.1899 29.28)` | Non-target filter / cost-leak alerts |
| `--glass` | translucent surface | `oklch(0.9883 0.0029 84.56 / 82%)` | Frosted glass panels over ambient spheres |
| Base radius `--radius` | `8px` | `1.125rem` (`18px`), cards `1.25rem–1.75rem` | Editorial showcase rhythm (`rounded-3xl`) |
| Interaction states | Press `active:scale-[0.98]` | Hover lift `translateY(-5px)` + focus ring | Desktop mouse + keyboard ergonomics |
| CTA height `.cta-button` | `52–56 dp` | `min-height: 3.75rem` (`60px`) | Matches $\ge 56\text{dp}$ kitchen touch target on mobile web |

**Ambient Backdrop Spheres (Web-only):** Three radial glow layers (`.ambient-one`, `.ambient-two`, `.ambient-three`) create depth beneath frosted `.glass-panel` cards without reducing foreground text contrast.

---

## 3. Typography

* **Display & Section Headings:** `Sora` (loaded via Google Fonts in [`__root.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/routes/__root.tsx)), giving bold typographic hierarchy to hero claims and key numbers.
* **Body & UI Copy:** `Manrope` for crisp Cyrillic legibility.
* **Counters & Financial Figures:** `font-variant-numeric: tabular-nums` ensures aligned digits for live slots (`15/15`), market inflation badges, and the `+2 140 ₽` per-cake readout.

---

## 4. Page Anatomy & Wireframe (7 Sections)

```text
+-----------------------------------------------------------------------+
| TOPBAR (sticky glass): [BakeCost Pro · Alpha Club 15] | [● 15/15 left] |
+-----------------------------------------------------------------------+
| 1. HERO (2 columns Desktop / Stack Mobile):                           |
|    [H1: Calculate real cake profit in 30 seconds]                     |
|    [Subheadline: bake-off 10%, trim 12%, save 60+ min/day]            |
|    [Primary CTA: Apply in Telegram ->] (60px, terracotta)             |
|    [Right column: PhoneDemo — 3-step auto showcase / /demo.mp4]       |
+-----------------------------------------------------------------------+
| 2. MARKET 2025-2026 (4 glass cards + QuotePanel):                     |
|    [Butter +35-45%] [Cream +18-25%] [Chocolate +35-70%] [Box +280 ₽]  |
|    [QuotePanel: silent 15,000 - 35,000 RUB/mo profit leak callout]    |
+-----------------------------------------------------------------------+
| 3. BENEFITS (4 bento glass cards — outcome-first copy):               |
|    [Save 60+ min/day] [Inflation shield] [Net profit] [1-tap quote]   |
+-----------------------------------------------------------------------+
| 4. FILTER (2 columns — Anti-Parasitism Positioning):                  |
|    [SAGE: Who joins the club]  |  [CARMINE: Who is NOT a fit]         |
+-----------------------------------------------------------------------+
| 5. CLUB STEPS (3 numbered cards) + 6. FINAL PANEL (.final-panel):     |
|    [01 Bot form] -> [02 Key CHEF-2026] -> [03 3 real orders / 14d]    |
|    [Final CTA: Claim 1 of 15 slots ->]                                |
+-----------------------------------------------------------------------+
| 7. STERILE FOOTER: [Zero-Auth · 100% Offline App · 0% web forms]      |
+-----------------------------------------------------------------------+
```

---

## 5. Key UI Components

### 5.1. `Topbar` & `.live-pill`
* Sticky frosted navigation bar displaying brand identity and remaining slots (`Осталось X из 15 мест`).
* Uses `aria-live="polite"` so screen readers announce slot updates unobtrusively.
* Parses `GET /api/alpha/slots` via [`alpha-slots.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/lib/alpha-slots.ts) (`parseAlphaSlots`) with safe fallback `{ total: 15, remaining: 15, taken: 0 }`.

### 5.2. `PhoneDemo` ([`phone-demo.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/components/bakecost/phone-demo.tsx))
* Phone device frame (`.phone-shell`) anchored in the right Hero column.
* **Dual Rendering Mode:** Automatically fades in looping `/demo.mp4` once `onCanPlay` fires; otherwise renders a 3-step interactive walkthrough (`01/03`..`03/03`, `2800 ms` interval) highlighting `+2 140 ₽` per cake.
* Honors `window.matchMedia("(prefers-reduced-motion: reduce)")` by disabling auto-advance.

### 5.3. `TelegramCta` & `FilterCard`
* `TelegramCta`: `min-height: 3.75rem` (`60px`) button linking to `https://t.me/Bake_inform_bot?start=alpha` with `rel="noopener noreferrer"`.
* `FilterCard`: Contrasting `.filter-card-positive` (`--sage`) and `.filter-card-negative` (`--carmine`) panels that pre-qualify candidates before they enter the Telegram bot.

---

## 6. Accessibility & Build Hygiene Note

* **Reduced Motion:** [`styles.css`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/styles.css) enforces `@media (prefers-reduced-motion: reduce)` across `.reveal` transitions and pulse indicators.
* **Build Note (`package.json`):** The TanStack Start / shadcn template inside the mockup folder still includes an unused `calendar.tsx` component referencing `date-fns`. The landing routes themselves do not use `date-fns`, and unused template UI components should be pruned before production static export to stay aligned with the project's `dayjs`-only convention.
