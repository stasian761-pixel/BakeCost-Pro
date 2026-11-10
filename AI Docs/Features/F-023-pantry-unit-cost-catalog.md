# [F-023] «Каталог сырья, упаковки и авторасчет удельной цены» (Pantry Inventory & Unit Cost Engine (Pantry Inventory & Unit Cost Engine))

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.1 (Pantry Inventory & Price Tracker)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 2.5 (Sub-Recipe Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md), [Screen 3.2 (Ingredient Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md), [Screen 3.3 (Quick Batch Price Update)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)

---

## Intent
Provides craft bakers with a centralized inventory registry for food ingredients, packaging materials, and culinary consumables, featuring instant automatic package-to-unit cost conversions (₽/g, ₽/ml, ₽/pc, ₽/m) tailored for kitchen scale measurements, category filtering, and sub-16ms local search.

---

## Flow

**Trigger:** The baker navigates to the «Кладовая» tab (Tab 3 in the bottom navigation bar) or returns after creating or updating an inventory item.

**Happy Path (Browse Pantry & Inspect Unit Costs):**
1. **User:** taps the «Кладовая» tab in the bottom bar.
2. **System:** fetches active items from the local SQLite database, calculates unit prices ($P_{unit} = P_{purchase} / S_{package}$), and renders the item card list grouped by the selected category.
3. **User:** taps the "🥛 Dairy (6)" chip in the horizontal filter carousel.
4. **System:** instantly ($<16$ ms) filters the list with zero network latency, displaying butter, cream cheese, heavy cream, and condensed milk.
5. **User:** types "cremette" into the search bar.
6. **System:** filters items with a 150ms debounce across name and brand fields, displaying the "Cream Cheese Cremette (Hochland Professional)" card.
7. **System:** highlights the unit cost prominently in bold **`0.65 ₽ / g`**, accompanied by bulk reference **`650.00 ₽ / kg`**, and purchase specifications (*"Bucket: 800 g = 520.00 ₽"*). If the price previously changed, the previous purchase price is displayed with a strikethrough: *"Was: 480.00 ₽ ➔ Now: 520.00 ₽ (+8.3%)"*.
8. **User:** switches sort order to "By Unit Price (High to Low)".
9. **System:** instantly reorders the list, floating premium Belgian chocolate and freeze-dried berry powders to the top.

**Error Paths:**
- Search query produces zero matches → System renders a friendly empty state: *"No items found for '{query}'. Check for typos or reset category filter"* with a `[ Reset Filters ]` button.
- Database is empty (initial app run without onboarding presets) → System shows an onboarding prompt: *"Your pantry is empty. Add your first ingredient or load standard bakery presets"* with buttons `[ + Добавить вручную ]` and `[ 📦 Load 30 Bakery Starter Items ]`.
- Corrupt package size ($S_{package} \le 0$) in database → System guards against division by zero, logs a warning, and renders `0.00 ₽/g` with a `⚠️ Invalid Package Size` badge.

**Post-conditions:**
- The baker views precise kitchen-scale unit costs without requiring mental arithmetic or external calculator apps.
- Search query and category filter selections persist across in-session screen navigation.

---

## Preconditions
- Local SQLite database initialized and Drizzle migrations successfully applied.
- Currency preferences (defaulting to "₽") loaded from bakery configuration.

---

## Acceptance Criteria
- [ ] **AC-1 (Unit Cost Formula Precision):** Unit cost is computed via $P_{unit} = \frac{P_{purchase}}{S_{package}}$, persisted in SQLite with 4 decimal places (for items costing $<1$ ₽/g, e.g., all-purpose flour at $0.0550$ ₽/g), and formatted to 2 decimals on display cards (`0.06 ₽ / g` with full precision on tap).
- [ ] **AC-2 (Physical & Piece Metric Support):** The system supports 4 distinct measurement types (`unitType`):
  - `gram` — displayed in `₽ / g` with reference per 1 kg `(₽ / kg)`;
  - `ml` — displayed in `₽ / ml` with reference per 1 L `(₽ / L)`;
  - `piece` — displayed in `₽ / pc` (cake drums, boxes, candles);
  - `meter` — displayed in `₽ / m` (satin ribbons, acetate collar film).
- [ ] **AC-3 (Old vs. New Price Display):** When price history reflects a change (`previousPurchasePriceRub !== null`), the card explicitly displays the previous price strikethrough alongside the updated rate: *"480.00 ₽ ➔ 520.00 ₽ (+8.3%)"*.
- [ ] **AC-4 (Search and Filter Performance):** Local full-text search across 200+ inventory items and category chip switching executes in $<16$ ms (60 FPS) on device.
- [ ] **AC-5 (Multi-Mode Sorting):** Supports 4 sorting options:
  - `By Inflation Rate 📈` (highest price increase percentage first);
  - `Alphabetical (A–Z)`;
  - `By Unit Price (High to Low)`;
  - `By Purchase Date (Recently updated first)`.
- [ ] **AC-6 (Kitchen UI Ergonomics):** All interactive targets (category chips, sort selectors, ingredient cards) maintain bounds $\ge 48 \times 48$ dp.
- [ ] **AC-7 (Empty States):** Graceful empty states for empty search results and empty categories with instant reset action.

---

## UI / UX Behavior
Screen: `ai_docs/screens/pantry-catalog-screen.md`
- Search bar: rounded input `bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-3 text-base` with `Search` icon and clear button `✕`.
- Category chips: horizontal `ScrollView horizontal showsHorizontalScrollIndicator={false}`. Active chip is highlighted in accent `bg-amber-500 text-white font-semibold`.
- Item card: `bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 mb-3 shadow-sm`.
- Highlighted unit price: monospace bold font `font-mono font-bold text-lg text-neutral-900 dark:text-neutral-50`.

---

## Data Contract

```typescript
export type IngredientUnitType = 'gram' | 'ml' | 'piece' | 'meter';

export type IngredientCategory = 
  | 'dairy'        // Butter, cream cheese, milk, cream
  | 'chocolate'    // Cocoa butter, chocolate callets, cacao powder
  | 'grocery'      // Flour, sugars, pectin, leavening
  | 'fruit_puree'  // Frozen berry purees, freeze-dried fruit
  | 'nuts_seeds'   // Almond flour, hazelnut paste, nuts
  | 'decor'        // Gel food colorings, sprinkles, toppers
  | 'packaging'    // Cake boxes, reinforced drums, bags
  | 'consumables'; // Piping bags, gloves, parchment paper

export interface PantryItemSummary {
  id: string;
  name: string;
  brand?: string;
  category: IngredientCategory;
  unitType: IngredientUnitType;
  
  // Package sizing and purchase prices
  packageSize: number;
  purchasePriceRub: number;
  previousPurchasePriceRub?: number;
  
  // Computed unit prices
  unitPriceRub: number;
  pricePerBulkUnitRub?: number; // per 1 kg or 1 L
  
  // Inflation metrics
  priceChangePercent: number;
  priceChangeTrend: 'up' | 'down' | 'stable';
  lastPriceUpdatedAt: string; // ISO 8601
  
  // Recipe dependencies
  dependentRecipesCount: number;
  isArchived: boolean;
}

export interface PantryListFilterParams {
  query?: string;
  category?: IngredientCategory | 'all';
  sortBy: 'inflation_desc' | 'name_asc' | 'unit_price_desc' | 'updated_at_desc';
}
```

---

## Out of Scope
- Batch paper receipt scanning via On-Device OCR — specified in [F-008](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md).
- Comprehensive supplier vendor directory management (tax IDs, contracts) — simple note field only in [F-026](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-026-pantry-swipe-actions-archiving.md).
- Automated raw weight inventory subtraction after order completion (physical stock countdown) — deferred to v2.

---

## Technical Notes
- Unit price calculation utility:
  ```typescript
  export function calculateUnitPrice(purchasePrice: number, packageSize: number): number {
    if (packageSize <= 0) return 0;
    return Number((purchasePrice / packageSize).toFixed(4));
  }
  ```
- Instant search employs React 18 `useDeferredValue` or `lodash/debounce` at 150ms to eliminate UI thread jitter.
- Category iconography powered by `lucide-react-native` alongside culinary emojis.

---

## Related
- `[F-008] AI On-Device OCR Receipt Scanner & Batch Price Entry`: [F-008-receipt-ocr-scanner.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md)
- `[F-024] Pantry Inflation Tracker & Cascading Repricing Banner`: [F-024-pantry-inflation-cascade-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-024-pantry-inflation-cascade-repricing.md)
- `[F-025] Pantry Ingredient Dependency Matrix & Cross-Filter`: [F-025-ingredient-dependency-matrix-inspector.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-025-ingredient-dependency-matrix-inspector.md)
- `[Screen 3.1] Pantry Inventory & Price Tracker`: [pantry-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)
