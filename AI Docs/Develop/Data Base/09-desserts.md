# Table `desserts` (Dessert Catalog Showcase and Costing Engine)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-003: Dessert Catalog Showcase and Margin Monitor](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor.md)  
> * [F-005: Multi-Component Costing Engine](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine.md)  
> * [F-006: Interactive Margin and Net Profit Simulator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-006-margin-tax-profit-simulator.md)  
> * [F-007: Dual Pricing Breakdown and Weight Buffer](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md)  
> * [F-015: Hybrid Flavor Description Copy Generator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-015-hybrid-flavor-copy-generator.md)  
> * [F-016: Pan Geometry Sizer, Portion Calculator, and Minimum Order](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-016-pan-geometry-portion-sizer.md)  
> * [F-017: Allergen Safety and Shelf-Life Labeling](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-017-allergen-safety-shelflife-manager.md)  

---

## 1. Table Purpose
The `desserts` table is the commercial core of the application. It represents a sellable product in the dessert catalog showcase (cake, bento, cupcakes, cheesecake). It encapsulates full production economics: raw material cost, pastry chef manual labor, kitchen equipment depreciation/overhead, packaging kit, self-employment tax (НПД), target margin, geometric dimensions (diameter, height, portion count), and allergen passport.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Dessert owner (FK `users.id`) |
| `name` | `TEXT` | `text()` | NO | - | Dessert name («Торт Сникерс с арахисовой нугой») |
| `category` | `TEXT` | `text()` | NO | `'cake'` | Category: `cake`, `bento`, `cupcakes`, `cheesecake`, `tart`, `other` |
| `shape_type` | `TEXT` | `text()` | NO | `'round'` | Mold geometry: `round`, `square`, `rectangle` |
| `base_diameter_cm` | `REAL` | `real()` | YES | `18.0` | Base mold diameter (cm, for `round`) |
| `base_width_cm` | `REAL` | `real()` | YES | `NULL` | Mold width (cm, for `square`/`rectangle`) |
| `base_length_cm` | `REAL` | `real()` | YES | `NULL` | Mold length (cm, for `rectangle`) |
| `base_weight_kg` | `REAL` | `real()` | NO | `2.0` | Base calculated product weight (kg) |
| `weight_buffer_g` | `REAL` | `real()` | NO | `150.0` | Technological weight tolerance buffer ($\pm$ g) |
| `portions_count` | `INTEGER` | `integer()` | YES | `10` | Estimated guest portion count (180–220 g/person) |
| `min_order_weight_kg` | `REAL` | `real()` | YES | `1.5` | Minimum customer order weight (kg) |
| `labor_hours` | `REAL` | `real()` | NO | `3.0` | Chef labor time for baking and decorating (hours) |
| `labor_cost_rub` | `REAL` | `real()` | NO | `1200.0` | Labor cost: $\text{hours} \times \text{rate}$ (₽) |
| `overhead_cost_rub` | `REAL` | `real()` | NO | `150.0` | Kitchen overhead & utilities: $\%$ of raw materials (₽) |
| `packaging_preset_id` | `TEXT` | `text().references(() => packaging_presets.id)` | YES | `NULL` | Packaging kit preset (FK `packaging_presets.id`) |
| `packaging_preset_code` | `TEXT` | `text()` | YES | `'standard_cake_d24'` | Packaging preset code (V1 MVP compatibility) |
| `packaging_cost_rub` | `REAL` | `real()` | NO | `280.0` | Packaging cost (box, base board, ribbon, bag) (₽) |
| `custom_decor_cost_rub` | `REAL` | `real()` | NO | `0.0` | Additional custom decor (fresh berries, flowers, topper) (₽) |
| `target_margin_percent` | `REAL` | `real()` | NO | `50.0` | Confectioner target margin slider (20%..70%) |
| `tax_rate_percent` | `REAL` | `real()` | NO | `4.0` | Self-employment tax rate НПД (4% B2C, 6% B2B) |
| `calculated_cost_price_rub`| `REAL` | `real()` | NO | - | Total unit production cost (₽) |
| `previous_cost_price_rub` | `REAL` | `real()` | YES | `NULL` | Cost before latest cascading recalculation (₽) |
| `recommended_selling_price_rub` | `REAL` | `real()` | NO | - | Recommended whole dessert retail price (₽) |
| `selling_price_per_kg_rub` | `REAL` | `real()` | NO | - | Price per 1 kg of dessert (₽/kg) |
| `net_profit_rub` | `REAL` | `real()` | NO | - | Confectioner net profit «В карман» after tax (₽) |
| `photo_uri` | `TEXT` | `text()` | YES | `NULL` | Main cover photo URI (V1 MVP compatibility) |
| `flavor_description` | `TEXT` | `text()` | YES | `NULL` | Flavor and filling description for customer quote |
| `storage_conditions` | `TEXT` | `text()` | YES | `'+2...+6°C в коробке'` | Sanitary storage conditions |
| `shelf_life_hours` | `INTEGER` | `integer()` | YES | `72` | Product shelf life (hours, default: 72 h) |
| `allergens_list_json` | `TEXT` | `text()` | YES | `'[]'` | JSON array of allergens: `["глютен", "лактоза", "орехи"]` |
| `pocket_income_rub` | `REAL` | `real()` | NO | - | Total confectioner take-home revenue: `labor_cost_rub + net_profit_rub` (₽) |
| `has_price_warning` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Warning flag indicating margin drop due to ingredient inflation |
| `is_archived` | `INTEGER` | `integer({ mode: 'boolean' })` | NO | `0` | Soft archive status (Soft Delete) |
| `last_repriced_at` | `TEXT` | `text()` | YES | `NULL` | Last cascading repricing timestamp |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Card creation timestamp (ISO-8601 UTC) |
| `updated_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Last parameter update timestamp (ISO-8601 UTC) |
| `deleted_at` | `TEXT` | `text()` | YES | `NULL` | Deletion timestamp |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';
import { packagingPresets } from './12-packaging-presets';

export const desserts = sqliteTable(
  'desserts',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    category: text('category', {
      enum: ['cake', 'bento', 'cupcakes', 'cheesecake', 'tart', 'other'],
    })
      .notNull()
      .default('cake'),
    shapeType: text('shape_type', {
      enum: ['round', 'square', 'rectangle'],
    })
      .notNull()
      .default('round'),
    baseDiameterCm: real('base_diameter_cm').default(18.0),
    baseWidthCm: real('base_width_cm'),
    baseLengthCm: real('base_length_cm'),
    baseWeightKg: real('base_weight_kg').notNull().default(2.0),
    weightBufferG: real('weight_buffer_g').notNull().default(150.0),
    portionsCount: integer('portions_count').default(10),
    minOrderWeightKg: real('min_order_weight_kg').default(1.5),
    laborHours: real('labor_hours').notNull().default(3.0),
    laborCostRub: real('labor_cost_rub').notNull().default(1200.0),
    overheadCostRub: real('overhead_cost_rub').notNull().default(150.0),
    packagingPresetId: text('packaging_preset_id').references(() => packagingPresets.id, {
      onDelete: 'set null',
    }),
    packagingPresetCode: text('packaging_preset_code').default('standard_cake_d24'),
    packagingCostRub: real('packaging_cost_rub').notNull().default(280.0),
    customDecorCostRub: real('custom_decor_cost_rub').notNull().default(0.0),
    targetMarginPercent: real('target_margin_percent').notNull().default(50.0),
    taxRatePercent: real('tax_rate_percent').notNull().default(4.0),
    calculatedCostPriceRub: real('calculated_cost_price_rub').notNull(),
    previousCostPriceRub: real('previous_cost_price_rub'),
    recommendedSellingPriceRub: real('recommended_selling_price_rub').notNull(),
    sellingPricePerKgRub: real('selling_price_per_kg_rub').notNull(),
    netProfitRub: real('net_profit_rub').notNull(),
    photoUri: text('photo_uri'),
    flavorDescription: text('flavor_description'),
    storageConditions: text('storage_conditions').default('+2...+6°C в коробке'),
    shelfLifeHours: integer('shelf_life_hours').default(72),
    allergensListJson: text('allergens_list_json').default('[]'),
    pocketIncomeRub: real('pocket_income_rub').notNull(),
    hasPriceWarning: integer('has_price_warning', { mode: 'boolean' }).notNull().default(false),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    lastRepricedAt: text('last_repriced_at'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    checkGeometry: check(
      'check_dessert_geometry',
      sql`(${table.shapeType} = 'round' AND ${table.baseDiameterCm} > 0) OR
          (${table.shapeType} = 'square' AND ${table.baseWidthCm} > 0) OR
          (${table.shapeType} = 'rectangle' AND ${table.baseWidthCm} > 0 AND ${table.baseLengthCm} > 0)`
    ),
    checkWeight: check('check_dessert_weight', sql`${table.baseWeightKg} > 0`),
    checkMarginTax: check(
      'check_dessert_margin_tax',
      sql`${table.targetMarginPercent} >= 0 AND ${table.taxRatePercent} >= 0 AND (${table.targetMarginPercent} + ${table.taxRatePercent}) < 100`
    ),
    checkCostPrice: check('check_dessert_cost_price', sql`${table.calculatedCostPriceRub} >= 0`),
    checkSellingPrice: check(
      'check_dessert_selling_price',
      sql`${table.recommendedSellingPriceRub} >= 0`
    ),
    userCategoryIdx: index('idx_desserts_user_category').on(table.userId, table.category, table.isArchived),
    userArchivedIdx: index('idx_desserts_is_archived').on(table.userId, table.isArchived),
    userWarningIdx: index('idx_desserts_warning').on(table.userId, table.hasPriceWarning),
    packagingPresetIdx: index('idx_desserts_packaging_preset_id').on(table.packagingPresetId),
  })
);
```

