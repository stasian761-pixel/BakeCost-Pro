# [F-027] Pantry Free Tier Quota & PRO Paywall Trigger (Pantry Free Tier Quota & PRO Paywall Trigger)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.1 (Pantry Inventory & Price Tracker)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 7.3 (BakeCost PRO Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen-en.md), [Screen 3.2 (Ingredient Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen-en.md), [Screen 3.3 (Quick Batch Price Update)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)

---

## Intent
Enforces the Free plan quota (up to 20 food ingredient items) with live progress tracking in the Pantry header, deliberately exempts packaging supplies from the quota to prevent blocking cake calculations, and routes the baker to the BakeCost PRO subscription screen when attempting to add a 21st food item.

---

## Flow

**Trigger:** The baker navigates to the Pantry screen [Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md) under a Free plan or attempts to create a new raw good.

**Happy Path (Quota Tracking & PRO Paywall Activation):**
1. **User:** opens the Pantry tab.
2. **System:** queries the count of active, non-archived **food** ingredients (`isArchived = 0 AND category NOT IN ('packaging', 'consumables')`).
3. **System:** renders the quota bar in the header:  
   *"16 of 20 food items (Free Plan) • Remove Limit ➔"* with a visual mini progress bar. Concurrently, 8 recorded packaging items (drums, boxes) reside in inventory without consuming quota.
4. **User:** taps *"Remove Limit ➔"* (or presses FAB `[ + Add Product ]` when count reaches 20/20).
5. **System:** blocks the ingredient creation form and presents [Screen 7.3 (BakeCost PRO Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen-en.md) with contextual messaging:  
   *"You have reached the 20 food ingredient limit on the Free plan. Upgrade to BakeCost PRO for 200 RUB/mo to unlock unlimited inventory, automated receipt scanning, and cloud backup"*.
6. **User:** completes the subscription upgrade.
7. **System:** sets `isPro = true` in local state, redirects back to the Pantry, replaces the quota bar with: *"PRO Active • 24 items in inventory • Unlimited Pantry"*.

**Error Paths:**
- Baker imports a store receipt via OCR [F-008](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner-en.md) containing 6 new food items when only 2 quota slots remain → System imports the first 2 items and displays an alert: *"Free tier quota reached (20/20). 4 items could not be imported without BakeCost PRO"* with a Paywall upgrade action.
- Adding a packaging item (e.g. cake box) when food count is at 20/20 → System allows creation freely, as packaging and consumables do not count against the 20-item cap.

**Post-conditions:**
- The baker understands plan limitations transparently without experiencing unexpected application freezes.
- Isolating packaging items from the quota boosts user retention and drives conversions through genuine feature value.

---

## Preconditions
- User authenticated or active in guest mode [F-001](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode-en.md).
- Subscription status loaded from local `SubscriptionStore`.

---

## Acceptance Criteria
- [ ] **AC-1 (Food vs. Packaging Quota Isolation):** The 20-item quota applies strictly to culinary food categories (`dairy`, `chocolate`, `grocery`, `fruit_puree`, `nuts_seeds`, `decor`). Categories `packaging` (boxes, drums, ribbons) and `consumables` (gloves, parchment) are exempt from limits.
- [ ] **AC-2 (Archived Item Exemption):** Items with `isArchived = 1` do not count towards the 20-item quota. Archiving an obsolete item frees +1 slot immediately.
- [ ] **AC-3 (Header Visual Quota Bar):** On Free tier, the header displays `N/20 food items (Free Plan) • Remove Limit ➔` and a 3-color progress bar (Green $\le 15$, Amber $16–19$, Red $20$).
- [ ] **AC-4 (Addition Interception at 20/20):** Attempting to add a 21st food item via FAB `+` or duplication blocks creation and presents [Screen 7.3 (Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen-en.md).
- [ ] **AC-5 (PRO Subscriber Experience):** For active subscribers, quota warnings are suppressed, and the FAB button operates without restriction.
- [ ] **AC-6 (Ergonomics):** Touch target for "Remove Limit ➔" spans $\ge 48 \times 48$ dp.

---

## UI / UX Behavior
Screen: `ai_docs/screens/pantry-catalog-screen-en.md`
- Quota container: `bg-neutral-100 dark:bg-neutral-800/80 px-4 py-2 rounded-xl flex-row items-center justify-between mb-3`.
- Counter text: `text-xs text-neutral-600 dark:text-neutral-400 font-medium`.
- CTA link "Remove Limit ➔": `text-xs text-amber-600 dark:text-amber-400 font-bold`.
- Progress indicator: `h-[3px] bg-neutral-200 dark:bg-neutral-700 rounded-full mt-1.5 overflow-hidden`.

---

## Data Contract

```typescript
export interface PantryQuotaStatus {
  isPro: boolean;
  maxFreeFoodItems: number;       // 20
  currentFoodItemsCount: number;  // e.g. 16
  packagingItemsCount: number;    // e.g. 8 (unlimited)
  archivedItemsCount: number;     // e.g. 3 (excluded from quota)
  isLimitReached: boolean;        // currentFoodItemsCount >= maxFreeFoodItems
  remainingQuota: number;         // Math.max(0, maxFreeFoodItems - currentFoodItemsCount)
}

export interface ValidatePantryAdditionPayload {
  category: 'dairy' | 'chocolate' | 'grocery' | 'fruit_puree' | 'nuts_seeds' | 'decor' | 'packaging' | 'consumables';
}

export interface ValidatePantryAdditionResult {
  allowed: boolean;
  requiresPaywall: boolean;
  reason?: 'FOOD_QUOTA_EXCEEDED' | 'ALLOWED';
}
```

---

## Out of Scope
- Direct in-pantry credit card transaction processing — payments are delegated through the RuStore Billing / Store IAP facade on [Screen 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen-en.md).
- Time-limited trial countdowns — operates on a perpetual freemium 20-item allowance.

---

## Technical Notes
- SQLite query for quota evaluation:
  ```sql
  SELECT COUNT(*) as foodCount
  FROM ingredients
  WHERE is_archived = 0
    AND category NOT IN ('packaging', 'consumables');
  ```
- Store validation method:
  ```typescript
  export const canAddIngredient = (category: IngredientCategory): boolean => {
    const { isPro, foodItemsCount } = usePantryStore.getState();
    if (isPro) return true;
    if (category === 'packaging' || category === 'consumables') return true;
    return foodItemsCount < 20;
  };
  ```

---

## Related
- `[F-001] Multi-Auth & Offline Guest Mode`: [F-001-multi-auth-guest-mode-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode-en.md)
- `[F-023] Pantry Inventory & Unit Cost Engine`: [F-023-pantry-unit-cost-catalog-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog-en.md)
- `[F-026] Pantry Quick Swipe Actions & Soft Archiving`: [F-026-pantry-swipe-actions-archiving-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-026-pantry-swipe-actions-archiving-en.md)
- `[Screen 3.1] Pantry Inventory & Price Tracker`: [pantry-catalog-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)
- `[Screen 7.3] BakeCost PRO Subscription Paywall`: [paywall-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen-en.md)
