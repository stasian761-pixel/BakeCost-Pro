# Data Constraints & Retention Requirements V1 MVP: «BakeCost Pro»

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platform:** Android Mobile App (React Native / Expo SDK 52+, SQLite)  
> **Related Documents:**  
> * 📄 [V1 MVP Database Schema: Develop/Data Base/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/README.md)  
> * 📄 [Concept & Pricing Matrix: Marketing/Idea/idea-concept.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Idea/idea-concept.md)  
> * 📄 [Security Requirements: security.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/security.md)  

---

## 1. Architectural Context & Objective of Constraints

In a local mobile application operating without remote servers, data constraints satisfy two core operational goals:
1. **Preventing Out Of Memory (OOM) Errors & Disk Bloat** on budget Android smartphones;
2. **Enforcing Commercial Product Boundaries** by delineating quotas between the Free Starter tier and the paid BakeCost PRO subscription.

---

## 2. Product Quotas & Tier Boundaries (Free vs. PRO)

Free tier limits are tracked locally via the `usage_events` table:

| Data Parameter | «Free Starter» Tier | «BakeCost PRO» Subscription | Behavior When Exceeding Quota |
| :--- | :---: | :---: | :--- |
| **Pantry Ingredients Count** | Up to **20** custom entries (`is_custom = 1`) | **Unlimited** (technical limit up to **500**) | 30 pre-seeded baseline ingredients (`is_custom = 0`) do not consume user quota. Attempting to add a 21st custom ingredient triggers paywall prompt ([VF-002](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md)) |
| **Catalog Showcase Desserts Count** | Up to **5** finished desserts | **Unlimited** (technical limit up to **200**) | Adding a 6th cake displays modal prompting a 200 ₽/mo PRO subscription |
| **Sub-recipes (Formulations)** | Up to **10** tech cards | **Unlimited** (technical limit up to **150**) | Limit advisory surfaces with option to edit existing cards |
| **Calendar Orders Count** | Unlimited | **Unlimited** (recommended ceiling up to **2,000**) | Free access to calendar; suggestion to archive orders older than 6 months |
| **Photos per Dessert** | **1** cover image | **1** cover image | V1 MVP enforces strictly 1 primary cover image to minimize memory footprint |
| **Cascading Catalog Recalculation** | Manual | **Instant (1-Click)** | Free tier requires opening each dessert manually to apply updated pricing |

---

## 3. Field Validations & Permitted Entity Ranges

All user inputs are validated via `Zod` prior to SQL query binding in Drizzle ORM:

```mermaid
flowchart LR
    Input["UI User Input"] --> Zod["Zod Validation Schema"]
    Zod -->|Valid| DB["Write to Expo SQLite"]
    Zod -->|Invalid| Alert["Highlight Input / Error Toast"]
```

### 3.1. Text Input Constraints (String Boundaries)
* **Ingredient / Dessert / Sub-recipe Names:**
  * Minimum length: **2 characters**;
  * Maximum length: **100 characters**;
  * Automated whitespace trimming (`trim()`), sanitization of ASCII control characters.
* **Client Name (`client_name`):**
  * Minimum length: **2 characters**;
  * Maximum length: **80 characters**.
* **Client Phone (`client_phone`):**
  * Mask pattern: strictly `+7[0-9]{10}` or empty string (optional for social media inquiries).
* **Order Number (`order_number`):**
  * Format: `#1001` .. `#99999` (maximum **15 characters**).
* **Decor Notes & Comments:**
  * Maximum length: **1,000 characters**.

### 3.2. Numeric Boundaries (Culinary & Financial Bounds)
* **Package Weight / Batch Quantity:** from `0.1` g/ml to `50 000.0` g/ml (up to 50 kg), or in pieces (`pcs`) from `1` to `1,000` units (eggs, boxes, cake boards).
* **Ingredient Purchase Price (`package_price_rub`):** from `0.01` ₽ to `1,000,000.00` ₽ (kopeck precision).
* **Unit Prime Cost (`cost_per_unit`):** preserved up to **4 decimal places** (e.g. `0.1850` ₽/g).
* **Sponge Cake Culinary Loss Factors:**
  * Bake shrinkage (`bake_loss_pct`): from `0.0%` to `50.0%` (default preset `10.0%`);
  * Dome trimming (`trim_loss_pct`): from `0.0%` to `50.0%` (default preset `12.0%`).
