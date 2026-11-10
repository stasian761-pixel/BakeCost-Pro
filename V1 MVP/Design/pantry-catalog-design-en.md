# Screen Design: «Raw Material Pantry & Price Tracker» (Screen 2)

> **Status:** ✅ Approved Screen Design Specification (V1 MVP)  
> **Date:** October 2026  
> **Section:** Design (V1 MVP)  
> **Associated Screen:** [pantry-catalog-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md)  
> **Expo Router Route:** `app/(tabs)/pantry.tsx` (Second Tab)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Core Features:** [VF-02](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md), [VF-03](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)  
> **Purpose:** Visual specification for the raw material pantry: 30 pre-seeded autumn 2026 bakery supplies, category pill filters, per-gram unit pricing calculation, price jump alert badges, and 1-tap receipt inline editing.

---

## 1. Visual Hierarchy & Art Direction

- **Pantry List Items:** Rendered in frosted glass cards (`bg-surface/75 border border-border rounded-lg`).
- **Inflation Indicators:** Products experiencing >10% month-over-month price inflation display a terracotta red indicator (`🔴 +18%`).
- **Unit Economics Readout:** Each card automatically computes cost per unit (e.g. `1.31 ₽/g` or `0.46 ₽/ml`).
- **Search and Filters:** Category filter pills (`All`, `Dairy`, `Chocolate`, `Flour`, `Packaging`) with minimum touch height of $36$ dp.
