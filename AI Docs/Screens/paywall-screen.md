# Screen 7.3. BakeCost PRO Subscription Paywall & Plans

> **Status:** Approved (Specification & UI Wireframe)  
> **Date:** September 2026 (Updated)  
> **Section:** Screens (Section 7: Settings, Backup & Monetization)  
> **Expo Router Route:** `app/(modals)/paywall.tsx` (Modal Purchase & Subscription Window)  
> **Purpose:** Core monetization gateway of the mobile application. Showcases a tiered premium lineup (**Lite PRO** and **Max PRO**), allows choosing billing intervals (1 month or 3 months with a 10% discount), provides a 7-day free trial for new users, enforces a transparent cancellation model, instant refunds (via SBP netting out of the daily subscriber rolling balance), and prorated upgrades (Prorated Credit).

---

## 1. Business Context & Tier Architecture

### 1.1. Plan Lineup (Free vs Lite PRO vs Max PRO)
* **Free Tier (Basic):**
  - Up to 5 desserts and 5 sub-recipes in the catalog;
  - Up to 20 pantry ingredients and packaging materials;
  - Client quotations for Max Messenger display the *«Создано в BakeCost Pro»* watermark;
  - Trial limit for «Hands-Free Kitchen» terminal — 3 minutes per day;
  - Manual local database file export.
* **«Лайт PRO» Plan:**
  - **1 Month:** **$290.00$ ₽ / month**;
  - **3 Months (Quarterly / Seasonal):** **$780.00$ ₽ for 3 months** (**10% discount**, equivalent to $260.00$ ₽/mo);
  - **Functional Scope:** Complete unlimited recipes and pantry items, clean unbranded quotes for Max, automated S3 cloud backups, grocery receipt OCR scanning, **BUT «Hands-Free Kitchen» terminal is capped at 30 minutes per day** (tracked strictly by net active microphone capture time `handsFreeSecondsUsedToday` with automatic midnight 00:00 local time reset).
  - **Free Trial:** **7-day free trial** for new users (billing initiates only on day 8).
* **«Max PRO» Plan (Pastry Studio & High-Volume Bakers):**
  - **1 Month:** **$490.00$ ₽ / month**;
  - **3 Months (Quarterly / Seasonal):** **$1\,320.00$ ₽ for 3 months** (**10% discount**, equivalent to $440.00$ ₽/mo, saving $150$ ₽);
  - **Functional Scope:** All Lite PRO features + **UNLIMITED «Hands-Free Kitchen» terminal** (continuous voice guidance, advanced digital noise filtering for planetary mixers and exhaust hoods, voice memo capture);
  - **Free Trial:** **7-day free trial** for new users.

---

## 2. Financial & Payment Mechanisms

### 2.1. Cancellation, Pause/Freeze & Retention Flow
When a baker taps «Отменить подписку» in settings:
1. **Retention Offer — Subscription Pause/Freeze:** The app first offers a free 30-day or 60-day pause/freeze (ideal for seasonal vacations, illness, or kitchen renovations). Paid days are not lost; the renewal date shifts forward by the paused duration.
2. **Access Retained Through Period End:** If freeze is declined and cancellation proceeds, `autoRenew: false` is recorded in RuStore / StoreKit. All premium features remain fully available **until the end of the paid cycle** (e.g., remaining 20 days).
3. **48-Hour Refund Fork:** If fewer than 48 hours have elapsed since the billing transaction, the baker can alternatively request an immediate full refund.

### 2.2. Refund Mechanics: Official Store Refund & Store Credit Alternative
When a refund is requested within the initial 48 hours:
* **Official Store In-App Refund (RuStore Pay / StoreKit):**
  - Executes official `RuStoreBillingClient.refundPurchase()` API.
  - Automatically reverses the charge to the original SBP account or card within minutes and invalidates the store purchase token.
* **Store Credit Alternative (+10% In-App Bonus):**
  - The baker can choose to convert the refund amount into internal BakeCost Store Credit with an added $+10\%$ bonus (e.g., $1\,452$ ₽ instead of $1\,320$ ₽).
  - Store credit never expires and can be redeemed for Lite PRO renewals ($290$ ₽/mo), extra cloud backup storage, or OCR receipt packs.

### 2.3. Upgrade Mechanics: Time Proration vs SBP Delta Payment
When upgrading from «Лайт PRO» to «Max PRO» or from 1 month to 3 months:
* **Standard In-App Store Mode (Time Proration / Bonus Days):**
  - The baker purchases the standard Max PRO SKU ($490$ ₽).
  - Unused Lite PRO days ($193.33$ ₽ for 20 days) convert automatically into **+12 bonus days of Max PRO**:
    $$\text{BonusDays} = \text{round}\left(20 \times \frac{290}{490}\right) = +12 \text{ days}$$
  - The baker enjoys **42 days** of Max PRO access. This is fully compliant with app store catalog constraints without needing arbitrary dynamic fraction billing.
