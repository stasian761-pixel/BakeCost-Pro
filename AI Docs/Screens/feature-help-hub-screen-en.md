# Screen 0.3. Feature Help Hub & Interactive Guides

> **Status:** Approved (UI & Architecture Specification)  
> **Date:** September 2026  
> **Section:** Screens (Section 0: First Launch & Initialization)  
> **Expo Router Path:** `app/guide/index.tsx` (Fullscreen interactive guide hub)  
> **Intent:** A persistent knowledge center and help hub allowing the baker to replay the feature highlights tour [0.2], launch step-by-step contextual spotlight walkthroughs on active screens [F-099], review voice command cheatsheets, and manage onboarding tooltips.

---

## 1. Problem Statement & Business Value

* **Zero Memory Burden:** Eliminates user anxiety when returning to the app after a break. All core flows (costing, cascading repricing, voice dictation, Max quote export) are explained in bite-sized interactive guides.
* **Safe Replay Option:** Bakers who clicked `[ Skip ]` during initial onboarding can revisit the tour at any time via [Settings 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md) or the Dashboard banner.
* **Spotlight Walkthroughs:** Launches interactive guided tours that dim background screens and highlight target action buttons with tooltips.

---

## 2. Kitchen UI Ergonomics

* **Large Action Cards ($\ge 56$ dp):** Clean typography and high contrast for quick reading.
* **100% Offline Capability:** All guides and cheatsheets are stored locally inside the application bundle.
* **Haptic Feedback:** Tactile confirmation on selecting guide topics.

---

## 3. Screen Structure

1. **Tour Replay Card:** `[ 🎬 Watch Feature Highlights Tour Again ➔ ]` — launches Screen 0.2 with `?origin=replay`.
2. **Interactive Spotlight Guides:**
   - *How to cost a cake in 2 minutes* (`dessert-calculator`);
   - *How to update prices from store receipts* (`quick-price-update`);
   - *Hands-Free Kitchen voice command cheatsheet*;
   - *How to generate and share client quotes in Max*.
3. **Tooltip Settings:**
   - Toggle: *Show contextual hints on screens* (`true/false`);
   - Button: *[ 🔄 Reset Tooltip History ]*.

---

## 4. Acceptance Criteria

* **AC-1 (Seamless Access):** Accessible from Settings [7.1] and Dashboard [1.1].
* **AC-2 (Tour Bridge):** Passing `?origin=replay` ensures closing returns to this Help Hub.
* **AC-3 (Spotlight Integration):** Tapping a guide transitions to the target screen with an active spotlight overlay.
* **AC-4 (Offline Voice Cheatsheet):** Voice cheatsheet opens instantly in an offline bottom sheet.
* **AC-5 (Tooltip Reset):** Clearing viewed tooltips displays a success toast and resets the `viewed_tooltips` array.

---

## 5. Features

- [`[F-098] Tutorial Replay & On-Demand Help Hub`](../features/F-098-tutorial-replay-help-center-hub-en.md) — Persistent tutorial replay and help hub in Settings.
- [`[F-099] Contextual Spotlight Walkthrough Engine`](../features/F-099-contextual-spotlight-walkthrough-engine-en.md) — Interactive step-by-step element highlighting across app screens.
- [`[F-097] Interactive Feature Highlights Tour with Skip Flow`](../features/F-097-interactive-feature-highlights-tour-en.md) — 4-card USP visual tour.