---

## 4. Indexes
* `idx_desserts_user_category` — composite index on `(user_id, category, is_archived)` for high-speed catalog filtering.
* `idx_desserts_is_archived` — index on `(user_id, is_archived)` for isolating active showcase items.
* `idx_desserts_packaging_preset_id` — index on `packaging_preset_id` to prevent Full Table Scans when removing packaging presets (`ON DELETE SET NULL`).
* `idx_desserts_warning` — index on `(user_id, has_price_warning)` for instant UI indication of margin erosion.

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)
* `packaging_preset_id` → `packaging_presets.id` (`ON DELETE SET NULL`)

**Incoming references:**
* `dessert_components.dessert_id` → `desserts.id` (`ON DELETE CASCADE`)
* `dessert_images.dessert_id` → `desserts.id` (`ON DELETE CASCADE`)
* `orders.dessert_id` → `desserts.id` (`ON DELETE SET NULL`)
* `order_items.dessert_id` → `desserts.id` (`ON DELETE SET NULL`)

---

## 6. Notes and Architectural Decisions
* **Mathematical Pricing Engine (in compliance with VF-006):**
  $$\text{Cost Price} = \text{Ingredients} + \text{Packaging} + \text{Labor} + \text{Overhead} + \text{Decor}$$
  $$\text{Selling Price} = \frac{\text{Cost Price}}{1 - \frac{\text{Margin}}{100} - \frac{\text{Tax}}{100}}$$
  $$\text{Tax Amount (НПД)} = \text{Selling Price} \times \frac{\text{Tax}}{100}$$
  $$\text{Net Profit «В карман»} = \text{Selling Price} - \text{Cost Price} - \text{Tax Amount}$$
  *Rationale:* Self-employment tax (НПД) is levied on total gross turnover. Dividing by $(1 - \text{Margin} - \text{Tax})$ guarantees preservation of the exact target margin without tax dilution.
