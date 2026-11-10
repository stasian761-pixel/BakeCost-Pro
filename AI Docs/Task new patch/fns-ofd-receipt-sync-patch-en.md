# Patch Plan: Federal Tax Service & OFD Cloud Integration for Fiscal Digital Receipts (Post-MVP v0.2)

> **Status:** Deferred to Post-MVP (v0.2+) / Architecture Patch Plan  
> **Date:** September 2026  
> **Section:** Develop / Architecture / Task new patch  
> **Target Screens:** [Screen 3.3 (Quick Batch Price Update)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md), [Screen 3.1 (Pantry Inventory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)  
> **Rationale for Postponement from MVP 0.1:** In MVP 0.1, the application is strictly designed as an autonomous, offline-first mobile app without mandatory cloud accounts or external network liabilities. Direct integration with government tax APIs (FTS / OFD fiscal brokers) requires server proxy infrastructure, paid API key contracts, captcha solvers, and Russian Gosuslugi/ESIA authentication, adding unneeded friction to the initial release.

---

## 1. Concept & Business Value

### 1.1. Optical Recognition (OCR) Inherent Limitations
While on-device machine vision OCR (Apple Vision / Google ML Kit) is 100% offline and free, thermal paper receipts in real bakery environments suffer from physical degradation:
* Crumpled or faded thermal print;
* Low kitchen lighting, oil splatters, or lens glare;
* Truncated store abbreviations.

### 1.2. The Solution: 100% Digital Receipts from OFD/FTS Records
Under Russian Federal Law 54-FZ, every registered fiscal cash register automatically uploads a structured electronic receipt to an authorized Fiscal Data Operator (OFD) and the Federal Tax Service (FTS).
Every paper receipt encodes 4 mandatory fiscal parameters:
1. **FN (`fn`):** Fiscal Storage device number (16 digits);
2. **FD (`fd` / `i`):** Fiscal Document sequence number (up to 10 digits);
3. **FPD (`fp` / `fpd`):** Fiscal Sign verification attribute (up to 10 digits);
4. **Total Sum (`s`):** Grand total in rubles / kopecks.

Fetching the receipt directly from the fiscal database guarantees **100% accuracy in item titles, quantities, unit prices, and weights**, eliminating OCR misreadings entirely.

---

## 2. Interaction Flows (QR Scan & Manual Fallback)

```mermaid
flowchart TD
    START["Baker triggers receipt intake"] --> METHOD{"Input Choice"}
    
    METHOD -->|"Option A"| QR["Scan Fiscal QR Code<br/>(Camera Viewfinder)"]
    METHOD -->|"Option B"| MANUAL["Manual Fiscal Props Dialog<br/>(FN, FD, FPD, Total Sum)"]
    
    QR --> PARSE_QR["Decode QR payload:<br/>t=...&s=...&fn=...&i=...&fp=...&n=1"]
    MANUAL --> VALIDATE["Client-side Regex & Luhn validation"]
    
    PARSE_QR --> PROXY["BakeCost Cloud Gateway<br/>(Request queue & Rate limiting)"]
    VALIDATE --> PROXY
    
    PROXY --> ROUTER{"Upstream Provider"}
    ROUTER -->|"Official Route"| FNS_API["FTS Public Gateway API"]
    ROUTER -->|"B2B Route"| OFD_HUB["Commercial OFD Aggregator<br/>(Kontur, Taxcom, Platforma)"]
    
    FNS_API --> JSON_RECEIPT["Standardized JSON Receipt (FFD 1.2)"]
    OFD_HUB --> JSON_RECEIPT
    
    JSON_RECEIPT --> BINDING["Screen 3.3: Ingest into Review Grid<br/>(1-tap cascading repricing)"]
```

---

## 3. Database Schema for Fiscal Records

```sql
CREATE TABLE IF NOT EXISTS fiscal_receipt_archive (
  id TEXT PRIMARY KEY,
  fn TEXT NOT NULL,                  -- Fiscal storage serial (16 digits)
  fd TEXT NOT NULL,                  -- Fiscal document number
  fpd TEXT NOT NULL,                 -- Fiscal signature attribute
  receipt_date TEXT NOT NULL,        -- Receipt timestamp (ISO 8601)
  retail_place TEXT,                 -- Store name (e.g. 'METRO Cash & Carry LLC')
  retail_inn TEXT,                   -- Retailer Tax ID (INN)
  total_sum_rub REAL NOT NULL,       -- Total receipt spend
  raw_json TEXT NOT NULL,            -- Canonical OFD JSON response
  status TEXT CHECK(status IN ('pending', 'synced', 'error')) DEFAULT 'pending',
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_fiscal_receipt_fn_fd ON fiscal_receipt_archive(fn, fd);
```

---

## 4. UI/UX Elements Planned for Screen 3.3 in v0.2

When this patch is enabled in v0.2, [Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md) will receive two dedicated actions:
1. **`[ 🏁 Scan Tax QR ]`**: Activates camera viewfinder to scan 2D DataMatrix/QR codes printed on paper receipts.
2. **`[ ⌨️ Enter OFD Props ]`**: Modal dialog for manual entry when the paper QR is crumpled, torn, or unreadable.

---

## 5. Phased Implementation Roadmap

1. **Phase 1 (Commercial Terms):** Contract with an authorized OFD data broker or register client with official FTS developer program.
2. **Phase 2 (Cloud Gateway):** Implement Node.js / Go microservice providing token management, rate limiting, and Redis caching.
3. **Phase 3 (Mobile Client):** Activate QR scanner and manual props input dialog on Screen 3.3.
4. **Phase 4 (Monetization):** Digital OFD receipt retrieval can be positioned as a premium **BakeCost PRO** convenience feature, while offline On-Device OCR remains free for all users.
