# [F-026] «Быстрые свайп-действия и мягкая архивация ингредиентов» (Pantry Quick Swipe Actions & Soft Archiving (Pantry Quick Swipe Actions & Soft Archiving))

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.1 (Pantry Inventory & Price Tracker)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 3.2 (Ingredient Card & Price History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md), [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)

---

## Intent
Equips bakers with intuitive kitchen swipe gestures on inventory cards for rapid inline purchase price updates without screen transitions (swipe left) and safe soft archiving for discontinued items while preserving database foreign-key integrity and past costing accuracy (swipe right).

---

## Flow

**Trigger:** The baker swipes an ingredient card horizontally in the Pantry catalog [Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md).

### Scenario 1: Express Price Modification (Swipe Left)
1. **User:** swipes the "Pure Butter 82.5%" card leftward.
2. **System:** triggers haptic feedback and exposes a prominent green/accent action button `[ ✏️ Новая цена ]`.
3. **User:** taps the action button (or swipes past the 40% width trigger threshold).
4. **System:** presents a compact modal dialog titled "Quick Price Adjustment: Pure Butter 82.5% (450 g pack)":
   - Displays previous rate: *"Old Price: 405.00 ₽ (0.90 ₽/g)"*;
   - Numeric input field paired with an enlarged kitchen NumPad;
   - Effective date radio toggle: "Today" / "Yesterday";
5. **User:** enters `480` and taps `[ Сохранить ]`.
6. **System:** persists the new purchase price, sets `previousPurchasePriceRub = 405.00`, records an entry in `price_history`, recalculates unit cost to `1.07 ₽ / g`, and updates the card display.

### Scenario 2: Soft Archiving (Swipe Right)
1. **User:** swipes the "Macaron 12-pc Box" card rightward.
2. **System:** reveals the `[ 📦 В архив ]` button.
3. **User:** confirms archiving.
4. **System:** inspects recipe dependencies:
   - If `dependentRecipesCount === 0` → immediately marks `isArchived = 1` and animates the card out of the active list with a toast: *"Item moved to archive [ Undo ]"*.
   - If the item is referenced in recipes (`dependentRecipesCount > 0`) → System displays an alert dialog:  
     *"Warning: This packaging is used in 3 desserts (Macaron Assortment, Gift Box). Permanent deletion is disabled to protect past financial records. Archiving will hide the item from new recipe selectors while preserving it in existing tech cards. Move to archive?"*.
5. **User:** taps `[ Да, архивировать ]`.
6. **System:** sets `isArchived = 1` in SQLite and removes the item from active views without breaking linked recipes.

**Error Paths:**
- Inputting an invalid amount ($\le 0$ or non-numeric characters) → input border turns red: *"Enter a valid purchase price greater than 0 ₽"*, save button disabled.
- External hard deletion attempts → database foreign key cascade checks block operation (`RESTRICT`), diverting into soft archiving.

**Post-conditions:**
- Price changes are finalized within 3 seconds directly on the active kitchen counter.
- SQLite database remains 100% free of orphan foreign keys and calculation breakdowns.

---

## Preconditions
- Pantry catalog displays active items (`isArchived = 0`).
- Touch screen responds to gesture events handled by `react-native-gesture-handler`.

---

## Acceptance Criteria
- [ ] **AC-1 (Swipe Sensitivity & Haptic Response):** Left and right swipes activate when pulled beyond $>80$ dp or $30\%$ screen width with `Haptics.impactAsync(Light)`.
- [ ] **AC-2 (Inline Quick Price Dialog):** Left swipe launches a focused price modification modal that explicitly displays:
  - Previous pack cost and unit price;
  - New price input field with live on-the-fly unit price recalculation;
  - Real-time price delta percentage $\Delta\%$ feedback.
- [ ] **AC-3 (Hard Deletion Prevention for Linked Items):** For any ingredient with `dependentRecipesCount > 0`, physical SQLite removal (`DELETE FROM ingredients`) is blocked, permitting only soft archiving (`isArchived = 1`).
- [ ] **AC-4 (Archived Recipe Continuity):** Existing desserts referencing archived ingredients continue to open and compute prime costs using the last recorded unit price.
- [ ] **AC-5 (Undo Action Toast):** A 5-second transient toast with an `[ Undo ]` action allows immediate restoration to `isArchived = 0`.
- [ ] **AC-6 (Archived Item Review Filter):** The Pantry settings screen provides a toggle `[ ] Show archived items` for inspecting and restoring discontinued inventory.

---

## UI / UX Behavior
Screen: `ai_docs/screens/pantry-catalog-screen.md`
- Gesture implementation: `ReanimatedSwipeable` component.
- Left action (Price): `bg-emerald-500` background, white `Pencil` icon and "Price" label.
- Right action (Archive): `bg-neutral-600 dark:bg-neutral-700` background, white `Archive` icon and "Archive" label.
- Modal: centered overlay with translucent backdrop, auto-focusing on the numeric input.

---

## Data Contract

```typescript
export interface QuickPriceUpdatePayload {
  ingredientId: string;
  newPurchasePriceRub: number;
  effectiveDate: string; // ISO 8601
}

export interface ArchiveIngredientPayload {
  ingredientId: string;
  forceArchiveWithDependencies: boolean;
}

export interface ArchiveIngredientResult {
  ingredientId: string;
  isArchived: boolean;
  dependentRecipesNotified: number;
}
```

---

## Out of Scope
- Multi-select checkbox batch archiving of multiple items at once — handled card by card via swipe gestures in MVP.
- Permanent database purge — available exclusively via full reset in [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md).

---

## Technical Notes
- SQLite statements:
  ```sql
  -- Express price update
  UPDATE ingredients 
  SET previous_purchase_price_rub = purchase_price_rub,
      purchase_price_rub = :newPrice,
      unit_price_rub = (:newPrice / package_size),
      last_price_updated_at = datetime('now')
  WHERE id = :id;
  
  -- Soft archiving
  UPDATE ingredients 
  SET is_archived = 1, updated_at = datetime('now')
  WHERE id = :id;
  ```
- Uses `friction={2}` and `overshootFriction={8}` to prevent inadvertent swipe triggers during vertical list scrolling.

---

## Related
- `[F-023] Pantry Inventory & Unit Cost Engine`: [F-023-pantry-unit-cost-catalog.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog.md)
- `[F-024] Pantry Inflation Tracker & Cascading Repricing Banner`: [F-024-pantry-inflation-cascade-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-024-pantry-inflation-cascade-repricing.md)
- `[Screen 3.1] Pantry Inventory & Price Tracker`: [pantry-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)
- `[Screen 3.2] Ingredient Card & Price History`: [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)
