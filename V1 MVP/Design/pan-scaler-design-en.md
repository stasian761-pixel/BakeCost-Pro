# Screen Design: «Pan Scaler Express Mold Engine» (Screen 5.1)

> **Status:** ✅ Approved Screen Design Specification (V1 MVP)  
> **Date:** October 2026 / Updated: November 2026  
> **Section:** Design (V1 MVP)  
> **Associated Screen:** [pan-scaler-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)  
> **Expo Router Route:** `app/pan-scaler.tsx` (Modal Screen)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Core Features:** [VF-08](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md)  
> **Purpose:** Visual specification for recipe mold rescaling bound to real SQLite catalog desserts (`getCatalogDesserts`, `getDessertScalingBundle`): instant formula calculation $K=D_2^2/D_1^2$, scaled price & delta preview (`computeScaledDessertFinancials`), ingredient conversion table, intelligent whole-egg rounding guidance, validation guard blocking stub redirects, and large action buttons ($\ge 56$ dp).

---

## 1. Visual Hierarchy & Art Direction

- **Catalog Dessert Picker (`pan-scaler-dessert-selector`):** Selects a real dessert from SQLite, pulling its `baseDiameterCm`, ingredients, cost, and price.
- **Ratio & Financial Highlight:** Prominent amber card (`bg-secondary/30`) featuring the scale multiplier, net weight adjustment, and updated client selling price + delta (`+Δ ₽`).
- **Conversion Table:** Clean list contrasting original recipe quantities against newly computed quantities.
- **Practical Egg Guidance:** Actionable conversion chip when fractional eggs occur.
- **Action Buttons:** Large $56$ dp hitboxes for `[ Copy List ]` and `[ Применить к рецепту ]` passing `dessertId`, `scaledDiameter`, and `scaledRatio` back to `/(tabs)/calculator`.
