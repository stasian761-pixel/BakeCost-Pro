# Task 06: Autonomous Receipt OCR, Fuzzy Matcher & Fast NumPad Carousel

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Build the 100% On-Device receipt recognition engine via `expo-text-extractor` (F-008), ultra-fast fuzzy nomenclature matching via `fuse.js` (F-036), non-collapsing NumPad entry carousel (F-033), basket inflation analytics (F-034), and background async scan queue with atomic cascade repricing (F-035, F-037).  
> **Related Documents:**  
> * 📄 [PRD F-008 (Receipt OCR Scanner): Features/F-008-receipt-ocr-scanner.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md)  
> * 📄 [PRD F-033 (NumPad Carousel Batch Entry): Features/F-033-numpad-carousel-batch-entry.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-033-numpad-carousel-batch-entry.md)  
> * 📄 [PRD F-034 (Basket Inflation Analytics): Features/F-034-basket-inflation-analytics.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-034-basket-inflation-analytics.md)  
> * 📄 [PRD F-035 (Batch Receipt Cascade Repricing): Features/F-035-batch-receipt-cascade-repricing.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-035-batch-receipt-cascade-repricing.md)  
> * 📄 [PRD F-036 (Fuzzy Receipt Matching & Binding): Features/F-036-fuzzy-receipt-matching-binding.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-036-fuzzy-receipt-matching-binding.md)  
> * 📄 [PRD F-037 (Async Receipt Queue): Features/F-037-async-receipt-queue.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-037-async-receipt-queue.md)  
> * 📄 [Screen 3.3 (Quick Price Update): Screens/quick-price-update-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/quick-price-update-screen.md)  
> * 📄 [Table Spec 05 (Receipt Scans): Develop/Data Base/05-receipt-scans.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data Base/05-receipt-scans.md)  
> * 📄 [Table Spec 06 (Receipt Aliases): Develop/Data Base/06-receipt-aliases.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data Base/06-receipt-aliases.md)  

---

## 1. Goal & Business Context

After shopping for supplies at wholesale supermarkets (METRO, Lenta, BakerStore), a pastry chef returns to the kitchen with paper grocery receipts containing 10 to 30 items. Manually finding each ingredient card and updating numbers takes 20–30 minutes, leading bakers to postpone price updates indefinitely until margins erode.

Task 06 solves this pain through autonomous intelligence:
1. **100% On-Device Receipt OCR (F-008):** Instant optical character recognition in $\le 2$ seconds using native hardware neural frameworks (Google ML Kit on Android, Apple Vision on iOS) via `expo-text-extractor`. Zero external API costs ($0/mo) and 100% offline capability.
2. **Sub-2ms Fuzzy Nomenclature Matching (F-036):** Utilizes `fuse.js` to match abbreviated grocery register lines (*«МАСЛО СЛИВ ТРАДИЦ 82.5%»*) to internal pantry ingredients (*«Сливочное масло 82.5%»*) with local synonym caching in `receipt_aliases`.
3. **Continuous NumPad Carousel Entry (F-033 / Screen 3.3):** A high-speed card carousel with a persistent custom numerical keypad that never collapses between items, slashing manual entry time to 3 seconds per item.
4. **Basket Inflation Analytics (F-034):** Displays immediate shopping trip inflation comparison (*«Этот чек на +820 ₽ (+12.4%) дороже, чем закупка 2 недели назад»*).
5. **Background Scan Queue & Batch Cascade (F-035, F-037):** Asynchronous receipt processing with a single transactional commit that re-costs all linked sub-recipes and finished cakes.

---

## 2. Architectural Solution & Technical Specification

### 2.1. Autonomous Receipt Ingestion Pipeline

```mermaid
flowchart TD
    Camera["Camera / Gallery: Receipt Photo"] --> LocalFile["Local Sandbox Image URI"]
    LocalFile --> MLKit["On-Device Neural OCR: expo-text-extractor<br/>(Android: Google ML Kit / iOS: Apple Vision)"]
    MLKit --> POSParser["Regex POS Receipt Parser:<br/>Tokenize Lines, Weights & Currency"]
    
    POSParser --> FuzzyMatch["fuse.js Fuzzy Matcher (<= 2 ms)<br/>Weighted Match against Pantry Catalog + receipt_aliases"]
    
    FuzzyMatch --> CarouselUI["NumPad Carousel UI (Screen 3.3):<br/>Auto-bound cards with confidence badges"]
    CarouselUI --> BakerReview["Baker taps or edits price via persistent NumPad"]
    
    BakerReview --> BasketAnalytics["Basket Inflation Analytics:<br/>Calculates net receipt drift (+12.4%)"]
    BasketAnalytics --> BatchCommit["Single SQLite Transaction:<br/>1. Updates ingredients table<br/>2. Inserts price history & aliases<br/>3. Cascades repricing across all cakes"]
```

