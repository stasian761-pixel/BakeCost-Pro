# [F-029] «Хронологический журнал закупок и аудит инфляции поставщиков» (Chronological Purchase Ledger & Supplier Inflation Tracking)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.2 (Ingredient Card & Price History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)  
> **Target Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 3.1 (Pantry Inventory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Screen 3.3 (Quick Price Update)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Provides craft bakers with a transparent chronological purchase history ledger for raw ingredients, tracking supplier outlets, purchase dates, invoice amounts, and pack sizes, while automatically computing inflation deltas ($\Delta\%$) between procurement runs, exposing seasonal price surges, and preventing dessert cost distortion from one-off promotional discounts.

---

## Flow

**Trigger:** Baker taps the `[ + Закупка ]` button inside the "📈 PRICE HISTORY & INFLATION" card on Screen 3.2, or a new expense is logged via the receipt scanner on Screen 3.3.

**Happy Path (Add Purchase & Audit Inflation Trends):**
1. **User:** scrolls to the price history card in the ingredient modal and taps `[ + Закупка ]`.
2. **System:** reveals a compact BottomSheet containing:
   - Purchase Date (defaulting to today's calendar date);
   - Supplier / Store Name (horizontal row of 3–4 adaptive chips representing most recent and frequent vendors: `[ Метро C&C ]`, `[ Baker Wholesale ]`, `[ Auchan ]`, `[ Samokat ]`, automatically ordered by frequency and recency, plus 1-tap custom text entry);
   - Purchased Pack Size (prefilled with active size, e.g. `450 g`);
   - Total Cost on Receipt (`405.00 ₽`);
   - Toggle: `[✓] Set as active base price for recipes`.
3. **User:** selects adaptive supplier chip `[ Метро C&C ]` in 1 tap (avoiding virtual keyboard input with flour-dusted hands), inputs `405.00 ₽`, and keeps the base price toggle checked.
4. **System:** reactively calculates the new batch unit rate ($405 / 450 = 0.9000$ RUB/g) and benchmarks it against the chronologically prior ledger entry ($0.76$ RUB/g on 14.07.2026):
   - Inflation Delta: $\Delta\% = \frac{0.90 - 0.76}{0.76} \times 100\% = +18.0\%$;
   - Renders a red indicator badge `▲ +18.0% 🔴`.
5. **User:** taps `[ Добавить в журнал ]`.
6. **System:** atomically inserts the row into SQLite `price_history`, updates the ingredient's current working price, promotes the chosen vendor to the top of adaptive chips, sorts the history list descending by date, and plays an entry insertion animation.

**Error Paths:**
- Future purchase date selected → System shows validation prompt: *«Дата закупки не может быть позже сегодняшнего дня»* and resets date to current day.
- Total cost $\le 0$ or package size $\le 0$ → System highlights inputs in red: *«Укажите корректную сумму чека и вес»*.
- Accidental duplicate entry detected (same date & vendor) → System displays confirmation modal: *«Закупка от этого поставщика за эту дату уже существует. Обновить данные или добавить отдельной строкой?»*.
- Deleting an erroneous ledger entry → user swipes left on the history row; System prompts: *«Удалить запись закупки от {date}? Проценты инфляции соседних записей будут пересчитаны»*.

**Post-conditions:**
- New purchase record is committed to SQLite with foreign key linkage to `ingredientId`.
- Relative inflation percentages across the full chronological sequence are recalculated.
- All ledger data remains 100% accessible offline.

---

## Preconditions
- Target ingredient has been saved to SQLite and possesses a valid `id`.
- Table `price_history` is initialized.

---

## Acceptance Criteria
- [ ] **AC-1 (Chronological Ordering):** Ledger items are strictly sorted descending by purchase date (`purchaseDate DESC`, newest first). Equal dates resolve by `createdAt DESC`.
- [ ] **AC-2 (Inflation Delta Formula):** Inflation percentage is calculated relative to the chronologically preceding procurement event:
  $$\Delta\% = \frac{P_{unit, current} - P_{unit, previous}}{P_{unit, previous}} \times 100\%$$
  Formatted to 1 decimal place (e.g. `+18.0%` or `-5.2%`).
- [ ] **AC-3 (Trend Color Palette):**
  - Cost increase $\ge +3.0\%$ — red arrow up badge `▲ +18.0% 🔴`;
  - Cost decrease $\le -3.0\%$ — green arrow down badge `▼ -5.2% 🟢`;
  - Price fluctuation within $\pm 2.9\%$ — neutral grey badge `— 0.0% ⚪`;
  - The earliest (oldest) entry in history is badged as `— Baseline ⚪`.
- [ ] **AC-4 (Adaptive Frequent Supplier Chips in 1 Tap):** System automatically caches the 3–4 most recent/frequent suppliers in an LRU cache (`Metro C&C`, `Baker Wholesale`, `Auchan`, `Samokat`). Confectioners select vendors with a single kitchen tap without typing on a virtual keyboard.
- [ ] **AC-5 (Promotional Safeguard):** Includes checkbox `[✓] Set as active base price for recipes`. If unchecked (e.g. temporary flash sale), the transaction is recorded in history without lowering recipe costing benchmarks.
- [ ] **AC-6 (Swipe-to-Delete Correction):** Erroneous rows can be deleted via left-swipe, triggering instant re-indexing of adjacent inflation deltas.
- [ ] **AC-7 (Kitchen Ergonomics):** `[ + Закупка ]` button, ledger rows, adaptive chips, and confirmation controls adhere to minimum touch dimensions of $\ge 48 \times 48$ dp.

---

## UI / UX Behavior
Screen: [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)
- Card Header: `📈 PRICE HISTORY & INFLATION` with right-aligned button `[ + Закупка ]` (`text-sm font-semibold text-amber-600 bg-amber-50 dark:bg-amber-950/50 px-3 py-1.5 rounded-lg`).
- Ledger Row:
  - Top Line: Bold date `22.09.2026`, bullet `•`, vendor name `Metro C&C`, right-aligned colored delta badge `▲ +18.0% 🔴`.
  - Bottom Line (monospaced muted text): `405.00 ₽ for 450 g  ➔  0.90 ₽/g`.
  - Subtle divider: `border-b border-neutral-100 dark:border-neutral-800`.
- Empty State: *«No purchase history yet. Tap "+ Purchase" to log a store receipt»*.

---

## Data Contract

```typescript
export interface PriceHistoryEntry {
  id: string;                         // UUID
  ingredientId: string;               // UUID of parent material
  purchaseDate: string;               // YYYY-MM-DD
  storeOrSupplierName?: string;       // "Metro C&C"
  packageSize: number;                // 450
  purchasePriceRub: number;           // 405.00
  unitPriceRub: number;               // 0.9000
  priceChangePercent: number;         // +18.0
  isPromotional?: boolean;            // Flash sale flag
  createdAt: string;                  // ISO 8601
}

export interface AddPurchaseEntryParams {
  ingredientId: string;
  purchaseDate: string;
  storeOrSupplierName?: string;
  packageSize: number;
  purchasePriceRub: number;
  setAsCurrentBasePrice: boolean;
}

export interface AddPurchaseEntryResult {
  newEntry: PriceHistoryEntry;
  updatedBaseUnitPriceRub?: number;
  recalculatedHistory: PriceHistoryEntry[];
}
```

---

## Out of Scope
- Paper receipt image attachments — omitted in MVP to minimize device storage bloat and SQLite serialization overhead.
- Direct receipt scanning inside the ledger — routed through dedicated fast scanner [F-008](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md).
- Global commodity price tracking — records reflect only the baker's actual local procurement history.

---

## Technical Notes
- Date Storage: `purchaseDate` is stored in ISO `YYYY-MM-DD` string format for fast lexicographical sorting and SQL queries.
- Recalculation utility:
  ```typescript
  export function recalculateInflationDeltas(entries: PriceHistoryEntry[]): PriceHistoryEntry[] {
    const sorted = [...entries].sort((a, b) => a.purchaseDate.localeCompare(b.purchaseDate));
    return sorted.map((entry, index) => {
      if (index === 0) {
        return { ...entry, priceChangePercent: 0 };
      }
      const prev = sorted[index - 1];
      const delta = ((entry.unitPriceRub - prev.unitPriceRub) / prev.unitPriceRub) * 100;
      return { ...entry, priceChangePercent: Number(delta.toFixed(1)) };
    }).reverse();
  }
  ```
- Atomicity: Entry creation and optional parent base price updates run within a single Drizzle transaction `db.transaction(...)`.

---

## Related
- `[F-008] AI On-Device OCR Receipt Scanner & Batch Price Entry`: [F-008-receipt-ocr-scanner.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md)
- `[F-028] Ingredient Pack Sizing & Kitchen Unit Cost Calculator`: [F-028-ingredient-pack-cost-calculator.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-028-ingredient-pack-cost-calculator.md)
- `[F-030] Cascading Recipe Cost Impact Preview & Batch Repricing Engine`: [F-030-ingredient-cascading-impact-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-030-ingredient-cascading-impact-repricing.md)
- `[Screen 3.2] Ingredient Card & Price History`: [ingredient-card-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)
