# [F-047] Instant One-Tap Order-to-Max Estimate Compiler & Bridge

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 4.2 (Order Details & Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 5.2 (Max Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md), [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)

---

## Intent
Enables the baker to compile a complete client quote directly from the order setup sticky footer in one tap (decor itemization, dual pricing with $\pm 150$ g weight tolerance buffer, SBP deposit QR code, transit cautionary memo) and seamlessly bridge into the [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md) graphic generator for instant sharing via Max / WhatsApp messengers.

---

## Flow

**Trigger:** The baker taps the `[ 💬 Generate Max Quote ]` button in the sticky footer of the order setup form.

**Happy Path (Compiling quote and transitioning to Max messenger sharing):**
1. **User:** finishes setting up order ORD-089 for Anna Smirnova and taps `[ 💬 Generate Max Quote ]` in the sticky footer of [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md).
2. **System:** validates that core inputs are present (customer, cake, base pricing).
3. **System:** automatically commits current order state to SQLite database, ensuring persistent assignment of `id` and order number to avoid draft loss upon modal navigation.
4. **System:** packages the `OrderQuoteBridgePayload` transfer object:
   - Cake photo and title from catalog;
   - Structured flavor and sponge layers text;
   - Target weight ($2.0$ kg) and tolerance window ($1.85$ – $2.15$ kg);
   - Transparent price itemization (base $4,000$ ₽ + decor $800$ ₽ = $4,800$ ₽);
   - Deposit breakdown ($50\% = 2,400$ ₽) and unpaid handover balance ($2,400$ ₽);
   - SBP payment QR code generated from baker's telephone profile [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md);
   - Handover date, transit logistics, and official passenger car floor air-conditioning transit warning memo.
5. **System:** executes a seamless modal push: `app/(modals)/quote-preview.tsx?orderId=ORD-2026-089`.
6. **System:** on [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md) renders high-res PNG quote card ($1080 \times 1350$ px) offline in $<300$ ms and primes the system Share Sheet.
7. **User:** taps `[ 💬 Send to Customer in Max ]`; the messenger opens with graphic card and formatted caption prefilled.
8. **User:** sends quote and taps `[ ✕ Close ]` to return back to the order editor with all state preserved.

**Error Paths:**
- Missing customer or dessert → navigation blocked with alert toast: *«Please select a customer and dessert before generating quote»*.
- Missing SBP telephone in bakery profile ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)) → quote renders without QR code, showing warning banner: *«SBP QR disabled: add phone number in bakery profile settings»*.
- Native graphics capture failure in `react-native-view-shot` → automatic fallback offers: `[ Copy Structured Quote Text to Clipboard ]`.

**Post-conditions:**
- Order record is safely committed in local SQLite.
- Customer receives an aesthetic, professional graphic quote with instant fee-free bank payment QR.

---

## Preconditions
- Order has customer and cake selected with a non-zero base price.

---

## Acceptance Criteria
- [ ] **AC-1 (Bridge Latency):** Tapping `[ 💬 Generate Max Quote ]` auto-saves order and navigates to [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md) in $<300$ ms.
- [ ] **AC-2 (Zero-Loss Guarantee):** Form must commit to SQLite before preview modal launch, eliminating any risk of state loss during external app switching.
- [ ] **AC-3 (Decor & Inscription Fidelity):** Plaque inscription, selected accessories (topper, candles), and chosen color palette accurately render in the quote breakdown.
- [ ] **AC-4 (Dynamic SBP QR Injection):** Generates a compliant National Payment Card System (NSPK) QR code holding deposit value and phone number.
- [ ] **AC-5 (Logistics Memo Integration TF-1):** Injects selected handover method (`pickup` or `yandex_delivery`) with address and mandatory car floor transit instructions.
- [ ] **AC-6 (Ergonomic Sticky Footer):** `[ 💬 Generate Max Quote ]` button stays pinned in the sticky footer with touch height $\ge 52$ dp.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/order-edit-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)
- Sticky Footer:
  `absolute bottom-0 left-0 right-0 p-4 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 flex-col gap-2.5`.
  - Financial summary line:
    `flex-row items-center justify-between text-xs text-neutral-600 dark:text-neutral-400 font-medium`.
    - Text: `Total: 4,800 ₽ • Deposit: 2,400 ₽ • Due: 2,400 ₽`.
  - Primary Max quote trigger button:
    `h-13 bg-emerald-600 active:bg-emerald-700 text-white rounded-2xl flex-row items-center justify-center gap-2 font-bold shadow-lg shadow-emerald-600/20 active:scale-[0.98]`.
    - Icon & Label: `[ 💬 Generate Quote in Max ]`.

---

## Data Contract

```typescript
export interface OrderQuoteBridgePayload {
  orderId: string;
  orderNumber: string;                // "ORD-2026-089"
  clientName: string;
  clientPhone: string;
  dessertName: string;
  dessertCoverUri?: string;
  flavorDescription: string;
  targetWeightKg: number;
  weightToleranceRangeText: string;   // "1.85 – 2.15 kg (±150 g)"
  basePriceRub: number;
  decorPriceRub: number;
  decorItemsSummary: string[];
  cakeInscription?: string;
  totalPriceRub: number;
  depositPercentage: number;          // 50
  depositAmountRub: number;           // 2400.00
  remainingBalanceRub: number;        // 2400.00
  sbpQrPayloadUrl: string;
  handoverMethod: 'pickup' | 'yandex_delivery' | 'personal_delivery';
  handoverAddressText: string;
  transitCautionNote: string;
}

export interface QuoteExportShareStatus {
  quoteRenderedAt: string;            // ISO 8601
  shareChannelUsed: 'max' | 'whatsapp' | 'telegram' | 'clipboard' | 'saved_image';
  success: boolean;
}
```

---

## Out of Scope
- In-app chat messaging system (sharing occurs through native OS Share Sheet to Max, WhatsApp, or Telegram).
- Third-party message read receipt tracking.

---

## Technical Notes
- Implemented via `router.push({ pathname: '/(modals)/quote-preview', params: { orderId: savedOrder.id } })`.
- Closing quote preview modal returns focus to the order without triggering full re-renders or database fetches.

---

## Related
- [`[F-007] Dual Pricing & Weight Tolerance`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md)
- [`[F-009] Dessert Delivery & Handover Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine-en.md)
- [`[F-011] SBP Direct Payment & Deposit Flow`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow-en.md)
- `[Screen 4.2] Order Details Form`: [order-edit-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)
- `[Screen 5.2] Max Quote Generator`: [quote-preview-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)