---

### 2.2. On-Device OCR & POS Receipt Parser

```typescript
// src/services/ocr/ReceiptParserService.ts
export interface ParsedReceiptLine {
  rawLine: string;
  cleanedTitle: string;
  detectedPrice: number | null;
  detectedQuantity: number | null;
}

export class ReceiptParserService {
  /**
   * Cleans and extracts items and prices from raw POS terminal text
   */
  static parseRawOcrText(rawText: string): ParsedReceiptLine[] {
    const lines = rawText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 3);

    const parsedResults: ParsedReceiptLine[] = [];

    // Regex matching price patterns like: 249.90, 1 200.00, 350,00, = 450.00
    const priceRegex = /(\d+[\s\xa0]?\d*[.,]\d{2})\s*(?:[₽pр]|$)/i;
    // Regex matching multiplier patterns like: 2 x 150.00
    const qtyRegex = /(\d+(?:[.,]\d+)?)\s*[xх*]\s*(\d+[.,]\d{2})/i;

    for (const line of lines) {
      // Ignore header/footer POS metadata (tax IDs, cashier name, dates)
      if (/итог|к оплате|кассир|инн|смена|нал|безнал|ндс|чек|добро пожаловать/i.test(line)) {
        continue;
      }

      let detectedPrice: number | null = null;
      let detectedQuantity: number | null = 1.0;

      const qtyMatch = line.match(qtyRegex);
      if (qtyMatch) {
        detectedQuantity = parseFloat(qtyMatch[1].replace(',', '.'));
        detectedPrice = parseFloat(qtyMatch[2].replace(',', '.'));
      } else {
        const priceMatch = line.match(priceRegex);
        if (priceMatch) {
          const sanitizedPrice = priceMatch[1].replace(/[\s\xa0]/g, '').replace(',', '.');
          detectedPrice = parseFloat(sanitizedPrice);
        }
      }

      const cleanedTitle = line
        .replace(priceRegex, '')
        .replace(qtyRegex, '')
        .replace(/^[0-9*#.\-\s]+/, '')
        .trim();

      if (cleanedTitle.length >= 3 && detectedPrice !== null && detectedPrice > 0) {
        parsedResults.push({
          rawLine: line,
          cleanedTitle,
          detectedPrice,
          detectedQuantity,
        });
      }
    }

    return parsedResults;
  }
}
```

---

### 2.3. Fuzzy Matching Engine (`fuse.js`) & Local Alias Cache

