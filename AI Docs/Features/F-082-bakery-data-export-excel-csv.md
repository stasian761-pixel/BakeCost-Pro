# [F-082] «Экспорт складского каталога и журнала заказов в Excel / CSV» (Bakery Data Export Engine: Pantry Catalog & Orders Ledger to Excel/CSV)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 3.1 (Pantry Catalog Screen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Screen 4.1 (Orders Calendar Screen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md), [Screen 6.1 (Clients Registry Screen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)

---

## Intent
Provides pastry artisans with an autonomous, offline tool to export live warehouse inventory records (with procurement and unit prices) and historical commercial sales ledgers into formatted spreadsheet documents (`.xlsx` and `.csv`) dispatched via the OS Share Sheet for self-employed taxation filings, accounting audits, and external financial reviews.

---

## Flow

**Trigger:** Tapping the button `[ 📊 Экспорт каталога и заказов в Excel / CSV ]` in Section 8 of [Screen 7.1].

**Happy Path 1 (Exporting Warehouse Pantry Raw Materials):**
1. **User:** taps `[ 📊 Экспорт каталога и заказов в Excel / CSV ]`.
2. **System:** presents a Bottom Sheet modal titled "Bakery Data Export" displaying dataset choices:
   - `[● Pantry Materials & Packaging Catalog ]`;
   - `[ Completed Orders Journal ]`.
3. **User:** selects preferred export format: `[● Excel (.xlsx) ]` (or `[ CSV (.csv) ]`).
4. **User:** taps `[ Сформировать и отправить файл ]`.
5. **System:** queries local SQLite `ingredients` records, compiling a formatted spreadsheet with styled table headers:
   * Item Name, Category, Package Size, Unit of Measure, Package Purchase Price (₽), Unit Cost (₽/g or ₽/pc), Minimum Stock Level, Last Price Update Date.
6. **System:** writes the output file to sandboxed temporary storage: `${FileSystem.cacheDirectory}/exports/BakeCost_Pantry_2026-09-28.xlsx`.
7. **System:** triggers native OS Share Sheet via `Sharing.shareAsync()` (Telegram, WhatsApp, Mail, Google Drive, Files).
8. **User:** sends file to their messaging chat or saves locally.
9. **System:** dismisses export modal and displays confirmation toast: *«Файл каталога успешно сформирован»*.

**Happy Path 2 (Exporting Orders Ledger for Tax Filing):**
1. **User:** in the export modal, selects `[ ● Журнал выполненных заказов ]`.
2. **System:** reveals date range selector chips:
   - Presets: `[ Текущий месяц ]`, `[ Previous Month ]`, `[ Current Quarter ]`, `[ Year to Date 2026 ]`.
3. **User:** selects `[ Текущий месяц ]` and format `[● Excel (.xlsx) ]`.
4. **User:** taps `[ Сформировать и отправить файл ]`.
5. **System:** retrieves orders marked `completed` / `delivered` matching date criteria, aggregates financial figures, and generates an Excel document containing:
   * Order #, Handover Date, Client Name, Phone, Items & Weight, Total Price (₽), SBP Deposit Paid (₽), Balance Paid on Handover (₽), Payment Status, Self-Employed NPD Tax (4%/6%), Fiscal Receipt in "My Tax" ([✓] Issued / [ ] Pending).
6. **System:** appends a summary footer row totaling Gross Revenue, Aggregate Tax Obligation, Net Profit, and Count of Pending Fiscal Receipts.
7. **System:** launches OS Share Sheet to export the spreadsheet.

**Error Paths:**
- Selected date range has no matching orders $\rightarrow$ System: disables generation button and displays helper note: *«За выбранный период заказы отсутствуют. Выберите другой интервал»*.
- Pantry database is completely empty $\rightarrow$ System: alerts baker: *«Кладовая пуста. Экспорт невозможен»*.
- User cancels OS Share Sheet $\rightarrow$ System: safely closes modal without errors and purges temporary cached file.
- Special characters in dessert titles $\rightarrow$ System: properly sanitizes and escapes cells to ensure valid UTF-8 spreadsheet output.

