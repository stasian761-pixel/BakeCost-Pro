# Patch Plan: Federal Tax Service & OFD Cloud Integration for Fiscal Digital Receipts (Post-MVP v0.2)

> **Status:** Deferred to Post-MVP (v0.2+) / Architecture Patch Plan  
> **Date:** September 2026  
> **Section:** Develop / Architecture / Task new patch  
> **Target Screens:** [Экран 3.3 (Экспресс-обновление цен)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md), [Экран 3.1 (Кладовая)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)  
> **Rationale for Postponement from MVP 0.1:** In MVP 0.1, the application is strictly designed as an autonomous, offline-first mobile app without mandatory cloud accounts or external network liabilities. Direct integration with government tax APIs (FTS / OFD fiscal brokers: «Проверка чеков ФНС России», Контур.ОФД, Платформа ОФД, Первый ОФД, Такском) requires server proxy infrastructure, paid API key contracts, captcha solvers, and Russian Gosuslugi/ESIA authentication, adding unneeded friction to the initial release.

---

## 1. Concept & Business Value

### 1.1. Optical Recognition (OCR) Inherent Limitations
While on-device machine vision OCR (Apple Vision / Google ML Kit) is 100% offline and free, thermal paper receipts in real bakery environments suffer from physical degradation:
* Crumpled or faded thermal print;
* Smeared thermal printer ink;
* Low kitchen lighting, oil splatters, or lens glare.

### 1.2. The Solution: 100% Digital Receipts from OFD/FTS Records
Under Russian Federal Law 54-FZ, every registered fiscal cash register in the Russian Federation automatically uploads an electronic copy of each receipt to an authorized Fiscal Data Operator (OFD) and the Federal Tax Service (FTS).
Every paper receipt encodes 4 mandatory fiscal parameters:
1. **FN (`fn`):** Fiscal Storage device number / Номер фискального накопителя (16 digits);
2. **FD (`fd` / `i`):** Fiscal Document sequence number / Номер фискального документа (up to 10 digits);
3. **FPD (`fp` / `fpd`):** Fiscal Sign verification attribute / Фискальный признак документа (up to 10 digits);
4. **Total Sum (`s`):** Grand total in rubles / kopecks (Итоговая сумма чека).

Fetching the receipt directly from the fiscal database guarantees **100% accuracy in item titles, kopecks, and item weights**, eliminating OCR misreadings entirely.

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
    ROUTER -->|"Official Route"| FNS_API["FTS Public Gateway API ('Проверка чека')"]
    ROUTER -->|"Fallback / Aggregator"| OFD_HUB["Commercial OFD Aggregator<br/>(Kontur, Taxcom, Platforma)"]
    
    FNS_API --> JSON_RECEIPT["Standardized JSON Receipt (FFD 1.2)"]
    OFD_HUB --> JSON_RECEIPT
    
    JSON_RECEIPT --> BINDING["Экран 3.3: Сопоставление с Кладовой<br/>(1-tap cascading repricing)"]
```

---

## 3. Database Schema for Fiscal Records

### 3.1. SQLite Fiscal Archive Table (`fiscal_receipt_archive`)

```sql
CREATE TABLE IF NOT EXISTS fiscal_receipt_archive (
  id TEXT PRIMARY KEY,
  fn TEXT NOT NULL,                  -- Fiscal storage serial (16 digits)
  fd TEXT NOT NULL,                  -- Fiscal document number
  fpd TEXT NOT NULL,                 -- Fiscal signature attribute
  receipt_date TEXT NOT NULL,        -- Receipt timestamp (ISO 8601)
  retail_place TEXT,                 -- Store name (e.g. 'ООО МЕТРО КЭШ ЭНД КЕРРИ')
  retail_inn TEXT,                   -- Retailer Tax ID (INN - 10 or 12 digits)
  total_sum_rub REAL NOT NULL,       -- Total receipt spend
  raw_json TEXT NOT NULL,            -- Canonical OFD JSON response
  status TEXT CHECK(status IN ('pending', 'synced', 'error')) DEFAULT 'pending',
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_fiscal_receipt_fn_fd ON fiscal_receipt_archive(fn, fd);
```

### 3.2. Canonical Schema for FFD 1.2 Receipt Item (JSON Payload)

```typescript
export interface FiscalReceiptItemPayload {
  name: string;              // 'МАСЛО СЛИВОЧНОЕ 82.5% 450Г ЭКОМИЛК'
  price: number;             // Unit price in rubles (405.00)
  quantity: number;          // Quantity (1.000 or 2.450 for weighted goods)
  sum: number;               // Line item total (405.00)
  nds: number;               // VAT rate (10% / 20%)
  productType?: number;      // Calculation subject attribute (1 = goods)
  measurementUnit?: string;  // Unit of measure according to OKEI (г, кг, шт, л)
}
```

---

## 4. UI/UX Elements Planned for Screen 3.3 in v0.2

When this patch is enabled in v0.2, [Экран 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md) will receive two dedicated actions:
1. **`[ 🏁 Скан QR ФНС ]`**: Activates the camera viewfinder to scan 2D DataMatrix/QR codes printed on paper receipts.
2. **`[ ⌨️ Ввести реквизиты ОФД ]`**: Modal dialog for manual entry when the paper QR is crumpled, torn, or unreadable.

### Manual Entry Dialog for Fiscal Attributes:
```
┌──────────────────────────────────────────────────┐
│  Запрос чека из ОФД / ФНС                  [ ✕ ] │
├──────────────────────────────────────────────────┤
│ Если QR-код на чеке поврежден или испачкан,      │
│ введите 4 напечатанных параметра из чека:        │
│                                                  │
│ ФН (16 цифр):                                    │
│ [ 9961440300892341                             ] │
│                                                  │
│ ФД (№ документа):       ФПД (фискальный признак):│
│ [ 42109               ] [ 2819041284           ] │
│                                                  │
│ Итоговая сумма чека (руб):                       │
│ [ 5 420.00                                     ] │
│                                                  │
│ [ 🔍 Найти электронный чек в ОФД (онлайн) ]      │
└──────────────────────────────────────────────────┘
```

---

## 5. Server Gateway Requirements (BakeCost Gateway)

To uphold security and bypass mobile OS platform limitations, direct client connections to FTS are avoided:
1. **API Gateway:** Lightweight proxy service (Node.js/Go) hosted in BakeCost Cloud infrastructure.
2. **Authorization:** Proxy authenticates against OFD developer portal using a master token, hiding secrets from client APK/IPA binaries.
3. **Caching:** Repeated requests for identical `(FN, FD)` pairs return cached Redis responses within $<50$ ms.
4. **Retry Queue:** If the upstream OFD service is temporarily unavailable (503 Service Unavailable), the request is queued in BullMQ with deferred push notification delivery to the baker.

---

## 6. Implementation Plan and Release Phases

1. **Phase 1 (Commercial Terms):** Contract with an authorized OFD data broker or register client with official FTS developer program («Мои Чеки Онлайн»).
2. **Phase 2 (Cloud Gateway):** Implement and deploy gateway proxy mapping FFD 1.05/1.2 nomenclature to BakeCost internal format.
3. **Phase 3 (Mobile Client):** Activate QR scanner and manual props input dialog on Экран 3.3.
4. **Phase 4 (Monetization):** Digital OFD receipt retrieval can be positioned as a premium **BakeCost PRO** convenience feature, while offline On-Device OCR remains free for all users.
