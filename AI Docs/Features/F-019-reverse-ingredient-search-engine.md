# [F-019] «Двухуровневый поиск заготовок по названию и сырью» (Two-Tier Ingredient & Sub-Recipe Search Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 2.4 (Sub-Recipes Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Entities:** `sub_recipes`, `sub_recipe_ingredients`, `ingredients`

---

## Intent
Enables confectioners to instantly find modular batches and sub-recipes not just by recipe title (*«ganache»*, *«sponge»*), but by any raw pantry ingredient (*«pectin NH»*, *«mascarpone»*, *«54% chocolate»*), visually highlighting the matched ingredient directly on the batch card.

---

## Flow

**Trigger:** The user taps the search input `🔍 [Search]` on [Screen 2.4 (Sub-Recipes Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md) and begins typing.

**Happy Path (Reverse ingredient search):**
1. **User:** types *«пектин»* into the search input.
2. **System:** with a 150 ms debounce executes a dual SQLite query:
   - Match in `sub_recipes.name`;
   - Match in associated `ingredients.name` via `sub_recipe_ingredients`.
3. **System:** filters the directory to matching batches (e.g., *«🍓 Клубничное конфи с пектином NH»*, *«Малиновый конфитюр»*).
4. **System:** if a card matched via an ingredient, displays an accented badge: `🔍 Matched via Raw Material: Mascarpone Cheese (250 g)` (or the respective matched pantry ingredient with quantity).
5. **User:** taps the category chip `[ 🍓 Начинки и конфи ]`.
6. **System:** combines search term with selected category, instantly narrowing the list in $<16$ ms without screen reload.
7. **User:** taps the clear button `(✕)` in the search bar.
8. **System:** clears the search query and restores the complete batch list preserving category selection.

**Error Paths:**
- Query entered with zero matches (e.g., *«агар-агар»*) → displays kitchen empty state: *«No sub-recipes found containing «агар-агар»»* with button `[ ➕ Create sub-recipe with this ingredient ]`.
- Special characters or accidental whitespace (`"   %%?   "`) → input sanitized, whitespace trimmed, preventing SQL query failure.
- Ingredient deleted from Pantry that was historically used in a batch → handled gracefully using historical ingredient name snapshot (`snapshot_name`).

**Post-conditions:**
- Baker quickly finds all creams or fillings consuming a specific perishable or high-cost ingredient.
- Search state is preserved upon return during the active session.

---

## Preconditions
- Local SQLite database initialized with `sub_recipes` and `sub_recipe_ingredients`.
- Screen 2.4 is active (Desserts tab, Sub-recipes segment).

---

## Acceptance Criteria
- [ ] **AC-1 (Dual-layer filtering):** Text query matches against both batch title (`sub_recipes.name`) and raw ingredient names (`ingredients.name`).
- [ ] **AC-2 (Match reason indicator):** When matched by ingredient, card displays badge `🔍 Matched via Raw Material: [Ingredient Name] ([Grams/ml])` (e.g. `🔍 Matched via Raw Material: Mascarpone Cheese (250 g)`).
- [ ] **AC-3 (Kitchen debounce & performance):** Filtering completes in $<50$ ms on catalogs up to 500 recipes with 150 ms debounce.
- [ ] **AC-4 (Category intersection):** Search query and active category chip intersect with `AND` logic.
- [ ] **AC-5 (One-tap clear):** Tapping `(✕)` icon instantly clears query, dismisses keyboard, and restores full list.
- [ ] **AC-6 (Empty state with call to action):** When 0 results match, shows empty state with CTA to create a new batch pre-filling the query.

---

## UI / UX Behavior
Screen: [sub-recipes-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md)
- Search bar: 48 dp height, `bg-neutral-100 dark:bg-neutral-800`, placeholder: *«Sub-recipe name or raw material (pectin, cheese)...»*.
- Keyboard: native `default` with `search` action key.
- Clear icon: generous $44 \times 44$ dp touch target with `XCircle` icon.

---

## Data Contract

```typescript
export interface SubRecipeSearchQuery {
  searchTerm: string;                  // Min 1 character
  categoryId?: string | null;          // Category UUID or null (All)
}

export interface MatchedIngredientSnippet {
  ingredientId: string;
  ingredientName: string;
  amountGrams: number;
}

export interface SubRecipeSearchResultItem {
  subRecipeId: string;
  subRecipeName: string;
  category: string;
  matchedBy: 'name' | 'ingredient' | 'both';
  matchedIngredient?: MatchedIngredientSnippet;
  outputWeightGrams: number;
  costPer100gRub: number;
  dependentDessertsCount: number;
  hasPriceWarning: boolean;
}
```

---

## Out of Scope
- In-line voice recognition inside search input (voice features handled via [F-010: Hands-Free Kitchen](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md)).
- Full-text search inside cooking instructions or recipe notes.

---

## Technical Notes
- Index optimization in SQLite:
  `CREATE INDEX idx_sri_search ON sub_recipe_ingredients(sub_recipe_id, ingredient_id);`
- Case-insensitive UTF-8 search handled via SQLite `COLLATE NOCASE` or lowercase pre-normalization in Drizzle ORM repository.

---

## Related
- `[F-004] Sub-Recipe Matrix & Dependency Registry`: [F-004-sub-recipe-matrix-registry.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry.md)
- `Screen 2.4`: [sub-recipes-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md)
- `Screen 3.1 (Pantry)`: [pantry-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)
