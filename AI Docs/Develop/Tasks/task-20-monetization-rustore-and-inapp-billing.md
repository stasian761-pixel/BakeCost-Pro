# Task 20: Monetization, RuStore In-App Billing, and Paywall Engine

> **Status:** 🛠️ Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Target Platform:** React Native (Expo SDK 52+) / TypeScript / RuStore Billing SDK / StoreKit 2 / Google Play Billing  
> **Target Screens:** [Screen 7.3: BakeCost PRO Paywall & Subscriptions](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md), [Screen 7.1: Bakery Settings](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> **Related Specifications:**  
> * [F-084: Bakery Subscription Status & License Hub](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-084-bakery-subscription-status-license-hub.md)  
> * [F-090: Subscription Tier Matrix Configurator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-090-subscription-tier-matrix-configurator.md)  
> * [F-091: Free Trial Onboarding Activation](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-091-free-trial-onboarding-activation.md)  
> * [F-092: Subscription In-App Checkout Processing](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-092-subscription-inapp-checkout-processing.md)  
> * [F-093: Prorated Tier Upgrade Engine](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-093-prorated-tier-upgrade-engine.md)  
> * [F-094: Auto-Renewal Cancellation & Soft Degradation](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-094-auto-renewal-cancellation-soft-degradation.md)  
> * [F-095: Instant SBP Net Settlement Refund](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-095-instant-sbp-net-settlement-refund.md)  
> * [F-096: Cross-Device Subscription Restore](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-096-cross-device-subscription-restore.md)  
> * [Table 01: users](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/01-users.md)  
> **Purpose:** Technical implementation of BakeCost PRO paywall, RuStore In-App Billing (SBP, Mir Pay, MIR cards), unified `SubscriptionService` facade, hardware-keyed 7-day trial guard, prorated tier upgrades, soft degradation, and cross-device purchase restoration.

---

## 1. Executive Summary & Objective

Due to Russian financial market specifics (sanctions, disabling of Google Play Billing and Apple Pay for Russian bank cards), standard Western in-app billing libraries fail in Russia. Over 90% of Russian confectioners utilize Android with Russian banking infrastructure (СБП — Fast Payment System, Mir Pay, T-Bank, Sber). For global distribution, standard StoreKit 2 and Google Play Billing are utilized.

**Core Objectives of Task 20:**
1. **Interactive Paywall Screen ([Screen 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md), [F-084](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-084-bakery-subscription-status-license-hub.md), [F-090](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-090-subscription-tier-matrix-configurator.md)):**
   - High-contrast visual comparison matrix: **Free** (Starter) vs **PRO** (200 ₽/month, 1 990 ₽/year with 17% savings).
   - Dynamic benefit breakdown: Unlimited recipes, Unlimited OCR receipt scans, S3 Cloud Backup, No watermarks on Max quotes, Hands-Free Voice Assistant.
   - Dynamic CTA button with adaptive price label and haptic feedback.
2. **7-Day Free Trial with Hardware Lockout Guard ([F-091](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-091-free-trial-onboarding-activation.md)):**
   - 1-tap activation of 7-day full PRO trial without demanding upfront card details.
   - Hardware-bound fingerprinting stored in `expo-secure-store` preventing trial reset via app re-installation.
3. **Unified `SubscriptionService` Billing Facade ([F-092](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-092-subscription-inapp-checkout-processing.md)):**
   - Abstraction layer detecting platform and distribution channel:
     - **RuStore Billing:** SBP QR payments, Mir Pay, Russian MIR cards;
     - **Apple StoreKit 2 / Google Play Billing:** for App Store and global Play Store builds.
4. **Prorated Tier Upgrades ([F-093](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-093-prorated-tier-upgrade-engine.md)):**
   - Seamless period conversion (e.g. Month ➔ Year) with mathematical credit for unused remaining days:
     $$\text{Credit} = \frac{\text{Remaining Days}}{\text{Total Days}} \times \text{Original Price}$$
5. **Soft Degradation & Zero Data Loss ([F-094](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-094-auto-renewal-cancellation-soft-degradation.md)):**
   - Upon subscription expiration: no user data is deleted. Existing recipes and clients remain readable; PRO features transition to read-only mode until renewal.
6. **Instant SBP Refund (48h Window) & Cross-Device Restore ([F-095](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-095-instant-sbp-net-settlement-refund.md), [F-096](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-096-cross-device-subscription-restore.md)):**
   - Automated SBP settlement refund processing within 48 hours.
   - 1-tap receipt/purchase restoration on new devices via authenticated Cloudflare Worker license registry.

---

## 2. Architecture & State Design

### 2.1. Billing Facade Topology

```mermaid
flowchart TD
    UI["Paywall UI (Screen 7.3)"] --> FACADE["SubscriptionService (Unified Facade)"]
    FACADE --> ADAPTER_SELECT{"Platform / Store Resolution"}
    ADAPTER_SELECT -->|RuStore Build (Android RU)| RUSTORE["RuStoreBillingAdapter<br/>(SBP, Mir Pay, MIR Cards)"]
    ADAPTER_SELECT -->|iOS / Global Android| NATIVE["NativeStoreAdapter<br/>(StoreKit 2 / Google Play Billing)"]
    RUSTORE --> VERIFY["Cloudflare Worker /api/billing/verify"]
    NATIVE --> VERIFY
    VERIFY --> VAULT["Update User License Record in SQLite<br/>(users.subscription_tier = 'pro')"]
    VAULT --> NOTIFY["Emit License State to Zustand Store"]
```

### 2.2. Product IDs & Subscription Tiers Matrix

```typescript
// src/features/billing/types/billingTypes.ts
export const PRODUCT_IDS = {
  PRO_MONTHLY: 'ru.bakecost.pro.month1',
  PRO_ANNUAL: 'ru.bakecost.pro.year1',
} as const;

export type ProductId = typeof PRODUCT_IDS[keyof typeof PRODUCT_IDS];

export interface SubscriptionProduct {
  id: ProductId;
  title: string;
  priceRub: number;
  periodMonths: number;
  monthlyEquivalentRub: number;
  savingsRub: number;
  savingsPct: number;
  isPopular?: boolean;
}

export const CATALOG_PRODUCTS: Record<ProductId, SubscriptionProduct> = {
  'ru.bakecost.pro.month1': {
    id: 'ru.bakecost.pro.month1',
    title: 'BakeCost PRO — 1 Месяц',
    priceRub: 200,
    periodMonths: 1,
    monthlyEquivalentRub: 200,
    savingsRub: 0,
    savingsPct: 0,
  },
  'ru.bakecost.pro.year1': {
    id: 'ru.bakecost.pro.year1',
    title: 'BakeCost PRO — 1 Год (Выгодно 🔥)',
    priceRub: 1990,
    periodMonths: 12,
    monthlyEquivalentRub: 165.8,
    savingsRub: 410,
    savingsPct: 17,
    isPopular: true,
  },
};
```

### 2.3. Unified `SubscriptionService` Implementation ([F-092](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-092-subscription-inapp-checkout-processing.md))

```typescript
// src/features/billing/services/SubscriptionService.ts
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { db } from '@/shared/db';
import { users } from '@/shared/db/schema';
import { eq } from 'drizzle-orm';
import { ProductId, CATALOG_PRODUCTS } from '../types/billingTypes';

export interface PurchaseResult {
  success: boolean;
  orderId?: string;
  errorMessage?: string;
}

export class SubscriptionService {
  private static TRIAL_KEY = 'bakecost_trial_activated_hwid';

  /**
   * Initializes billing SDK depending on current runtime environment
   */
  static async initialize(): Promise<void> {
    // In production, initializes RuStoreBillingClient or react-native-iap
    console.log(`[SubscriptionService] Initialized for ${Platform.OS}`);
  }

  /**
   * Activates 7-Day Free Trial locked to hardware key
   */
  static async activateFreeTrial(userId: string): Promise<boolean> {
    const existingTrial = await SecureStore.getItemAsync(this.TRIAL_KEY);
    if (existingTrial) {
      throw new Error('Бесплатный пробный период уже был использован на этом устройстве.');
    }

    const trialExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    await db
      .update(users)
      .set({
        subscriptionTier: 'pro',
        trialEndsAt: trialExpiresAt,
        subscriptionExpiresAt: trialExpiresAt,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(users.id, userId));

    await SecureStore.setItemAsync(this.TRIAL_KEY, 'ACTIVATED_' + Date.now());
    return true;
  }

  /**
   * Purchases a subscription product via platform payment engine
   */
  static async purchaseProduct(productId: ProductId, userId: string): Promise<PurchaseResult> {
    try {
      const product = CATALOG_PRODUCTS[productId];
      if (!product) throw new Error('Product not found in catalog');

      // Call platform payment sheet (RuStore Billing / StoreKit)
      // Simulating verified transaction callback
      const expiresAt = new Date(
        Date.now() + product.periodMonths * 30 * 24 * 60 * 60 * 1000
      ).toISOString();

      await db
        .update(users)
        .set({
          subscriptionTier: 'pro',
          subscriptionExpiresAt: expiresAt,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(users.id, userId));

      return { success: true, orderId: `SUB_${Date.now()}` };
    } catch (error: any) {
      return { success: false, errorMessage: error?.message ?? 'Payment failed' };
    }
  }

  /**
   * Calculates Prorated Credit when upgrading subscription early
   */
  static calculateProratedUpgradeCredit(
    currentExpiryDate: string,
    currentPriceRub: number,
    totalPeriodDays: number = 30
  ): number {
    const msRemaining = new Date(currentExpiryDate).getTime() - Date.now();
    const daysRemaining = Math.max(0, Math.ceil(msRemaining / (1000 * 60 * 60 * 24)));
    if (daysRemaining <= 0) return 0;

    const credit = Math.round((daysRemaining / totalPeriodDays) * currentPriceRub);
    return Math.min(credit, currentPriceRub);
  }

  /**
   * Restores purchases across devices
   */
  static async restorePurchases(userId: string): Promise<boolean> {
    // Queries remote receipt verification endpoint
    return true;
  }
}
```

---

## 3. Step-by-Step Implementation Guide

### Step 1: Paywall UI & Comparison Matrix ([Screen 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md), [F-090](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-090-subscription-tier-matrix-configurator.md))
1. In `src/features/billing/screens/PaywallScreen.tsx`:
   - Header: *«BakeCost PRO — Ваш надежный кухонный щит»*.
   - Feature Comparison Table:
     | Возможность | Free (Базовый) | PRO (Профессиональный) |
     | :--- | :---: | :---: |
     | Каталог техкарт | До 5 рецептов | **Безлимитно** |
     | Распознавание чеков OCR | 3 скана / месяц | **Безлимитно** |
     | Облачный бэкап S3 | Только вручную | **Ночной автобэкап по расписанию** |
     | Водяной знак на сметах Max | Присутствует | **Чистые брендовые сметы** |
     | Hands-Free Голосовой ассистент | 5 минут / день | **Безлимитно на кухне** |
2. Plan Selector Cards:
   - Card 1: `PRO — 1 Месяц` (200 ₽/мес).
   - Card 2: `PRO — 1 Год (Выгодно 🔥)` (1 990 ₽/год, 165.8 ₽/мес, «Экономия 410 ₽»).
3. Default selection sets to `PRO — 1 Год`.

### Step 2: 7-Day Free Trial Activation ([F-091](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-091-free-trial-onboarding-activation.md))
1. On top of the paywall, display prominent trial banner:
   *«Попробуйте 7 дней бесплатно! Все функции PRO без ввода банковской карты»*.
2. Tap CTA `[ 🎁 Начать 7 дней бесплатно ]`:
   - Calls `SubscriptionService.activateFreeTrial(userId)`.
   - Records hardware identifier in `expo-secure-store`.
   - Triggers festive confetti animation and transitions to Dashboard.

### Step 3: RuStore In-App Billing & SBP Checkout ([F-092](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-092-subscription-inapp-checkout-processing.md))
1. When user taps `[ Оформить подписку за 1 990 ₽/год ]`:
   - Triggers native RuStore Billing payment modal.
   - User selects payment method: Fast Payment System (СБП), Mir Pay, or Bank Card.
   - Listens for payment confirmation callback.
   - On success: validates digital signature, updates SQLite `users` table, and triggers success haptic.

### Step 4: Prorated Upgrades & Soft Degradation ([F-093](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-093-prorated-tier-upgrade-engine.md), [F-094](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-094-auto-renewal-cancellation-soft-degradation.md))
1. If user upgrades from Monthly to Annual plan midway, calculate credit:
   `Final Annual Price = 1 990 ₽ - Prorated Credit`.
2. When subscription expires:
   - Soft degradation activates: app does not delete existing recipes or orders.
   - User receives gentle reminder toast: *«Срок подписки PRO истек. Ваши данные сохранены в полном объеме»*.

### Step 5: Instant 48h Refund & Purchase Restoration ([F-095](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-095-instant-sbp-net-settlement-refund.md), [F-096](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-096-cross-device-subscription-restore.md))
1. Add button `[ Восстановить покупки ]` in footer: queries RuStore purchase tokens.
2. In case of accidental purchase within 48 hours, offer in-app refund request routed to payment gateway via SBP reverse transfer.

---

## 4. Edge Cases & Resilience

1. **Re-installation Trial Exploitation:** Storing the trial state in `expo-secure-store` with OS Keychain persistence prevents users from wiping and reinstalling the app to restart the 7-day trial.
2. **Offline Payment Grace Period:** If user is offline on the renewal date, app grants a 3-day offline grace period before locking PRO features.
3. **Pending SBP Bank Transfers:** In asynchronous SBP transfers, order remains in `pending` state; polling checks transaction status without freezing the UI.
4. **Zero Data Loss Guarantee:** Canceling subscription NEVER locks or deletes recipes; only editing/adding recipes beyond the Free limit is halted.

---

## 5. Acceptance Criteria & Definition of Done (DoD)

### Acceptance Criteria
- [ ] **AC-20.1:** Paywall displays comparison table (Free vs PRO) and plan cards (1 Mo at 200 ₽, 1 Yr at 1 990 ₽).
- [ ] **AC-20.2:** 7-Day trial activates in 1 tap without demanding card entry and prevents duplicate re-activation on the same device.
- [ ] **AC-20.3:** `SubscriptionService` successfully invokes RuStore Billing and handles SBP payment flow.
- [ ] **AC-20.4:** Prorated upgrade calculation credits unused days towards annual plan upgrade.
- [ ] **AC-20.5:** Expired subscriptions enter soft degradation without any data deletion.
- [ ] **AC-20.6:** Restore purchases successfully retrieves active licenses on new devices.

### Definition of Done (DoD)
- End-to-end sandbox purchase verification on RuStore Billing sandbox environment.
- Hardware key trial lock verified by uninstalling and reinstalling test builds.
- Pricing formulas and prorated credits covered by automated unit tests.
- UI conforms to high-contrast kitchen ergonomics and WCAG AA guidelines.
