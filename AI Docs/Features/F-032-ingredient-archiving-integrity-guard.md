# [F-032] «Защита целостности базы и мягкая архивация ингредиентов» (Soft Archiving Lifecycle & Referential Integrity Protection)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.2 (Ingredient Card & Price History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)  
> **Target Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 3.1 (Pantry Inventory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Screen 2.2 (Dessert Cost Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md)

---

## Intent
Protects bakery dessert costing sheets, historical customer orders, and sub-recipe matrices from corruption and cascading SQL errors by strictly barring hard deletion of in-use materials and providing seamless one-tap soft archiving.

---

## Flow

**Trigger:** Baker taps `[ 📦 Перенести в архив ]` or `[ 🗑️ Удалить продукт ]` at the bottom of the ingredient card (Screen 3.2).

**Happy Path (Soft Archiving Linked Material):**
1. **User:** taps `[ 📦 Перенести в архив ]` on the "Butter 82.5%" card (material is referenced in 8 cakes).
2. **System:** queries SQLite dependencies and renders a confirmation dialog:
   *«Archive "Butter 82.5%"?*
   *This item will be hidden from new recipe dropdowns, but will be safely preserved in all 8 existing recipe sheets and past order archives. You can unarchive it anytime»*.
3. **User:** taps confirmation button `[ Архивировать ]`.
4. **System:** atomically updates flags `isArchived = true` and `archivedAt = ISO timestamp` in SQLite `ingredients` table.
5. **System:** displays toast notification *«Ингредиент перенесен в архив»* and navigates back to Pantry Inventory (Screen 3.1).

**Happy Path (Hard Deletion of Unlinked Material):**
1. **User:** opens the card for a test material ("Lavender Extract") that was never incorporated into any recipe (`dependentRecipes.length === 0`).
2. **System:** renders `[ 🗑️ Удалить продукт ]` in an active red state.
3. **User:** taps `[ 🗑️ Удалить продукт ]`.
4. **System:** shows permanent deletion warning: *«Безвозвратно удалить „Экстракт лаванды“? Записей в рецептах не найдено. Действие нельзя отменить»*.
5. **User:** confirms `[ Да, удалить ]`.
6. **System:** purges the row from `ingredients` and associated `price_history` cascading records, returning to the Pantry catalog.

**Error Paths:**
- Attempting hard delete on linked material (`dependentRecipes.length > 0`) → button `[ 🗑️ Удалить продукт ]` is disabled (`opacity-40`); tapping triggers prompt: *«Нельзя удалить: продукт используется в 8 десертах. Сначала удалите его из рецептур или воспользуйтесь безопасной архивацией»*.
- Archiving an already archived material → button dynamically swaps to `[ 🔄 Restore from Archive ]`; tapping reinstates material to active inventory (`isArchived = false`).

**Post-conditions:**
- Soft-archived items are excluded from active ingredient pickers during new recipe creation, preserving old costing accuracy.
- Hard deletion of unlinked items cleans device storage safely without foreign key constraint violations.

---

## Preconditions
- Target material exists in SQLite database.
- Dependency count `dependentRecipes.length` evaluated.

---

## Acceptance Criteria
- [ ] **AC-1 (Strict Hard Delete Guard):** Physical deletion button `[ 🗑️ Удалить продукт ]` is strictly disabled (`disabled={dependentCount > 0}`) whenever the material is referenced in any active or archived recipe.
- [ ] **AC-2 (Informative Block Feedback):** Tapping the disabled delete button displays an alert identifying the exact count of linked recipes and advising soft archiving.
- [ ] **AC-3 (Soft Delete State):** Triggering `[ 📦 Перенести в архив ]` flags the SQLite record as `is_archived = 1` and stamps `archived_at = CURRENT_TIMESTAMP` without row deletion.
- [ ] **AC-4 (Picker Isolation):** Archived materials are excluded from selection menus on Dessert Cost Calculator (Screen 2.2) and Sub-Recipe Tech Card (Screen 2.5).
- [ ] **AC-5 (Historical Integrity):** Archived materials remain rendered in past dessert recipes with a muted tag `[Archived]` without affecting calculated sums.
- [ ] **AC-6 (Restoration Reversibility):** An archived item provides a one-tap `[ 🔄 Restore from Archive ]` action to return to active inventory.
- [ ] **AC-7 (Kitchen Ergonomics):** Archive and Delete controls are vertically separated to prevent mis-clicks and maintain minimum height of $\ge 48$ dp.

---

## UI / UX Behavior
Screen: [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)
- Bottom Action Zone:
  - Archive Button: `w-full py-3.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 font-semibold mb-3 flex items-center justify-center gap-2`.
  - Delete Button: `w-full py-3.5 rounded-xl text-red-600 dark:text-red-400 font-medium flex items-center justify-center gap-2`. When disabled: `opacity-40` with `Lock` icon.
- Discard/Confirm Modals: Native `Alert.alert` with explicit actions.

---

## Data Contract

```typescript
export interface ArchiveIngredientParams {
  ingredientId: string;
  reason?: string;
}

export interface RestoreIngredientParams {
  ingredientId: string;
}

export interface DeleteIngredientParams {
  ingredientId: string;
}

export interface IntegrityCheckResult {
  ingredientId: string;
  canHardDelete: boolean;
  dependentRecipesCount: number;
  dependentOrdersCount: number;
  dependentItemNames: string[];
}
```

---

## Out of Scope
- Automatic ingredient substitution across recipes ("replace butter 82.5% with 72.5%") — substitutions are performed manually per recipe.
- Temporary trash bin with 30-day auto-purge — direct `isArchived` flag is used for lightweight MVP architecture.

---

## Technical Notes
- Drizzle ORM Foreign Key Safeguard:
  ```typescript
  export const ingredients = sqliteTable('ingredients', {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    isArchived: integer('is_archived', { mode: 'boolean' }).default(false).notNull(),
    archivedAt: text('archived_at'),
  });
  ```
- Foreign key constraint rule on `recipe_items.ingredient_id` uses `ON DELETE RESTRICT` to enforce referential integrity at the database engine level.

---

## Related
- `[F-023] Pantry Inventory & Unit Cost Engine`: [F-023-pantry-unit-cost-catalog.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog.md)
- `[F-026] Pantry Swipe Actions & Archiving`: [F-026-pantry-swipe-actions-archiving.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-026-pantry-swipe-actions-archiving.md)
- `[F-028] Ingredient Pack Sizing & Kitchen Unit Cost Calculator`: [F-028-ingredient-pack-cost-calculator.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-028-ingredient-pack-cost-calculator.md)
- `[Screen 3.2] Ingredient Card & Price History`: [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)
