# Screen Design: «Client Estimate Generator with Native Share Sheet» (Screen 5.2)

> **Status:** ✅ Approved Screen Design Specification (V1 MVP)  
> **Date:** October 2026  
> **Section:** Design (V1 MVP)  
> **Associated Screen:** [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  
> **Expo Router Route:** `app/(modals)/quote-preview.tsx` (Export Modal Sheet)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Core Features:** [VF-07](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md), [VF-09](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md), [VF-10](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)  
> **Purpose:** Visual specification for generating commercial 4:5 aspect ratio PNG estimate cards: baker branding, cake photo, layer breakdown, weight buffer ($\pm 150$ g), automotive air-conditioned floor transport guidelines, and dynamic SBP QR code for 50% deposit transfers.

---

## 1. Visual Hierarchy & Art Direction

- **4:5 Graphic Card Layout:** Seamless presentation tailored for mobile messaging apps (Max, WhatsApp, Telegram, VK).
- **Weight Buffer Safeguard:** Formally states the exact selected dessert/order weight variance (`±10 g` for pastries/cupcakes, `±50 g` for bento, `±100/150/200 g` for standard and multi-tiered cakes, e.g. `2.0 kg ± 150 g buffer`).
- **Dynamic SBP QR Engine:** Vector QR graphic allowing clients to scan and transfer 50% deposit directly within banking apps.
- **1-Tap Native Share Trigger:** $56$ dp primary button «Отправить смету» invoking the device's native OS Share Sheet (`expo-sharing`) in $<280$ ms, automatically displaying all installed messengers and email clients.
