# [F-093] «Апгрейд тарифного плана с пропорциональным зачетом неиспользованных дней» (Prorated Subscription Tier Upgrade Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.3 (BakeCost PRO Subscription Paywall & Plans)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 5.1 (Hands-Free Kitchen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)

---

## Intent
Enforces an equitable, mathematically precise, and transparent upgrade mechanism allowing bakers to level up their subscription tier («Lite PRO» $\rightarrow$ «Max PRO») or extend to a quarterly cadence (1 month $\rightarrow$ 3 months) by automatically computing the monetary value of remaining paid days on their active plan (Prorated Credit) and offsetting that sum against the higher tier price, safeguarding customer funds from double-charging.

---

---

## Flow

**Trigger 1:** Selecting the «Max PRO» card by a baker currently subscribed to «Lite PRO» on [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md).  
**Trigger 2:** Reaching the 30-minute daily Hands-Free limit on Lite PRO (tapping `[ Unlock Unlimited in Max PRO ]` on [Screen 5.1]).

**Happy Path (Scenario A: Native Store In-App Time Proration Mode):**
1. **User:** holds an active «Lite PRO — 1 Month» subscription ($290.00$ ₽) purchased 10 days ago (20 days remaining out of 30).
2. **User:** opens Paywall and clicks `Max PRO — 1 Month` ($490.00$ ₽/mo).
3. **System:** retrieves active subscription parameters and computes equivalent bonus credit:
   $$\text{Credit} = 290 \times \frac{20}{30} = 193.33 \text{ ₽}$$
   $$\text{BonusDays} = \text{round}\left(20 \times \frac{290}{490}\right) = +12 \text{ days}$$
4. **System:** renders the informative Proration Strip:
   * *«💡 Active Lite PRO (20 days remaining): Converted into +12 bonus days. You will receive 42 days of Max PRO instead of 30!»*.
5. **System:** adapts the bottom CTA label:
   * `[ ⭐ Upgrade to Max PRO for 490 ₽ (42 Days Access) ]`.
6. **User:** authorizes standard Max PRO SKU checkout in RuStore In-App Billing / StoreKit.
7. **System:** grants «Max PRO» tier for **42 total days** (30 regular days + 12 bonus days).
8. **System:** syncs bakery state across SQLite and Zustand, issuing an celebratory badge: `[ 👑 Max PRO tier active for 42 days! ]`.

**Happy Path (Scenario B: Alternative SBP Pay Delta Settlement):**
1. **User:** in payment mode selector taps `[ Pay Delta for 20 Days via SBP (133.33 ₽) ]`.
2. **System:** calculates net difference for the remaining 20 days:
   $$\text{DeltaRub} = (490 - 290) \times \frac{20}{30} = 200 \times 0.6667 = \mathbf{133.33 \text{ ₽}} \rightarrow 134 \text{ ₽}$$
3. **System:** generates a one-time dynamic SBP B2C QR / deep-link invoice (single acquirer order, leaving current store subscription active).
4. **User:** authorizes $134$ ₽ transfer in their banking app via SBP in 1 tap.
5. **System:** catches instant payment webhook, upgrades local license to Max PRO for remaining 20 days, and configures deferred tier upgrade (`ProrationMode.DEFERRED`) in the store for next month's renewal.

**Error Paths:**
- Active plan expires today ($<24$ hours remaining) $\rightarrow$ System: bonus days not accrued, standard 30-day period billed.
- SBP transfer timeout $\rightarrow$ System: retains active Lite PRO status without interrupting kitchen workflow.
- Selecting a downgrade tier («Max PRO» $\rightarrow$ «Lite PRO») $\rightarrow$ System: informs user that downgrade takes effect after current Max PRO billing period ends.

**Post-conditions:**
- User elevated to Max PRO without losing any previously paid money.
- Local SQLite persists extended expiration timestamp and scheduled renewal state.

---

## Preconditions
- User owns a paid active subscription (`subscriptionTier !== 'free'`).
- Target product represents an upgrade in tier or duration.

---

## Acceptance Criteria
- [ ] **AC-1 (Default Time Proration):** Upgrading from Lite PRO to Max PRO via native store billing converts unused days into bonus Max PRO days via: $\text{BonusDays} = \text{round}(\text{DaysLeft} \times (\text{PriceLite} / \text{PriceMax}))$.
- [ ] **AC-2 (Proration Strip Clarity):** UI explicitly indicates: *«Credited as +N bonus days. You get X days of Max PRO instead of 30!»*.
- [ ] **AC-3 (Optional SBP Delta Payment):** Bakers can opt to pay only the prorated ruble difference for remaining days of the current month via SBP without re-paying for a full month.
- [ ] **AC-4 (Seamless Auto-Renewal Retargeting):** Following SBP delta payment, the next store renewal seamlessly bills the higher Max PRO rate.
- [ ] **AC-5 (Real-time Zustand Sync):** Tier elevation and Hands-Free unlimited unlock apply instantly without app relaunch.
- [ ] **AC-6 (Kitchen UI Ergonomics):** Upgrade mode toggle satisfies minimum touch target size of $48 \times 48$ dp.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/paywall-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)
- Proration Strip (Block 4.4, lines 104–106):
  - Container: `p-3.5 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-700/60 mb-4`.
  - Copy: *«💡 Active Lite PRO (20 days remaining): Credited as +12 bonus days (42 days Max PRO total)»*.
- Upgrade Mode Selector:
  - Option 1: `(●) Pay 490 ₽ in RuStore (+12 bonus days, 42 days total)`.
  - Option 2: `( ) Pay only 134 ₽ for remainder of month via SBP`.

---

## Data Contract

```typescript
export interface ActiveSubscriptionInfo {
  tier: 'lite_pro' | 'max_pro';
  period: 'month_1' | 'months_3';
  activeUntil: string;                // ISO 8601
  autoRenew: boolean;
  daysRemaining: number;              // 20
  originalPriceRub: number;           // 290.00
  proratedCreditRub: number;          // 193.33
}

export interface UpgradeCalculationResultDTO {
  targetProductId: string;            // "ru.bakecost.max.month1"
  targetPriceRub: number;             // 490.00
  proratedCreditRub: number;          // 193.33
  amountToPayRub: number;             // 296.67 -> rounded 297.00
  newPeriodDays: number;              // 30
}
```

---

## Out of Scope
- Direct money refunds upon cancellation — see [[F-095]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-095-instant-sbp-net-settlement-refund.md).
- Initial new user free trial activation — see [[F-091]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-091-free-trial-onboarding-activation.md).

---

## Technical Notes
- In environments where store SDKs restrict dynamic price overrides on subscriptions, `Time Proration` mode serves as fallback (translating remaining balance into bonus Max PRO days).

---

## Related
- `ai_docs/screens/paywall-screen.md`
- `[F-084] Bakery PRO Subscription Status & License Management Hub`
- `[F-090] Subscription Tier Matrix & Period Configurator`
- `[F-092] PRO Subscription Checkout & In-App Payment Gateway`
