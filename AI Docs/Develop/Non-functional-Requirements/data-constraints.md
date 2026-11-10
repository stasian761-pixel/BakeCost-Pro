# Data Constraints & Retention Requirements: «BakeCost Pro» (Full Ecosystem)

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platforms:** Mobile Client (Android / iOS) + Cloudflare R2 Storage (S3)  
> **Related Documents:**  
> * 📄 [Database Schema: Develop/Data Base/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/README.md)  
> * 📄 [Cloud Backup Architecture: Develop/Architecture/offline-sync-s3-backup.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)  
> * 📄 [Technology Stack: Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [Security Requirements: security.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/security.md)  

---

## 1. Data Scale Architectural Context

The target **BakeCost Pro** ecosystem is engineered for long-term operational viability (3 to 5+ years of active pastry business operation). The database accumulates thousands of fulfilled orders, years of ingredient price inflation trends, medical allergen records for hundreds of repeat clients, and dessert photo galleries.

Non-functional data constraints guarantee that even across a 5-year operating history, the database and media assets do not overwhelm mobile storage nor exceed free Cloudflare R2 storage quotas ($0/month).

---

## 2. Database Entity Capacity Scale

```mermaid
flowchart TD
    subgraph Capacity ["SQLite Database Capacity (50,000+ Records)"]
        Ing["Pantry: up to 500 ingredients + price history"]
        Sub["Preparations: up to 200 tech cards"]
        Des["Showcase: up to 300 desserts"]
        CRM["CRM: up to 10,000 clients + FTS5 search"]
        Ord["Orders: up to 50,000 records"]
    end
    subgraph Footprint ["Disk Footprint"]
        DB_Size["SQLite bakecost.db footprint:\n<= 15–20 MB after 3 years of operation"]
        Gzip_Size["S3 backup snapshot footprint (gzip):\n<= 2.5–3.5 MB"]
    end
    Capacity --> Footprint
```

| Entity | System Capacity | Indexing and Scalability Policy |
| :--- | :---: | :--- |
| **Pantry Ingredients (`ingredients`)** | Up to **500** items (Free Starter: up to **20** custom user items `is_custom = 1`) | Partial unique index `(user_id, name) WHERE is_archived = 0 AND deleted_at IS NULL`. System preloaded items (`is_custom = 0`) consume no quota |
| **Price History (`ingredient_price_history`)** | Up to **25,000** records | Logs each purchase price variation with timestamp to generate inflation analytics |
| **Preparations (`sub_recipes`)** | Up to **200** tech cards | Up to 25 ingredients per formulation (`sub_recipe_items`) with fractional quantities |
| **Finished Desserts (`desserts`)** | Up to **300** products | Up to 15 layers and components per dessert (`dessert_components`) |
| **CRM Customer Base (`clients`)** | Up to **10,000** contacts | SQLite FTS5 full-text index (`clients_fts`) enabling queries under $<15$ ms |
| **Orders Calendar (`orders`)** | Up to **50,000** orders | Date partitioning in UI, partial unique index on active order numbers |
| **Receipt Scans Journal (`receipt_scans`)** | Up to **1,000** receipts | Automated rotation and archiving of scans older than 90 days |

---

## 3. Cloud S3 Storage Constraints (Cloudflare R2 Quotas)

To maintain baseline infrastructure overhead at **$0/month**, strict quotas are enforced at the Cloudflare Workers edge tier:

| Cloud Storage Parameter | Quota Limit | Enforcement Mechanism |
| :--- | :---: | :--- |
| **Maximum DB Snapshot Size** | **$\le 15$ MB** | Header inspection (`Content-Length`) in Worker before generating Pre-Signed PUT URLs |
| **Retained Snapshots Per User** | **5 most recent copies** | Automated FIFO rotation purging older snapshots in R2 bucket |
| **Backup Retention TTL** | **30 days** | R2 Object Lifecycle Rule: snapshots older than 30 days are purged during inactivity |
| **Total Cloud Storage Per User** | **$\le 50$ MB** | Quota validation at serverless API gateway |
| **Cloudflare R2 Free Tier Allowance** | **10 GB / month** | Ample capacity to support **2,000 to 3,000 active confectioners** at zero infrastructure cost |

---

## 4. Media Asset and Dessert Gallery Constraints

```mermaid
flowchart LR
    Photo["Camera Dessert Photo"] --> Check{"Inbound File Size"}
    Check -- > 15 MB --> Reject["Error: File exceeds limit"]
    Check -- <= 15 MB --> Pipe["expo-image-manipulator:\n1. Resize to 1200 px\n2. JPEG Quality 0.8\n3. Strip EXIF GPS"]
    Pipe --> Save["Save to dessert_photos/\nFile size <= 350 KB per photo"]
```

1. **Photo Count Limit per Dessert:**
   * Up to **5 photos** per product (1 main cover `⭐ isCover` + 4 additional angles: filling cut-away, decor, packaging).
2. **Storage Parameters:**
   * Supported formats: `image/jpeg`, `image/png`.
   * Maximum camera input size: **15 MB**.
   * Processed resolution: maximum bounding dimension **1200 px**.
   * Target compressed size: **$\le 350$ KB**.
3. **Local Media Cache Limit and TTL:**
   * Folder `${FileSystem.documentDirectory}dessert_photos/` capped at **200 MB**.
   * Component disk cache for `expo-image` capped at **50 MB** with automated LRU eviction for files older than 48 hours.
   * Temporary quote PNG files in `${FileSystem.cacheDirectory}` are purged **immediately** after native share actions complete.

---

## 5. AI / ML Data Retention and Log Rotation

### 5.1. Voice Assistant Audio Streams («Hands-Free Кухня»)
* **Requirement:** **0 disk bytes (Zero Disk Footprint)**.
* Microphone audio is handled exclusively in device RAM via native streaming buffers (AudioRecord on Android / AVAudioEngine on iOS).
* Audio recordings are strictly never persisted to disk or sent across the network.

### 5.2. Receipt Photographs (OCR Pipeline & Archive)
* The compressed receipt photograph ($\le 400$ KB JPEG, quality 0.75, EXIF stripped) is retained in the local sandbox folder `${FileSystem.documentDirectory}receipts/` to enable manual verification on Screen 3.3 with pinch-to-zoom gestures.
* **Retention (TTL):** Up to **30 days** from capture per [F-037](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-037-async-receipt-queue.md) with automated FIFO rotation (max 10 active receipts in queue, folder size $\le 5$ MB).
* Upon expiration of 30 days or manual user confirmation under low-storage conditions, the photo file is purged from disk. Parsed structured text rows and prices remain in `receipt_scans`.

### 5.3. Local Telemetry Rotation (`ai_telemetry_logs`)
* **Log Retention (TTL):** Maximum **90 days** or capped circular ring buffer of **1,000 records**.
* On app cold launch, a background cleanup runs:
  `DELETE FROM ai_telemetry_logs WHERE created_at < date('now', '-90 days');`

---

## 6. Data Validation Constraints (Zod Constraints)

All 18 database entities are validated at the TypeScript application layer using strict Zod schemas:

| Entity / Field | Minimum Value | Maximum Value | Format Constraints |
| :--- | :---: | :---: | :--- |
| **`users.email`** | 5 characters | 100 characters | Standard Email regex, RFC 5322 |
| **`ingredients.name`** | 2 characters | 100 characters | Whitespace trimming, special char filtering |
| **`sub_recipes.name`** | 2 characters | 100 characters | Whitespace trimming |
| **`desserts.name`** | 2 characters | 120 characters | Whitespace trimming |
| **`clients.name`** | 2 characters | 80 characters | Client full name |
| **`clients.phone`** | 11 digits | 12 digits | International format `+7[0-9]{10}` |
| **`clients.allergy_notes`** | 0 characters | 1,000 characters | Medical contraindications and allergens |
| **`orders.order_number`** | 1 character | 20 characters | Alphanumeric identifier (e.g. `#ORD-2026-104`) |
| **Product Weight (`base_weight_kg`)** | 0.1 kg | 100.0 kg | Floating point, 2 decimal precision |
| **Monetary Totals (Prices, Costs)** | 0.01 ₽ | 10,000,000.00 ₽ | Strict banking 2-decimal rounding |
| **Margin Percent (`target_margin_percent`)** | 0.0% | 90.0% | Constraint `margin + tax < 100%` preventing division by zero |
