# [F-037] Async Receipt Capture & Processing Queue

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 3.3 (Quick Batch Price Update «Store Receipt»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md), [Screen 3.1 (Pantry Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)

---

## Intent
Enables bakers on the go (at wholesale markets, car parking lots, store checkouts) to snap paper receipts in under 2 seconds without immediate item auditing. Slips enter a local SQLite staging queue, an on-device OCR background worker parses line items offline, and an actionable widget surfaces on the Operations Dashboard for review back in the kitchen.

---

## Flow

**Trigger:** The baker taps the quick-action button `[ 📸 Snap Receipt ]` on the Operations Dashboard ([Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md)) or in the Pantry ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)).

**Happy Path (Parking Lot Capture ➔ Kitchen Review):**
1. **User:** standing by their car trunk outside the wholesale depot, taps the quick-snap camera button.
2. **System:** immediately engages the hardware viewfinder (`expo-camera`).
3. **User:** taps the shutter and captures the receipt slip.
4. **System:** in $< 200$ ms stores the compressed image in device storage (`app_data/receipts/rec_[uuid].jpg`) and writes an entry into SQLite table `pending_receipts` with status `processing`.
5. **System:** fires a light haptic pulse `Haptics.impactLight`, renders a brief banner: *«📸 Receipt captured! Parsing in background...»*, and is instantly ready for the next capture or app exit.
6. **System (Background On-Device OCR Worker):** running in a parallel worker without cellular data usage, Google ML Kit / Apple Vision extracts lines, removes non-food noise using stop-words ([F-036](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-036-fuzzy-receipt-matching-binding-en.md)), parses prices, and maps them to Pantry records. Status updates to `ready_for_review` (`detected_items_count = 7`).
7. **User:** returns to the bakery and opens the app.
8. **System:** on the Operations Dashboard ([Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md)) prominently renders a pending procurement card:  
   *«🧾 Unconfirmed Receipt (Food City) — 7 items totaling 3,850.00 ₽ [ Review Prices ➔ ]»*.
9. **User:** taps the card.
10. **System:** opens [Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md) with pre-populated rows, an original photo thumbnail pinned to the header for visual cross-checking, and active basket inflation metrics ([F-034](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-034-basket-inflation-analytics-en.md)).
11. **User:** quickly audits values, adjusts any misread fields with NumPad ([F-033](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-033-numpad-carousel-batch-entry-en.md)), and hits «Apply Receipt».
12. **System:** commits batch cascading repricing across recipes ([F-035](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-035-batch-receipt-cascade-repricing-en.md)), marks queue record as `completed`, and clears the dashboard card.

**Error Paths:**
- Image unreadable or excessively blurry → status flags `requires_retake`; dashboard card suggests: *«⚠️ Receipt blurry: could not parse prices. Retake photo or enter manually»*.
- Accidental capture → user swipes left on the card or queue view to dismiss via `[ 🗑️ Discard ]` without DB side-effects.

**Post-conditions:**
- Staged queue items in `pending_receipts` survive device restarts.
- The baker avoids tedious data entry in grocery checkout lines.

---

## Preconditions
- Camera hardware permission granted (`Permissions.CAMERA`).
- At least 50 MB local storage available for image caching.

---

