# [F-033] «Пакетный ввод цен через NumPad-карусель («Далее ➔») и быстрый поиск сырья» (Rapid Batch NumPad Carousel & In-Receipt Fast Search)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.3 (Quick Batch Price Update «Store Receipt»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 3.1 (Pantry Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Screen 3.2 (Ingredient Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Enables ultra-fast entry and manual calibration of purchase prices across 10–20 grocery lines in under 30 seconds without keyboard dismissal via continuous NumPad focus stepping with `[ Далее ➔ ]` and instant in-receipt pantry search.

---

## Flow

**Trigger:** The baker opens the «Store Receipt» modal ([Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)) and taps on the price input of any row, or uses the quick search field to append an ingredient line.

**Happy Path (Continuous NumPad Carousel Entry):**
1. **User:** taps on the price field of the first receipt row `[ 343.00 ₽ ✏️ ]` («Сливочное масло 82.5%»).
2. **System:** highlights active row (amber accent border, focus) and opens a dedicated on-screen NumPad with $\ge 48$ dp touch targets and a prominent action key **`[ Далее ➔ ]`**.
3. **User:** types `405` and taps **`[ Далее ➔ ]`**.
4. **System:** validates the price, updates the pack cost, recalculates unit rate ($0.90$ ₽/g), and automatically advances input focus to the subsequent row («Сыр Cremette Hochland 800 г»), smoothly auto-scrolling the list without dismissing the keyboard.
5. **User:** types `520` ➔ taps **`[ Далее ➔ ]`** ➔ types `395`... navigating through the entire receipt in 20–30 seconds.
6. **User:** on the final receipt row, the NumPad key transforms into **`[ Готово ✓ ]`**; tapping it un-focuses inputs, closes the NumPad, and reveals the receipt summary footer.

**Happy Path (Quick Search & Append from Pantry):**
1. **User:** notices an unlisted item («Какао Cacao Barry») and taps `[ 🔍 + Быстро добавить товар в чек вручную... ]`.
2. **User:** types initial characters *«кака»*.
3. **System:** filters local SQLite pantry entries in $<50$ ms and displays a compact suggestion list with current benchmark prices.
4. **User:** taps «Какао-порошок Extra Brute (1 кг)».
5. **System:** appends a new row to the receipt with current baseline price, sets active focus on its price input, and engages the NumPad.

**Error Paths:**
- Zero or negative price entered $\le 0$ ₽ → orange input border, transitions locked via `[ Далее ➔ ]`, helper alert: *«Введите цену покупки больше 0 ₽»*.
- Abnormally high price (>300% inflation surge) → `Haptics.notificationWarning` vibration, warning badge `⚠️ Check amount! +320% spike`; navigation permitted but flagged for baker scrutiny.
- Searched item not found in Pantry → dropdown suggests `[ + Create new ingredient "..." ]`, redirecting to the ingredient creation card ([Screen 3.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)).

**Post-conditions:**
- All receipt rows feature updated purchase pack prices.
- Reactive unit rates per gram/milliliter/piece are recomputed.
- Summary metrics are ready for basket inflation analysis and cascading recalculation.

---

## Preconditions
- The user has at least 1 ingredient in the local SQLite Pantry, or pre-seeded starter catalog is present.
- Screen 3.3 is initialized with store vendor and procurement date.

---

## Acceptance Criteria
- [ ] **AC-1 (Seamless NumPad Carousel Stepping):** Tapping `[ Далее ➔ ]` commits the current input value and shifts focus to the next row's price field in $\le 50$ ms without keyboard flickering or layout jumping.
- [ ] **AC-2 (Auto-Scrolling Active Row):** Upon focus advancement, the target receipt row auto-scrolls into the viewport above the NumPad with at least $16$ dp bottom clearance.
- [ ] **AC-3 (Kitchen Ergonomic Key Sizing):** All virtual NumPad keys measure at least $52 \times 48$ dp, supporting single-thumb typing with flour-dusted hands or nitrile gloves.
- [ ] **AC-4 (Local Sub-50ms Search):** Querying by 2 characters in the quick-add input filters up to 500 SQLite pantry items in $\le 30$ ms completely offline.
- [ ] **AC-5 (Row Removal Safeguard):** Tapping `[✕]` on a receipt row removes it from the current updating session without deleting the ingredient from the permanent Pantry catalog.
- [ ] **AC-6 (Terminal Done Button Transformation):** On the last receipt item, `[ Далее ➔ ]` turns into `[ Готово ✓ ]` with brand accent coloring; tapping dismisses the NumPad and scrolls to the checkout summary.
- [ ] **AC-7 (Store Vendor & Date Presets):** Header provides fast vendor presets (`Metro C&C`, `Food City`, `VkusVill`, `Pastry Market`, `+ Custom`) and purchase date selection (today / calendar picker).

---

## UI / UX Behavior
Screen: [AI Docs/Screens/quick-price-update-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)
- Price input field: prominent container `px-3 py-2 bg-amber-50 dark:bg-amber-950/30 border-2 rounded-xl text-lg font-bold font-mono`.
- Active state: `border-amber-500 shadow-md scale-102 transition-all`.
- On-screen NumPad: fixed bottom sheet `h-64 bg-neutral-900 text-white rounded-t-3xl p-3 grid grid-cols-4 gap-2`.
- `[ Далее ➔ ]` key: double-height or accent column key with tactile response `Haptics.impactLight`.
- Quick-add input: `w-full h-12 px-4 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center gap-2`.

---

## Data Contract

```typescript
export interface NumPadStepFocusEvent {
  currentIndex: number;
  nextIndex: number;
  currentValue: number;
  isLastItem: boolean;
}

export interface QuickSearchPantryItem {
  id: string;
  name: string;
  category: string;
  packageWeightGrams: number;
  packagePriceRub: number;
  unitPriceRub: number;
  unitType: 'gram' | 'ml' | 'piece' | 'meter';
  dependentRecipesCount: number;
}

export interface InReceiptDraftRow {
  localRowId: string;
  ingredientId: string;
  name: string;
  packageSize: number;
  unitType: 'gram' | 'ml' | 'piece' | 'meter';
  previousPriceRub: number;
  newPriceRub: number;
  isManualEdited: boolean;
}
```

---

## Out of Scope
- Handwritten cursive grocery note OCR — handled directly via rapid NumPad carousel input.
- External enterprise ERP / 1C accounting synchronization.

---

## Technical Notes
- Focus carousel implementation: array of React `useRef<TextInput[]>([])` triggered via `refs[index + 1]?.focus()`.
- Keyboard glitch prevention: dedicated `VirtualNumPad` using React Native `View` and `Pressable` rather than OS native soft keyboard ensures smooth 60 FPS transitions across mid-range Android devices.

---

## Related
- `[Screen 3.3] Quick Batch Price Update «Store Receipt»`: [quick-price-update-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)
- `[F-028] Ingredient Pack Sizing & Kitchen Unit Cost Calculator`: [F-028-ingredient-pack-cost-calculator.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-028-ingredient-pack-cost-calculator.md)
- `[F-034] Receipt Basket Inflation Analytics & Price Delta Badges`: [F-034-basket-inflation-analytics.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-034-basket-inflation-analytics.md)
- `[F-035] Batch SQLite Receipt Transaction & Controlled Cascade Repricing Flow`: [F-035-batch-receipt-cascade-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-035-batch-receipt-cascade-repricing.md)
