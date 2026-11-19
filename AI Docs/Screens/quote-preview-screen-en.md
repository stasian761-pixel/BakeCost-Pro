# Screen 5.2. Max Messenger PNG Client Quote Generator

> **Status:** Approved (Specification & UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens (Section 5: Specialized Kitchen Tools)  
> **Expo Router Route:** `app/(modals)/quote-preview.tsx` (Fullscreen Modal with Export)  
> **URL Parameters:** `?orderId=[id]` (quote generated from existing order) or `?dessertId=[id]` (quick estimate directly from dessert calculator)  
> **Purpose:** Generation and preview of an aesthetic, premium graphic quote card (PNG) for instant 1-tap dispatch to clients via **Max Messenger** (as well as Telegram, WhatsApp, and VK). Seamlessly combines cake presentation, transparent dual-tier pricing (TF-3), logistics guidelines and safe transit warnings (TF-1), and a dynamic NSPK SBP QR code for immediate zero-commission deposit transfers (TF-2).

---

## 1. Problem Statement & Business Value

* **Messy Chat Conversations in Messengers:** Typical bespoke bakers send order terms as chaotic, fragmented text messages: *«The cake will be 4800, deposit 2400 send to my card, weight 2kg, pickup at 2pm...»*. Customers lose bank details, forget deadlines, overlook transit guidelines, and dispute cake weight.
* **Dramatic Increase in Deposit Conversion (TF-2 + SBP QR):** Placing an official NSPK SBP payment QR code directly on the graphical card allows customers to pay the required deposit within 15 seconds inside any banking app without manually typing phone numbers or card numbers. This collapses the order negotiation loop from several hours to 2–3 minutes.
* **Legal & Financial Protection for Bakers (TF-1 & TF-3):**
  - The quote card explicitly highlights the acceptable handmade weight variance buffer ($\pm 150$ g), eliminating customer disputes over natural cake overweight;
  - The card visibly incorporates safe transport instructions (*"Transport strictly on a flat vehicle floor with AC on"*), protecting the baker against delivery damages caused by careless couriers.
* **Built-in Viral Growth Loop:** In the Free tier, the quote card carries an elegant subtle footer badge: *«⭐ Crafted with BakeCost Pro»*. Clients and fellow bakers see the professional presentation and download the app. In the PRO tier ([Screen 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-73-bakecost-pro-subscription-paywall)), this watermark is replaced with the baker's custom branding.

---

## 2. Kitchen UI Ergonomics & Quote Formulation

* **Instant Offline Rendering (`react-native-view-shot`):** High-resolution export ($1080 \times 1350$ px, 4:5 smartphone aspect ratio) is rendered locally on device in $<300$ ms without external server dependencies.
* **3 Designer Themes (Theme Switcher):**
  1. **Powder Rose / Pastel (Default):** Soft blush accents, subtle gold dividers, refined serif typography — perfect for wedding, birthday, and celebration cakes;
  2. **Minimalist Monochrome:** Crisp black-and-white layout with modern sans-serif typography — for corporate events and understated designs;
  3. **Warm Craft & Espresso:** Rich chocolate tones, warm craft paper texture — for bento cakes, cookies, and artisanal pastries.
* **1-Tap Multi-Channel Sharing:**
  - Primary CTA: `[ 💬 Send to Client in Max ]` (triggers native share sheet with Max prioritized);
  - `[ 📋 Copy Formatted Text ]`: copies emoji-formatted structured text into the clipboard for rapid paste;
  - `[ 💾 Save to Photo Gallery ]`: saves PNG directly into the device camera roll (`expo-media-library`).

---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ [ ✕ Close ]          Quote for Max    [ ⚙️ Style ]│
├──────────────────────────────────────────────────┤
│ 🎨 THEME:  [ [✨ Powder Rose] ] [ Minimal ] [Craft]│
├──────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────┐ │
│ │  🎂 "Sweet Dreams" Pastry Studio             │ │
│ │  COMMERCIAL ESTIMATE FOR ORDER ORD-089       │ │
│ │ ──────────────────────────────────────────── │ │
│ │  [ 🖼 Photo: "Mango-Passion" Mousse Cake ]   │ │
│ │                                              │ │
│ │  Flavor: Chiffon sponge, mango-passionfruit  │ │
│ │  confit, light cream-cheese mousse           │ │
│ │                                              │ │
│ │  ⚖️ PRICING BREAKDOWN (TF-3):                │ │
│ │  • Base weight: 2.0 kg (1.85 - 2.15 kg buffer)│
│ │    Base cake rate (2,000 ₽/kg):     4,000 ₽  │ │
│ │  • Artisanal decor & candles:         800 ₽  │ │
│ │  • Premium eco-packaging:         Gift (0 ₽) │ │
│ │ ──────────────────────────────────────────── │ │
│ │  TOTAL PRICE:                     4,800.00 ₽ │ │
│ │  Booking Deposit (50%):           2,400.00 ₽ │ │
│ │  Remaining Balance on Handover:   2,400.00 ₽ │ │
│ │ ──────────────────────────────────────────── │ │
│ │  🚚 DATE, TIME & LOGISTICS (TF-1):           │ │
│ │  Date: Sep 22, 2026, 14:00 (Self-pickup)     │ │
│ │  Address: 12 Mira Street, Moscow             │ │
│ │  💡 Transport flat on car floor with AC ON   │ │
│ │ ──────────────────────────────────────────── │ │
│ │  💳 INSTANT ZERO-FEE SBP DEPOSIT (TF-2):     │ │
│ │  ┌─────────┐  Fast Bank Transfer:            │ │
│ │  │ █▀▀▀▀▀█ │  • Phone: +7 999 123-45-67      │ │
│ │  │ █ ███ █ │  • Bank: T-Bank                 │ │
│ │  │ █▄▄▄▄▄█ │  • Recipient: Anna S.           │ │
│ │  └─────────┘  (Scan QR in your banking app)  │ │
│ │ ──────────────────────────────────────────── │ │
│ │  [ ⭐ Crafted with BakeCost Pro • Remove PRO] │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ══════════════ ACTION CONTROLS ═════════════════ │
│ [ 📤 Send Estimate ] (Native OS Share Sheet)     │
│ [ 📋 Copy Text ]           [ 💾 Save to Photos ] │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component & Section Specification

### 4.1. Top Modal Bar
* **`[ ✕ Close ]`:** Dismisses the preview modal without sharing and returns to originating screen ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md) or [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)).
* **Title:** *«Quote for Max»*.
* **`[ ⚙️ Style ]`:** Quick settings sheet to toggle decor breakdown visibility, bank details display, or accent color palettes.