```typescript
// src/services/ocr/FuzzyMatcherService.ts
import Fuse from 'fuse.js';
import { DatabaseBootstrapService } from '@/database/bootstrap';
import { ingredientsTable, receiptAliasesTable } from '@/database/schema';
import { eq, sql } from 'drizzle-orm';

export interface CatalogCandidate {
  id: string;
  name: string;
  category: string;
  unitType: string;
  currentUnitCost: number;
}

export interface MatchResult {
  ingredientId: string | null;
  ingredientName: string | null;
  confidence: number; // 0.0 to 1.0
  isDirectAlias: boolean;
}

export class FuzzyMatcherService {
  private static fuseInstance: Fuse<CatalogCandidate> | null = null;
  private static cachedIngredients: CatalogCandidate[] = [];

  static async initializeIndex(userId: string): Promise<void> {
    const db = await DatabaseBootstrapService.initialize();
    const rows = await db
      .select({
        id: ingredientsTable.id,
        name: ingredientsTable.name,
        category: ingredientsTable.category,
        unitType: ingredientsTable.unitType,
        currentUnitCost: ingredientsTable.costPerUnit,
      })
      .from(ingredientsTable)
      .where(sql`${ingredientsTable.userId} = ${userId} AND ${ingredientsTable.isArchived} = 0 AND ${ingredientsTable.deletedAt} IS NULL`);

    this.cachedIngredients = rows;
    this.fuseInstance = new Fuse(rows, {
      keys: [
        { name: 'name', weight: 0.8 },
        { name: 'category', weight: 0.2 },
      ],
      threshold: 0.45, // Balances tolerance for grocery acronyms
      includeScore: true,
      minMatchCharLength: 3,
    });
  }

  /**
   * Resolves OCR string against learned aliases or fuzzy catalog search in <= 2 ms
   */
  static async matchLine(posLine: string): Promise<MatchResult> {
    const db = await DatabaseBootstrapService.initialize();

    // 1. Check exact learned receipt alias in SQLite
    const [aliasRecord] = await db
      .select({
        ingredientId: receiptAliasesTable.ingredientId,
        confidence: receiptAliasesTable.matchConfidence,
      })
      .from(receiptAliasesTable)
      .where(eq(receiptAliasesTable.posRawString, posLine.trim().toLowerCase()));

    if (aliasRecord) {
      const match = this.cachedIngredients.find((i) => i.id === aliasRecord.ingredientId);
      return {
        ingredientId: aliasRecord.ingredientId,
        ingredientName: match?.name || null,
        confidence: aliasRecord.confidence,
        isDirectAlias: true,
      };
    }

    // 2. Perform sub-2ms fuzzy search via fuse.js
    if (!this.fuseInstance) {
      return { ingredientId: null, ingredientName: null, confidence: 0, isDirectAlias: false };
    }

    const searchResults = this.fuseInstance.search(posLine);
    if (searchResults.length > 0) {
      const best = searchResults[0];
      const confidence = 1 - (best.score || 0);

      return {
        ingredientId: best.item.id,
        ingredientName: best.item.name,
        confidence: Math.round(confidence * 100) / 100,
        isDirectAlias: false,
      };
    }

    return { ingredientId: null, ingredientName: null, confidence: 0, isDirectAlias: false };
  }

  /**
   * Stores confirmed alias mapping for future automated 100% matches
   */
  static async learnAlias(posLine: string, ingredientId: string): Promise<void> {
    const db = await DatabaseBootstrapService.initialize();
    await db
      .insert(receiptAliasesTable)
      .values({
        id: crypto.randomUUID(),
        ingredientId,
        posRawString: posLine.trim().toLowerCase(),
        matchConfidence: 1.0,
      })
      .onConflictDoUpdate({
        target: receiptAliasesTable.posRawString,
        set: { ingredientId, matchConfidence: 1.0 },
      });
  }
}
```

---

### 2.4. Non-Collapsing NumPad Carousel Architecture

To maximize ergonomic speed for bakers entering multiple prices with sticky hands:
1. **Persistent NumPad:** A custom virtual numeric keypad sits fixed at the bottom of Screen 3.3. The native OS keyboard is never invoked, eliminating jarring open/close keyboard animations.
2. **Carousel Swiping:** Horizontal card view rendered with `react-native-reanimated`.
3. **Auto-Advance:** After confirming a price, the carousel advances automatically to the next unrecognized item with tactile feedback via `expo-haptics`.

```typescript
// src/components/receipt/PersistentNumPad.tsx
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Delete, Check } from 'lucide-react-native';

interface NumPadProps {
  onKeyPress: (char: string) => void;
  onBackspace: () => void;
  onConfirm: () => void;
}

export const PersistentNumPad: React.FC<NumPadProps> = ({ onKeyPress, onBackspace, onConfirm }) => {
  const handlePress = (key: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onKeyPress(key);
  };

  const handleBackspace = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onBackspace();
  };

  const handleConfirm = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onConfirm();
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'];

  return (
    <View className="bg-stone-900 border-t border-stone-800 p-3 pb-8">
      <View className="flex-row flex-wrap justify-between">
        {keys.map((k) => (
          <TouchableOpacity
            key={k}
            onPress={() => handlePress(k)}
            className="w-[30%] h-14 bg-stone-800 rounded-2xl items-center justify-center mb-2 active:bg-stone-700"
          >
            <Text className="text-white text-2xl font-bold">{k}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          onPress={handleBackspace}
          className="w-[30%] h-14 bg-red-900/30 border border-red-500/20 rounded-2xl items-center justify-center mb-2 active:bg-red-900/50"
        >
          <Delete size={24} color="#EF4444" />
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        onPress={handleConfirm}
        className="w-full h-14 bg-amber-500 rounded-2xl flex-row items-center justify-center mt-1 active:bg-amber-600 shadow-lg"
      >
        <Check size={24} color="#1C1917" className="mr-2" />
        <Text className="text-stone-950 font-bold text-lg">Подтвердить позицию</Text>
      </TouchableOpacity>
    </View>
  );
};
```

