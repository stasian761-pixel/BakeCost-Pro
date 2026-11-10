# [F-055] «Генератор форматированного структурированного текста сметы для буфера обмена» (Structured Emojified Messenger Text Clipboard Generator)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.2 (Max Messenger PNG Client Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 4.2 (Order Details & Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 6.2 (Customer Profile & Preferences)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)

---

## Intent
Empowers bakers to compile and copy a clean, emoji-formatted structured text message into the device clipboard in 1 tap, encapsulating all crucial order terms (filling, weight buffer, pricing, deposit, SBP credentials, and transit memo) for instantaneous insertion into chats during spotty connectivity or when clients prefer plain text over images.

---

## Flow

**Trigger:** Baker taps the secondary action button `[ 📋 Скопировать текст ]` on [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md).

**Happy Path (Copying Formatted Text):**
1. **User:** views quote preview for order ORD-089 and taps `[ 📋 Скопировать текст ]`.
2. **System:** pulls active parameters from `QuoteCardModel`, respecting active visibility flags configured in `[ ⚙️ Стиль ]`.
3. **System:** dynamically synthesizes the emoji-structured text payload:
   ```text
   🎂 Commercial Estimate for Order ORD-089
   "Sweet Dreams" Pastry Studio

   Dessert: "Mango-Passionfruit" Mousse Cake
   ⚖️ Weight: 2.0 kg (Handmade buffer 1.85 – 2.15 kg)
   🍓 Filling: Chiffon sponge, mango mousse, passionfruit confit
   ✨ Decor: Acrylic topper, 5 gold candles (800 ₽)
   📦 Packaging: Signature eco box & satin ribbon — Gift (0 ₽)

   💰 Total Price: 4,800 ₽
   💳 Booking Deposit (50%): 2,400 ₽
   💵 Balance on Handover: 2,400 ₽

   🚚 Handover: Sep 22, 2026 at 14:00 (Self-pickup)
   📍 Address: 12 Mira Street, Moscow
   💡 Transit Notice: Transport cake strictly flat on vehicle floor with AC turned ON!

   💳 Fast Zero-Fee SBP Transfer:
   • Phone: +7 999 123-45-67
   • Bank: T-Bank
   • Recipient: Anna S.
   ```
4. **System:** writes the compiled string to the native clipboard via `Clipboard.setStringAsync(formattedText)`.
5. **System:** triggers tactile haptic feedback (`Haptics.notificationAsync(Success)`).
6. **System:** renders an animated transient Toast: *"📋 Quote text copied to clipboard"* (2.5s duration).
7. **User:** switches to their desired messenger app (Max, SMS, Direct) and pastes the entire text with a single tap.

**Error Paths:**
- Clipboard permission/security failure (e.g. background clipboard access restrictions on Android 10+) → System: captures exception and renders fallback dialog with selectable text and copy prompt: *"Unable to copy automatically. Select and copy text below"*.
- Missing SBP bank account in baker profile → System: seamlessly omits SBP block without leaving placeholders like `undefined` or orphan blank lines.
- No decor specified in order → System: cleanly skips the decor line without disrupting text formatting.

**Post-conditions:**
- Formatted quote text is present in the system clipboard.
- Baker receives visual snackbar and haptic confirmation.

---

## Preconditions
- Modal window [quote-preview.tsx](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md) is initialized with quote data.

---

## Acceptance Criteria
- [ ] **AC-1 (Text Generation Latency):** Compiling and writing text to clipboard completes within $\le 50$ ms.
- [ ] **AC-2 (Zero Undefined Artifacts):** The generated text is completely devoid of string artifacts like `undefined`, `null`, `NaN` across all optional fields.
- [ ] **AC-3 (Style Preferences Alignment):** Disabling decor or weight buffer in `[ ⚙️ Стиль ]` automatically strips those lines from the text clipboard output.
- [ ] **AC-4 (Transit Memo Preservation TF-1):** The safe vehicle floor transport warning is consistently present in the text output.
- [ ] **AC-5 (SBP Itemization TF-2):** Deposit amount (50%), telephone number, bank title, and recipient name are laid out on discrete lines for customer convenience.
- [ ] **AC-6 (Haptic and Toast Feedback):** Successful copy is accompanied by native haptic vibration and a visual confirmation toast.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
- Secondary action button in bottom bar:
  `flex-1 h-12 bg-neutral-100 dark:bg-neutral-800 active:bg-neutral-200 dark:active:bg-neutral-700 text-neutral-800 dark:text-neutral-100 rounded-xl flex-row items-center justify-center gap-2 font-semibold border border-neutral-300 dark:border-neutral-700 active:scale-[0.98]`.
  - Icon & text: `[ 📋 Скопировать текст ]`.
- Toast notice:
  `absolute bottom-24 self-center px-4 py-2.5 bg-neutral-900/90 text-white rounded-full flex-row items-center gap-2 shadow-md backdrop-blur-md`.

---

## Data Contract

```typescript
export interface QuoteTextSummaryPayload {
  orderNumber: string;
  bakeryName: string;
  dessertName: string;
  targetWeightKg: number;
  weightBufferText?: string;
  flavorDescription: string;
  decorDescription?: string;
  decorPriceRub?: number;
  totalPriceRub: number;
  depositAmountRub: number;
  remainingBalanceRub: number;
  dueDateFormatted: string;
  handoverMethod: 'pickup' | 'yandex_delivery' | 'personal_delivery';
  handoverAddress?: string;
  transitDisclaimer: string;
  sbpPhoneNumber?: string;
  sbpBankName?: string;
  sbpRecipientName?: string;
  includeDecor: boolean;
  includeWeightBuffer: boolean;
  includeSbpDetails: boolean;
}

export interface CopyTextResult {
  success: boolean;
  copiedCharactersCount: number;
  timestamp: string;
}
```

---

## Out of Scope
- Sending paid carrier SMS messages directly via cellular modem — restricted to clipboard copy for manual paste.
- In-place manual text template editing within modal — text generation is strictly automated to prevent accidental deletion of legal safety notices.

---

## Technical Notes
- Implements `expo-clipboard` (`setStringAsync`) to safeguard emoji character encoding integrity across diverse Android and iOS OS versions without surrogate pair corruption.
- Line feeds follow standard RFC 4180 `\n` conventions ensuring neat layout across mobile chat clients.

---

## Related
- [`[F-007] Dual Pricing & Weight Tolerance Breakdown`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md)
- [`[F-009] Dessert Delivery & Handover Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine.md)
- [`[F-054] High-Res On-Device PNG ViewShot Renderer & Max Share Sheet`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-054-quote-viewshot-png-max-share.md)
- [quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
