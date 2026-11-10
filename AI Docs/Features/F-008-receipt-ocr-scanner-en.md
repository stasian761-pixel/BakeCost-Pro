# [F-008] AI On-Device OCR Scanner & Batch Price Entry (Receipt On-Device OCR & Batch Price Entry)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Pantry Inventory & Quick Price Update ([Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md))  
> **Platforms:** Android / iOS  
> **Priority:** High (Margin inflation shield; compresses 15-minute price entry chore into seconds)

---

## Intent
Automates bulk purchase price updates for raw ingredients via two autonomous offline entry pathways without external server dependencies:
1. On-Device optical text recognition (OCR) of printed paper receipts via Google ML Kit (Android) / Apple Vision (iOS) with direct inline field editing;
2. **Direct batch manual entry** using an in-app NumPad carousel with a `[ Next ➔ ]` focus advance button for open-air market and wholesale cash purchases.

Both input methods execute an atomic SQLite transaction updating Pantry ingredient costs and cascading margins across all associated dessert formulations.

---

## Flow

**Trigger:** User opens the "Quick Price Update" modal ([Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)) from the Main Dashboard ([Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md)) or Pantry Catalog ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)).

---

### Scenario A: Autonomous On-Device Camera Photo OCR (Happy Path 1)
1. **User:** taps `[ 📸 Snap Receipt ]` or `[ 🖼️ From Gallery ]`.
2. **System:** captures photo via device camera or imports an existing receipt image from gallery.
3. **System:** runs on-device OCR locally in $\le 2.0$ seconds without cellular data transmission, parsing titles, pack sizes, and prices.
4. **System:** strips non-food noise lines using stop-words (`BAG`, `NAPKINS`, `TOTAL`, `DISCOUNT`) and maps recognized items to the Pantry via fuzzy matching.
5. **System:** renders populated table with confidence tags `[ 🤖 OCR: 96% ]`.
6. **User:** can tap the edit pencil `[ ✏️ ]` beside any title, pack size, or price to correct recognition inaccuracies inline.
7. **User:** taps **`[ 💾 Apply Receipt & Recalculate Desserts ]`**.
8. **System:** if ingredient price hikes are detected, immediately displays the batch reprice prompt modal:
   *«Prices on 3 products have increased. Recalculate prime costs across all 8 linked desserts right now?»*
   - Option **`[ ⚡ Yes, update all now ]`** (Silent Auto-Reprice): atomically updates Pantry prices, writes purchase history, and instantly cascades new baseline prime costs to all 8 desserts and sub-recipes in SQLite, resetting inflation alerts.
   - Option **`[ Later manually ]`**: commits new Pantry prices but avoids forced dessert price shifts, engaging `⚠️ Price Hikes: ...` warning badges on sub-recipe cards ([Screen 2.4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md)) for individual baker audit.
9. **System:** dismisses modal and navigates to Pantry or Dashboard with a confirmation toast.

---

### Scenario B: Direct Batch Manual Entry (Market / Cash Purchases)
1. **User:** when buying produce at farmers' markets, wholesale depots without cash slips, or when updating 5 items by hand is faster:
   - If products already display in pre-loaded frequent list, user taps directly into price field;
   - If not in list, taps `[ 🔍 + Quick Add Item ]`, types 2 letters (e.g., *“butt”* or *“berr”*), and adds row with 1 tap.
2. **User:** taps into the first item's price input box `[ 405.00 ₽ ✏️ ]`.
3. **System:** launches on-screen NumPad equipped with an oversized **`[ Next ➔ ]`** carousel key.
4. **User:** types `405` ➔ taps **`[ Next ➔ ]`** ➔ cursor immediately advances to the next row ➔ types `520` ➔ taps **`[ Next ➔ ]`** ➔ `395`...
5. **System:** continuously recomputes basket inflation in sticky footer: `▲ +9.8% (+435.00 ₽)`.
6. **User:** inputs entire 10-item slip in 20–30 seconds and taps **`[ 💾 Apply Receipt & Recalculate Desserts ]`**.
7. **System:** saves batch prices 100% offline without remote server calls.

---

**Error Paths:**
- Image unreadable or blurry → toast: *«Could not extract text lines clearly. Retake receipt or enter prices manually via NumPad»*.
- Unrecognized receipt item ($< 60\%$ confidence) → tagged with `[ ❓ Link to Pantry ]` offering quick dropdown or 1-tap item creation.
- Manual item binding → saves mapping into local `receipt_ocr_aliases` table to auto-recognize the abbreviation in future scans.

**Post-conditions:**
- Pantry ingredient purchase costs updated ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)).
- New timestamped record added to SQLite `price_history`.
- All dependent tech cards in [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) updated in $< 300$ ms.

---

## Preconditions
- Scenario A: Device camera permission granted (`Permissions.CAMERA`) or photo library access.
- Scenario B: Completely offline; requires neither camera nor network connection.
- At least one active ingredient exists in user Pantry.