---

## 3. Step-by-Step Implementation Plan

### Step 1: Native OCR Integration with `expo-text-extractor`
- Bind `expo-text-extractor` native module.
- Implement camera capture via `expo-camera` with high-contrast document scanner framing and auto-flash.

### Step 2: Parser & Regex Heuristics
- Implement `ReceiptParserService` handling standard Russian retail fiscal receipt formats (ООО, Кассовый чек, Итог, НДС, `цена x количество`).
- Unit test parser against 20 sample receipt strings from METRO, Perekrestok, and VkusVill.

### Step 3: Fast Fuzzy Matching with `fuse.js`
- Implement `FuzzyMatcherService`. Build local in-memory index on pantry load.
- Run benchmark asserting search query latency $\le 2$ ms across a 250-ingredient catalog.

### Step 4: Batch Entry Screen 3.3 (`app/(modals)/quick-price-update.tsx`)
- Render horizontal card carousel of recognized receipt items.
- Mount `PersistentNumPad` with automatic focus and Haptic feedback.
- Render Basket Inflation comparison banner at screen bottom.

### Step 5: Atomic Batch Cascade Committer
- Wrap all confirmed price updates and alias bindings into a single SQLite transaction via `CascadingRepricingService.executeCascadingReprice()`.

---

## 4. Edge Cases & Resilience Engineering

| Edge Case Scenario | Risk / Failure Mode | Engineering Mitigation |
| :--- | :--- | :--- |
| **Crumpled or blurry receipt image** | OCR generates gibberish characters (*«М4СЛ0 82%»*). | Confidence score falls below 0.35. The card highlights as "Требует привязки вручную" and opens an autocomplete picker. |
| **Receipt contains non-ingredient items (cleaning supplies, bags)** | Junk items added to pastry pantry catalog. | Parser identifies common non-food items (*«ПАКЕТ МАЙКА»*, *«САЛФЕТКИ»*) and automatically flags them for exclusion by default. |
| **Multiple ingredients matched to identical name** | Ambiguity between 500g and 1kg package entries. | Matcher weights unit type and package quantity metadata; presents side-by-side selection pills if score difference $<0.1$. |
| **User exits receipt screen before confirming** | Unsaved manual edits lost. | Active OCR items and edits are staged in SQLite table `receipt_scans` with status `'processing'` so the session resumes seamlessly. |

---

## 5. Acceptance Criteria & Definition of Done

### Acceptance Criteria
- [ ] **AC-1 (On-Device OCR):** Text recognition runs locally via `expo-text-extractor` in $\le 2.0$ seconds without requiring active cellular network connectivity.
- [ ] **AC-2 (Fuzzy Matcher Latency):** Matching an OCR line against a 200-item pantry catalog completes in $\le 2$ ms.
- [ ] **AC-3 (Learned Aliases):** Binding an abbreviated receipt line to an ingredient saves a row in `receipt_aliases`. Subsequent scans match that line with 100% confidence.
- [ ] **AC-4 (NumPad Carousel):** Advancing through 5 receipt items via the persistent NumPad executes without the native OS keyboard opening or flickering.
- [ ] **AC-5 (Basket Inflation Summary):** The screen accurately calculates and displays total basket price change compared to previous purchases.
- [ ] **AC-6 (Atomic Cascade Commit):** Confirming the batch updates all modified ingredient prices and cascades new costs through dependent desserts in a single transaction in $<100$ ms.

### Definition of Done (DoD)
1. Complete OCR and regex parsing test suite passing with sample receipt dataset.
2. Memory profiling confirms camera captures are properly disposed of from memory cache.
3. Native NumPad conforms strictly to Kitchen UI touch targets ($\ge 48 \times 48$ dp).