* **Alternative SBP Pay Delta Payment (Consumable Upgrade):**
  - The baker can opt to pay only the pure difference for the remaining 20 days of the current cycle ($133.33$ ₽) via a one-time dynamic SBP Pay invoice/QR.
  - Max PRO activates immediately for the remaining 20 days, and the subsequent store renewal automatically transitions to Max PRO at $490$ ₽.

---

## 3. ASCII-схема интерфейса (Wireframe)

```
┌──────────────────────────────────────────────────┐
│ [ ✕ Закрыть ]     BakeCost PRO      [Восстановить]│
├──────────────────────────────────────────────────┤
│ ⭐ ВЫБЕРИТЕ ПРОФЕССИОНАЛЬНЫЙ ТАРИФ             │
│ 7 дней бесплатного пробного периода для новых     │
│ пользователей на любом тарифе                    │
├──────────────────────────────────────────────────┤
│ 💎 СРАВНЕНИЕ ВОЗМОЖНОСТЕЙ ТАРИФОВ                │
│ ┌───────────────┬────────┬──────────┬──────────┐ │
│ │ Возможность   │ Free   │ Лайт PRO │ Max PRO  │ │
│ ├───────────────┼────────┼──────────┼──────────┤ │
│ │ База рецептов │ До 5 шт│ Безлимит │ Безлимит │ │
│ │ Склад сырья   │ До 20  │ Безлимит │ Безлимит │ │
│ │ Сметы для Max │ Водяной│ Без знака│ Без знака│ │
│ │ Бэкап в облако│ Вручную│ Авто S3  │ Авто S3  │ │
│ │ OCR чеков     │ Нет    │ Безлимит │ Безлимит │ │
│ │ Hands-Free    │ 3 мин/д│ 30 мин/д │ БЕЗЛИМИТ │ │
│ └───────────────┴────────┴──────────┴──────────┘ │
├──────────────────────────────────────────────────┤
│ 🏷 ВЫБЕРИТЕ ВАРИАНТ ПОДПИСКИ                     │
│                                                  │
│ [ ТАРИФ ЛАЙТ PRO ] (Hands-Free: 30 мин/день)     │
│ ┌──────────────────────────────────────────────┐ │
│ │ ( ) 1 МЕСЯЦ                         290.00 ₽ │ │
│ │     290 ₽/мес • Отмена в любой момент        │ │
│ ├──────────────────────────────────────────────┤ │
│ │ ( ) 3 МЕСЯЦА (СКИДКА 10%)           780.00 ₽ │ │
│ │     260 ₽/мес • Экономия 90 ₽                │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ ТАРИФ MAX PRO 👑 ] (Hands-Free: БЕЗЛИМИТ)      │
│ ┌──────────────────────────────────────────────┐ │
│ │ ( ) 1 МЕСЯЦ                         490.00 ₽ │ │
│ │     490 ₽/мес • Полный безлимит кухни        │ │
│ ├──────────────────────────────────────────────┤ │
│ │ (●) 3 МЕСЯЦА (ХИТ 🔥 СКИДКА 10%)   1 320.00 ₽ │ │
│ │     440 ₽/мес • Экономия 150 ₽               │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ 💡 У вас активен Лайт PRO (осталось 20 дн):      │
│ Зачтено в оплату: -193.33 ₽ (Prorated Credit)    │
├──────────────────────────────────────────────────┤
│ [ ⭐ ПОПРОБОВАТЬ 7 ДНЕЙ БЕСПЛАТНО (1 320 ₽/3 МЕС)]│
│ Первое списание на 8-й день • Безопасно через СБП│
│ Отмена в 1 клик • Мгновенный возврат при отказе  │
├──────────────────────────────────────────────────┤
│ 🔒 Безопасность платежей • [Оферта] • [Политика] │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component & Section Specifications

### 4.1. Header Actions
* **`[ ✕ Закрыть ]`:** Dismisses the modal and returns the user to the active screen without losing in-flight form edits.
* **Title:** *«BakeCost PRO»*.
* **`[ Restore ]`:** Validates receipts with RuStore or Apple StoreKit to restore active entitlements upon device replacement.

### 4.2. Feature Matrix: Free vs Lite PRO vs Max PRO
Comparison between free and paid tier capabilities:
* **Free (Basic, 0 ₽):** Up to 5 dessert recipes, up to 20 pantry ingredients, client quotes display service watermark, manual local database export, 3-minute daily Hands-Free demo;
* **Lite PRO ($290$ ₽ / $780$ ₽):** Unlimited recipes, pantry inventory, clean quotes without watermark, automated S3 cloud backups, grocery receipt OCR + **30 minutes of Hands-Free voice assistance per day**;
* **Max PRO ($490$ ₽ / $1\,320$ ₽):** All Lite PRO capabilities + **completely UNLIMITED Hands-Free terminal** with advanced mixer noise suppression.

### 4.3. Plan & Interval Selector (1 Month / 3 Months)
Four selectable cards categorized by plan:
1. **Lite PRO — 1 Month:** $290.00$ ₽/mo;
2. **Lite PRO — 3 Months (10% Discount):** $780.00$ ₽ ($260.00$ ₽/mo);
3. **Max PRO — 1 Month:** $490.00$ ₽/mo;
4. **Max PRO — 3 Months (Best Value 🔥, 10% Discount):** $1\,320.00$ ₽ ($440.00$ ₽/mo) — preselected default.

### 4.4. Proration & Upgrade Strip
Rendered **only when an active subscription exists**:
* Displays remaining paid days on current plan;
* Computes remaining balance: $\text{Credit} = \text{Price} \times \frac{\text{DaysLeft}}{\text{TotalDays}}$;
* Deducts credit from the upgraded plan price on the primary CTA button.

### 4.5. Adaptive Primary CTA Button
* On initial enrollment: `[ ⭐ Start 7-Day Free Trial (1,320 ₽ / 3 Mo) ]` (charged on day 8);
* On plan upgrade: `[ ⭐ Upgrade to Max PRO for 1,127 ₽ ]` or `[ ⭐ Pay 780 ₽ ]`;
* Payment rails: RuStore In-App Billing (1-tap SBP, Mir Pay, T-Pay, Russian bank cards) on Android / Apple StoreKit 2 on iOS.

---

## 5. TypeScript Data Model (`PaywallState`)

```typescript
export type SubscriptionTierType = 'free' | 'lite_pro' | 'max_pro';
export type BillingPeriod = 'month_1' | 'months_3';

