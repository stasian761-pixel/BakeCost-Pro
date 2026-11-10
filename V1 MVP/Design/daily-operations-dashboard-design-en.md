# Screen Design: «Daily Operations Dashboard» (Screen 1)

> **Status:** ✅ Approved Screen Design Specification (V1 MVP)  
> **Date:** October 2026  
> **Section:** Design (V1 MVP)  
> **Associated Screen:** [daily-operations-dashboard-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)  
> **Expo Router Route:** `app/(tabs)/index.tsx` (First Tab)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Core Features:** [VF-01](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md), [VF-11](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md), [VF-12](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)  
> **Purpose:** Morning operational cockpit for the pastry chef: weekly take-home profit summary, urgent order cards with deadline badges, ingredient price inflation banner with 1-tap cascading repricing, and large touch shortcuts ($\ge 56$ dp).

---

## 1. Visual Hierarchy & Art Direction

- **Weekly Take-Home Profit:** Hero metric rendered in Sora font at `text-[36px]` using dark cocoa color `#34302B`.
- **Urgent Deadlines:** Color-coded with high visual distinction:
  - 🔴 Today: terracotta alert badge (`text-primary font-bold`).
  - 🟢 Tomorrow: calming sage green badge (`text-success font-bold`).
- **Inflation Notice:** Highlighted sand card (`bg-secondary/35`) containing an immediate 1-tap button to run the $<35$ ms cascading recalculation across all 24 catalog recipes.
- **Action Targets:** All primary buttons provide hitboxes of $56$ dp (`h-14`) for effortless triggering with flour-dusted hands.