### 4.2. Theme Switcher Segment
Horizontal segmented control:
* `[ ✨ Powder Rose ]`: soft pastel blush with gold accents and serif typography;
* `[ Minimal ]`: high-contrast monochrome with modern geometric sans-serif fonts;
* `[ Craft ]`: warm artisanal brown-toned gradient with craft paper aesthetics.

### 4.3. Graphic Quote Canvas (`react-native-view-shot`)
Exportable 4:5 aspect ratio card container:
1. **Brand Header:** Pastry studio logo, bakery name (*«"Sweet Dreams" Pastry Studio»*), order number, and timestamp.
2. **Dessert Showcase:** High-resolution cake photo with rounded borders and subtle drop shadow.
3. **Flavor Profile:** Title (*«"Mango-Passion" Mousse Cake»*) with appetizing layer breakdown.
4. **Financial Breakdown (TF-3):**
   - Target weight ($2.0$ kg) with explicit handmade tolerance buffer ($1.85 – 2.15$ kg);
   - Base cake subtotal ($4,000$ ₽);
   - Custom decor itemization ($800$ ₽);
   - Packaging perk: *«Eco-packaging — Included as a gift»*;
   - **Total order price:** bold, prominent **`4,800.00 ₽`**.
5. **Deposit Terms (TF-2):**
   - Required deposit ($50\%$ = $2,400$ ₽) to lock in the calendar date;
   - Balance due upon cake handover ($2,400$ ₽).
6. **Logistics & Handover (TF-1):**
   - Due date and time slot (*Sep 22, 2026, 14:00*);
   - Pickup address or delivery destination;
   - Safety note: *«💡 Important: Transport strictly on a flat car floor with AC ON!»*.
7. **SBP Instant Deposit Block:**
   - Sharp, high-contrast NSPK SBP payment QR code;
   - Text fallback details: phone number, bank name (T-Bank / Sber), verified recipient name.
8. **Footer Badge:**
   - Free tier: discreet clickable badge *«⭐ Crafted with BakeCost Pro • Remove with PRO»* (opens [Screen 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-73-bakecost-pro-subscription-paywall));
   - PRO tier: custom baker logo or social media / Max channel handle.