* **Take-Home Income Accounting for Labor (`pocket_income_rub`):**
  $$\text{pocket\_income\_rub} = \text{labor\_cost\_rub} + \text{net\_profit\_rub}$$
  *Rationale:* A solo pastry chef earns both accounting net profit and direct compensation for their baking hours. This metric reflects total real cash earnings from a sold dessert.
* **Automated Calculation of Base Weight (`base_weight_kg`):**
  The base finished weight is computed as the sum of component weights adjusted for culinary processing:
  $$\text{base\_weight\_kg} = \text{ROUND}\left(\frac{\sum M_{\text{component\_g}}}{1000}, 2\right)$$
  where for preparations (`sub_recipe`) net yield mass is used, and for piece items (`ingredient` with `unit_type = 'pcs'`), count is multiplied by unit weight `piece_weight_g`.
* **Retail Price Rounding (50 ₽ Step, F-007 / VF-006 AC-3) and Financial Precision:**
  - Customer retail price `recommended_selling_price_rub` is rounded up to a 50 ₽ step:
    $$\text{recommended\_selling\_price\_rub} = \text{Math.ceil}(P_{\text{retail\_raw}} / 50) \times 50$$
  - Internal financial fields (cost price `calculated_cost_price_rub`, tax amount, net profit `net_profit_rub`, and price per kg `selling_price_per_kg_rub`) maintain strict 2-decimal precision (kopecks, `ROUND(..., 2)`).
* **Backward Compatibility of Photos (`photo_uri`):**
  The `photo_uri` field is retained in `desserts` for 100% backward compatibility with V1 MVP as the reference to the primary cover photo. Additional gallery angles (1..5 photos) are maintained in the normalized `dessert_images` table.
* **Zero Division Protection in Pan Scaler and Strict Geometry:** The constraint `check_dessert_geometry` strictly validates round forms (`base_diameter_cm > 0`), square forms (`base_width_cm > 0`), and rectangular forms (`base_width_cm > 0 AND base_length_cm > 0`), while `check_dessert_weight` guarantees positive weight, preventing `NaN` and zero-division during scaling.
* **Zero/Negative Denominator Guard:** The constraint `check_dessert_margin_tax` ensures that `targetMarginPercent >= 0`, `taxRatePercent >= 0`, and $\text{Margin} + \text{Tax} < 100\%$, protecting the retail pricing formula from negative tax rates and zero denominators.
* **Order History Integrity (`ON DELETE SET NULL`):** If a dessert is deleted from the catalog showcase, historical transaction records (`orders.dessert_id` and `order_items.dessert_id`) have their foreign key set to `NULL`, leaving the historical financial snapshot and custom quote intact. For hiding outdated items in the showcase, Soft Delete (`is_archived = true`) is recommended.
