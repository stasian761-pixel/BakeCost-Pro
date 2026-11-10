# Screen Design: «Pan Scaler Express Mold Engine» (Screen 5.1)

> **Status:** ✅ Approved Screen Design Specification (V1 MVP)  
> **Date:** October 2026  
> **Section:** Design (V1 MVP)  
> **Associated Screen:** [pan-scaler-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)  
> **Expo Router Route:** `app/(modals)/pan-scaler.tsx` (Modal Sheet)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Core Features:** [VF-08](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md)  
> **Purpose:** Visual specification for recipe mold rescaling: instant formula calculation $K=D_2^2/D_1^2$, ingredient conversion table, intelligent whole-egg rounding guidance, and large action buttons ($\ge 56$ dp).

---

## 1. Visual Hierarchy & Art Direction

- **Ratio Highlight:** Prominent amber card (`bg-secondary/30`) featuring the scale multiplier (`x1.89`) and net weight adjustment.
- **Conversion Table:** Clean list contrasting original quantities (16 cm) against newly computed quantities (22 cm).
- **Practical Egg Guidance:** Actionable conversion chip when fractional eggs occur.
- **Action Buttons:** Large $56$ dp hitboxes for `[ Copy List ]` and `[ Apply to Dessert ]`.
