# Screen Design: «Orders Calendar & Deadline Tracker» (Screen 4)

> **Status:** ✅ Approved Screen Design Specification (V1 MVP)  
> **Date:** October 2026 / Updated: November 2026  
> **Section:** Design (V1 MVP)  
> **Associated Screen:** [orders-calendar-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> **Expo Router Route:** `app/(tabs)/orders.tsx` (Fourth Tab; supports `?openCreate=true`, `?orderId=<id>`)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Core Features:** [VF-10](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md), [VF-11](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md)  
> **Purpose:** Visual specification for the chronological pastry orders schedule: deadline section groups (Today, Tomorrow, Weekend), 50% deposit tracking, remaining balance owed on pickup, editable orders & status toggles, manageable quick dessert templates (SQLite `usage_events` + Web `localStorage` persistence, delete all without resurrection + «Назначить» picker), selectable weight buffer (`±10..200 g`) carried into quotes/handover, and direct quote export action.

---

## 1. Visual Hierarchy & Art Direction

- **Chronological Sections:** Bold date divider banners distinguishing delivery days.
- **Deposit Tracking Badge:** Green badge for received deposits (`[ ✅ 2 000 ₽ deposit ]`), amber badge for pending deposits (`[ ⏳ Awaiting 700 ₽ ]`).
- **Remaining Balance Due:** Displayed in prominent bold text to avoid delivery confusion.
- **Direct Estimate Sharing:** 1-tap `[ 💬 Send Estimate ]` button triggering the Max estimate preview sheet.
