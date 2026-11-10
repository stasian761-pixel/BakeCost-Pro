# [F-094] «Прозрачное управление автопродлением и мягкая отмена подписки» (Auto-Renewal Management & Soft Cancellation Flow)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.3 (BakeCost PRO Subscription Paywall & Plans)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 2.1 (Desserts Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md), [Screen 3.1 (Pantry Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)

---

## Intent
Provides bakers with an honest, 1-tap auto-renewal cancellation mechanism devoid of dark patterns, guaranteeing uninterrupted retention of all paid PRO capabilities until the final second of the current billing cycle, followed by a frictionless transition into «Soft Degradation» where existing culinary recipes, inventory cards, and customer orders are never locked or deleted.

---

---

## Flow

**Trigger:** Tapping `[ Отменить подписку ]` within active subscription controls on [Screen 7.3] or [Screen 7.1].

**Happy Path (Scenario 1: Retention Alternative — Pause/Freeze Subscription):**
1. **User:** taps `[ Отменить подписку ]`.
2. **System:** rather than abruptly terminating, displays a retention dialog offering a temporary pause:
   - *«Taking a vacation, recovering from sickness, or pausing orders?»*;
   - *«You can pause your subscription for 30 or 60 days free of charge. Your remaining paid days (e.g. 20 days) won't expire and will resume when you get back to baking!»*.
3. **User:** selects `[ ❄️ Заморозить на 30 дней ]` (or `[ 60 дней ]`).
4. **System:** dispatches pause directive to store billing gateway `SubscriptionService.pauseSubscription(days: 30)`.
5. **System:** suspends the expiration countdown: expiry timestamp is shifted by $+30$ days forward and recurring rebills pause.
6. **System:** status badge updates to `⏸️ SUBSCRIPTION PAUSED (Until <Resume Date>)`, displaying a `[ ▶️ Возобновить работу сейчас ]` button.

**Happy Path (Scenario 2: Declining Pause and Cancelling Auto-Renewal):**
1. **User:** inside the modal taps `[ Нет, перейти к отмене ]`.
2. **System:** presents a dual-option fork:
   - **Option A (Standard Auto-Renewal Cancellation):** *«Retain full access until cycle conclusion (<Date>, 20 days left) with zero further charges»*.
   - **Option B (Request Refund):** *«Request immediate money-back refund»* (eligible within 48 hours of charge) $\rightarrow$ routes into [[F-095]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-095-instant-sbp-net-settlement-refund.md).
3. **User:** chooses Option A: `[ Отключить продление и сохранить доступ ]`.
4. **System:** registers `autoRenew: false` in store billing and updates local SQLite.
5. **System:** upon reaching expiration date, gracefully transitions into **Soft Degradation**:
   - 100% of previously created cakes, prices, and orders remain readable, recalculable, and editable;
   - Only new recipe additions exceeding Free limits ($>5$ desserts, $>20$ pantry goods) are blocked;
   - Cloud S3 auto-backup pauses, quotations in Max restore the app watermark.

**Error Paths:**
- Offline connection during cancellation $\rightarrow$ System: offers deep-link into RuStore / Apple ID account subscription management.
- Store communication error $\rightarrow$ System: queues request in background and displays pending status.

**Post-conditions:**
- If paused — countdown suspended for 30/60 days, paid days preserved.
- If cancelled — recurring billing disabled, full access preserved until cycle end.

---

## Preconditions
- User holds an active paid subscription.

---

## Acceptance Criteria
- [ ] **AC-1 (Pause/Freeze Option):** On cancellation initiation, system prompts with 30 or 60-day pause options to preserve remaining paid days.
- [ ] **AC-2 (Date Shift on Pause):** Freezing shifts next billing and expiration dates forward by the selected 30 or 60-day duration.
- [ ] **AC-3 (Cancellation Fork: Retain Access vs Refund):** Declining pause offers the choice between retaining access through cycle end or requesting a refund (if under 48h per [F-095]).
- [ ] **AC-4 (Uninterrupted Period Access):** Cancelling renewal maintains 100% active features until the exact second of expiration.
- [ ] **AC-5 (Soft Degradation Guarantee):** Post-expiration, existing recipes, orders, and pantry records are never locked or deleted.
- [ ] **AC-6 (Kitchen UI Ergonomics):** Action buttons provide prominent, touch-friendly targets ($\ge 48 \times 48$ dp) with clear labels.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/paywall-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)
- Cancellation Modal (Step 1: Pause Option):
  - Heading: *«Take a break instead of cancelling?»*.
  - Button 1: `[ ❄️ Заморозить на 30 дней ]` (`bg-sky-500 hover:bg-sky-600 text-white font-semibold`).
  - Button 2: `[ ❄️ Pause for 60 Days ]` (`bg-sky-600 hover:bg-sky-700 text-white font-semibold`).
  - Link button: `[ Нет, я хочу полностью отменить ]` (`text-neutral-500 underline text-xs mt-3`).
- Cancellation Modal (Step 2: Cancellation Fork):
  - Button A: `[ Keep access until 2026-10-01 without charges ]`.
  - Button B: `[ Request Money Refund ]` (active within 48h of payment).

---

## Data Contract

```typescript
export interface CancelAutoRenewalRequestDTO {
  purchaseToken: string;
  reason?: string;                    // Optional baker feedback
}

export interface CancelAutoRenewalResultDTO {
  success: boolean;
  autoRenew: boolean;                 // false
  accessUntil: string;                // ISO 8601
  isSoftDegradationScheduled: boolean;// true
}

export interface SoftDegradationLimitsDTO {
  isSoftDegraded: boolean;            // true post-expiration
  existingRecipesCount: number;       // e.g. 18 (all accessible)
  canCreateNewRecipe: boolean;        // false (Free quota <= 5)
  canCreateNewPantryItem: boolean;    // false (if >= 20)
  isCloudBackupActive: boolean;       // false
  isHandsFreeLimited: boolean;        // true (3 min/day)
}
```

---

## Out of Scope
- Cash refund processing for consumed days — see [[F-095]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-095-instant-sbp-net-settlement-refund.md).
- Initial subscription enrollment — see [[F-092]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-092-subscription-inapp-checkout-processing.md).

---

## Technical Notes
- Drizzle ORM queries do not purge or hide rows upon reverting to Free. All entities in `recipes`, `ingredients`, and `orders` retain active status; only `INSERT` mutations enforce quota guards.

---

## Related
- `ai_docs/screens/paywall-screen.md`
- `[F-084] Bakery PRO Subscription Status & License Management Hub`
- `[F-090] Subscription Tier Matrix & Period Configurator`
- `[F-095] Instant SBP Refund via Net Settlement Clearing`
