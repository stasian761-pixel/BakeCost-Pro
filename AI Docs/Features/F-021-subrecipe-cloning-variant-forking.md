# [F-021] «Вариативное клонирование и адаптивное дублирование заготовок» (Sub-Recipe Recipe Cloning & Variant Forking)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 2.4 (Sub-Recipes Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md)

---

## Intent
Enables confectioners to create an autonomous duplicate of an existing sub-recipe in one tap (retaining all constituent groceries, shrinkage/trimming loss percentages, and process steps) to rapidly formulate flavor variations (e.g., chocolate frosting derived from a vanilla base) without re-entering grocery lines from scratch.

---

## Flow

**Trigger:** The baker taps the card context menu `⋮` on [Screen 2.4 (Sub-Recipes Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md) and selects *«Duplicate Recipe»*.

**Happy Path (Cloning baseline frosting for chocolate variation):**
1. **User:** taps `⋮` on *«🍦 Крем-чиз на сливках 33%»* and selects `[ 📑 Дублировать заготовку ]`.
2. **System:** presents a compact modal dialog pre-filled with: *«Крем-чиз на сливках 33% (Копия)»*.
3. **User:** adjusts name to *«Крем-чиз шоколадный с Callebaut»* and taps `[ Создать копию ]`.
4. **System:** inside an atomic SQLite transaction:
   - Generates a new sub-recipe UUID;
   - Copies category, output yield (`outputWeightGrams`), loss percentages (`shrinkagePercent`, `trimmingLossPercent`);
   - Replicates all grocery rows in `sub_recipe_ingredients` maintaining gram measurements and pantry links;
   - Clears dessert dependency bindings (`dependentDesserts = []`), labeling card as *«⚪ Unassigned Batch»*;
   - Sets `is_archived = false` (cloned variant is always active, even if source was archived);
   - Freezes price snapshot at moment of duplication.
5. **System:** triggers a Haptic notification and displays option modal: `[ Открыть техкарту сейчас ]` or `[ Остаться в каталоге ]`.
6. **User:** taps `[ Открыть техкарту сейчас ]`.
7. **System:** navigates to [Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md) where the baker adds melted dark chocolate and saves the variation.

**Error Paths:**
- Name conflicts with existing batch → validation error: *«Заготовка с таким названием уже существует. Добавьте уточнение»*.
- Title left blank → creation CTA remains disabled.
- Storage failure during clone insertion → transaction rolls back, presents alert: *«Не удалось создать дубликат. Попробуйте еще раз»*.

**Post-conditions:**
- Autonomous sub-recipe established; modifying clone has zero side effects on original recipe.
- Original sub-recipe preserves all connections with existing finished cakes.

---

## Preconditions
- Source sub-recipe exists in database with at least 1 ingredient line.
- Screen 2.4 is active.

---

## Acceptance Criteria
- [ ] **AC-1 (Action availability):** Action *«Duplicate Recipe»* is accessible via `⋮` menu on every batch card.
- [ ] **AC-2 (Parametric replication):** Duplicate faithfully copies category, yield weight, shrinkage factor, trimming loss percentage, baking temp/time, and complete ingredient list.
- [ ] **AC-3 (Dependency isolation):** New clone starts with 0 linked cakes (`dependent_desserts_count = 0`), while original preserves all links intact.
- [ ] **AC-4 (Default title generation):** Input field auto-fills with `[Original Name] (Copy)` with cursor focused at end of string.
- [ ] **AC-5 (Kitchen touch ergonomics):** Menu items maintain $\ge 48$ dp touch target height.
- [ ] **AC-6 (Atomic execution):** Duplication of a 15-ingredient recipe finishes in SQLite in $<30$ ms.

---

## UI / UX Behavior
Screen: [sub-recipes-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md)
- Menu button `⋮`: $44 \times 44$ dp touch target, `MoreVertical` icon.
- Popover menu: elevated shadow `shadow-lg`, `Copy` icon accompanying *«Duplicate Recipe»*.
- Dialog: minimalist input card with `[ Отмена ]` and `[ Создать копию ]` (`bg-primary-600 text-white`).

---

## Data Contract

```typescript
export interface CloneSubRecipeRequest {
  sourceSubRecipeId: string;
  newSubRecipeName: string;
  scaleMultiplier?: number;            // Default: 1.0
}

export interface CloneSubRecipeResponse {
  success: boolean;
  newSubRecipeId: string;
  newSubRecipeName: string;
  totalBatchCostRub: number;
  costPer100gRub: number;
  outputWeightGrams: number;
  createdAt: string;                   // ISO 8601
}
```

---

## Out of Scope
- Two-way synced inherited variations (forking is strictly decoupled).
- Batch multi-selection cloning (cloning is executed per individual card).

---

## Technical Notes
- Implemented via Drizzle ORM transaction copying source records:
  ```typescript
  await db.transaction(async (tx) => {
    // 1. insert clone row with is_archived = false
    // 2. batch insert cloned ingredients
  });
  ```
- Context menu options taxonomy on [Screen 2.4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md):
  1. `[ 📑 Duplicate Recipe ]` (this feature F-021);
  2. `[ 📦 Archive Sub-Recipe ]` — soft delete (`is_archived = true`), excluding it from future cake selectors;
  3. `[ 🗑 Удалить ]` — hard delete, strictly blocked by SQLite `FOREIGN KEY ... ON DELETE RESTRICT` whenever active parent cakes exist, offering the option to archive instead.

---

## Related
- `[F-004] Sub-Recipe Matrix & Dependency Registry`: [F-004-sub-recipe-matrix-registry.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry.md)
- `Screen 2.4`: [sub-recipes-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md)
- `Screen 2.5 (Tech Card)`: [sub-recipe-tech-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md)
