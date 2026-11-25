# Screen Design: «Dessert Constructor and Cost Calculator» (Screen 3)

> **Status:** ✅ Approved Screen Design Specification (V1 MVP)  
> **Date:** October 2026 / Updated: November 2026  
> **Section:** Design (V1 MVP)  
> **Associated Screen:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> **Expo Router Route:** `app/(tabs)/calculator.tsx` (supports `?mode=new`, `?dessertId=...`, `scaledDiameter`, `scaledRatio`)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Core Features:** [VF-04](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md), [VF-05](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md), [VF-06](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md), [VF-07](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md), [VF-12](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)  
> **Purpose:** Central calculation engine adhering to the "Single Kitchen Check" paradigm: automatic shrinkage (+10%) & trimming (+12%) multipliers, packaging bundle preset (280 ₽), self-employed tax simulator (4%/6%), and floating sticky bottom sheet with take-home compensation readout.

---

## 1. Visual Hierarchy & Art Direction

- **Single Kitchen Check:** All cake components (sponge layers, fillings, frostings, packaging, labor) reside in one unified vertical flow.
- **Floating Sticky Calculation Bar:** Positioned permanently above the bottom tab bar, ensuring prime cost, retail price, and net profit are visible at all times during recipe editing.
- **Margin Slider:** Tactile slider spanning 20% to 70% with 5% haptic ticks.
- **CTA Actions:** Full $56$ dp button `[ 💬 СМЕТА В MAX С QR ]` transmitting calculated numbers directly into the export sheet.
