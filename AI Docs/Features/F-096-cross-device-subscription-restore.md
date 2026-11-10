# [F-096] «Восстановление покупок и кросс-девайсная синхронизация лицензии» (Cross-Device Subscription & Purchase Restore Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.3 (BakeCost PRO Subscription Paywall & Plans)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 0.1 (Onboarding & Authentication)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md), [Screen 7.2 (Cloud Backup)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)

---

## Intent
Enables bakers to restore their paid BakeCost PRO subscription in 1 tap when purchasing a new smartphone, performing a factory reset, or reinstalling the application without double-charging, by querying the store's active purchase ledger (RuStore / App Store) and refreshing local SQLite license records.

---

## Flow

**Trigger:** Tapping `[ Restore ]` in the top right header of [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md).

**Happy Path:**
1. **User:** taps `[ Restore ]` in the paywall modal header.
2. **System:** triggers header activity indicator (`isRestoringPurchases = true`) and locks UI interactions.
3. **System:** dispatches verified call to native billing client: `SubscriptionService.restorePurchases()`.
4. **Billing Client (RuStore / StoreKit):** queries store servers for the active operating system user account (RuStore ID / Apple ID).
5. **System:** retrieves active transactions array and identifies valid active plan (e.g. `ru.bakecost.max.months3` expiring on 2026-12-25).
6. **System:** verifies receipt digital signature and updates SQLite atomically:
   - `subscriptionTier: 'max_pro'`;
   - `proExpiresAt: '2026-12-25T00:00:00Z'`;
   - `autoRenew: true`.
7. **System:** synchronously broadcasts state update via Zustand.
8. **System:** dismisses paywall modal and confirms via toast: `[ ✅ Max PRO subscription successfully restored until 2026-12-25 ]`.

**Error Paths:**
- No active subscriptions associated with store account $\rightarrow$ System: maintains Free status and shows friendly guidance: *«Активных подписок не обнаружено. Убедитесь, что вы авторизованы в RuStore / App Store или в аккаунте BakeCost, с которого совершалась покупка»*.
- No internet connection $\rightarrow$ System: warns: *«Для проверки и восстановления покупок требуется подключение к сети»*.
- Gateway communication timeout $\rightarrow$ System: advises baker to retry in a moment.

**Post-conditions:**
- Local SQLite database stores verified subscription token.
- All professional features unlock on the new device immediately.

---

## Preconditions
- Device is connected to the Internet.
- User is logged into their respective application store account on device.

---

## Acceptance Criteria
- [ ] **AC-1 (Header Button Ergonomics):** `[ Restore ]` button is permanently visible in top-right header with touch area $\ge 48 \times 48$ dp.
- [ ] **AC-2 (Zero Charge Guarantee):** Restore call strictly queries existing entitlements without generating charges or duplicate transactions.
- [ ] **AC-3 (Signature Validation):** Restored purchase tokens undergo standard cryptographic signature checks.
- [ ] **AC-4 (Reactive UI Synchronization):** Successfully restored licenses propagate across all active screens in real time without app reboot.
- [ ] **AC-5 (Clear Empty State Feedback):** If no purchases exist, an empathetic prompt advises verifying store account credentials.
- [ ] **AC-6 (Kitchen UI Fluidity):** Header loading state uses a minimal spinner without shifting surrounding header elements.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/paywall-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)
- Modal Header (Block 4.1):
  - Left Close Button: `[ ✕ Закрыть ]` (`text-sm text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 p-2`).
  - Centered Title: *«BakeCost PRO»* (16 sp, font-bold).
  - Right Action: `[ Restore ]` (`text-sm font-semibold text-amber-600 dark:text-amber-400 p-2 active:opacity-60`).

---

## Data Contract

```typescript
export interface RestorePurchasesResultDTO {
  success: boolean;
  hasActiveSubscription: boolean;
  restoredTier?: 'lite_pro' | 'max_pro';
  restoredPeriod?: 'month_1' | 'months_3';
  expiresAt?: string;                 // ISO 8601
  autoRenew?: boolean;
  message: string;
}
```

---

## Out of Scope
- Direct cross-platform entitlement transfers between conflicting ecosystems (Google Play $\leftrightarrow$ Apple App Store) without cloud profile binding.
- Restoring local recipe database backups — see [[F-087]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md) and [[F-088]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-088-offline-local-db-export-document-picker-restore.md).

---

## Technical Notes
- Mandated by Apple App Store Review Guidelines (Guideline 3.1.1) and RuStore In-App Purchase policies: a visible and functional «Restore Purchases» trigger is required for paywall compliance.

---

## Related
- `ai_docs/screens/paywall-screen.md`
- `[F-084] Bakery PRO Subscription Status & License Management Hub`
- `[F-090] Subscription Tier Matrix & Period Configurator`
- `[F-092] PRO Subscription Checkout & In-App Payment Gateway`
