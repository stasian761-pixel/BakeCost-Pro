# Table `desserts` (Dessert Catalog Showcase & Quote Calculator V1 MVP)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM  
> **Section:** Develop / Data Base (V1 MVP)  
> **Linked Features:**  
> * [VF-03: 1-Click Cascading Cost Recalculation](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)  
> * [VF-05: Standard Packaging Kit Preset (280 ₽)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md)  
> * [VF-06: Baker Net Profit Simulator («В карман»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md)  
> * [VF-07: Handcrafted Weight Buffer (±150 g)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md)  
> * [VF-08: Pan Scaler Ratio Engine (16 ➔ 22 cm)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md)  
> * [VF-09: Offline Graphic Quote Generator Max (PNG)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)  

---

## 1. Table Purpose
The `desserts` table functions as the product catalog showcase in V1 MVP. It maintains finished confectionery items (cakes, bento, cupcakes), geometric dimensions (pan diameter, target weight), packaging costs (280 ₽), manual labor hours, margin slider position (30%..70%), historical and recalculated prime costs to indicate inflation, retail pricing, baker take-home compensation («В карман»), and local cover image references.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text()` | NO | `'local_user'` | User profile identifier (for seamless cloud migration) |
| `name` | `TEXT` | `text()` | NO | - | Item name («Торт Сникерс») |
| `category` | `TEXT` | `text()` | NO | `'cake'` | Category: `cake`, `bento`, `cupcakes`, `cheesecake`, `tart`, `other` |
| `shape_type` | `TEXT` | `text()` | NO | `'round'` | Mold geometry: `round` (circle), `square` (square), `rectangle` (rectangle) |
| `base_diameter_cm` | `REAL` | `real()` | YES | `18.0` | Base diameter for circular pans (cm) |
| `base_width_cm` | `REAL` | `real()` | YES | `NULL` | Base width for square/rectangular pans (cm) |
| `base_length_cm` | `REAL` | `real()` | YES | `NULL` | Base length for rectangular pans (cm) |
| `base_weight_kg` | `REAL` | `real()` | NO | `2.0` | Target dessert baseline weight (kg) |
| `weight_buffer_g` | `REAL` | `real()` | NO | `150.0` | Handcrafted production margin buffer ($\pm 150$ g) |
| `packaging_preset_code` | `TEXT` | `text()` | NO | `'standard_cake_d24'` | Packaging preset code: `standard_cake_d24`, `bento_cake`, `cupcakes_6x` (VF-005) |
| `packaging_cost_rub` | `REAL` | `real()` | NO | `280.0` | Packaging bundle cost (280.0 ₽) |
| `custom_decor_cost_rub`| `REAL` | `real()` | NO | `0.0` | Direct decor expenses (berries, toppers, custom lettering) (₽) |
| `labor_hours` | `REAL` | `real()` | NO | `3.5` | Pastry chef labor hours invested (hours) |
| `labor_cost_rub` | `REAL` | `real()` | NO | `1400.0` | Total labor cost: $\text{hours} \times \text{rate}$ (₽) |
| `overhead_cost_rub` | `REAL` | `real()` | NO | `150.0` | Kitchen overheads and utility allocation: $\%$ of ingredients (₽) |
| `target_margin_percent` | `REAL` | `real()` | NO | `50.0` | Profit margin slider position (30%..70%) |
| `tax_rate_percent` | `REAL` | `real()` | NO | `4.0` | Self-employed NPD tax rate (4%) |
| `previous_cost_price_rub`| `REAL` | `real()` | YES | `NULL` | Historical prime cost prior to recalculation (₽) |
| `calculated_cost_price_rub` | `REAL` | `real()` | NO | - | Total current prime cost (₽, CHECK >= 0) |
| `recommended_selling_price_rub` | `REAL` | `real()` | NO | - | Recommended total retail price (rounded to 50 ₽ step, ₽) |
| `selling_price_per_kg_rub` | `REAL` | `real()` | NO | - | Retail price per 1 kg (2 decimals, ₽/kg) |
| `net_profit_rub` | `REAL` | `real()` | NO | - | Net entrepreneurial profit above labor compensation (₽) |
| `pocket_income_rub` | `REAL` | `real()` | NO | - | Take-home earnings («В карман») (revenue including labor minus ingredients, decor, overheads, and tax, ₽) |
| `photo_uri` | `TEXT` | `text()` | YES | `NULL` | Local file URI of the dessert photograph |
| `flavor_description` | `TEXT` | `text()` | YES | `NULL` | Flavor description for client quotes |
| `is_archived` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Soft archive flag |
| `last_repriced_at` | `TEXT` | `text()` | YES | `NULL` | Timestamp of latest cascading recalculation |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Record creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Record update timestamp |
| `deleted_at` | `TEXT` | `text()` | YES | `NULL` | Soft deletion timestamp |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const desserts = sqliteTable(
  'desserts',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().default('local_user'),
    name: text('name').notNull(),
    category: text('category', {
      enum: ['cake', 'bento', 'cupcakes', 'cheesecake', 'tart', 'other'],
    })
      .notNull()
      .default('cake'),
    shapeType: text('shape_type', { enum: ['round', 'square', 'rectangle'] })
      .notNull()
      .default('round'),
    baseDiameterCm: real('base_diameter_cm').default(18.0),
    baseWidthCm: real('base_width_cm'),
    baseLengthCm: real('base_length_cm'),
    baseWeightKg: real('base_weight_kg').notNull().default(2.0),
    weightBufferG: real('weight_buffer_g').notNull().default(150.0),
    packagingPresetCode: text('packaging_preset_code').notNull().default('standard_cake_d24'),
    packagingCostRub: real('packaging_cost_rub').notNull().default(280.0),
    customDecorCostRub: real('custom_decor_cost_rub').notNull().default(0.0),
    laborHours: real('labor_hours').notNull().default(3.5),
    laborCostRub: real('labor_cost_rub').notNull().default(1400.0),
    overheadCostRub: real('overhead_cost_rub').notNull().default(150.0),
    targetMarginPercent: real('target_margin_percent').notNull().default(50.0),
    taxRatePercent: real('tax_rate_percent').notNull().default(4.0),
    previousCostPriceRub: real('previous_cost_price_rub'),
    calculatedCostPriceRub: real('calculated_cost_price_rub').notNull(),
    recommendedSellingPriceRub: real('recommended_selling_price_rub').notNull(),
    sellingPricePerKgRub: real('selling_price_per_kg_rub').notNull(),
    netProfitRub: real('net_profit_rub').notNull(),
    pocketIncomeRub: real('pocket_income_rub').notNull(),
    photoUri: text('photo_uri'),
    flavorDescription: text('flavor_description'),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    lastRepricedAt: text('last_repriced_at'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    checkGeometry: check(
      'check_v1_dessert_geometry',
      sql`(${table.shapeType} = 'round' AND ${table.baseDiameterCm} > 0) OR
          (${table.shapeType} = 'square' AND ${table.baseWidthCm} > 0) OR
          (${table.shapeType} = 'rectangle' AND ${table.baseWidthCm} > 0 AND ${table.baseLengthCm} > 0)`
    ),
    checkWeight: check('check_v1_dessert_weight', sql`${table.baseWeightKg} > 0`),
    checkMarginTax: check(
      'check_v1_dessert_margin_tax',
      sql`${table.targetMarginPercent} >= 0 AND ${table.taxRatePercent} >= 0 AND (${table.targetMarginPercent} + ${table.taxRatePercent}) < 100`
    ),
    checkCostPrice: check('check_v1_dessert_cost_price', sql`${table.calculatedCostPriceRub} >= 0`),
    checkSellingPrice: check(
      'check_v1_dessert_selling_price',
      sql`${table.recommendedSellingPriceRub} >= 0`
    ),
    isArchivedIdx: index('idx_v1_desserts_is_archived').on(table.isArchived),
    userCatIdx: index('idx_v1_desserts_user_cat').on(table.userId, table.category, table.isArchived),
  })
);
```

---

## 4. Indexes
* `idx_v1_desserts_is_archived` — on `is_archived` to fetch active catalog items for the storefront.
* `idx_v1_desserts_user_cat` — composite on `(user_id, category, is_archived)` for immediate tab transitions.

---

## 5. Relationships (Foreign Keys)
* Incoming relationships:
  * `dessert_components.dessert_id` → `desserts.id` (`ON DELETE CASCADE`)
  * `orders.dessert_id` → `desserts.id` (`ON DELETE SET NULL`)

---

## 6. Engineering Decisions & Rationale
* **Economic Pricing & Take-Home Income Model (VF-006):**
  $$\text{Total Prime Cost} = \text{Ingredients} + \text{Packaging} + \text{Labor } (C_{\text{labor}}) + \text{Overhead} + \text{Decor}$$
  $$\text{Selling Price} = \frac{\text{Total Prime Cost}}{1 - \frac{\text{Margin}}{100} - \frac{\text{Tax}}{100}}$$
  $$\text{NPD Tax Amount} = \text{Selling Price} \times \frac{\text{Tax}}{100}$$
  $$\text{Net Profit } (\text{net\_profit\_rub}) = \text{Selling Price} - \text{Total Prime Cost} - \text{NPD Tax Amount}$$
  $$\text{Take-Home Income } (\text{pocket\_income\_rub}) = \text{labor\_cost\_rub} + \text{net\_profit\_rub} = \text{Selling Price} - \text{Ingredients} - \text{Packaging} - \text{Decor} - \text{Overhead} - \text{Tax}$$
  *Rationale:* Precise separation of concepts: `net_profit_rub` denotes pure margin profit beyond allocated hourly labor compensation, while `pocket_income_rub` captures the baker's total net take-home earnings («В карман»).
* **Division-by-Zero Protection in Pan Scaler & Geometry Validation:** The triple `CHECK` constraint strictly validates round (`base_diameter_cm > 0`), square (`base_width_cm > 0`), and rectangular dimensions (`base_width_cm > 0 AND base_length_cm > 0`), while `check_v1_dessert_weight` guarantees positive weight values.
* **Negative Denominator Protection in Pricing Formula:** The constraint `check_v1_dessert_margin_tax` enforces non-negative margins and taxes (`targetMarginPercent >= 0 AND taxRatePercent >= 0`) and guarantees that $\text{Margin} + \text{Tax} < 100\%$, shielding the formula from zero or negative denominators.
* **Automated Dessert Baseline Weight Calculation (`base_weight_kg`):**
  Finished dessert weight is computed automatically from active layers:
  $$\text{base\_weight\_kg} = \text{ROUND}\left(\frac{\sum M_{\text{component\_g}}}{1000}, 2\right)$$
  where layer mass $M_{\text{component\_g}}$ is retrieved from `dessert_components.quantity_g_or_units` (net output grams for sub-recipes; pieces multiplied by `piece_weight_g` for unit-based items).
* **Retail Price Rounding (50 ₽ Step, VF-006 AC-3) & Financial Precision:**
  - Client-facing retail price `recommended_selling_price_rub` is rounded up to the nearest 50 ₽ interval:
    $$\text{recommended\_selling\_price\_rub} = \text{Math.ceil}(P_{\text{retail\_raw}} / 50) \times 50$$
  - Internal financial metrics (prime cost `calculated_cost_price_rub`, NPD tax, net profit `net_profit_rub`, and price per kg `selling_price_per_kg_rub`) are calculated to 2 decimal places (`ROUND(..., 2)`).
* **Integration with Packaging Presets (VF-005):** The column `packaging_preset_code` stores the bundle identifier (`standard_cake_d24`, `bento_cake`, `cupcakes_6x`), enabling the UI to switch packaging kits in a single tap.
* **Referential Integrity:** Deleting a catalog dessert resets the reference in historical orders to `NULL` (`ON DELETE SET NULL`), leaving historical order snapshots completely untouched.