## Acceptance Criteria
- [ ] **AC-1 (Instant Photo Shutter):** Capturing and queueing a receipt takes $\le 1.5$ seconds, after which the interface immediately unlocks.
- [ ] **AC-2 (Autonomous SQLite Queue):** Queue entries persist in SQLite table `pending_receipts` tracking file paths, timestamps, and lifecycle states (`queued`, `processing`, `ready_for_review`, `completed`, `failed`).
- [ ] **AC-3 (Non-Blocking On-Device OCR):** Local OCR worker processes the photo on a background thread maintaining silky 60 FPS UI performance with zero internet data consumption.
- [ ] **AC-4 (Dashboard Actionable Widget):** If any receipt is in `ready_for_review` status, an attention card mounts on Screen 1.1 displaying detected item count and estimated spend.
- [ ] **AC-5 (Original Photo Visual Inspector):** Screen 3.3 displays a thumbnail of the original photo. Tapping opens a fullscreen modal with gestures (Pinch-to-Zoom) to inspect disputed numbers.
- [ ] **AC-6 (Memory & Storage Footprint):** Captured photos undergo hardware JPEG compression (quality 75%, max width 1600 px), keeping file size below $400$ KB per slip.
- [ ] **AC-7 (Multi-Receipt Queue Handling):** The system accommodates up to 10 receipts in staging with sequential review switching.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/daily-operations-dashboard-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md)
- Receipt queue card on Dashboard:
  `w-full p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/50 flex items-center justify-between mb-4 shadow-sm`.
  - Left side: document icon, bold header *«Receipt from Metro (8 items)»*, caption *«Amount: ~4,880 ₽ • Parsed 15 min ago»*.
  - Right side: button `[ Review ➔ ]` (`bg-amber-500 text-neutral-950 font-bold px-3 py-1.5 rounded-xl text-xs`).
Screen: [AI Docs/Screens/quick-price-update-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)
- Thumbnail in top right header: `w-12 h-12 rounded-lg border border-neutral-300 dark:border-neutral-700 overflow-hidden relative`. Tap opens fullscreen modal viewing the original slip photo.

---

## Data Contract

```typescript
export type ReceiptQueueStatus = 
  | 'queued' 
  | 'processing' 
  | 'ready_for_review' 
  | 'completed' 
  | 'failed';

export interface PendingReceiptEntry {
  id: string;                         // UUID
  imageUri: string;                   // file:///.../app_data/receipts/rec_123.jpg
  thumbnailUri?: string;
  storeNameSuggested?: string;       // "Food City"
  receiptDate: string;                // "2026-09-22"
  status: ReceiptQueueStatus;
  
  detectedItemsCount: number;         // 7
  totalEstimatedSumRub: number;       // 3850.00
  parsedDraftJson?: string;           // Serialized draft for Screen 3.3
  
  createdAt: string;                  // ISO 8601
  processedAt?: string;
}
```

---

## Out of Scope
- Cloud transmission of raw receipt images — 100% processing and storage remains on-device.
- Long roll receipts over 1.5 meters in a single shot (baker can snap long receipts across multiple sequential frames).

---

## Technical Notes
- SQLite table schema:
  ```sql
  CREATE TABLE pending_receipts (
    id TEXT PRIMARY KEY,
    image_uri TEXT NOT NULL,
    store_name TEXT,
    receipt_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    detected_items_count INTEGER DEFAULT 0,
    total_estimated_sum REAL DEFAULT 0.0,
    parsed_draft_json TEXT,
    created_at TEXT NOT NULL,
    processed_at TEXT
  );
  CREATE INDEX idx_pending_receipts_status ON pending_receipts(status);
  ```
- File retention: Once marked `completed`, cached photo files can be deleted after 30 days.

---

## Related
- `[Screen 3.3] Quick Batch Price Update «Store Receipt»`: [quick-price-update-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)
- `[Screen 1.1] Operations Dashboard`: [daily-operations-dashboard-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md)
- `[F-008] AI On-Device OCR Scanner & Batch Price Entry`: [F-008-receipt-ocr-scanner-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner-en.md)
- `[F-033] Rapid Batch NumPad Carousel & In-Receipt Fast Search`: [F-033-numpad-carousel-batch-entry-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-033-numpad-carousel-batch-entry-en.md)
- `[F-035] Batch SQLite Receipt Transaction & Controlled Cascade Repricing Flow`: [F-035-batch-receipt-cascade-repricing-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-035-batch-receipt-cascade-repricing-en.md)
- `[F-036] Fuzzy Receipt Item Matching & Manual Pantry Binding`: [F-036-fuzzy-receipt-matching-binding-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-036-fuzzy-receipt-matching-binding-en.md)
