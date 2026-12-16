# Design Specification: External Closed Alpha Landing ("Alpha Club 15")

**Status:** Approved (Lovable Design Mockup Implemented)  
**Date:** 2026-12-16  
**Section:** [Design V1 MVP](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Design/Readme-en.md)  
**V1 MVP Perimeter:** External web acquisition site (`bakecost.ru`), **outside** the 7 mobile screens and 12 core features ([Zero Scope Creep](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/GEMINI.md))  
**Source Mockup:** [pixel-perfect-screenshot-main](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/routes/index.tsx) (lightweight static fallback: [landing/index.html](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/landing/index.html))  
**Related Documents:** [Design/Readme-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Design/Readme-en.md) | [validation-protocol.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Validation/validation-protocol.md) | [deploy/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/deploy/README.md)

---

## 1. Role in V1 MVP & Zero Scope Creep Protection

The closed-alpha landing page is **not** a mobile screen inside the BakeCost Pro core app:
1. The mobile app remains strictly **7 Kitchen UI screens** (4 tabs + 3 modals) and **12 core features (`VF-01`–`VF-12`)**, operating 100% Offline-First.
2. The landing page deploys separately to `bakecost.ru` (see [deploy/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/deploy/README.md)) purely as the pre-qualification front door for the 14-day field test with 15 pastry chefs, routing candidates into `@Bake_inform_bot?start=alpha`.

---

## 2. Serene UI OKLCH Palette & Web Adaptation

[`styles.css`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/styles.css) implements the V1 MVP OKLCH design tokens with zero pure black (`#000000`):

* **Background (`--background`):** `oklch(0.9771 0.0074 80.72)` (warm parchment).
* **Primary Text (`--foreground`):** `oklch(0.3116 0.0105 73.53)` (warm graphite).
* **Primary CTA (`--primary`):** `oklch(0.5849 0.1522 39.42)` — terracotta `.cta-button` (`min-height: 3.75rem`, `60px >= 56dp`).
* **Sage (`--sage`):** `oklch(0.5683 0.0934 148.08)` — positive fit filter & profit highlights.
* **Carmine (`--carmine`):** `oklch(0.5683 0.1899 29.28)` — anti-parasitism exclusion filter & inflation risk alerts.
* **Frosted Glass (`--glass`):** `oklch(0.9883 0.0029 84.56 / 82%)` floating over three radial spheres (`.ambient-one/two/three`).
* **Typography:** `Sora` (headings + `tabular-nums` figures) and `Manrope` (body copy).
* **Web-Only Adaptation:** Unlike the mobile ledger's `8px` radii, the web landing uses editorial `1.25rem–1.75rem` radii, CSS Grid, and subtle `:hover` (`translateY(-5px)`) transitions for desktop browsers.

---

## 3. Seven-Section Architecture & Core Culinary Constants

```text
[Topbar] BakeCost Pro · Alpha Club 15            [● X of 15 slots left]
   |
[Hero] Outcome headline (save 60+ min/day) + CTA  |  [PhoneDemo: +2 140 ₽]
   |
[Market 2025-2026] Butter +35-45% | Cream +18-25% | Cocoa +35-70% | Box +280 ₽
   |-- QuotePanel: silent 15,000 - 35,000 RUB/mo profit erosion under inflation
   |
[4 Benefits] 60+ min/day saved | 1-tap price cascade | Net profit | 4:5 quote
   |
[Selection Filter] Sage: Committed bakers  vs  Carmine: Non-target exclusion
   |
[3 Club Steps + Final Panel] Bot survey -> Key CHEF-2026-XX -> 3 orders / 14d
   |
[Sterile Footer] 0% web forms, 0% cookies, 100% Offline mobile app
```

* Visual demos inside [`PhoneDemo`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/components/bakecost/phone-demo.tsx) reinforce the mandatory V1 constants: **$+10\%$ bake-off**, **$+12\%$ trim waste**, and **$+280$ ₽ packaging kit**.
* `.live-pill` (`aria-live="polite"`) consumes `GET /api/alpha/slots` through [`parseAlphaSlots`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/lib/alpha-slots.ts) with a `15/15` fallback.

---

## 4. 152-FZ Sterility & Accessibility (a11y)

* **Zero-PII Web Surface:** No `<form>`, `<input>`, cookies, or analytics trackers. Single CTA target: `https://t.me/Bake_inform_bot?start=alpha`.
* **Accessibility:** Honors `@media (prefers-reduced-motion: reduce)` for `.reveal` and `PhoneDemo` auto-advance; `60px` CTA height meets $\ge 48–56\text{ dp}$ touch guidelines.
* **Toolchain Hygiene Note:** Unused shadcn template file `calendar.tsx` inside the Lovable archive still references `date-fns`; landing routes do not import it, and it should be removed prior to static production bundling to stay clean alongside V1's `dayjs` standard.
