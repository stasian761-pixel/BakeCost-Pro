# [F-003] «Витрина готовых десертов, мониторинг маржи и алерты сырьевой инфляции» (Dessert Catalog, Margin Monitoring & Inflation Alerts)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Desserts & Batches Catalog ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)), Costing Calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)), Order Details Form ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md))  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Priority:** Critical (Core production catalog and financial margin protection)

---

## Intent
Provides pastry chefs with an actionable production showcase of all signature cakes and pastries featuring real-time profit tracking, traffic-light margin badges, dual per-unit and per-1-kg metrics, and instant warning badges when grocery inflation shifts raw pantry prices.

---

## Flow

**Trigger:** User taps the «Десерты» tab in the bottom navigation bar (`app/(tabs)/desserts.tsx?tab=desserts`) or completes a new dessert calculation in the recipe constructor.

**Happy Path (Catalog Review & Inflation Repricing):**
1. **User:** opens the «Десерты» tab.
2. **System:** queries local SQLite `desserts`, computes profit margin via $\text{Margin} = \frac{\text{Price} - \text{Cost}}{\text{Price}} \times 100\%$, and applies the default sort `margin_desc` (highest margin items placed on top).
3. **System:** checks modification timestamps of pantry groceries in `ingredients` over the past 14 days. If butter, cream, or chocolate surged in price, an amber/red warning badge is attached to affected dessert cards (e.g., `⚠️ Cream 33% & Mascarpone price jumped (+18%)`).
4. **User:** reviews dessert card metrics comfortably at arm's length on the kitchen table:
   - Standard weight: `1.8 kg`;
   - Prime cost: `1 240 ₽` (`688 ₽/kg`);
   - Retail price: `2 600 ₽` (`1 444 ₽/kg`);
   - Net profit: `1 256 ₽` (`Margin 32% 🔴`).
5. **User:** taps `[ ⚡ Пересчитать цену ]` directly on the affected dessert card.
6. **System:** transitions to the recipe costing calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)) with refreshed ingredient purchase costs pre-loaded and a recommended selling price highlighted to restore target 45% margin.
7. **User:** taps `[ ➕ В новый заказ ]` on another dessert (e.g. *«Сникерс Карамельный»*).
8. **System:** opens the order creation modal ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)) with selected dessert ID, target weight, and standard retail price pre-filled.

**Error Paths:**
- Catalog is completely empty (no recipes created) → displays an illustrated empty state: *«В вашей кондитерской витрине пока пусто. Создайте первый десерт или загрузите демо-торт»* with a high-contrast CTA button `[ 🎂 Create First Dessert ]`.
- Free tier limit exceeded (attempting to save a 6th cake) → triggers subscription gate ([Screen 7.3 Paywall](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)).
- Negative profit margin (raw grocery cost exceeds selling price due to massive inflation) → card surfaces in bright alert red with badge `🚨 Loss-making Recipe (-8%)` and pins to the top when sorted by *«По марже (мин)»*.
- Search query returns no matches → banner: *«Десертов по запросу "Фисташка" не найдено»* with a quick query clear trigger.

**Post-conditions:**
- The baker maintains clear awareness of product profitability.
- When pantry prices update, catalog margins and warning badges refresh in $<1$ second.

---

## Preconditions
- Local SQLite database initialized, tables `desserts`, `recipes`, `ingredients`, `settings` ready.
- Initial onboarding completed ([F-001](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode.md), [F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)).

---

