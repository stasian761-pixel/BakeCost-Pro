# [F-060] «Сквозная контекстная синхронизация рецептуры и каскадный пересчет себестоимости десерта» (Contextual Batch Recipe Scaling & Costing Sync Bridge)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.3 (Pan Dimension Scaling Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 2.2 (Dessert Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md), [Screen 4.1 (Orders Calendar)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)

---

## Intent
Establishes a seamless bridge between the mathematical pan scaler and the SQLite recipe database: when invoked from an active dessert or sub-recipe tech card, proportionally scales all ingredient quantities by multiplier $K$, commits an atomic SQLite transaction, and cascades cost and margin updates without tedious manual layer recalculations.

---

## Flow

**Trigger:** Tapping contextual action button `[ 💾 Применить к рецепту десерта ]` or `[ 💾 Применить к заготовке ]` in the bottom action bar on [Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md).

**Happy Path 1 (Contextual Scaling from Screen 2.2):**
1. **User:** views [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) for "Carrot Mousse Cake" (weight 1.2 kg, pan $\varnothing 16$ cm, cost 840 ₽) and taps toolbar action "Change Pan Size".
2. **System:** navigates to Screen 5.3 passing query param `?dessertId=uuid-123`, pre-filling 16 cm source diameter and displaying calling context banner.
3. **User:** selects target diameter 22 cm ($K = 1.8906$).
4. **User:** taps prominent button `[ 💾 Применить к рецепту десерта ]`.
5. **System:** displays a bottom sheet confirmation modal with selective layer breakdown and technological gap retention (for mousse cakes):  
   - `[✓] Sponge layer (16 ➔ 22 cm, ×1.89)`  
   - `[✓] Mango Mousse (18 ➔ 24 cm, auto-calculated preserving +2 cm margin: K = 1.78)`  
   - `[ ] Chocolate decor ring (fixed piece decor, do not rescale)`  
   Total delta: weight 1.20 kg ➔ 2.27 kg (+89%), food cost 840 ₽ ➔ 1,588 ₽.
6. **User:** taps `[ Подтвердить пересчет ]`.
7. **System:** within an atomic SQLite transaction:
   - multiplies quantities of only selected dessert layers by their corresponding multipliers;
   - re-evaluates baking shrinkage (10%) and leveling trimming waste (12%);
   - updates total composite recipe prime cost;
   - stores updated pan dimensions ($\varnothing 22$ cm) in the dessert record.
8. **System:** dismisses Screen 5.3 returning to Screen 2.2, triggers `Haptics.notificationAsync(Success)`, and displays a floating toast: *«Рецепт пересчитан под форму 22 см (себестоимость 1 588 ₽)»*.

**Happy Path 2 (Standalone Execution without Open Recipe Context):**
1. **User:** launches Screen 5.3 from Operations Dashboard 1.1 with no query parameters.
2. **System:** hides the `[ 💾 Применить к рецепту десерта ]` button, rendering only standalone actions `[ 📋 Скопировать список ]` and `[ 💬 В смету Max ]`.

**Error Paths:**
- Dessert is linked to active commercial orders in [Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md) → System: surfaces safe fork options: *«Этот торт забронирован в 3 активных заказах. Пересчитать базовую техкарту или сохранить как новый вариант десерта?»* offering `[ Сохранить как копию 22 см ]` and `[ Update Original ]`.
- SQLite write failure or locked database file → System: triggers immediate `ROLLBACK`, leaves recipe untouched, and alerts baker: *«Ошибка сохранения изменений. Попробуйте еще раз»*.
- Dismissal via `[ ✕ Назад ]` navigation button without confirmation → System: aborts scaling, preserving existing database weights.

**Post-conditions:**
- Scaled recipe weights and recalculated production costs are persisted in SQLite, immediately reflected in catalog margin badges on [Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md).

---

## Preconditions
- URL contains a valid `dessertId` or `recipeId` corresponding to an existing SQLite record.

---

## Acceptance Criteria
- [ ] **AC-1 (Conditional Context Button Visibility):** Button `[ 💾 Применить к рецепту десерта ]` renders ONLY when `dessertId` or `recipeId` query parameter is present.
- [ ] **AC-2 (Atomic SQLite Transaction):** Scaling of dessert layers, ingredient amounts, and prime costs is executed inside `db.transactionAsync()`. Any failure results in a complete rollback.
- [ ] **AC-3 (Audit Confirmation Modal):** Tapping apply triggers an audit sheet displaying old/new batch weights and old/new prime food costs.
- [ ] **AC-4 (Active Orders Safeguard):** If the entity is linked to orders in status "Accepted", "In Progress", or "Ready", the system prompts the user to fork a new recipe variant to prevent retroactively corrupting existing quotes.
- [ ] **AC-5 (Cascading Prime Cost Updates):** Applying multiplier $K$ updates gross batch weight, raw material costs ($C_{raw}$), loss coefficients ($K_{loss}$), labor hours, and tax liabilities.
- [ ] **AC-6 (Handoff Toast & Return Navigation):** Upon successful transaction commit, tool dismisses to caller screen with success haptics and toast confirmation.
- [ ] **AC-7 (Selective Layer Scaling & Smart Gap Retention):** Pastry chefs can uncheck individual layers (e.g. piece decor). For mousse cakes with concentric nested layers of different diameters, the system maintains the technological perimeter gap $\Delta$ (1–2 cm) when scaling the outer ring.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/pan-scaler-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)
- Contextual Button:
  `w-full py-4 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-[0.98] shadow-md flex-row items-center justify-center gap-2 mb-3`.
  - Text: `text-white font-bold text-base`.
- Confirmation Audit Sheet:
  `p-6 bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-2xl`.
  - Delta Box: `bg-neutral-100 dark:bg-neutral-800 p-3 rounded-xl flex-row justify-between items-center my-3`.
  - Cost Delta Badge: `text-amber-600 font-extrabold text-lg`.

---

## Data Contract

```typescript
export interface ScaleRecipePayload {
  entityType: 'dessert' | 'subrecipe';
  entityId: string;
  sourceDiameterCm: number;
  targetDiameterCm: number;
  scaleRatio: number;                 // Multiplier K
  isForkNewVariantRequested: boolean; // Fork into "Cake (22cm)"
}

export interface ScaleRecipeResult {
  success: boolean;
  entityId: string;
  previousWeightGrams: number;
  newWeightGrams: number;
  previousCostRub: number;
  newCostRub: number;
  activeOrdersWarningCount?: number;
}
```

---

## Out of Scope
- Piece decor accessories scaling (fondant figurines, acrylic toppers, sugar flowers) — custom piece decor retains fixed costs irrespective of cake diameter.
- Automated price changes for previously finalized customer invoices — scaling strictly updates master tech cards or pending order drafts.

---

## Technical Notes
- Ingredient weights in SQLite are persisted in grams as `INTEGER` or `REAL`, scaled via `Math.round(weight * scaleRatio)`.
- Drizzle ORM transactions ensure ACID compliance across offline Android/iOS storage without network access.

---

## Related
- [`[F-005] Composite Multi-Layer Dessert Costing Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine.md)
- [`[F-020] Sub-Recipe Inflation Audit & Fast Batch Repricing`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing.md)
- [`[F-058] Interactive Pan Geometry & Wall Height Scaling Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-058-pan-geometry-ratio-engine.md)
- [dessert-calculator-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)
- [pan-scaler-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)
