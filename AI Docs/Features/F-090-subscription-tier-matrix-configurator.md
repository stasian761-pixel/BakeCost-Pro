# [F-090] «Тарифная матрица и интерактивный конфигуратор планов подписки» (Subscription Tier Matrix & Period Configurator)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.3 (BakeCost PRO Subscription Paywall & Plans)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 5.1 (Hands-Free Kitchen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Provides bakers with a clear, interactive visual interface to evaluate and contrast the capabilities of the Free starter tier against professional plans («Lite PRO» and «Max PRO»), and to seamlessly switch between billing intervals (1 month vs 3 months with a 10% discount) with real-time monthly cost breakdown and dynamic savings indicators.

---

## Flow

**Trigger:** Opening [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md) via any gateway (Dashboard banner, recipe limits, watermark removal, settings).

**Happy Path:**
1. **User:** opens the paywall screen.
2. **System:** fetches the active subscription products and renders the comprehensive feature matrix comparing Free, Lite PRO, and Max PRO.
3. **System:** preselects the most popular tier by default — `Max PRO — 3 Months` (10% discount at $1\,320.00$ ₽, equivalent to $440.00$ ₽/mo, saving $150$ ₽).
4. **User:** taps another plan card (e.g. `Lite PRO — 1 Month` for $290.00$ ₽).
5. **System:** shifts the radio selector, updates `selectedProductId: "ru.bakecost.lite.month1"`, recalculates the dynamic CTA button price, and highlights the 30-min daily Hands-Free voice cap.
6. **User:** selects `Lite PRO — 3 Months` ($780.00$ ₽).
7. **System:** reveals the savings pill («Экономия 90 ₽, 260 ₽/мес») and updates the target checkout button accordingly.

**Error Paths:**
- Store catalog dynamic fetch failure $\rightarrow$ System: immediately activates the bundled local fallback catalog (290 ₽, 780 ₽, 490 ₽, 1 320 ₽) avoiding UI freeze or crash.
- Attempting to select a plan identical to the user's currently active subscription $\rightarrow$ System: tags the card with `[ CURRENT PLAN ]` and disables redundant repurchasing of the same period, offering renewal or tier upgrade instead.

**Post-conditions:**
- `selectedProductId` is established in the active `PaywallState`.
- The adaptive checkout CTA reflects the chosen product's exact pricing and billing terms.

---

## Preconditions
- Screen 7.3 is presented modally in the application.
- Current user subscription state is loaded into memory.

---

## Acceptance Criteria
- [ ] **AC-1 (Matrix Completeness):** The comparison table itemizes: «Recipe Catalog», «Pantry Inventory», «Quotes for Max», «S3 Cloud Backup», «Receipt OCR», and «Hands-Free Кухня» with specific limits for Free, Lite PRO, and Max PRO.
- [ ] **AC-2 (Product Options):** Four distinct subscription cards are accessible: Lite PRO 1 Mo (290 ₽), Lite PRO 3 Mos (780 ₽), Max PRO 1 Mo (490 ₽), Max PRO 3 Mos (1 320 ₽).
- [ ] **AC-3 (10% Quarterly Discount):** 3-month options explicitly display the 10% discount badge, computed monthly rate (260 ₽/mo and 440 ₽/mo), and absolute savings (90 ₽ and 150 ₽).
- [ ] **AC-4 (Default Pre-selection):** `Max PRO — 3 Months (Hit 🔥)` is selected by default on initial render.
- [ ] **AC-5 (Reactive CTA Sync):** Selecting any card dynamically updates the price and label on the bottom action button.
- [ ] **AC-6 (Kitchen UI Ergonomics):** Each plan card has a touch target height of at least 64 dp and radio buttons have an active area of at least $48 \times 48$ dp.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/paywall-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)
- Comparison Table (Block 4.2):
  - Rounded container `rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden mb-6`.
  - Header column highlighted with gold accent for Max PRO `bg-amber-500/10 text-amber-600 font-bold`.
- Product Selection Cards (Block 4.3):
  - Unselected: `border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900`.
  - Selected: `border-2 border-amber-500 bg-amber-500/5 dark:bg-amber-500/10 shadow-sm`.
  - «HIT 🔥» Badge: `px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold tracking-wide uppercase`.

---

## Data Contract

```typescript
export type SubscriptionTierType = 'free' | 'lite_pro' | 'max_pro';
export type BillingPeriod = 'month_1' | 'months_3';

export interface SubscriptionProductItem {
  id: string;                         // "ru.bakecost.max.months3"
  tier: 'lite_pro' | 'max_pro';
  period: BillingPeriod;
  title: string;                      // "3 Months Max PRO"
  priceRub: number;                   // 1320.00
  basePriceRub: number;               // 1470.00 (without discount)
  discountPercent: number;            // 10
  equivalentMonthlyPriceRub: number;  // 440.00
  handsFreeDailyLimitMinutes: number; // 30 for lite_pro, -1 (unlimited) for max_pro
  hasFreeTrial: boolean;              // true
  trialDays: number;                  // 7
}

export interface PaywallSelectionDTO {
  selectedProductId: string;
  selectedTier: SubscriptionTierType;
  selectedPeriod: BillingPeriod;
  priceToChargeRub: number;
}
```

---

## Out of Scope
- Processing in-app purchase transactions via payment gateways — see [[F-092]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-092-subscription-inapp-checkout-processing.md).
- Calculating prorated credit when upgrading active subscriptions — see [[F-093]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-093-prorated-tier-upgrade-engine.md).

---

## Technical Notes
- Prices are formatted in Russian Rubles (`₽`) with non-breaking spaces for thousands separator (`1 320.00 ₽`).
- Product SKUs strictly conform to registered identifiers in RuStore Billing and Apple App Store Connect.

---

## Related
- `ai_docs/screens/paywall-screen.md`
- `[F-084] Bakery PRO Subscription Status & License Management Hub`
- `[F-091] 7-Day Free Trial Onboarding & Activation Guard`
- `[F-092] PRO Subscription Checkout & In-App Payment Gateway`
