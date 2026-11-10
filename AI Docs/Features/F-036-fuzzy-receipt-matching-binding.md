# [F-036] «Нечеткое сопоставление кассовой номенклатуры и ручная привязка к Кладовой» (Fuzzy Receipt Item Matching & Manual Pantry Binding)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.3 (Quick Batch Price Update «Store Receipt»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 3.1 (Pantry Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Screen 3.2 (Ingredient Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)

---

## Intent
Automatically maps cryptic retail receipt line items to existing pantry ingredients using fuzzy matching with confidence scoring, provides an intuitive UI for manual binding, and caches user assignments for 100% accurate future recognition.

---

## Flow

**Trigger:** Ingestion of parsed receipt rows following on-device optical character recognition (OCR) or media gallery image selection.

**Happy Path (High-Confidence Automated Matching):**
1. **System:** receives raw receipt title: *«МАСЛО СЛИВ 82.5% ЭКОМИЛК 450Г»*.
2. **System:** normalizes the string (filters cash-register noise, symbols), extracts numeric tokens (`82.5%`, `450g`), and computes tokenized fuzzy scoring via `fuse.js` and trigram intersection against `ingredients`.
3. **System:** finds match with «Сливочное масло 82.5% (450 г)» at $98\%$ confidence.
4. **System:** renders row with verified badge `[ 🤖 OCR: «МАСЛО СЛИВ 82.5% ЭКОМИЛК» (98%) ]`.
5. **User:** visually confirms accuracy and proceeds without manual intervention.

**Happy Path (Manual Reassignment of Unmapped Item):**
1. **System:** parses receipt entry from hypermarket: *«СЫР КРЕМ ТВОРОЖ 70% 800Г БЕЛ»*, confidence score $<60\%$.
2. **System:** renders an amber callout `[ ❓ Привязать к продукту Кладовой ]`.
3. **User:** taps the callout.
4. **System:** slides open a bottom sheet picker populated with Pantry ingredients and a search bar.
5. **User:** selects «Сыр Cremette Hochland (800 г)».
6. **System:** associates row with the selected `ingredientId`, commits association to local cache `receipt_aliases`, and updates badge to `[ 🔗 Привязано вручную: 100% ]`.
7. **System:** on subsequent purchases of this exact sku, auto-linking resolves immediately at 100% confidence.

**Happy Path (1-Click New Product Creation from Receipt):**
1. **User:** identifies an uncatalogued specialty item («Фисташковая паста 100% 200г»).
2. **User:** in the linking sheet, taps `[ + Создать новый продукт в Кладовую ]`.
3. **System:** opens the ingredient modal ([Screen 3.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)), pre-filling title (*«Фисташковая паста 100%»*), pack size ($200$g), receipt purchase price, and category (*«Орехи и пасты»*).
4. **User:** taps «Сохранить» ➔ new ingredient binds to the receipt row in real time.

**Error Paths:**
- Multiple catalog items match equally (e.g. «Шоколад Callebaut 54.5% 1 кг» vs «Шоколад Callebaut 54.5% 2.5 кг») → displays moderate confidence badge `[ ⚠️ Specify Pack Size: 74% ]` with quick weight toggle chips.

**Post-conditions:**
- All receipt line items link to valid `ingredientId` records.
- Local `receipt_aliases` table expands, preventing repeated manual queries.

---

## Preconditions
- On-device OCR module returned non-empty line items with amounts.
- SQLite database is accessible for catalog search and alias caching.

---

## Acceptance Criteria
- [ ] **AC-1 (Automated Matching Accuracy):** Cryptic receipt strings with confectionery keywords match pantry records with $\ge 85\%$ accuracy when category, fat content, or pack weight align.
- [ ] **AC-2 (Confidence Scale Badging):**
  - $\ge 85\%$: Green high confidence `[ 🤖 OCR: (X%) ]`;
  - $60\%–84\%$: Yellow review badge `[ ⚠️ Check: (X%) ]`;
  - $< 60\%$: Amber manual mapping callout `[ ❓ Привязать к продукту Кладовой ]`.
