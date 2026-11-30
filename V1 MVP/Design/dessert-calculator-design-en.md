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

- **Single Kitchen Check:** All cake components (sponge layers, fillings, frostings, packaging, labor) reside in one unified vertical flow. Direct expenses above the divider strictly equal `Себестоимость`, while the tax line is explicitly shown below retail price as **«В том числе налог НПД (XX%): ... ₽»** dynamically bound to the baker's settings (supporting 22% VAT, 15% USN, 6%, 4%, 0%).
- **Separated Culinary Loss Contours & Layer Loop (Zero Double-Counting):** Calculator baking losses (`Бисквит +10% / +12%` vs neutral `Без выпечки 0% / 0%`, with `48×48` dp steppers and smooth anti-jitter sliders) apply strictly to sponge baking/trimming or manual un-sub-reciped weights and save per-dessert in offline SQLite (`usage_events`). Cream/filling moisture evaporation and bowl residue live inside sub-recipe cards (`Заготовки в составе`, 1-tap editable via `Слой` button with guaranteed return loop and reliable re-opening).
- **Handcrafted Weight Buffer Chips (`±10..200 g`):** Unified preset buttons (`±10 г (Пирожные)`, `±50 г (Бенто)`, `±100 г (Мини-торт)`, `±150 г (Стандарт)`, `±200 г (Ярусный)`) with `min-h-[48px]` touch targets, dynamic precision target weight rendering (`0.45 кг` without rounding distortion), and $+5\%$ raw material safety cushion (`0.473 кг`).
- **Floating Sticky Calculation Bar:** Positioned permanently above the bottom tab bar, ensuring prime cost, retail price, and net profit are visible at all times during recipe editing.
- **Margin Slider:** Tactile slider spanning 20% to 80% with 5% haptic ticks.
- **CTA Actions:** Full $56$ dp button `[ Смета клиенту ]` transmitting calculated numbers and selected `weightBufferG` directly into the export sheet.