* **Mold Geometry Bounds (Pan Scaler):**
  * Round pan diameter: from `8.0` cm to `60.0` cm;
  * Square / rectangular width and length: from `8.0` cm to `80.0` cm;
  * Geometric constraint: `CHECK (base_diameter_cm > 0 OR (base_width_cm > 0 AND base_length_cm > 0))`.
* **Target Margin Slider:** from `30.0%` to `70.0%` on slider (technical allowable range `0.0%` to `90.0%`).
* **Tax Rate:** selectable presets `4.0%` (B2C self-employed NPD), `6.0%` (B2B self-employed / Simplified Tax), `0.0%` (no tax).

---

## 4. Media & Image File Constraints

```mermaid
flowchart TD
    subgraph Capture ["Chef Gallery Photo Selection"]
        Picker["expo-image-picker: Raw Image (up to 15 MB, EXIF GPS)"]
    end

    subgraph Pipeline ["Sanitization & Compression: expo-image-manipulator"]
        Resize["Scale: max width = 1200 px"]
        Compress["JPEG Compression: quality = 0.8"]
        Strip["Strip EXIF Metadata"]
    end

    subgraph Sandbox ["Save to App Sandbox"]
        Saved["dessert_photos/{uuid}.jpg\nSize $\le 350$ KB"]
    end

    Picker --> Resize --> Compress --> Strip --> Saved
```

| Parameter | Specification / Threshold |
| :--- | :--- |
| **Supported Image Formats** | Strictly `image/jpeg` and `image/png` (validated by MIME type) |
| **Max Ingest File Size** | $\le 5$ MB (larger files rejected before loading into memory) |
| **Max Storage Resolution** | $1200 \times 1200$ px (proportional downscaling on the longest edge) |
| **Max Compressed File Footprint** | **$\le 350$ KB** per image |
| **Storage Directory** | `${FileSystem.documentDirectory}dessert_photos/` |
| **File Cleanup on Record Deletion** | Deleting a dessert physically removes associated photos from disk |

---

## 5. Temporary Data Lifecycle & Cache Eviction (Cache Retention)

1. **Rasterized Quote Cards (`react-native-view-shot`):**
   * PNG files (`quote_${orderId}_${timestamp}.png`) are generated in `${FileSystem.cacheDirectory}`.
   * **Time-to-Live (TTL):** Deleted **immediately** following completion of the native share sheet (`expo-sharing`). If sharing is interrupted, `cleanupTemporaryFiles()` purges leftover files on subsequent boot.
2. **In-Memory Draft State:**
   * Unsaved ingredient inputs or formulation drafts are held in Zustand RAM. State is retained when backgrounding the app. Explicitly dismissing the screen without tapping «Сохранить» resets the draft.
3. **Cache Storage Ceiling:**
   * Total cache directory footprint must not exceed **50 MB**.
   * On cold boot, if cache size $>50$ MB, temporary images older than 48 hours are automatically purged using an LRU policy.
4. **Emergency Recovery Snapshots:**
   * The app maintains strictly **1 active recovery snapshot** `emergency-pre-restore-backup.json`. Older backups are overwritten.

---

## 6. Factory Data Reset Procedure (Data Erasure)

When triggering «Сброс до заводских настроек»:
1. Close the active SQLite connection;
2. Physically delete `bakecost.db`, `bakecost.db-wal`, `bakecost.db-shm`;
3. Recursively purge `${FileSystem.documentDirectory}dessert_photos/`;
4. Clear temporary quote caches;
5. Re-initialize a clean database seeded with 30 baseline Autumn 2026 ingredients and default settings (10% bake shrinkage, 12% trim, 280 ₽ packaging).