### 4.4. Bottom Action Bar
* **`[ 📤 Send Estimate ]` (Primary Action):**
  - Compiles $1080 \times 1350$ px PNG image;
  - Launches native `Sharing.shareAsync` in 1 tap;
  - The smartphone operating system automatically presents all installed messaging apps (Max, WhatsApp, Telegram, VK, Viber) and email clients (Gmail, Mail.ru, Yandex, Apple Mail).
* **`[ 📋 Copy Text ]`:**
  - Generates structured, emoji-decorated chat text:
    ```text
    🎂 Commercial Quote for Order ORD-089
    Dessert: "Mango-Passion" Mousse Cake (2.0 kg, ±150 g)
    Layers: Chiffon sponge, mango mousse, passionfruit confit
    Decor: Acrylic topper, 5 gold candles
    
    💰 Total: 4,800 ₽
    💳 Deposit 50%: 2,400 ₽ (SBP: +7 999 123-45-67, T-Bank)
    📅 Handover: Sep 22, 2026 at 14:00 (Self-pickup)
    ```
  - Copies to clipboard (`Clipboard.setStringAsync`) and displays toast notification *«Quote copied to clipboard»*.
* **`[ 💾 Save to Photos ]`:** Saves the PNG image to the device gallery album.

---

## 5. TypeScript Data Model (`QuoteCardModel`)

```typescript
export type QuoteThemeType = 'powder_rose' | 'minimalist_dark' | 'minimalist_light' | 'craft_warm';

export interface QuoteCardModel {
  orderId?: string;                   // Order UUID (if linked)
  orderNumber: string;                // "ORD-089"
  generatedAt: string;                // ISO 8601
  
  // Baker branding
  bakeryName: string;                 // "Sweet Dreams"
  bakeryLogoUri?: string;             // file:///...
  isProSubscription: boolean;         // false -> render watermark
  
  // Dessert details
  dessertName: string;                // "Mango-Passion Mousse Cake"
  dessertPhotoUri?: string;           // file:///...
  flavorDescription: string;          // "Chiffon sponge, mango-passionfruit confit..."
  
  // Pricing breakdown (TF-3)
  targetWeightKg: number;             // 2.0
  weightToleranceGrams: number;       // 150 (±150 g)
  basePricePerKgRub: number;          // 2000.00
  weightSubtotalRub: number;          // 4000.00
  decorDescription?: string;          // "Acrylic topper, candles"
  decorPriceRub: number;              // 800.00
  packagingPriceRub: number;          // 0 (Complimentary)
  totalPriceRub: number;              // 4800.00
  
  // Payments & SBP (TF-2)
  depositPercentage: number;          // 50
  depositAmountRub: number;           // 2400.00
  remainingBalanceRub: number;        // 2400.00
  sbpPhoneNumber: string;             // "+7 999 123-45-67"
  sbpBankName: string;                // "T-Bank"
  sbpRecipientName: string;           // "Anna S."
  sbpQrPayload: string;               // NSPK SBP link standard
  
  // Logistics (TF-1)
  dueDateFormatted: string;           // "Sep 22, 2026, 14:00"
  handoverMethod: 'pickup' | 'yandex_delivery' | 'personal_delivery';
  pickupAddress?: string;             // "12 Mira Street, Moscow"
  deliveryAddress?: string;           // Client address
  transitDisclaimer: string;          // "Transport flat on car floor with AC on"
  
  // Display settings
  activeTheme: QuoteThemeType;        // 'powder_rose'
  includeDecorBreakdown: boolean;     // true
  includeWeightBufferNotice: boolean; // true
}
```

---

## 6. Routing Map

```mermaid
flowchart TD
    QUOTE_MODAL["[5.2] Max Quote Generator<br/>(app/(modals)/quote-preview.tsx)"]
    
    %% Incoming entry points
    ORDER_EDIT["[4.2] Order Details Form<br/>('Generate Max Quote')"] --> QUOTE_MODAL
    DESSERT_CALC["[2.2] Dessert Calculator<br/>('Client Quote')"] --> QUOTE_MODAL
    ORDERS_TAB["[4.1] Orders Ledger<br/>('Send Quote to Client')"] --> QUOTE_MODAL
    CLIENT_PROFILE["[6.2] Customer Profile<br/>('Client Quote')"] --> QUOTE_MODAL
    KITCHEN_MODE["[5.1] Voice Kitchen Terminal<br/>(Command 'Create quote')"] --> QUOTE_MODAL
    
    %% Outgoing actions
    QUOTE_MODAL -->|Tap 'Send to Max'| SHARE_SHEET["System Share Sheet<br/>(Max, Telegram, WhatsApp)"]
    QUOTE_MODAL -->|Tap 'Remove Watermark'| PAYWALL["[7.3] BakeCost PRO Paywall"]
    QUOTE_MODAL -->|Tap 'Copy Text'| CLIPBOARD["Clipboard (Emoji-Formatted Text)"]
    QUOTE_MODAL -->|Tap 'Save'| CAMERA_ROLL["Device Media Library (PNG)"]
    QUOTE_MODAL -->|[✕ Close]| RETURN_BACK["Return to caller screen ([4.2] or [2.2])"]
```