## Acceptance Criteria
- [ ] **AC-1:** Renders dessert cards with thumbnail photo, name, category, target weight, prime cost, selling price, net profit, and color-coded margin badge.
- [ ] **AC-2:** Each card itemizes dual metrics: total cake price and per-1-kg rate (e.g., `3 500 ₽ (1 590 ₽/kg)`).
- [ ] **AC-3:** Margin color badges enforce thresholds: 🟢 Green ($\ge 40\%$), 🟡 Amber ($30–39\%$), 🔴 Red ($< 30\%$).
- [ ] **AC-4:** Default sorting mode is `margin_desc` (highest margin first). Supports alternative sorts: margin ascending, price descending, cost descending, alphabetical (A–Z).
- [ ] **AC-5:** Category filter chips (`All`, `Cakes`, `Bento`, `Cupcakes`, `Tarts`, `Mousse`, `Cheesecakes`, `Sets`) filter items instantly ($<16$ ms).
- [ ] **AC-6:** When ingredient purchase price updates in the Pantry, any dessert using that item surfaces `⚠️ Price jumped: [Ingredients] (+X%)` within $<1$ second.
- [ ] **AC-7:** Tapping `[ ➕ В новый заказ ]` navigates to [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md) with prefilled dessert parameters.
- [ ] **AC-8:** On the Free tier with 5 existing desserts, tapping `[ ➕ New Dessert ]` directs to [Screen 7.3 Paywall](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md).

---

## UI / UX Behavior
Screen: [AI Docs/Screens/desserts-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)
- Top segmented control: `[FINISHED DESSERTS]` / `Sub-Recipes`.
- Card height $\ge 120$ dp for effortless readability from 1 meter distance.
- All touch targets adhere to the $\ge 48 \times 48$ dp standard.
- Bottom floating action button (FAB) `[ ➕ NEW DESSERT ]` sized $56 \times 56$ dp.

---

## Data Contract

```typescript
export type DessertCategory = 
  | 'Cakes' 
  | 'Bento' 
  | 'Cupcakes' 
  | 'Tarts' 
  | 'Mousse' 
  | 'Cheesecakes' 
  | 'Sets';

export type CatalogSortOption = 
  | 'margin_desc' 
  | 'margin_asc' 
  | 'price_desc' 
  | 'cost_desc' 
  | 'name_asc';

export interface DessertListItem {
  id: string;                         // UUID
  name: string;                       // «Сникерс Карамельный»
  category: DessertCategory;          // "Cakes"
  photoUri: string | null;            // Local file URI
  weightGrams: number;                // 2200
  primeCostRub: number;               // 1380.00
  sellingPriceRub: number;            // 3500.00
  profitRub: number;                  // 1980.00
  marginPercent: number;              // 48.0
  costPerKgRub: number;               // 627.27
  sellingPricePerKgRub: number;       // 1590.91
  hasInflationWarning: boolean;       // true if raw groceries surged
  inflationWarningText?: string;      // "Cream 33% & Mascarpone price jumped (+18%)"
  updatedAt: string;                  // ISO 8601
}

export interface DessertsCatalogFilters {
  activeTab: 'desserts' | 'subrecipes';
  searchQuery: string;
  category: DessertCategory | 'all';
  sortBy: CatalogSortOption;
}
```

---

## Out of Scope
- Granular sub-recipe loss/shrinkage calculation and gram-by-gram assembly (handled inside [F-005]).
- Batch warehouse inventory stock decrements on sale (the app focuses on costing and margin calculation).
- Image filters or graphic photo canvas editors.

---

## Technical Notes
- Persistence: Local SQLite `desserts` table referencing `sub_recipes` via `dessert_components`.
- State Management: Zustand store with memoized margin selectors ($<12$ ms for 50 items).
- Indexing: Composite SQLite indexes `idx_desserts_margin` and `idx_desserts_category` for zero-stutter 60 FPS scrolling.

---

## Related
- [`[F-004] Sub-Recipe Matrix & Dessert Dependency Registry`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry.md)
- [`[F-005] Dual Pricing & Weight Tolerance Breakdown`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md)
- [`[F-008] AI On-Device OCR Receipt Scanner & Batch Price Entry`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md)
- [`[Screen 2.1] Desserts & Batches Catalog`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)
- [`[Screen 2.2] Dessert Costing Calculator Core Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)