**Post-conditions:**
- The compiled `.xlsx` / `.csv` document is transferred to user-selected external app.
- Temporary cached export files are purged upon modal teardown.

---

## Preconditions
- Screen 7.1 is active.
- At least one ingredient or order record exists in SQLite.

---

## Acceptance Criteria
- [ ] **AC-1 (Dual File Formats):** Supports both native binary `.xlsx` spreadsheets and universal `.csv` text files (encoded in UTF-8 with BOM prefix for Microsoft Excel compatibility).
- [ ] **AC-2 (100% On-Device Processing):** Spreadsheet assembly executes entirely on device CPU without routing sensitive bakery numbers to external servers.
- [ ] **AC-3 (Comprehensive Pantry Schema):** Inventory export captures purchase costs, package dimensions, and normalized unit costs (₽/g, ₽/ml, ₽/pc).
- [ ] **AC-4 (Tax Breakdown for Orders):** Orders ledger breaks down total price into advance SBP deposit and cash balance, calculating self-employment tax (4% B2C / 6% B2B).
- [ ] **AC-5 (Period Filters):** Offers pre-configured date ranges (month, quarter, year-to-date) and custom date intervals.
- [ ] **AC-6 (Native Share Sheet Integration):** Dispatches generated files via `expo-sharing` with correct MIME types (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`).
- [ ] **AC-7 ("My Tax" Fiscal Receipt Tracking):** The orders spreadsheet includes an explicit "Fiscal Receipt in My Tax" status column ([✓] Issued / [ ] Pending), empowering bakers to audit their tax declarations directly in Excel with a summary counter of pending receipts.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- Section 8: Data Storage, Backup & Export (Block 4.8):
  - Export action button: `w-full h-12 rounded-xl bg-neutral-100 dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 font-semibold text-sm flex-row items-center justify-center gap-2 mt-2.5`.
  - Export Bottom Sheet Modal:
    - Sheet header: `text-lg font-bold text-neutral-900 dark:text-neutral-100 p-4 border-b border-neutral-200 dark:border-neutral-800`.
    - Dataset selection tiles: `p-3 rounded-xl border border-neutral-300 dark:border-neutral-700 mt-2 flex-row items-center gap-3`.
    - Format segmented tab: `flex-row bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl mt-3`.
    - Primary CTA: `w-full h-13 rounded-xl bg-primary-600 text-white font-bold flex items-center justify-center mt-5`.

---

## Data Contract

```typescript
export type ExportDatasetType = 'pantry_ingredients' | 'orders_ledger';
export type ExportFormatType = 'xlsx' | 'csv';

export interface ExportFilterOptionsDTO {
  dataset: ExportDatasetType;
  format: ExportFormatType;
  dateRangePreset?: 'current_month' | 'previous_month' | 'current_quarter' | 'year_to_date' | 'all_time';
  customStartDate?: string;          // ISO 8601
  customEndDate?: string;            // ISO 8601
}

export interface ExportResultDTO {
  success: boolean;
  exportedRowsCount: number;
  filePath: string;                  // "file:///.../BakeCost_Pantry_2026-09-28.xlsx"
  fileSizeBytes: number;
  format: ExportFormatType;
  errorMessage?: string;
}
```

---

## Out of Scope
- Full database snapshot backup (`bakecost.db.gz`) — documented under [Screen 7.2 (Cloud S3 Backup & Restore)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md).
- Automated cloud tax filing integration with governmental tax portals (bakers register official fiscal receipts manually).
- Batch importing from external spreadsheet formats (planned for v2 roadmap).

---

## Technical Notes
- XLSX generation leverages lightweight `write-excel-file` module (zero-dependency, ~30 KB, clean OpenXML with cell formatting and no CVE risks).
- CSV generation includes `\uFEFF` Byte Order Mark for seamless Cyrillic text rendering in desktop Excel.
- Native file dispatch is handled by `expo-sharing`.

---

## Related
- [`[F-023] Pantry Inventory & Unit Cost Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog.md)
- [`[F-042] SBP Deposit Tracking & Handover Balance Cash Settlement`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-042-sbp-deposit-handover-settlement.md)
- [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- [Screen 7.2 (Cloud S3 Backup & Restore)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
- [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md) — Technology Stack Specification