- [ ] **AC-3 (Persistent Vendor Alias Cache):** Manual binding of a raw title to an ingredient writes to `receipt_aliases (raw_title, ingredient_id, store_name)`; future occurrences in that store achieve 100% zero-tap match.
- [ ] **AC-4 (Ergonomic Linking Sheet):** Manual picker bottom sheet opens in $\le 100$ ms, equipped with search filter and $\ge 48$ dp selection rows.
- [ ] **AC-5 (Pre-Populated New Item Creation):** Spawning a new ingredient from a receipt row automatically parses title, pack weight, and price into the creation form.
- [ ] **AC-6 (OCR Noise Deletion):** Erroneously detected non-item lines (e.g. receipt subtotals or tax codes) can be dismissed via `[✕]` in 1 tap.
- [ ] **AC-7 (Intelligent Non-Grocery Filtering):** Preprocessing engine applies regex and stop-word rules («BAG», «NAPKINS», «GLOVES», «DETERGENT», «SOAP», «SUBTOTAL», «CHANGE», «CASHIER») to automatically omit non-culinary and fiscal service lines from supermarket receipts.
- [ ] **AC-8 (Pre-Seeded Starter Aliases Dataset):** The SQLite database ships with a pre-populated registry of at least 50 standard retail receipt contractions (Ekomilk, Hochland Cremette, Chudskoe Ozero, Callebaut, Cacao Barry, Makfa), guaranteeing $>90\%$ match accuracy on day one.
- [ ] **AC-9 (Direct In-Place OCR Text Editing):** The baker can tap a pencil icon `[ ✏️ ]` beside any parsed receipt name or pack size to manually adjust the text in place within the table row without leaving the screen.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/quick-price-update-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)
- Receipt row:
  - Raw OCR title: `text-xs font-mono text-neutral-500 truncate`.
  - Confidence badge: `text-xs px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 font-semibold`.
  - Link button: `w-full py-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-lg text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1`.
- Linking bottom sheet: `h-2/3 bg-white dark:bg-neutral-900 rounded-t-3xl p-4`.

---

## Data Contract

```typescript
export interface FuzzyMatchCandidate {
  ingredientId: string;
  name: string;
  packageWeightGrams: number;
  confidenceScore: number;            // 0.0 – 1.0
  matchSource: 'alias_cache' | 'levenshtein_trigram' | 'manual_selected';
}

export interface ReceiptItemMatchResult {
  rawOcrTitle: string;
  detectedPriceRub: number;
  detectedQuantity: number;
  bestMatch?: FuzzyMatchCandidate;
  alternativeMatches: FuzzyMatchCandidate[];
  isBound: boolean;
}

export interface SaveReceiptAliasParams {
  storeName: string;
  rawOcrTitle: string;
  ingredientId: string;
}
```

---

## Out of Scope
- Detecting non-grocery household items (cleaning supplies, plastic shopping bags) — dismissed via stop-word lists or manual deletion.
- Global cloud barcode databases — strictly offline local SQLite alias storage.

---

## Technical Notes
- Matching pipeline:
  1. String normalization: lowercase conversion, Cyrillic homoglyph resolution, punctuation stripping;
  2. Regular expression extraction: `(\d+[\.,]?\d*)\s*(g|kg|ml|l|pcs)`;
  3. Fuzzy search engine: `fuse.js` with weighted scoring (`name: 0.7`, `category: 0.2`, `synonyms: 0.1`);
  4. Alias database schema:
     ```sql
     CREATE TABLE receipt_aliases (
       id TEXT PRIMARY KEY,
       raw_title TEXT NOT NULL,
       ingredient_id TEXT NOT NULL REFERENCES ingredients(id),
       store_name TEXT,
       created_at TEXT NOT NULL
     );
     CREATE INDEX idx_receipt_aliases_lookup ON receipt_aliases(raw_title, store_name);
     ```

---

## Related
- `[Screen 3.3] Quick Batch Price Update «Store Receipt»`: [quick-price-update-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)
- `[F-008] AI On-Device OCR Receipt Scanner & Batch Price Entry`: [F-008-receipt-ocr-scanner.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md)
- `[F-028] Ingredient Pack Sizing & Kitchen Unit Cost Calculator`: [F-028-ingredient-pack-cost-calculator.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-028-ingredient-pack-cost-calculator.md)
- `[F-033] Rapid Batch NumPad Carousel & In-Receipt Fast Search`: [F-033-numpad-carousel-batch-entry.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-033-numpad-carousel-batch-entry.md)
