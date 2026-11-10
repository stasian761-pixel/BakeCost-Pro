# [F-084] «Мониторинг статуса подписки BakeCost PRO и управление тарифным планом» (Bakery PRO Subscription Status & License Management Hub)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 7.3 (BakeCost PRO Subscription Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md), [Screen 1.1 (Daily Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Maintains continuous visual monitoring over the pastry chef's monetization tier (Free, Lite PRO, or Max PRO), explicit expiration dates, and 72-hour offline grace period status, delivering a frictionless 1-tap transition to renewal, plan switching, or upgrade options on [Screen 7.3 Paywall].

---

## Flow

**Trigger 1:** Loading [ Экран 7.1 ] (validating local SQLite license token against device monotonic time).  
**Trigger 2:** Tapping button `[ Продлить ]` (on active PRO subscription) or `[ Перейти на PRO ⭐ ]` (on Free starter plan) in the brand profile card.

**Happy Path 1 (User with Active PRO Subscription):**
1. **User:** opens [ Экран 7.1 ].
2. **System:** reads license state from encrypted local storage: `subscriptionTier: 'pro'`, `planName: 'Max PRO'`, `proExpiresAt: '2027-09-22T00:00:00Z'`.
3. **System:** renders in profile header a gold/green pill `⭐ PRO ACTIVE` accompanied by expiration notice:
   * *«PRO Subscription: active until 22.09.2027»*.
4. **User:** taps `[ Продлить ]` to extend billing period or upgrade plans.
5. **System:** triggers modal transition to [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md) passing entry context `source=settings_profile`.
6. **User:** selects 3-month renewal with 10% discount and completes payment via SBP / RuStore.
7. **System:** returns user to Settings, reactively updates expiration timestamp in Zustand state, and renders confirmation badge: `[ Подписка продлена до 22.12.2027 ]`.

**Happy Path 2 (User on Free Starter Plan):**
1. **User:** currently operates on the baseline tier (`subscriptionTier: 'free'`).
2. **System:** renders neutral gray badge `🆓 FREE TIER` and high-contrast CTA `[ Перейти на PRO ⭐ ]`.
3. **User:** taps `[ Перейти на PRO ⭐ ]`.
4. **System:** opens [ Экран 7.3 ], presenting advantages of "Lite PRO" ($290$ ₽/mo) and "Max PRO" ($490$ ₽/mo) including a 7-day free trial.

**Error Paths:**
- License expired while device operates offline in commercial kitchen $\rightarrow$ System: automatically activates a 72-hour Grace Period without displaying blocking modals or interrupting calculations; an unobtrusive amber pill displays in the profile header: `⚠️ Grace period: 48h remaining to confirm subscription`.
- Grace period expires without internet reconnection $\rightarrow$ System: applies a strict **Soft Degradation Policy**: local costing calculations, recipe catalog, past orders, and CRM records are **never locked or deleted**; bakers can freely open, calculate, and edit all existing formulas (even if $> 5$), but adding new items beyond the Free quota (up to 5 cakes, 20 ingredients) is locked, and automated S3 cloud backups are suspended.
- Network gateway timeout during renewal $\rightarrow$ System: retains existing local license status without disrupting access.

**Post-conditions:**
- Verified subscription status is displayed in Screen 7.1 header.
- Gated modules (quote watermark removal, S3 auto-backup, unlimited voice assistant) synchronously adjust authorization rules.

---

## Preconditions
- Screen 7.1 is active in the application.

---

## Acceptance Criteria
- [ ] **AC-1 (Clear Status Differentiation):** Profile header explicitly indicates one of three states: `⭐ PRO ACTIVE`, `⚠️ GRACE PERIOD`, or `🆓 FREE TIER`.
- [ ] **AC-2 (Accurate Expiration Display):** Displays the exact expiration date for active subscriptions formatted as DD.MM.YYYY.
- [ ] **AC-3 (Non-Blocking 72-Hour Grace Period):** If offline when subscription expires, the app avoids intrusive blocking modals, maintaining full PRO features and presenting a gentle amber badge `⚠️ Grace period: N hours remaining`.
- [ ] **AC-4 (Contextual Paywall Bridge):** Both `[ Продлить ]` and `[ Перейти на PRO ⭐ ]` buttons navigate to modal [ Экран 7.3 ] with entry tracking `source=settings_profile`.
- [ ] **AC-5 (Reactive UI Synchronization):** Upon returning from checkout, the updated plan status reflects immediately without requiring an application restart.
- [ ] **AC-6 (Kitchen Ergonomics):** The subscription CTA button features an enlarged touch target of at least $48 \times 48$ dp with high-contrast amber styling.
- [ ] **AC-7 (Soft Degradation Policy):** Downgrading to the Free plan leaves existing recipes, customer history, and food cost calculations 100% operational; restricts only the addition of new items exceeding Free quotas (5 desserts, 20 ingredients) and disables automated S3 cloud sync.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- Section 1: Bakery Brand Profile Card (Block 4.1):
  - Status container: `flex-row items-center justify-between pt-2 mt-2 border-t border-neutral-100 dark:border-neutral-700/60`.
  - PRO pill badge: `px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-bold`.
  - Expiry label: `text-xs text-neutral-600 dark:text-neutral-400 font-medium`.
  - Renewal action: `h-8 px-3 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold items-center justify-center ml-2`.

---

## Data Contract

```typescript
export type SubscriptionTierType = 'free' | 'lite_pro' | 'max_pro';

export interface SubscriptionStatusDTO {
  tier: SubscriptionTierType;         // 'max_pro'
  isActive: boolean;                  // true
  expiresAt?: string;                 // "2027-09-22T00:00:00Z"
  isGracePeriod: boolean;             // false
  gracePeriodEndsAt?: string;         // ISO 8601
  autoRenew: boolean;                 // true
}

export interface LicenseValidationResultDTO {
  valid: boolean;
  tier: SubscriptionTierType;
  requiresNetworkCheck: boolean;
  daysRemaining: number;
}
```

---

## Out of Scope
- Payment processing via RuStore In-App Billing or SBP gateway — covered under [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md).
- Prorated credit calculation during tier switching — covered under [ Экран 7.3 ].
- SBP refund mechanisms — covered under [ Экран 7.3 ].

---

## Technical Notes
- Subscription status is cached in secure keychain storage via `expo-secure-store` to prevent client clock manipulation.
- License evaluation compares monotonic hardware `uptime` to detect manual clock rollbacks.

---

## Related
- [`[F-027] Pantry Free Tier Quota & PRO Paywall Trigger`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-027-pantry-quota-pro-paywall-trigger.md)
- [`[F-057] Watermark Viral Growth Loop & PRO Custom Branding Shield`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-057-quote-watermark-branding-guard.md)
- [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- [Screen 7.3 (BakeCost PRO Subscription Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)