export interface SubscriptionProductItem {
  id: string;                         // "ru.bakecost.lite.month1", "ru.bakecost.max.months3"
  tier: 'lite_pro' | 'max_pro';
  period: BillingPeriod;
  title: string;                      // "3 Months Max PRO"
  priceRub: number;                   // 1320.00
  basePriceRub: number;               // 1470.00
  discountPercent: number;            // 10
  equivalentMonthlyPriceRub: number;  // 440.00
  handsFreeDailyLimitMinutes: number; // 30 for lite_pro, -1 (unlimited) for max_pro
  hasFreeTrial: boolean;              // true for new users
  trialDays: number;                  // 7
}

export interface ActiveSubscriptionInfo {
  tier: 'lite_pro' | 'max_pro';
  period: BillingPeriod;
  activeUntil: string;                // ISO 8601
  autoRenew: boolean;                 // true/false
  daysRemaining: number;              // 20
  proratedCreditRub: number;          // 193.33
}

export interface PaywallState {
  selectedProductId: string;          // "ru.bakecost.max.months3"
  products: SubscriptionProductItem[];
  currentSubscription?: ActiveSubscriptionInfo;
  
  // State flags
  isTrialEligible: boolean;           // true if 7-day trial hasn't been redeemed
  isProcessingPayment: boolean;
  isProcessingRefund: boolean;
  
  // Upgrade calculation
  calculatedUpgradeAmountRub?: number;// 1126.67
}
```

---

## 6. Inter-Screen Routing Map (Expo Router)

```mermaid
flowchart TD
    PAYWALL["[7.3] PRO Subscription Paywall<br/>(app/(modals)/paywall.tsx)"]
    
    %% Inbound triggers
    DASHBOARD["[1.1] Daily Dashboard<br/>(PRO Promo Banner)"] --> PAYWALL
    DESSERT_LIMIT["[2.1] Desserts Catalog<br/>(Limit >5 Recipes)"] --> PAYWALL
    PANTRY_LIMIT["[3.1] Pantry Catalog<br/>(Limit >20 Ingredients)"] --> PAYWALL
    KITCHEN_LIMIT["[5.1] Hands-Free Kitchen<br/>(30-Min Cap on Lite PRO)"] -->|Upgrade to Max PRO| PAYWALL
    QUOTE_WATERMARK["[5.2] Max Quote Generator<br/>(Remove Watermark)"] --> PAYWALL
    SETTINGS_PRO["[7.1] Bakery Settings<br/>('Manage Subscription')"] --> PAYWALL
    BACKUP_AUTO["[7.2] Cloud S3 Backup<br/>(Enable Auto-Backup)"] --> PAYWALL
    
    %% Outbound transitions
    PAYWALL -->|Close [✕]| CALLER_SCREEN["Return to Calling Screen"]
    PAYWALL -->|Payment / Upgrade via SBP| UNLOCK_TIER["Activate Lite PRO / Max PRO<br/>(Update SQLite & Zustand)"]
    UNLOCK_TIER --> CALLER_SCREEN
