# [F-073] «Конфигуратор сегмента лояльности и персональной скидки клиента» (Client Loyalty Segment & Custom Discount Configurator)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 6.2 (Client Detailed Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [Screen 4.2 (Order Checkout Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 5.2 (Customer Estimate Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)

---

## Intent
Enables the baker to classify customers into distinct loyalty tiers (New, Regular, VIP, Corporate) and assign personal discounts (preset chips 0%, 3%, 5%, 10% or a custom percentage) for automated calculation during order creation and quote generation.

---

## Flow

**Trigger:** Baker toggles loyalty tier or selects/inputs a discount percentage in Section 1 of [Screen 6.3].

**Happy Path 1 (Selecting Preset Discount & Tier):**
1. **User:** taps loyalty segment chip `[ ⭐ VIP ]` in the client edit form.
2. **System:** highlights the chip in warm amber/gold, emitting `Haptics.selectionAsync()`.
3. **User:** taps preset discount chip `[ 5% ]`.
4. **System:** sets `personalDiscountPercent = 5`, highlights the chip with an active border, and resets any custom input field.
5. **User:** taps `[ 💾 Сохранить ]`.
6. **System:** persists `loyaltySegment: 'vip'` and `personalDiscountPercent: 5` into SQLite. On subsequent order checkouts on [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), the 5% discount is subtracted automatically from total cost.

**Happy Path 2 (Custom Discount Value Input):**
1. **User:** taps chip `[ Своя ]`.
2. **System:** expands an inline numeric input field with a `%` suffix.
3. **User:** enters `7` (or `7.5`).
4. **System:** validates range ($0 \le \text{val} \le 100$) and assigns custom discount.

**Error Paths:**
- Entering discount $< 0\%$ or $> 100\%$ $\rightarrow$ System: clamps input within $0..100$ and warns: *"Discount must be between 0% and 100%"*.
- Entering non-numeric characters $\rightarrow$ System: native numeric keypad prevents invalid characters.

**Post-conditions:**
- Loyalty tier and personal discount rate are permanently linked to the client's profile.
- Order forms and estimate summaries compute discounted quotes by default.

---

## Preconditions
- Screen 6.3 is open in create or edit mode.

---

## Acceptance Criteria
- [ ] **AC-1 (Loyalty Segmented Control):** Supports 4 explicit states: `[ New ]`, `[ Regular ]`, `[ ⭐ VIP ]`, `[ Corporate ]` with touch targets $\ge 48 \times 48$ dp.
- [ ] **AC-2 (1-Tap Preset Chips):** Chips `0%`, `3%`, `5%`, `10%` toggle discount values instantly with haptic feedback without summoning the software keyboard.
- [ ] **AC-3 (Custom Discount Range Validation):** Custom mode allows entering numeric values between 0.0 and 100.0.
- [ ] **AC-4 (End-to-End Estimate Integration):** Linked client discount is automatically incorporated into order totals on [Screen 4.2] and formatted estimates for Max Messenger on [Screen 5.2].

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
- Segmented status selector:
  `flex-row gap-2 mt-2 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl`.
  - Active segment: `bg-white dark:bg-neutral-700 shadow-sm border border-neutral-300 dark:border-neutral-600 font-semibold text-neutral-900 dark:text-white px-3 py-2 min-h-[48px]`.
- Discounts layout:
  `flex-row flex-wrap gap-2 mt-2`.
  - Preset chips: `min-w-[56px] h-12 rounded-xl border border-neutral-300 dark:border-neutral-700 flex items-center justify-center font-medium text-sm`.
  - Selected chip: `bg-primary-50 dark:bg-primary-950/40 border-primary-600 text-primary-700 dark:text-primary-300 font-bold`.

---

## Data Contract

```typescript
export type LoyaltySegment = 'new' | 'regular' | 'vip' | 'corporate';

export interface ClientLoyaltyDiscountDTO {
  clientId?: string;
  loyaltySegment: LoyaltySegment;
  personalDiscountPercent: number;    // 0.0 .. 100.0
}
```

---

## Out of Scope
- Dynamic lifetime value (LTV) calculation — covered in [F-067].
- Visual rendering of discount badges in customer estimate cards — covered in [F-054].

---

## Technical Notes
- Stored in SQLite `clients` table under `loyalty_tier TEXT DEFAULT 'new'`, `discount_percent REAL DEFAULT 0.0`.
- Applied during order calculations using: `finalPrice = Math.round(basePrice * (1 - discountPercent / 100))`.

---

## Related
- [`[F-067] Client Lifetime Value (LTV) Ledger & Tailored Loyalty Tier Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-067-client-ltv-loyalty-engine.md)
- [`[F-006] Margin, Tax & Profit Simulator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-006-margin-tax-profit-simulator.md)
- [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
