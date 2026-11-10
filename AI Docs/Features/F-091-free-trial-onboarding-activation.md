# [F-091] «7-дневный бесплатный ознакомительный пробный период» (7-Day Free Trial Onboarding & Activation Guard)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.3 (BakeCost PRO Subscription Paywall & Plans)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 0.1 (Onboarding & Authentication)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md), [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Enables new users to activate a full 7-day complimentary trial of their selected PRO plan («Lite PRO» or «Max PRO») with zero upfront billing, guaranteeing that the first charge occurs strictly on day 8 and preventing repeated trial exploitation across identical device or account credentials.

---

## Flow

**Trigger:** Tapping the main CTA `[ ⭐ Try 7 Days Free (...) ]` on [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md).

**Happy Path:**
1. **System:** upon Screen 7.3 mount, verifies the user's trial entitlement flag `isTrialEligible` against the active RuStore ID / Apple ID and KeyStore hardware storage.
2. **System:** if the trial has not been previously consumed, adapts the bottom action button: `[ ⭐ Попробовать 7 дней бесплатно (1 320 ₽/3 мес) ]` alongside reassurance copy: *«Первое списание на 8-й день • Безопасно через СБП • Отмена в 1 клик»*.
3. **User:** taps `[ ⭐ Попробовать 7 дней бесплатно ]`.
4. **System:** initiates the in-app billing flow specifying `trial_period = 7_days` with an upfront charge of $0.00$ ₽.
5. **User:** approves the enrollment via fingerprint / FaceID / RuStore Pay.
6. **System:** receives a signed verification token from the store gateway confirming trial validity until timestamp $T + 7\text{ days}$.
7. **System:** atomically commits to local SQLite: `subscriptionTier: selectedTier`, `isTrialActive: true`, `trialEndsAt: T + 7d`, `proExpiresAt: T + 7d`, `hasUsedTrial: true`.
8. **System:** synchronizes Zustand state, dismisses the modal paywall, and emits a celebration toast: `[ 🎉 Вам открыт полный доступ PRO на 7 дней! ]`.

**Error Paths:**
- Store account already claimed trial previously $\rightarrow$ System: gateway returns `TRIAL_ALREADY_USED`; system flips `isTrialEligible = false`, switches button text to standard checkout `[ ⭐ Pay 1 320 ₽ ]`, and displays informative notice: *«Пробный период уже был использован ранее на этом аккаунте»*.
- Offline network state during tap $\rightarrow$ System: intercepts attempt with toast: *«Для активации 7-дневного бесплатного периода необходимо подключение к сети»*.

**Post-conditions:**
- Application elevates to active PRO subscription tier (Lite PRO or Max PRO).
- `hasUsedTrial: true` flag is securely persisted locally and across user profiles.

---

## Preconditions
- User has an active device session.
- Store billing services (RuStore Billing / StoreKit) are initialized and accessible.

---

## Acceptance Criteria
- [ ] **AC-1 (Trial Eligibility Display):** Eligible users see the explicit CTA text `[ ⭐ Try 7 Days Free (<Price>/<Period>) ]`.
- [ ] **AC-2 (Zero Upfront Charge):** Exactly 0 ₽ is deducted upon trial subscription enrollment (routine bank temporary 1–10 ₽ authorization holds with instant reversal permitted if required by issuer).
- [ ] **AC-3 (Exact 7-Day Duration):** Trial duration equals exactly 168 hours (7 calendar days) from the confirmation moment.
- [ ] **AC-4 (Day 8 Billing Disclosure):** Clear UI copy states that the recurring subscription price will only be billed on day 8 unless cancelled beforehand.
- [ ] **AC-5 (Single-Use Enforcement):** Secondary trial claims on the same store account or hardware ID are strictly prevented at the billing layer.
- [ ] **AC-6 (Full Tier Capability):** 100% of chosen tier features (including unlimited Hands-Free on Max PRO) are available during the trial without functional restrictions.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/paywall-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)
- Trial Ribbon (Block 3, line 70):
  - Gradient banner `bg-gradient-to-r from-amber-500/10 via-amber-400/5 to-transparent border-l-4 border-amber-500`.
  - Copy: *«⭐ 7-day free trial for new users on any plan»*.
- Main Action Button (Block 4.5):
  - Height $\ge 56$ dp, rounded shape `rounded-2xl`, gold gradient `bg-amber-500 hover:bg-amber-600 active:scale-[0.98]`.
  - Reassurance subtext: `text-xs text-neutral-500 dark:text-neutral-400 text-center mt-2`.

---

## Data Contract

```typescript
export interface TrialActivationRequestDTO {
  productId: string;                  // "ru.bakecost.max.months3"
  platform: 'rustore' | 'appstore';
  deviceId: string;
}

export interface TrialActivationResultDTO {
  success: boolean;
  isTrialActive: boolean;
  trialStartedAt: string;             // ISO 8601
  trialEndsAt: string;                // ISO 8601
  firstBillingDate: string;           // ISO 8601
  tier: 'lite_pro' | 'max_pro';
}
```

---

## Out of Scope
- Subsequent day 8 recurring rebill processing (orchestrated by store billing platform).
- Early cancellation of auto-renewal during the trial window — see [[F-094]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-094-auto-renewal-cancellation-soft-degradation.md).

---

## Technical Notes
- `hasUsedTrial` is mirrored into `expo-secure-store` to prevent trial reset upon app uninstalls on identical hardware.
- Offline grace verification maintains local fallback timestamps until network reconnects.

---

## Related
- `ai_docs/screens/paywall-screen.md`
- `[F-090] Subscription Tier Matrix & Period Configurator`
- `[F-092] PRO Subscription Checkout & In-App Payment Gateway`
- `[F-094] Auto-Renewal Management & Soft Cancellation Flow`
