# [F-092] «Оформление подписки через RuStore In-App Billing / СБП и StoreKit» (PRO Subscription Checkout & In-App Payment Gateway)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.3 (BakeCost PRO Subscription Paywall & Plans)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 5.2 (Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)

---

## Intent
Delivers a secure, frictionless in-app purchase and subscription renewal pipeline for «Lite PRO» and «Max PRO» tiers via domestic and global payment gateways (RuStore In-App Billing featuring 1-tap Fast Payment System / SBP, Mir Pay, T-Pay, and national MIR cards on Android; Apple StoreKit 2 on iOS), backed by instantaneous cryptographic receipt verification and real-time tier elevation without requiring app restarts.

---

## Flow

**Trigger:** Tapping the primary action button `[ ⭐ Pay <Amount> ₽ ]` or reaching the end of the 7-day trial.

**Happy Path:**
1. **User:** taps the checkout CTA for their selected plan (e.g. `Max PRO — 3 Months` for $1\,320.00$ ₽).
2. **System:** transitions button to processing state (`isProcessingPayment = true`, activity spinner, double-tap prevention).
3. **System:** delegates to the unified facade `SubscriptionService.purchase(productId)` (RuStore Billing SDK for Android or StoreKit 2 for iOS).
4. **System:** opens native payment sheet: baker selects their preferred method (SBP, Mir Pay, T-Pay, or linked card).
5. **User:** authorizes payment via biometric authentication or within their mobile banking application.
6. **System:** captures the store gateway callback containing cryptographic receipt payload (`PurchaseToken`, `Signature`, `OrderId`).
7. **System:** validates the digital signature locally or via lightweight verification worker confirming authenticity.
8. **System:** atomically records active license in local SQLite:
   - `subscriptionTier: 'max_pro'`;
   - `billingPeriod: 'months_3'`;
   - `proExpiresAt: T + 90d`;
   - `autoRenew: true`;
   - `purchaseToken: <token>`.
9. **System:** syncs Zustand state, dismisses the modal paywall, and displays a celebratory confirmation toast: `[ ⭐ Тариф Max PRO активирован на 3 месяца! ]`.

**Error Paths:**
- User dismisses banking modal or clicks back $\rightarrow$ System: resets spinner `isProcessingPayment = false`, preserves selected product, and displays reassuring prompt: *«Оплата отменена. Вы можете завершить оформление в любой момент»*.
- Insufficient bank balance / card declined $\rightarrow$ System: presents native alert: *«Не удалось списать средства. Пожалуйста, проверьте баланс карты или выберите другой способ оплаты через СБП»*.
- Network glitch during post-charge receipt validation $\rightarrow$ System: enqueues receipt in local `pending_purchases` table and immediately grants 72-hour offline Grace Period, preventing culinary disruption while resolving background verification.

**Post-conditions:**
- User account is marked PRO across local SQLite and volatile state.
- SBP quotes lose watermark, S3 auto-backup unlocks, and Hands-Free time constraints are elevated.

---

## Preconditions
- Device maintains active internet connectivity.
- Up-to-date store billing infrastructure (RuStore / App Store) is present on device.

---

## Acceptance Criteria
- [ ] **AC-1 (SBP & Russian Cards Support):** Android RuStore flow guarantees 1-tap checkout via SBP, Mir Pay, T-Pay, and MIR credit/debit cards.
- [ ] **AC-2 (Double-Charge Protection):** Multiple clicks on checkout CTA during in-flight operations are strictly debounced and locked.
- [ ] **AC-3 (Cryptographic Signature Check):** Every incoming store purchase receipt undergoes cryptographic signature validation prior to database commit.
- [ ] **AC-4 (Atomic License Persistence):** License level, expiry date, and token are written to SQLite within an ACID database transaction.
- [ ] **AC-5 (Real-Time Entitlement Update):** PRO feature access (Hands-Free, S3, quotes) activates instantly without app restart.
- [ ] **AC-6 (Kitchen UI Feedback):** Successful checkout triggers haptic feedback (Success Notification) and celebratory visual confirmation.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/paywall-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)
- In-flight Processing State:
  - CTA button disabled: `opacity-70 cursor-not-allowed`.
  - Inside button: centered white `ActivityIndicator` alongside label *«Connecting to bank...»*.
- Payment Security Footer (Block 4.5, lines 111–112):
  - Lock icon `lucide: ShieldCheck` in emerald/amber hue.
  - Disclaimer: *«🔒 Bank-grade security guaranteed by Bank of Russia • Terms • Privacy»*.

---

## Data Contract

```typescript
export interface PurchaseCheckoutRequestDTO {
  productId: string;                  // "ru.bakecost.max.months3"
  paymentMethod: 'sbp' | 'card' | 'storekit';
  isProratedUpgrade?: boolean;
}

export interface PurchaseReceiptValidationDTO {
  orderId: string;
  purchaseToken: string;
  signature: string;
  productId: string;
  purchasedAt: string;                // ISO 8601
  expiresAt: string;                  // ISO 8601
  autoRenew: boolean;
}

export interface CheckoutResultDTO {
  success: boolean;
  tier: 'lite_pro' | 'max_pro';
  period: 'month_1' | 'months_3';
  expiresAt: string;
  errorCode?: 'USER_CANCELLED' | 'INSUFFICIENT_FUNDS' | 'NETWORK_ERROR' | 'INVALID_SIGNATURE';
}
```

---

## Out of Scope
- Proration credit calculation for tier upgrades — see [[F-093]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-093-prorated-tier-upgrade-engine.md).
- Instant refund processing — see [[F-095]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-095-instant-sbp-net-settlement-refund.md).

---

## Technical Notes
- Implements `SubscriptionService` abstraction under `Develop/Architecture/billing-facade.md` shielding Android RuStore Billing and iOS StoreKit 2 logic behind clean TypeScript APIs.
- Temporary network failures post-charge activate the 72-hour Grace Period specified in [[F-084]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-084-bakery-subscription-status-license-hub.md).

---

## Related
- `ai_docs/screens/paywall-screen.md`
- `[F-084] Bakery PRO Subscription Status & License Management Hub`
- `[F-090] Subscription Tier Matrix & Period Configurator`
- `[F-093] Prorated Subscription Tier Upgrade Engine`
- `[F-095] Instant SBP Refund via Net Settlement Clearing`