```

---

## 7. Acceptance Criteria

* **AC-1 (Two-Tier Plan Matrix):** The paywall renders «Лайт PRO» ($290$ ₽/mo, $780$ ₽/3 mo) and «Max PRO» ($490$ ₽/mo, $1\,320$ ₽/3 mo) with prominent 10% discount callouts on 3-month options.
* **AC-2 (Hands-Free Usage Enforcement):** Activating «Лайт PRO» restricts the [Screen 5.1 Hands-Free](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md) terminal to 30 minutes per day measured strictly by net active microphone capture time (`handsFreeSecondsUsedToday`) resetting at midnight 00:00 local time. Once depleted, an instant upgrade to «Max PRO» is prompted. «Max PRO» removes all duration caps.
* **AC-3 (7-Day Trial Handling):** New users receive a 7-day free trial on any selected tier. First charge executes on day 8 only if auto-renewal has not been cancelled.
* **AC-4 (Subscription Freeze, Period Retention & Soft Degradation):** Cancelling subscription auto-renewal initiates an alternative offer to pause/freeze for 30 or 60 days. If declined, privileges are retained through cycle expiration followed by non-destructive Soft Degradation (all existing recipes and ingredients remain accessible for reading and recalculations).
* **AC-5 (Tier Upgrade: Time Proration & SBP Pay Delta):** Transitioning from «Лайт PRO» to «Max PRO» supports standard app store Time Proration (converting unconsumed Lite PRO days to bonus Max PRO days, $20 \times \frac{290}{490} = +12$ bonus days added to a new 30-day term) or a one-time SBP Pay delta payment ($133.33$ ₽) preserving the current billing cycle.
* **AC-6 (Official RuStore API Refund & Store Credit Alternative):** When a refund is requested within 48 hours, the system offers an internal Store Credit transfer with a +10% bonus or instant automated reimbursement via `RuStoreBillingClient.refundPurchase()` revoking the store entitlement.
* **AC-7 (Kitchen UI Ergonomics):** Plan tiles, toggles, and payment CTA buttons satisfy touch targets of $\ge 48 \times 48$ dp.

---

## Features

- [`[F-090] Subscription Tier Matrix & Period Configurator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-090-subscription-tier-matrix-configurator.md) — Feature matrix comparing Free vs Lite PRO vs Max PRO, billing interval selection (1 mo / 3 mos with 10% discount), and dynamic monthly pricing calculations.
- [`[F-091] 7-Day Free Trial Onboarding & Activation Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-091-free-trial-onboarding-activation.md) — 7 days of complimentary full PRO access for new subscribers with zero upfront charges and day 8 initial billing.
- [`[F-092] PRO Subscription Checkout & In-App Payment Gateway`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-092-subscription-inapp-checkout-processing.md) — In-app checkout processing via SBP, Mir Pay, T-Pay, MIR cards, and StoreKit 2 with receipt signature checks and instant tier elevation.
- [`[F-093] Prorated Subscription Tier Upgrade Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-093-prorated-tier-upgrade-engine.md) — Seamless upgrade from Lite PRO to Max PRO mathematically deducting unused days credit (Prorated Credit) and restarting a full billing term.
- [`[F-094] Auto-Renewal Management & Soft Cancellation Flow`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-094-auto-renewal-cancellation-soft-degradation.md) — 1-tap auto-renewal cancellation preserving access through cycle expiration followed by non-destructive Soft Degradation without data loss.
- [`[F-095] Instant SBP Refund via Net Settlement Clearing`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-095-instant-sbp-net-settlement-refund.md) — Unconditional 48-hour money-back guarantee dispatched in 10–30 seconds via SBP B2C payouts funded from daily subscriber rolling balance.
- [`[F-096] Cross-Device Subscription & Purchase Restore Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-096-cross-device-subscription-restore.md) — 1-tap purchase restoration across device replacements or re-installations querying RuStore Billing and StoreKit ledgers.

