# Task 19: Financial Reporting, Excel/CSV Export, and Studio Identity

> **Status:** 🛠️ Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Target Platform:** React Native (Expo SDK 52+) / TypeScript / `write-excel-file` / Expo FileSystem / Expo Sharing  
> **Target Screens:** [Screen 7.1: Bakery Settings & Brand Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> **Related Specifications:**  
> * [F-079: Bakery Brand Profile Identity](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-079-bakery-brand-profile-identity.md)  
> * [F-080: Kitchen Capacity & Workload Limits Configurator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-080-kitchen-capacity-workload-limits-configurator.md)  
> * [F-082: Bakery Data Export to Excel and CSV](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-082-bakery-data-export-excel-csv.md)  
> * [Table 02: bakery_settings](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/02-bakery-settings.md)  
> * [Table 03: ingredients](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/03-ingredients.md)  
> * [Table 15: orders](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/15-orders.md)  
> **Purpose:** Technical implementation of client-side binary spreadsheet generation (`.xlsx` and UTF-8 BOM `.csv`), self-employment tax (НПД 4%/6%) reconciliation ledger with "Мой Налог", public bakery brand profile identity, and refrigerator capacity workload limits.

---

## 1. Executive Summary & Objective

Pastry chefs in Russia and CIS operate largely under the Self-Employed taxation regime (НПД — Налог на профессиональный доход: 4% B2C, 6% B2B). At the end of every month, artisans must manually correlate their bank transfers, SBP deposits, and cash payments against the official tax declaration app (*«Мой Налог»*). Heavy desktop spreadsheets fail on mobile, while native Excel generation libraries typically demand bloated Node.js runtimes.

**Core Objectives of Task 19:**
1. **Lightweight Pure TypeScript Excel Generation (`write-excel-file`) ([F-082](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-082-bakery-data-export-excel-csv.md)):**
   - Utilize pure TS library `write-excel-file` (~30 KB bundle footprint, zero native bridges, zero binary dependencies).
   - Generate production-grade styled `.xlsx` spreadsheets on device in $< 200\text{ ms}$.
2. **Confectionery Commercial Sales & Tax Reconciliation Ledger:**
   - Export columns: Order #, Handover Date, Client Full Name, Contact, Cake Specs & Weight, Total Price, SBP Advance Deposit, Balance on Handover, Payment Status, Self-Employed NPD Tax Amount (4% for individuals, 6% for corporate/B2B), and Fiscal Check Status in *«Мой Налог»*.
   - Aggregate summary row computing Gross Revenue, Total Tax Liability, Net Profit, and Pending Checks count.
3. **Pantry Warehouse Catalog Export:**
   - Raw materials and packaging inventory report with categories, packaging unit, purchase cost, net cost per gram/piece, and last price update date.
4. **UTF-8 BOM CSV Fallback (`\uFEFF`):**
   - Alternative lightweight `.csv` export with leading Byte Order Mark (`\uFEFF`) to prevent Cyrillic encoding corruption ("кракозябры") in Microsoft Excel on Windows.
5. **Bakery Brand Identity & Avatar Profile ([F-079](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-079-bakery-brand-profile-identity.md)):**
   - Brand avatar ($56 \times 56\text{ dp}$), Bakery Name, Pastry Chef Name, Operating City, and debounced auto-saving to SQLite.
6. **Kitchen Production Capacity Configurator ([F-080](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-080-kitchen-capacity-workload-limits-configurator.md)):**
   - Configuration of physical studio limits: refrigerator shelf cake capacity (e.g. 4 cakes/day) and maximum daily aggregate weight (e.g. 12 kg/day).

---

## 2. Architecture & Export Pipeline Design

### 2.1. Client-Side Spreadsheet Generation Workflow

```mermaid
flowchart TD
    UI["Screen 7.1 Export BottomSheet"] --> CHOICE{"Select Target Dataset"}
    CHOICE -->|Orders Ledger| ORDERS["Query orders table<br/>(completed/delivered within date range)"]
    CHOICE -->|Pantry Catalog| PANTRY["Query ingredients table<br/>(active stock + package costs)"]
    ORDERS --> FORMAT_XLSX["Format Data Schema & Formulas<br/>(write-excel-file schema)"]
    PANTRY --> FORMAT_XLSX
    FORMAT_XLSX --> RENDER_BLOB["writeXlsx(data, schema) ➔ Uint8Array"]
    RENDER_BLOB --> WRITE_DISK["FileSystem.writeAsStringAsync<br/>(Base64 into cache/exports/...)"]
    WRITE_DISK --> SHARE["Sharing.shareAsync()<br/>(Telegram, WhatsApp, Mail, Files)"]
```

### 2.2. Excel Report Generator Service Implementation ([F-082](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-082-bakery-data-export-excel-csv.md))

```typescript
// src/features/reporting/services/ExcelExportService.ts
import writeXlsx from 'write-excel-file';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { db } from '@/shared/db';
import { orders, ingredients } from '@/shared/db/schema';
import { and, gte, lte, isNull, eq } from 'drizzle-orm';
import dayjs from 'dayjs';

export interface DateRangeFilter {
  startDate: string; // ISO-8601
  endDate: string;   // ISO-8601
}

export class ExcelExportService {
  /**
   * Generates styled .xlsx report for completed orders and NPD self-employment tax
   */
  static async exportOrdersLedger(range: DateRangeFilter): Promise<string> {
    const records = await db
      .select()
      .from(orders)
      .where(
        and(
          gte(orders.dueDate, range.startDate),
          lte(orders.dueDate, range.endDate),
          isNull(orders.deletedAt),
          eq(orders.status, 'delivered')
        )
      );

    const HEADER_ROW = [
      { value: '№ Заказа', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
      { value: 'Дата выдачи', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
      { value: 'Клиент', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
      { value: 'Телефон', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
      { value: 'Десерт', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
      { value: 'Вес (кг)', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
      { value: 'Сумма (₽)', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
      { value: 'Задаток СБП (₽)', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
      { value: 'Остаток (₽)', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
      { value: 'Ставка НПД', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
      { value: 'Налог (₽)', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
      { value: 'Чистая прибыль (₽)', fontWeight: 'bold', backgroundColor: '#F3F4F6' },
    ];

    let totalRevenue = 0;
    let totalTax = 0;
    let totalProfit = 0;

    const dataRows = records.map((order) => {
      const revenue = order.agreedPriceRub;
      // Default self-employed rate: 4% for B2C individuals
      const taxRate = 0.04;
      const taxAmount = Math.round(revenue * taxRate * 100) / 100;
      const netProfit = Math.round((order.calculatedMarginRub - taxAmount) * 100) / 100;

      totalRevenue += revenue;
      totalTax += taxAmount;
      totalProfit += netProfit;

      return [
        { type: String, value: order.orderNumber },
        { type: String, value: dayjs(order.dueDate).format('DD.MM.YYYY HH:mm') },
        { type: String, value: order.clientName ?? 'Клиент' },
        { type: String, value: order.clientPhone ?? '-' },
        { type: String, value: order.dessertTitleSnapshot ?? 'Торт' },
        { type: Number, value: order.cakeWeightKg ?? 2.0, format: '0.00' },
        { type: Number, value: revenue, format: '#,##0.00' },
        { type: Number, value: order.depositPaidRub, format: '#,##0.00' },
        { type: Number, value: order.finalPaymentRub, format: '#,##0.00' },
        { type: String, value: '4% (Физлицо)' },
        { type: Number, value: taxAmount, format: '#,##0.00' },
        { type: Number, value: netProfit, format: '#,##0.00' },
      ];
    });

    // Summary footer row
    const SUMMARY_ROW = [
      { value: 'ИТОГО:', fontWeight: 'bold' },
      { value: '' },
      { value: '' },
      { value: '' },
      { value: '' },
      { value: '' },
      { type: Number, value: totalRevenue, fontWeight: 'bold', format: '#,##0.00' },
      { value: '' },
      { value: '' },
      { value: '' },
      { type: Number, value: totalTax, fontWeight: 'bold', format: '#,##0.00' },
      { type: Number, value: totalProfit, fontWeight: 'bold', format: '#,##0.00' },
    ];

    const allRows = [HEADER_ROW, ...dataRows, SUMMARY_ROW];

    // Column widths in characters
    const columns = [
      { width: 12 }, { width: 18 }, { width: 22 }, { width: 18 },
      { width: 25 }, { width: 10 }, { width: 14 }, { width: 14 },
      { width: 14 }, { width: 14 }, { width: 14 }, { width: 18 },
    ];

    const fileName = `BakeCost_Orders_${dayjs().format('YYYY-MM-DD')}.xlsx`;
    const exportDir = `${FileSystem.cacheDirectory}exports/`;
    await FileSystem.makeDirectoryAsync(exportDir, { intermediates: true });
    const targetPath = `${exportDir}${fileName}`;

    // writeXlsx returns binary Uint8Array or ArrayBuffer
    const buffer = await writeXlsx(allRows, { columns, dateFormat: 'DD.MM.YYYY' });
    
    // Convert buffer to Base64 for Expo FileSystem
    const base64Data = Buffer.from(buffer).toString('base64');
    await FileSystem.writeAsStringAsync(targetPath, base64Data, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return targetPath;
  }
}
```

### 2.3. UTF-8 BOM CSV Fallback Generator

```typescript
// src/features/reporting/services/CsvExportService.ts
import * as FileSystem from 'expo-file-system';
import dayjs from 'dayjs';

export class CsvExportService {
  /**
   * Generates UTF-8 encoded CSV with Byte Order Mark (\uFEFF)
   */
  static async exportToCsv(
    headers: string[],
    rows: (string | number)[][],
    baseName: string
  ): Promise<string> {
    const BOM = '\uFEFF'; // Crucial for Excel on Windows to prevent Cyrillic encoding corruption
    
    const sanitizeCell = (val: string | number): string => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const headerLine = headers.map(sanitizeCell).join(';');
    const dataLines = rows.map(r => r.map(sanitizeCell).join(';'));
    const csvContent = BOM + [headerLine, ...dataLines].join('\r\n');

    const fileName = `${baseName}_${dayjs().format('YYYY-MM-DD')}.csv`;
    const exportDir = `${FileSystem.cacheDirectory}exports/`;
    await FileSystem.makeDirectoryAsync(exportDir, { intermediates: true });
    const targetPath = `${exportDir}${fileName}`;

    await FileSystem.writeAsStringAsync(targetPath, csvContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    return targetPath;
  }
}
```

### 2.4. Bakery Profile & Capacity Settings Integration

Connecting with [02-bakery-settings.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/02-bakery-settings.md):

```typescript
// src/features/settings/types/bakerySettings.ts
export interface BakeryProfileSettings {
  bakeryName: string;
  bakerName: string;
  city: string;
  logoUri: string | null;
  phone: string | null;
  sbpBankName: string | null;
  sbpPhone: string | null;
}

export interface KitchenCapacitySettings {
  refrigeratorMaxCakes: number;  // Default: 4
  maxDailyWeightKg: number;      // Default: 12.0
  trackLaborHoursEnabled: boolean; // Default: false
  maxDailyLaborHours: number;    // Default: 8.0
}
```

---

## 3. Step-by-Step Implementation Guide

### Step 1: Brand Profile Card & Logo Picker ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [F-079](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-079-bakery-brand-profile-identity.md))
1. In `BakerySettingsScreen.tsx`, render Section 1: *«Визитная карточка бренда»*.
2. Avatar Container ($56 \times 56\text{ dp}$ touch target):
   - Displays custom logo image or monogram of bakery initials.
   - Camera icon badge triggers `ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.85 })`.
   - Compresses into JPEG $\le 512 \times 512\text{ px}$ and persists path in SQLite `bakery_settings`.
3. Text Fields: Bakery Name, Pastry Chef Name, Operating City.
   - 400ms debounce auto-saves directly to SQLite without requiring manual "Submit" button.

### Step 2: Kitchen Capacity & Workload Limit Configurator ([F-080](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-080-kitchen-capacity-workload-limits-configurator.md))
1. Render Section 2: *«Мощность цеха и лимиты холодильника»*.
2. Quick Chips for Refrigerator Space: `[ 2 ]`, `[ 3 ]`, `[ 4 торта ]`, `[ 6 ]`, `[ Своё ]`.
3. Aggregate Weight Chips: `[ 8 кг ]`, `[ 12 кг ]`, `[ 16 кг ]` with 0.5 kg precision stepper.
4. Updates immediately sync to global Zustand state, re-calibrating traffic-light overload thresholds in the Production Calendar ([Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)).

### Step 3: Financial Export Modal UI ([F-082](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-082-bakery-data-export-excel-csv.md))
1. Button `[ 📊 Экспорт данных в Excel / CSV ]` opens Bottom Sheet modal.
2. Dataset Selector:
   - `[ ● Журнал выполненных заказов (для ФНС / Мой Налог) ]`;
   - `[ ○ Складские остатки и каталог ингредиентов ]`.
3. Date Filter Chips for Orders: `[ Текущий месяц ]`, `[ Прошлый месяц ]`, `[ Текущий квартал ]`, `[ Весь 2026 год ]`.
4. Format Selector: `[ ● Excel (.xlsx) ]` | `[ ○ CSV (.csv) ]`.

### Step 4: Generating & Sharing Spreadsheets via OS Share Sheet
1. When user taps `[ Сформировать и отправить файл ]`:
   - Shows loader spinner: *«Формирование отчета...»*.
   - Executes `ExcelExportService.exportOrdersLedger(range)` or `CsvExportService.exportToCsv(...)`.
   - Dispatches file path to native OS Share Sheet via `Sharing.shareAsync(targetPath, { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', dialogTitle: 'Поделиться отчетом BakeCost Pro' })`.
2. Emits success haptic feedback `Haptics.notificationAsync(Success)`.

---

## 4. Edge Cases & Resilience

1. **Empty Period Query:** If selected date window has 0 completed orders, UI disables export button with friendly message: *«За выбранный период нет завершенных заказов»*.
2. **Special Characters in Item Names:** Formulas, quotes, and punctuation in customer names or cake inscriptions are safely escaped in both `.xlsx` and `.csv`.
3. **Storage Cleanup:** All generated export files reside in `${FileSystem.cacheDirectory}exports/`, automatically reclaimed by the OS during storage pressure.
4. **Offline Export Operation:** 100% of Excel generation executes locally on device without sending sensitive client data over the internet.

---

## 5. Acceptance Criteria & Definition of Done (DoD)

### Acceptance Criteria
- [ ] **AC-19.1:** Pure TypeScript Excel engine `write-excel-file` produces valid binary `.xlsx` files openable in Microsoft Excel and Numbers.
- [ ] **AC-19.2:** Orders ledger export calculates self-employment NPD tax (4%/6%) and net margins with summary totals.
- [ ] **AC-19.3:** CSV export includes UTF-8 BOM (`\uFEFF`) and semicolon delimiter, preventing encoding artifacts on Windows.
- [ ] **AC-19.4:** Bakery brand settings (name, chef, city, logo) auto-save seamlessly with debounced SQLite writes.
- [ ] **AC-19.5:** Uploaded bakery logo is cropped 1:1, resized to $\le 512 \times 512\text{ px}$, and compressed to $\le 150\text{ KB}$.
- [ ] **AC-19.6:** Refrigerator cake capacity limits instantly calibrate traffic-light overload colors in Production Calendar.
- [ ] **AC-19.7:** Export file transfers seamlessly via native OS Share Sheet.

### Definition of Done (DoD)
- Unit tests verify accurate spreadsheet column alignment and formula totals.
- Generated `.xlsx` and `.csv` files tested and verified in Excel for Windows, Excel for Mac, and Google Sheets.
- Performance tests confirm spreadsheet generation under $300\text{ ms}$ for 1,000 order records.
- Conforms to project documentation standards and TypeScript strict mode.
