# [F-011] SBP Direct Payment & Deposit Flow

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Bakery Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)), Order Editor ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)), Max Quote Generator ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)), Production Calendar ([Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen-en.md))  
> **Platforms:** Android / iOS  
> **Priority:** High (Compresses deposit negotiation cycle from 3 hours to 2 minutes)

---

## Intent
Enables bakers to configure their Fast Payment System (SBP) banking details (mobile phone, bank, recipient full name) and standard deposit percentage (30–50%), generating ready-to-paste chat snippets for messaging clients in one click and automatically marking orders "Booked" upon payment confirmation.

---

## Flow

**Trigger:** Baker sets up payment credentials in [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md) or initiates a client quote with deposit terms in [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md).

**Happy Path (Setup & Deposit Capture):**
1. **User:** enters their SBP mobile number (`+7 999 123-45-67`), picks bank (*T-Bank*), and types name (*Maria Vasilyeva V.*) in [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md).
2. **System:** validates phone mask and saves payment preferences to local store.
3. **User:** drafts a cake order for $4,500$ ₽ in [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md); system automatically computes a $50\%$ deposit ($2,250$ ₽).
4. **System:** creates a formatted chat snippet ready for 1-tap clipboard copying:  
   > *💳 To confirm your cake booking, please transfer the 2,250 ₽ deposit via SBP:*  
   > *• Phone: +7 (999) 123-45-67*  
   > *• Bank: T-Bank*  
   > *• Recipient: Maria Vasilyeva V.*  
   > *Please reply with a payment receipt screenshot!*
5. **User:** client sends payment slip; baker taps **`[ ✓ Deposit 2,250 ₽ Received ]`**.
6. **System:** advances order state from `Awaiting Deposit (Yellow)` to `Booked (Blue)` in the calendar on [Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen-en.md).

**Error Paths:**
- Missing bank or name in settings → quote preview displays warning: *«Complete SBP details in Settings so client can verify bank name»*.
- Invalid phone format → input highlights in red, saving prevented until 10 valid digits entered.

**Post-conditions:**
- Order date confirmed on production calendar with deposit badge recorded.
- Remaining balance ($2,250$ ₽) displayed prominently for final cake pickup reconciliation.

---

## Preconditions
- Baker holds an active Russian bank account enrolled in the Fast Payment System (SBP).

---

## Acceptance Criteria
- [ ] **AC-1:** Formats mobile numbers via `+7 (XXX) XXX-XX-XX` mask, offers searchable Russian bank presets, and stores recipient full name.
- [ ] **AC-2:** Automatically evaluates recommended deposit amounts ($30\%$, $50\%$, or fixed sums).
- [ ] **AC-3:** Generates formatted plain-text and rich-snippet message templates for 1-tap messaging export.
- [ ] **AC-4:** Commits deposit payment in 1 tap via `[ Deposit Received ]`, updating order status in production calendar.
- [ ] **AC-5:** Allows PRO subscribers to hide application watermark branding on exported customer quotes.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/quote-preview-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md) & [AI Docs/Screens/bakery-settings-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)
- Masked phone input with automated character grouping.
- Searchable bank selector dropdown with brand icon assets.
- Fast action button "Copy Payment Details" with transient "Copied to clipboard" toast.

---

## Data Contract

```typescript
export interface SbpPaymentDetails {
  phone: string;                      // "+7 (999) 123-45-67"
  bankName: string;                   // "T-Bank"
  recipientName: string;              // "Maria Vasilyeva V."
  defaultDepositPercent: number;      // 50
  quoteFooterSlogan?: string;         // "Crafted with passion!"
  hideAppWatermark: boolean;          // true (PRO)
}

export interface OrderDepositStatus {
  orderId: string;
  depositRequiredRub: number;
  depositReceivedRub: number;
  isDepositPaid: boolean;
  depositPaidAt?: string;             // ISO 8601
}
```

---

## Out of Scope
- Direct card payment merchant acquiring gateway with commission fees (uses free C2C SBP phone transfers).
- Automated bank statement reconciliation via banking APIs without user verification.

---

## Technical Notes
- Clipboard: `expo-clipboard` for rapid text copying.
- Security: sensitive credit card numbers (PAN, CVV) are never stored or processed; only public SBP phone details are held.

---

## Related
- [`[F-005] Dual Pricing & Weight Buffer`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md)
- [`[F-007] Dessert Delivery & Handover Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine-en.md)
- [`[F-010] Production Cost Presets & Baker Labor Rates`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets-en.md)
- [Screen 4.2: Commercial Order Editor](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)
- [Screen 5.2: Max Quote Generator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)
- [Screen 7.1: Bakery Settings Hub](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)