---

## 7. Acceptance Criteria (AC)

* **AC-1 (Offline PNG Rendering):** Tapping `[ 💬 Send to Client in Max ]` invokes `react-native-view-shot` to produce a high-definition image ($\ge 1080 \times 1350$ px, $300$ DPI) in $<400$ ms with zero network calls.
* **AC-2 (Functional SBP Payment QR Code TF-2):** The generated NSPK SBP QR code is successfully scannable by major mobile banking apps (Sber, T-Bank, VTB, Alfa-Bank), auto-filling the baker's phone number and required deposit amount.
* **AC-3 (Weight Buffer Presentation TF-3):** The quote card prominently displays the allowable handmade weight buffer ($W_{target} \pm 150$ g) alongside clear separation between base cake cost and custom decor extras.
* **AC-4 (Logistics & Transit Safety TF-1):** The quote card contains handover details, pickup/delivery address, and the automated vehicle air conditioning memo.
* **AC-5 (Watermark Governance):** When `isProSubscription = false`, a discreet badge *«⭐ Crafted with BakeCost Pro»* is rendered in the footer. When PRO is active, the watermark is cleanly replaced by the baker's personal logo and handle.
* **AC-6 (Touch Ergonomics & Fallback Copying):** The text copy button copies complete, structured emoji text to the clipboard. All buttons in the action sheet provide touch target sizes $\ge 48 \times 48$ dp.

---

## Features

- [`[F-007] Dual Pricing & Weight Tolerance Breakdown`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md) — Itemized quote presentation separating base cake cost from decor with a $\pm 150$ g tolerance disclaimer.
- [`[F-009] Dessert Delivery & Handover Engine`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine-en.md) — Injects handover conditions (Self-Pickup vs Courier) and vehicle passenger floor transit rules into quotes.
- [`[F-011] SBP Direct Payment & Deposit Flow`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow-en.md) — Prints SBP payment credentials, deposit sum, and scannable payment QR code onto quote cards.
- [`[F-047] Instant One-Tap Order-to-Max Estimate Compiler & Bridge`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-047-order-to-max-quote-compiler-bridge-en.md) — Compiles complete order details into the Screen 5.2 Max quote generator with dynamic SBP deposit QR rendering.
- [`[F-051] Voice-to-Quote Compiler & Max Handoff Bridge`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-051-voice-quote-compiler-bridge-en.md) — Instant voice or single-tap compilation of active batch yields into a visual Max customer estimate with dynamic SBP QR code and Screen 5.2 handoff.
- [`[F-053] Quote Card Visual Themes & Custom Styler Engine`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-053-quote-card-theme-styler-en.md) — Switching designer themes (Powder Rose, Minimal, Craft) and managing quote block visibility.
- [`[F-054] High-Res On-Device PNG ViewShot Renderer & Max Share Sheet`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-054-quote-viewshot-png-max-share-en.md) — On-device PNG 4:5 ($1080 \times 1350$ px) view-shot rendering and native Share Sheet dispatch to Max Messenger.
- [`[F-055] Structured Emojified Messenger Text Clipboard Generator`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-055-quote-structured-text-clipboard-en.md) — 1-tap emoji-formatted structured text generation and clipboard copy with haptic confirmation.
- [`[F-056] Native Media Library Direct Photo Album Save & Permission Guard`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-056-quote-media-gallery-save-en.md) — Direct high-res quote PNG saving into dedicated "BakeCost" photo album with Android 13+ / iOS permission guard.
- [`[F-057] Watermark Viral Growth Loop & PRO Custom Branding Shield`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-057-quote-watermark-branding-guard-en.md) — Subtle Free tier BakeCost Pro promo watermark linked to Paywall with automatic replacement by custom baker branding in PRO tier.
