# [F-012] «Экономические пресеты себестоимости и ставки труда» (Production Cost Presets & Baker Labor Rates)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Bakery Settings & Profile Hub ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)), Dessert Costing Calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md))  
> **Platforms:** Android / iOS  
> **Priority:** Critical (Foundational costing baseline underpinning entire app economy)

---

## Intent
Enables pastry chefs to configure foundational economic parameters once (hourly wage, kitchen overhead percentage, tax status, and accounting currency), allowing the app to automatically inject them across all recipes, tech cards, and client quotes without repetitive manual entry.

---

## Flow

**Trigger:** User navigates to the «Настройки» tab ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)) and edits parameters in the "Labor & Overhead Rates" card, or completes the onboarding wizard ([F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)).

**Happy Path:**
1. **User:** taps an hourly rate chip (e.g., `[ ● 500 ₽/ч ]`) or enters a custom value into the `[ Своя ставка: 650 ₽/ч ]` field.
2. **System:** validates the input ($> 0$, max $10,000$ ₽/h) and triggers tactile haptic feedback (`Haptics.selection()`).
3. **User:** selects a kitchen overhead percentage chip to cover water, oven electricity, and equipment wear-and-tear (e.g., chip `[● 10%]`).
4. **System:** commits the selected rate to local Zustand store + SQLite `settings` table.
5. **User:** chooses the tax regime from the selector:
   - *«Self-Employed (NPD)»* ➔ reveals explicit default calculation rate chips:
     - `[● 4% — Retail Clients (B2C) ]` (standard for retail micro-bakers);
     - `[ 6% — Corporate & Wholesale (B2B) ]` (for bakers supplying coffee shops & companies);
   - *«Sole Proprietor (USN Income — 6%)»* ➔ fixed 6% flat rate for all transactions;
   - *«No Tax Accounting (0%)»*.
6. **System:** commits the selected regime and registers the chosen percentage (4% or 6%) as the global default for all newly initiated recipes and quotes, while allowing per-order overrides inside the commercial order editor ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)).
7. **User:** switches the accounting currency if necessary (`₽ RUB`, `₸ KZT`, `Br BYN`, `$ USD`, `€ EUR`).
8. **System:** saves all parameters via Auto-Save (no separate "Save" button required), displays a subtle "Saved" indicator, and reactively refreshes calculation formulas across open dessert cards.

**Error Paths:**
- Non-numeric input or negative rate → input resets to previous valid value, displays tooltip: *«Укажите положительную ставку в час»*.
- Unusually high rate ($> 10,000$ ₽/h) → field highlights in amber with warning: *«Ставка превышает 10 000 ₽/ч. Проверьте правильность значения»*.
- SQLite storage error / disk full → system toast: *«Не удалось сохранить настройки. Проверьте свободную память устройства»*, UI reverts to previous state.
- Empty input field on blur → system automatically falls back to default preset ($400$ ₽/h).

**Post-conditions:**
- `BakerySettingsState` updated in memory (Zustand) and persisted in SQLite `settings` table.
- All subsequent recipe calculations in [Screen 2.2 (Dessert Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) incorporate the updated labor and overhead rates, applying the chosen default tax rate (4% or 6%).
- Historical completed orders in archive retain immutable snapshot pricing captured at booking time.

---

## Preconditions
- Application initialized (onboarding completed on [Screen 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md) or system defaults applied: $400$ ₽/h, $10\%$ overhead, $4\%$ tax, RUB currency).
- User is on [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md).

---

## Acceptance Criteria
- [ ] **AC-1:** Provides 4 quick-select hourly rate chips: `300 ₽`, `400 ₽`, `500 ₽`, `700 ₽` plus a custom numeric input field with a $50$ ₽ step.
- [ ] **AC-2:** Provides 4 quick-select kitchen overhead chips: `5%`, `10%`, `15%`, `20%` (default: `10%`).
- [ ] **AC-3 (Flexible 4% vs 6% Tax Choice):** Tax regime selector provides:
  - *«Self-Employed (NPD)»* with configurable baseline default rate: **`4%`** (B2C private individuals) or **`6%`** (B2B legal entities / corporate);
  - *«Sole Proprietor (USN Income)»* with fixed **`6%`**;
  - *«No Tax Accounting (0%)»*.
- [ ] **AC-4:** Currency segmented selector supports: `₽ (RUB)`, `₸ (KZT)`, `Br (BYN)`, `$ (USD)`, `€ (EUR)`. Currency symbol updates across all catalog and pantry views immediately.
- [ ] **AC-5:** Auto-Save on Change persists modifications within $\le 300$ ms of input completion without requiring an explicit confirmation click.
- [ ] **AC-6:** Modifying production rates **does not mutate** historical closed orders in `orders` table (maintaining a `frozen_cost_snapshot`).
- [ ] **AC-7:** All chip and selector touch targets meet Kitchen UI ergonomic standards ($\ge 48 \times 48$ dp) for gloved-hand usability.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- Active chips styled with warm amber/caramel fill and white text; inactive chips display neutral gray background with high contrast text.
- Hourly rate input features fixed currency suffix `₽/h` and quick clear button `✕`.
- Tax regime selector presents as a compact bottom sheet with touch-friendly radio targets.
- Transient "Saved" checkmark flashes in top-right corner for $1.5$ seconds upon persistence.

---

## Data Contract

```typescript
export interface UpdateCostSettingsRequest {
  bakerHourlyRate: number;            // e.g. 500
  kitchenOverheadPercent: number;     // e.g. 10 (0 to 50)
  taxRegime: 'npd_4_6' | 'usn_6' | 'none';
  defaultTaxPercent: number;          // 4, 6 or 0
  primaryCurrency: 'RUB' | 'KZT' | 'BYN' | 'USD' | 'EUR';
}

export interface CostSettingsResponse {
  success: boolean;
  settings: {
    bakerHourlyRate: number;
    kitchenOverheadPercent: number;
    taxRegime: 'npd_4_6' | 'usn_6' | 'none';
    defaultTaxPercent: number;
    primaryCurrency: 'RUB' | 'KZT' | 'BYN' | 'USD' | 'EUR';
    currencySymbol: string;           // "₽", "₸", "$", etc.
    updatedAt: string;                // ISO 8601
  };
}
```

---

## Out of Scope
- Multi-tier progressive enterprise taxation or complex double-entry bookkeeping (tailored for solo craft confectioners).
- Live currency FX market rate conversions via online APIs (currency symbol functions as local display unit; app operates 100% offline).
- Real-time kitchen stopwatch tracker (labor duration in minutes is entered by the baker in [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)).

---

## Technical Notes
- Persistence: SQLite `settings` table (key-value store) with in-memory caching in Zustand (`useBakerySettingsStore`).
- A $300$ ms debounce timer buffers frequent keystrokes before executing disk transactions.
- Zustand selectors in the dessert calculation engine subscribe to `bakerHourlyRate` and `kitchenOverheadPercent` for instant reactive recalculations.

---

## Related
- [`[F-002] Bakery Setup Calibration Wizard & Seed Pantry`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)
- [`[F-005] Dual Pricing & Weight Buffer`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md)
- [`[F-011] Packaging Bundle Presets Manager`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets.md)
- [`[Screen 7.1] Bakery Settings & Profile Hub`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- [`[Screen 2.2] Dessert Costing Calculator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)
