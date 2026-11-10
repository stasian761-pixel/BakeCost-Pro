# [F-095] «Мгновенный возврат средств через СБП по принципу котлового клиринга» (Instant SBP Refund via Net Settlement Clearing)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.3 (BakeCost PRO Subscription Paywall & Plans)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 0.1 (Onboarding & Authentication)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)

---

## Intent
Equips bakers with a reliable financial safeguard and an unconditional 48-hour Money-Back Guarantee from transaction timestamp, transferring funds to the customer's bank account via the Fast Payment System (SBP) within 10–30 seconds through automated net settlement from the merchant's daily subscription rolling balance without multi-day banking delays.

---

---

## Flow

**Trigger:** Tapping `[ Request Refund ]` within active subscription controls on [Screen 7.3] or initiating support chat within the first 48 hours post-charge.

**Happy Path (Scenario 1: Official In-App Refund via RuStore Billing / SBP):**
1. **User:** taps `[ Request Refund ]`.
2. **System:** validates guarantee window: transaction occurred under 48 hours ago (`hoursSincePurchase <= 48`).
3. **System:** displays the refund modal window offering payout destination options:
   - **Option 1:** `(●) Refund to original bank / SBP card (1 320 ₽)` — processed via certified RuStore gateway.
   - **Option 2:** `( ) Credit to internal BakeCost balance (+10% bonus = 1 452 ₽)` — retained for future Lite PRO or S3 backups.
4. **User:** picks Option 1 and taps `[ Подтвердить возврат через СБП ]`.
5. **System:** invokes official method `RuStoreBillingClient.refundPurchase(purchaseToken)` (or Server-to-Server API RuStore Pay).
6. **RuStore Pay Gateway:** reverses the original payment instrument (SBP account or national MIR card) and automatically revokes the store subscription token.
7. **System:** receives `REFUND_SUCCESS` acknowledgement within minutes.
8. **System:** user receives incoming banking push notification.
9. **System:** locally in SQLite switches tier to Free (preserving 100% of custom recipes) and confirms: `[ 💸 Refund of 1 320 ₽ successfully dispatched to your bank ]`.

**Happy Path (Scenario 2: Crediting Internal BakeCost Balance with +10% Bonus):**
1. **User:** inside the refund modal chooses Option 2: `[ Credit to Internal Balance (+10% bonus) ]`.
2. **System:** cancels recurring renewal in RuStore without withdrawing funds from acquiring balance, and credits purchase total with a $10\%$ bonus ($1\,320 + 132 = 1\,452.00$ ₽) to user's `internalStoreBalanceRub`.
3. **System:** updates profile balance badge in real-time: `[ 💰 In-App Balance: 1 452 ₽ ]`.
4. **User:** can spend this store credit at any time to purchase «Lite PRO» ($290$ ₽/mo), additional S3 cloud snapshot quotas, or OCR receipt packages without bank card interactions.

**Error Paths:**
- Purchase age exceeds 48 hours $\rightarrow$ System: advises that automated 1-click refund window has expired and offers support ticket routing for prorated review.
- Network communication timeout $\rightarrow$ System: queues request locally and retries in background.

**Post-conditions:**
- Bank refund: money reversed via RuStore Pay, subscription token cancelled in store.
- Internal balance refund: 110% store credit deposited, funds retained inside ecosystem.
- Baker's culinary database (recipes, pantry, clients) remains 100% untouched.

---

## Preconditions
- Purchase was executed within the past 48 hours.
- Transaction is registered in RuStore Billing or payment gateway.

---

## Acceptance Criteria
- [ ] **AC-1 (Official RuStore Pay API):** Bank refunds process strictly through the certified `RuStoreBillingClient.refundPurchase()` API ensuring automatic store token revocation.
- [ ] **AC-2 (Bank vs Store Credit Choice):** Refund UI provides clear options: reverse to original bank/SBP card or deposit to BakeCost internal credit.
- [ ] **AC-3 (+10% In-App Credit Incentive):** Selecting internal balance yields an extra $10\%$ bonus credit rewarding customer retention.
- [ ] **AC-4 (Store Credit Utility):** In-app balance can be applied towards Lite PRO, Max PRO, or S3 cloud backup storage.
- [ ] **AC-5 (48-Hour Guarantee Rule):** Automated 1-click refund trigger is available strictly within 48 hours of billing.
- [ ] **AC-6 (Recipe Data Protection):** Reverting to Free preserves 100% of existing recipes, pantry items, and order records.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/paywall-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)
- Refund Modal Window:
  - Amount: prominent 24 sp text `text-neutral-900 dark:text-neutral-50 font-bold`.
  - Radio Option 1: `(●) Refund to bank account via SBP / card (1 320 ₽)` — bank icon.
  - Radio Option 2: `( ) Credit to BakeCost balance (1 452 ₽, save +132 ₽)` — gold `+10% BONUS` tag.
  - Action Button: `h-12 rounded-xl bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold`.

---

## Data Contract

```typescript
export interface SbpRefundRequestDTO {
  orderId: string;
  purchaseToken: string;
  refundAmountRub: number;            // 1320.00
  recipientPhone: string;             // "+79991234567"
  recipientBankId: string;            // "tinkoff"
}

export interface SbpRefundResultDTO {
  success: boolean;
  refundTransactionId: string;        // "sbp_payout_987654321"
  refundAmountRub: number;
  clearingMethod: 'net_settlement_rolling_balance';
  settledAt: string;                  // ISO 8601
  status: 'SETTLED' | 'QUEUED' | 'REJECTED';
  revertedTier: 'free';
}
```

---

## Out of Scope
- Direct refunds for Apple StoreKit purchases (governed strictly by Apple Support workflows).
- Dispute handling for fraudulent chargeback claims.

---

## Technical Notes
- Conforms to RuStore Billing API standard `refundPurchase` specifications initiating refunds within active merchant processing windows.
- SBP B2C payouts interface with merchant APIs (T-Bank / CloudPayments API) secured via mTLS and RSA-SHA256 request signing.

---

## Related
- `ai_docs/screens/paywall-screen.md`
- `[F-011] SBP Direct Payment & Deposit Flow`
- `[F-092] PRO Subscription Checkout & In-App Payment Gateway`
- `[F-094] Auto-Renewal Management & Soft Cancellation Flow`
