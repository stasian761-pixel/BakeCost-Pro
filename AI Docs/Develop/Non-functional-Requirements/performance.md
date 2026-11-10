# Performance Requirements: «BakeCost Pro» (Full Ecosystem)

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platforms:** Cross-platform mobile app Android (RuStore / Google Play) and iOS (App Store) + Serverless Edge (Cloudflare Workers / R2)  
> **Related Documents:**  
> * 📄 [Technology Stack: Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [Cloud Backup Architecture: Develop/Architecture/offline-sync-s3-backup.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)  
> * 📄 [Database Schema: Develop/Data Base/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/README.md)  
> * 📄 [Voice Kitchen Assistant: Features/voice-kitchen-assistant.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/voice-kitchen-assistant.md)  
> * 📄 [Security Requirements: security.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/security.md)  

---

## 1. Architectural Context and Latency Budget

The target **BakeCost Pro** ecosystem combines compute-heavy native computer vision (receipt OCR), speech recognition (STT/TTS), and database cryptography modules with responsive user interface performance across Android and iOS mobile devices.

### Primary Architectural Principle:
All compute-intensive operations (receipt image processing, speech recognition, costing recalculations) execute **On-Device on mobile silicon**, eliminating server queuing delays and requiring no costly cloud GPU infrastructure ($0/month server overhead).

---

## 2. Latency Budget Matrix

```mermaid
flowchart TD
    subgraph Client ["Client Interface (On-Device)"]
        Cold["Cold Launch: < 800 ms"]
        Warm["Warm Resume: < 180 ms"]
        FTS["CRM FTS5 Search (10k items): < 15 ms"]
        Recalc["Catalog Cascade Recalculation: < 35 ms"]
    end

    subgraph AI_ML ["On-Device AI & Media"]
        OCR["Receipt OCR (ML Kit / Vision): <= 2.0 s"]
        Fuzzy["Raw Material Fuzzy Matching (fuse.js): <= 2 ms"]
        STT["Voice Command Parsing: <= 300 ms"]
        TTS["Response Speech Generation: <= 250 ms"]
    end

    subgraph Cloud ["Serverless Cloud Edge (Cloudflare)"]
        Prep["Snapshot + Gzip + AES-GCM: <= 500 ms"]
        Edge["Cloudflare Worker API Latency: <= 50 ms"]
        R2["Streaming S3 Upload to R2: 1-3 sec"]
    end

    Cold --> FTS
    Recalc --> OCR
    OCR --> Fuzzy
    STT --> TTS
    Prep --> Edge --> R2
```

| Operation / Subsystem | Target | Maximum (P99) | Timeout Constraint | Optimization Strategy |
| :--- | :---: | :---: | :---: | :--- |
| **Cold App Launch** | $\le 650$ ms | $800$ ms | $1.5$ s | Hermes Bridgeless engine, lazy Expo Router tab loading, SQLite init in background worker |
| **Warm Launch (Resume)** | $\le 120$ ms | $180$ ms | $300$ ms | Zustand state caching + synchronous MMKV flag access |
| **FTS5 CRM Full-Text Search** | $\le 8$ ms | $15$ ms | $30$ ms | SQLite FTS5 virtual table with trigger synchronization on `name, phone, allergy_notes` |
| **Dessert Cascade Recalculation** | $\le 20$ ms | $35$ ms | $50$ ms | Synchronous SQLite transactions, dependency graph tracking for preparations |
| **On-Device Receipt OCR** | $\le 1.2$ s | $2.0$ s | $3.5$ s | Google ML Kit (Android) / Apple Vision (iOS) without network round-trips |
| **Fuzzy Matching (fuse.js)** | $\le 1$ ms | $2$ ms | $5$ ms | Tokenized binary search across local «Кладовая» index (up to 300 items) |
| **STT Command Parsing («Hands-Free»)** | $\le 180$ ms | $300$ ms | $600$ ms | Deterministic regex quantity parser on JS Hermes |
| **TTS Speech Output (`expo-speech`)** | $\le 150$ ms | $250$ ms | $500$ ms | Native OS speech synthesizer without network queries |
| **S3 Snapshot Prep (Gzip + AES)** | $\le 350$ ms | $500$ ms | $1.0$ s | Streaming `pako` + hardware WebCrypto `crypto.subtle` (AES-256-GCM) |
| **Edge Worker Latency (Cloudflare)** | $\le 30$ ms | $50$ ms | $2.0$ s | Cloudflare Workers serverless V8 isolation in nearest edge data center |
| **Pre-Signed URL Generation (Auth + URL)** | $\le 40$ ms | $80$ ms | $5.0$ s | Edge JWT validation + instant pre-signed link generation |
| **Snapshot Upload to R2** | $\le 1.5$ s | $4.0$ s | $30.0$ s | Direct HTTP PUT of binary blob to Cloudflare R2; abort after 30 s on poor connection |
| **Billing Verification (RuStore / StoreKit 2)** | $\le 1.5$ s | $3.0$ s | $10.0$ s | Asynchronous check via SubscriptionService facade; 10s timeout triggers Grace Period |
| **Excel Report Export (`.xlsx`)** | $\le 120$ ms | $250$ ms | $600$ ms | Lightweight `write-excel-file` library (generating 500-row workbook) |

---

## 3. UI Frame Rates and Rendering Performance

1. **Target Frame Rate:**
   * Stable **60 FPS** (frame rendering budget $\le 16.6$ ms) on standard mobile displays;
   * On ProMotion (iOS) and 120 Hz (Android) displays, card expansion animations and swipe transitions run at **120 FPS** ($\le 8.3$ ms per frame).
2. **CRM and Catalog Virtualization:**
   * Customer directory (up to 10,000 contacts) and orders feed render via Shopify `FlashList` with fixed row dimensions `estimatedItemSize = 72`.
   * Complete elimination of frame jank during fast fling scrolling.
3. **Image Rendering:**
   * The `expo-image` library utilizes hardware caching, background thread decoding, and instant preview rendering via compact blurhash strings.

---

## 4. RAM Footprint Budget

```mermaid
flowchart LR
    subgraph Budget ["RAM Ceiling: $\le 160$ MB"]
        JS["Hermes Runtime + UI: 35 MB"]
        DB["SQLite + FTS5 Cache: 25 MB"]
        ML["On-Device OCR (ML Kit / Vision): 45 MB"]
        Media["Dessert Photo Cache (expo-image): 30 MB"]
        Headroom["Peak Load Headroom: 25 MB"]
    end
```

* **Idle RAM Footprint:** $\le 75$ MB.
* **Peak RAM Footprint:** $\le 160$ MB (during camera receipt capture and active ML Kit OCR inference).
* **Memory Reclamation Policy:**
  * Full-resolution receipt photo buffers are deallocated immediately upon text extraction.
  * WebCrypto streaming encryption buffers are zeroed out following completion of S3 uploads.

---

## 5. SQLite FTS5 Full-Text Search Performance

For instant querying across customer directory records (names, phones, allergy warnings):
```sql
CREATE VIRTUAL TABLE clients_fts USING fts5(
    client_id UNINDEXED,
    user_id UNINDEXED,
    full_name,
    phone,
    allergens_text,
    taste_preferences_text,
    notes,
    tokenize = 'unicode61'
);
```
* **Search Latency Across 10,000 Contacts:** $\le 8$ ms.
* Predictive search activates on keystrokes (`debounced` 150 ms) without stalling the main UI thread.

---

## 6. Network Optimization and Cloudflare S3 R2 Performance

1. **Backup Network Traffic:**
   * A database with 500 desserts and 2,000 orders measures approximately $\sim 4$ MB uncompressed.
   * Gzip compression (`pako`) reduces payload size to **$\le 450$ KB**.
   * Snapshot upload time to Cloudflare R2 over 4G mobile networks: $\le 1.5$ seconds.
2. **Zero Egress Advantage:**
   * Cloudflare R2 imposes zero egress bandwidth charges, eliminating variable expenses when restoring backups.
3. **Serverless Edge Workers:**
   * Cloudflare Workers cold start latency: **$0$ ms** (compared to AWS Lambda cold starts of 200–800 ms).