---

## Acceptance Criteria
- [ ] **AC-1 (On-Device OCR Performance):** Local OCR extracts line item names and numeric prices in $\le 2.0$ seconds with $\ge 95\%$ accuracy on Russian-language retail slips without cloud calls.
- [ ] **AC-2 (Inline Field Correction):** Tapping `[ ✏️ ]` opens in-place input to adjust misread names, weights, or prices immediately on the active row.
- [ ] **AC-3 (Direct Batch Manual Entry):** Supports ad-hoc price edits without receipts using NumPad with `[ Next ➔ ]` carousel navigation, allowing 10–15 items to be priced in $< 30$ seconds.
- [ ] **AC-4 (Fuzzy Matching Engine):** Correlates typical retailer cash abbreviations (*«МАСЛО СЛИВ 82.5%»* $\rightarrow$ *«Сливочное масло 82.5%»*) at $\ge 85\%$ accuracy.
- [ ] **AC-5 (Batch Inflation Prompt):** Price spikes trigger a confirmation modal offering Silent Auto-Reprice in $\le 300$ ms or deferred manual audit flags.
- [ ] **AC-6 (Kitchen Ergonomics):** All controls and buttons honor minimum $48 \times 48$ dp touch target dimensions.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/quick-price-update-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)
- Top action tabs: `[ 📸 Snap Receipt ]`, `[ 🖼️ From Gallery ]`, `[ ✍️ Manual Price Entry ]`.
- In-receipt item quick search: `[ 🔍 + Quick add item to receipt... ]`.
- Table rows with match confidence badges (Green $\ge 85\%$, Amber $60$–$84\%$, Red $< 60\%$, Gray `✍️ Manual`).
- Persistent NumPad with oversized `[ Next ➔ ]` focus advancement key.
- Sticky costing footer displaying aggregate spend, basket inflation percentage, and `[ 💾 Apply Receipt & Recalculate N Desserts ]`.

---

## Data Contract

```typescript
export interface ReceiptItemDTO {
  rawName: string;                    // "МАСЛО СЛИВ ТРАДИЦ 82.5% 450Г"
  matchedIngredientId?: string;       // UUID from ingredients table
  confidence: number;                 // 0.98 (manual = 1.0)
  sourceType: 'ocr_camera' | 'ocr_gallery' | 'direct_manual';
  priceRub: number;                   // 405.00
  quantity: number;                   // 1
  packWeightGrams?: number;           // 450
  isPromotional?: boolean;            // true = temporary discount, preserves base cost
}

export interface ApplyReceiptRequest {
  receiptDate: string;                // ISO 8601 YYYY-MM-DD
  storeName?: string;                 // "Metro C&C"
  sourceType: 'ocr_camera' | 'ocr_gallery' | 'direct_manual';
  recalculateAllImmediately: boolean; // true = Silent Auto-Reprice, false = Deferred
  items: ReceiptItemDTO[];
}

export interface ApplyReceiptResponse {
  success: boolean;
  savedItemsCount: number;
  recalculatedDessertsCount: number;
  recalculatedSubRecipesCount: number;
  totalCostDeltaRub: number;
  appliedMode: 'immediate_cascade' | 'deferred_with_warnings';
}
```

---

## Out of Scope
- Recognition of handwritten notes.
- Direct network connections to Russian FTS / OFD tax databases (planned for post-MVP v0.2 patch `fns-ofd-receipt-sync-patch-en.md`).
- Integration with enterprise 1C ERP systems.

---

## Technical Notes
- Camera: `expo-camera` and `expo-image-picker` for local photo capture.
- OCR engine: `expo-text-extractor` (native Expo Module wrapping Google ML Kit on Android & Apple Vision on iOS) — 100% on-device offline processing.
- Fuzzy matching: `fuse.js` (weighted tokenized scoring) and SQLite trigram search.
- Alias cache: Local SQLite table `receipt_ocr_aliases(raw_alias, ingredient_id, usage_count)`.

---

## Related
- `[Screen 3.3] Quick Batch Price Update «Store Receipt»`: [quick-price-update-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)
- `[Screen 3.1] Pantry Catalog`: [pantry-catalog-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)
- `[F-033] Rapid Batch NumPad Carousel & In-Receipt Fast Search`: [F-033-numpad-carousel-batch-entry-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-033-numpad-carousel-batch-entry-en.md)
- `[F-035] Batch SQLite Receipt Transaction & Controlled Cascade Repricing Flow`: [F-035-batch-receipt-cascade-repricing-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-035-batch-receipt-cascade-repricing-en.md)
- `[F-036] Fuzzy Receipt Item Matching & Manual Pantry Binding`: [F-036-fuzzy-receipt-matching-binding-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-036-fuzzy-receipt-matching-binding-en.md)
- `[F-037] Async Receipt Capture & Processing Queue`: [F-037-async-receipt-queue-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-037-async-receipt-queue-en.md)
