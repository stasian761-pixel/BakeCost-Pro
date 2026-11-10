# Task 02: Complete Database Schema, Drizzle ORM & FTS5 Migrations

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Deploy the complete 18-table relational schema using Expo SQLite and Drizzle ORM, configure FTS5 virtual tables with reactive native triggers, and enforce strict topological migration sequencing.  
> **Related Documents:**  
> * 📄 [Database Architecture Overview: Develop/Data Base/README.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/README.md)  
> * 📄 [Table Spec 01 (Users): Develop/Data Base/01-users.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/01-users.md)  
> * 📄 [Table Spec 03 (Ingredients): Develop/Data Base/03-ingredients.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/03-ingredients.md)  
> * 📄 [Table Spec 07 (Sub-recipes): Develop/Data Base/07-sub-recipes.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/07-sub-recipes.md)  
> * 📄 [Table Spec 09 (Desserts): Develop/Data Base/09-desserts.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/09-desserts.md)  
> * 📄 [Table Spec 13 (Clients): Develop/Data Base/13-clients.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/13-clients.md)  
> * 📄 [Table Spec 15 (Orders): Develop/Data Base/15-orders.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/15-orders.md)  

---

## 1. Goal & Business Context

In BakeCost Pro, the pastry chef's smartphone is the sole authoritative primary source of truth. The application must guarantee complete data consistency, zero relational integrity drift, and ultra-fast retrieval across extensive order histories and complex multi-component recipe hierarchies.

The technical objectives of Task 02 are:
1. **Full Relational Schema Deployment (18 Tables):** Model and instantiate the complete domain model in TypeScript via Drizzle ORM without external runtime dependencies.
2. **Sub-15ms Full-Text Search (FTS5):** Deploy virtual tables `clients_fts` and `desserts_fts` coupled with native SQLite triggers for instant instant tokenized search over thousands of contacts, allergy profiles, and confectionery recipes.
3. **Strict Domain Invariants via SQLite DDL Constraints:** Prevent mathematical impossibilities directly at the database engine level (e.g. negative weights, tax+margin $\ge 100\%$, zero-dimension cake molds).
4. **Deterministic Migration Sequence:** Enforce an exact topological migration order across 5 phases, resolving all foreign key circular dependencies and supporting non-destructive data evolution.

---

## 2. Architectural Solution & Technical Specification

### 2.1. Complete 18-Table Schema Registry

The database consists of 18 normalized relational entities structured across functional domains:

| # | Table Name | TypeScript Export | Architectural Responsibility |
|:---:|:---|:---|:---|
| 01 | `users` | `usersTable` | Root tenant, auth provider credentials, subscription tier (`free` / `pro`) |
| 02 | `bakery_settings` | `bakerySettingsTable` | 1:1 business parameters: labor rate/hr, overhead, tax mode, GOST SBP details, daily limits |
| 03 | `ingredients` | `ingredientsTable` | Raw material pantry catalog, unit types (`g`, `ml`, `pcs`, `m`), `piece_weight_g`, stock counts |
| 04 | `ingredient_price_history` | `ingredientPriceHistoryTable` | Purchase audit log, supplier metadata, unit price tracking, receipt scan references |
| 05 | `receipt_scans` | `receiptScansTable` | OCR image processing queue, ML Kit status, recognized text payloads |
| 06 | `receipt_aliases` | `receiptAliasesTable` | Synonyms mapping POS grocery descriptions to pantry ingredient IDs |
| 07 | `sub_recipes` | `subRecipesTable` | Culinary semi-finished formulations (sponges, fillings, cremes) with shrinkage/trimming |
| 08 | `sub_recipe_items` | `subRecipeItemsTable` | Junction table for recipe items with `item_order` supporting multi-stage addition |
| 09 | `desserts` | `dessertsTable` | Commercial showcase desserts, mold geometry, food cost, `pocket_income_rub` |
| 10 | `dessert_components` | `dessertComponentsTable` | Layer assembly linking sub-recipes or raw materials with transactional reordering |
| 11 | `dessert_images` | `dessertImagesTable` | Multi-image gallery with display ordering and `is_cover` indicator |
| 12 | `packaging_presets` | `packagingPresetsTable` | Reusable packaging bundles (+ normalized `packaging_preset_items`) |
| 13 | `clients` | `clientsTable` | Customer CRM registry, medical allergy passports, LTV, and outstanding balances |
| 14 | `client_milestones` | `clientMilestonesTable` | Family calendar milestones (birthdays, anniversaries) for repeat re-order radar |
| 15 | `orders` | `ordersTable` | Production orders, canonical 8-stage lifecycle status, SBP deposits, frozen financial snapshots |
| 16 | `order_items` | `orderItemsTable` | Multi-item order specifications, additional desserts, candles, toppers |
| 17 | `usage_events` | `usageEventsTable` | Append-only ledger for Free vs PRO quota tracking (ingredients count, recipes count) |
| 18 | `ai_telemetry_logs` | `aiTelemetryLogsTable` | On-device OCR latency, STT metrics, and generative AI execution audit |

### 2.2. Drizzle ORM Schema Definitions (Production TypeScript)

```typescript
// src/database/schema.ts
import { sqliteTable, text, integer, real, check, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// ---------------------------------------------------------------------------
// 01. USERS & BAKERY SETTINGS
// ---------------------------------------------------------------------------
export const usersTable = sqliteTable('users', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text('email'),
  phone: text('phone'),
  authProvider: text('auth_provider', { enum: ['guest', 'vk', 'yandex', 'apple', 'google', 'phone_otp'] }).notNull().default('guest'),
  subscriptionTier: text('subscription_tier', { enum: ['free', 'pro'] }).notNull().default('free'),
  subscriptionExpiresAt: text('subscription_expires_at'),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

export const bakerySettingsTable = sqliteTable('bakery_settings', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().unique().references(() => usersTable.id, { onDelete: 'cascade' }),
  bakeryName: text('bakery_name').notNull().default('Моя Кондитерская'),
  currency: text('currency', { enum: ['RUB', 'KZT', 'USD', 'EUR'] }).notNull().default('RUB'),
  taxMode: text('tax_mode', { enum: ['none', 'npd_4', 'npd_6'] }).notNull().default('none'),
  hourlyLaborRateRub: real('hourly_labor_rate_rub').notNull().default(400.0),
  defaultPackagingPresetId: text('default_packaging_preset_id'),
  sbpPhone: text('sbp_phone'),
  sbpBankName: text('sbp_bank_name'),
  sbpRecipientName: text('sbp_recipient_name'),
  bankAccount: text('bank_account'),
  bankBic: text('bank_bic'),
  maxDailyOrders: integer('max_daily_orders').notNull().default(5),
  maxDailyWeightKg: real('max_daily_weight_kg').notNull().default(15.0),
  trackLaborHoursEnabled: integer('track_labor_hours_enabled', { mode: 'boolean' }).notNull().default(true),
  maxDailyLaborHours: real('max_daily_labor_hours').notNull().default(8.0),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

// ---------------------------------------------------------------------------
// 02. PANTRY & RAW MATERIALS
// ---------------------------------------------------------------------------
export const ingredientsTable = sqliteTable('ingredients', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  category: text('category', { enum: ['dairy', 'chocolate', 'flour_sugar', 'fruit_puree', 'decor', 'packaging', 'other'] }).notNull().default('other'),
  unitType: text('unit_type', { enum: ['g', 'ml', 'pcs', 'm'] }).notNull().default('g'),
  packageCostRub: real('package_cost_rub').notNull(),
  packageQuantity: real('package_quantity').notNull(),
  costPerUnit: real('cost_per_unit').notNull(), // 4 decimals precision (e.g. 0.1850 ₽/g)
  pieceWeightG: real('piece_weight_g'), // Essential for scaling egg / item weights into raw batter grams
  currentStock: real('current_stock').notNull().default(0),
  safetyStock: real('safety_stock').notNull().default(0),
  isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
  deletedAt: text('deleted_at'),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
}, (table) => ({
  userCategoryIdx: index('idx_ingredients_user_category').on(table.userId, table.category),
  costPositiveCheck: check('check_ingredient_cost_positive', sql`${table.packageCostRub} >= 0 AND ${table.packageQuantity} > 0 AND ${table.costPerUnit} >= 0`),
}));

export const ingredientPriceHistoryTable = sqliteTable('ingredient_price_history', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  ingredientId: text('ingredient_id').notNull().references(() => ingredientsTable.id, { onDelete: 'cascade' }),
  receiptScanId: text('receipt_scan_id'),
  purchaseDate: text('purchase_date').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  packageCostRub: real('package_cost_rub').notNull(),
  packageQuantity: real('package_quantity').notNull(),
  costPerUnit: real('cost_per_unit').notNull(),
  supplierName: text('supplier_name'),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

export const receiptScansTable = sqliteTable('receipt_scans', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  imageUri: text('image_uri').notNull(),
  rawOcrText: text('raw_ocr_text'),
  status: text('status', { enum: ['pending', 'processing', 'completed', 'failed'] }).notNull().default('pending'),
  scannedAt: text('scanned_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

export const receiptAliasesTable = sqliteTable('receipt_aliases', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  ingredientId: text('ingredient_id').notNull().references(() => ingredientsTable.id, { onDelete: 'cascade' }),
  posRawString: text('pos_raw_string').notNull().unique(),
  matchConfidence: real('match_confidence').notNull().default(1.0),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

// ---------------------------------------------------------------------------
// 03. CULINARY SUB-RECIPES & LOSS ACCOUNTING
// ---------------------------------------------------------------------------
export const subRecipesTable = sqliteTable('sub_recipes', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  category: text('category', { enum: ['sponge', 'cream', 'confit', 'mousse', 'syrup', 'other'] }).notNull().default('sponge'),
  bakeLossPct: real('bake_loss_pct').notNull().default(0.0), // Oven moisture evaporation (e.g. 10.0%)
  trimLossPct: real('trim_loss_pct').notNull().default(0.0), // Crust & dome leveling loss (e.g. 12.0%)
  outputNetWeightG: real('output_net_weight_g').notNull(), // Usable net weight
  costPer100gRub: real('cost_per_100g_rub').notNull(), // True net unit cost
  totalBatchCostRub: real('total_batch_cost_rub').notNull(),
  isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
  deletedAt: text('deleted_at'),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
}, (table) => ({
  lossesCheck: check('check_sub_recipe_losses', sql`${table.bakeLossPct} >= 0 AND ${table.bakeLossPct} < 100 AND ${table.trimLossPct} >= 0 AND ${table.trimLossPct} < 100`),
}));

export const subRecipeItemsTable = sqliteTable('sub_recipe_items', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  subRecipeId: text('sub_recipe_id').notNull().references(() => subRecipesTable.id, { onDelete: 'cascade' }),
  ingredientId: text('ingredient_id').notNull().references(() => ingredientsTable.id, { onDelete: 'restrict' }),
  grossWeightG: real('gross_weight_g').notNull(),
  itemOrder: integer('item_order').notNull(), // Multi-stage addition support
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
}, (table) => ({
  subRecipeItemOrderIdx: uniqueIndex('idx_sub_recipe_items_order').on(table.subRecipeId, table.itemOrder),
  grossWeightCheck: check('check_gross_weight_positive', sql`${table.grossWeightG} > 0`),
}));

// ---------------------------------------------------------------------------
// 04. FINISHED DESSERTS & PACKAGING PRESETS
// ---------------------------------------------------------------------------
export const packagingPresetsTable = sqliteTable('packaging_presets', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  totalPresetCostRub: real('total_preset_cost_rub').notNull(),
  itemsBreakdownJson: text('items_breakdown_json').notNull(), // Fast denormalized cache
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

export const packagingPresetItemsTable = sqliteTable('packaging_preset_items', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  packagingPresetId: text('packaging_preset_id').notNull().references(() => packagingPresetsTable.id, { onDelete: 'cascade' }),
  ingredientId: text('ingredient_id').notNull().references(() => ingredientsTable.id, { onDelete: 'restrict' }),
  quantity: real('quantity').notNull().default(1.0),
});

export const dessertsTable = sqliteTable('desserts', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  packagingPresetId: text('packaging_preset_id').references(() => packagingPresetsTable.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  shapeType: text('shape_type', { enum: ['round', 'square', 'rectangle'] }).notNull().default('round'),
  baseDiameterCm: real('base_diameter_cm'),
  baseWidthCm: real('base_width_cm'),
  baseLengthCm: real('base_length_cm'),
  totalNetWeightG: real('total_net_weight_g').notNull(),
  foodCostRub: real('food_cost_rub').notNull(), // Total raw ingredients + sub-recipes + packaging
  laborHours: real('labor_hours').notNull().default(0.0),
  laborCostRub: real('labor_cost_rub').notNull().default(0.0),
  targetMarginPercent: real('target_margin_percent').notNull().default(40.0),
  taxRatePercent: real('tax_rate_percent').notNull().default(0.0),
  recommendedSellingPriceRub: real('recommended_selling_price_rub').notNull(), // Rounded up to 50 ₽ step
  pocketIncomeRub: real('pocket_income_rub').notNull(), // Labor + Net Profit
  photoUri: text('photo_uri'), // V1 backward compatibility
  isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
  deletedAt: text('deleted_at'),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
}, (table) => ({
  marginTaxCheck: check('check_dessert_margin_tax', sql`${table.targetMarginPercent} >= 0 AND ${table.taxRatePercent} >= 0 AND (${table.targetMarginPercent} + ${table.taxRatePercent}) < 100`),
  geometryCheck: check('check_dessert_geometry', sql`
    (${table.shapeType} = 'round' AND ${table.baseDiameterCm} > 0) OR
    (${table.shapeType} = 'square' AND ${table.baseWidthCm} > 0) OR
    (${table.shapeType} = 'rectangle' AND ${table.baseWidthCm} > 0 AND ${table.baseLengthCm} > 0)
  `),
}));

export const dessertComponentsTable = sqliteTable('dessert_components', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  dessertId: text('dessert_id').notNull().references(() => dessertsTable.id, { onDelete: 'cascade' }),
  subRecipeId: text('sub_recipe_id').references(() => subRecipesTable.id, { onDelete: 'restrict' }),
  ingredientId: text('ingredient_id').references(() => ingredientsTable.id, { onDelete: 'restrict' }),
  componentWeightG: real('component_weight_g').notNull(),
  layerOrder: integer('layer_order').notNull(),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
}, (table) => ({
  dessertLayerIdx: uniqueIndex('idx_dessert_layer_order').on(table.dessertId, table.layerOrder),
  xorComponentCheck: check('check_dessert_component_source', sql`
    (${table.subRecipeId} IS NOT NULL AND ${table.ingredientId} IS NULL) OR
    (${table.subRecipeId} IS NULL AND ${table.ingredientId} IS NOT NULL)
  `),
}));

export const dessertImagesTable = sqliteTable('dessert_images', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  dessertId: text('dessert_id').notNull().references(() => dessertsTable.id, { onDelete: 'cascade' }),
  imageUri: text('image_uri').notNull(),
  displayOrder: integer('display_order').notNull().default(0),
  isCover: integer('is_cover', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

// ---------------------------------------------------------------------------
// 05. CLIENT CRM & RE-ORDER RADAR
// ---------------------------------------------------------------------------
export const clientsTable = sqliteTable('clients', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  phone: text('phone'),
  email: text('email'),
  allergiesJson: text('allergies_json').notNull().default('[]'),
  tastePreferencesNotes: text('taste_preferences_notes'),
  defaultDeliveryAddress: text('default_delivery_address'),
  totalLifetimeValueRub: real('total_lifetime_value_rub').notNull().default(0.0),
  outstandingDebtRub: real('outstanding_debt_rub').notNull().default(0.0),
  isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
  deletedAt: text('deleted_at'),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
}, (table) => ({
  userPhoneIdx: uniqueIndex('idx_clients_user_phone').on(table.userId, table.phone).where(sql`deleted_at IS NULL AND phone IS NOT NULL`),
}));

export const clientMilestonesTable = sqliteTable('client_milestones', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  clientId: text('client_id').notNull().references(() => clientsTable.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  eventDate: text('event_date').notNull(), // MM-DD format for annual recurrence
  milestoneType: text('milestone_type', { enum: ['birthday', 'wedding_anniversary', 'child_birthday', 'other'] }).notNull().default('other'),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

// ---------------------------------------------------------------------------
// 06. ORDERS & COMMERCIAL SETTLEMENT
// ---------------------------------------------------------------------------
export const ordersTable = sqliteTable('orders', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  orderNumber: text('order_number').notNull(),
  clientId: text('client_id').notNull().references(() => clientsTable.id, { onDelete: 'restrict' }),
  dessertId: text('dessert_id').references(() => dessertsTable.id, { onDelete: 'set null' }),
  dessertTitleSnapshot: text('dessert_title_snapshot').notNull(),
  status: text('status', { enum: ['inquiry', 'confirmed', 'baking', 'stabilization', 'decorating', 'ready', 'delivered', 'cancelled'] }).notNull().default('inquiry'),
  deliveryMode: text('delivery_mode', { enum: ['self_pickup', 'courier_aggregator', 'personal_delivery'] }).notNull().default('self_pickup'),
  deliveryAddress: text('delivery_address'),
  deliveryFeeRub: real('delivery_fee_rub').notNull().default(0.0),
  targetWeightG: real('target_weight_g').notNull(),
  actualWeightG: real('actual_weight_g'),
  costPriceSnapshotRub: real('cost_price_snapshot_rub').notNull(), // Frozen at order booking
  agreedPriceRub: real('agreed_price_rub').notNull(),
  depositAmountRub: real('deposit_amount_rub').notNull().default(0.0),
  isDepositPaid: integer('is_deposit_paid', { mode: 'boolean' }).notNull().default(false),
  isFullyPaid: integer('is_fully_paid', { mode: 'boolean' }).notNull().default(false),
  dueDateTime: text('due_date_time').notNull(),
  decorNotes: text('decor_notes'),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
}, (table) => ({
  userOrderNumIdx: uniqueIndex('idx_orders_user_order_number').on(table.userId, table.orderNumber).where(sql`deleted_at IS NULL`),
  dueDateTimeIdx: index('idx_orders_due_date_time').on(table.userId, table.dueDateTime),
}));

export const orderItemsTable = sqliteTable('order_items', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  orderId: text('order_id').notNull().references(() => ordersTable.id, { onDelete: 'cascade' }),
  dessertId: text('dessert_id').references(() => dessertsTable.id, { onDelete: 'set null' }),
  itemTitle: text('item_title').notNull(),
  quantity: integer('quantity').notNull().default(1),
  unitPriceRub: real('unit_price_rub').notNull(),
  totalPriceRub: real('total_price_rub').notNull(),
});

// ---------------------------------------------------------------------------
// 07. AUDIT LOGS, TELEMETRY & QUOTAS
// ---------------------------------------------------------------------------
export const usageEventsTable = sqliteTable('usage_events', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  eventType: text('event_type').notNull(), // 'create_ingredient', 'ocr_scan', 'cloud_backup'
  eventPayloadJson: text('event_payload_json'),
  recordedAt: text('recorded_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

export const aiTelemetryLogsTable = sqliteTable('ai_telemetry_logs', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => usersTable.id, { onDelete: 'cascade' }),
  featureCode: text('feature_code').notNull(), // 'OCR_RECEIPT', 'STT_VOICE', 'COPYWRITING'
  durationMs: integer('duration_ms').notNull(),
  success: integer('success', { mode: 'boolean' }).notNull(),
  errorMessage: text('error_message'),
  recordedAt: text('recorded_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});
```

---

### 2.3. FTS5 Virtual Tables and Triggers Specification

To deliver $<15$ ms search across thousands of CRM clients and recipes without consuming remote network bandwidth, SQLite's embedded **FTS5** engine is provisioned with Russian Unicode tokenizer support (`tokenize = 'unicode61'`).

```sql
-- Migration Step: FTS5 Virtual Table for Clients
CREATE VIRTUAL TABLE IF NOT EXISTS clients_fts USING fts5(
  client_id UNINDEXED,
  user_id UNINDEXED,
  name,
  phone,
  allergies,
  taste_notes,
  tokenize = 'unicode61 remove_diacritics 2'
);

-- Trigger: Synchronize on Client Insert
CREATE TRIGGER IF NOT EXISTS trg_clients_fts_insert AFTER INSERT ON clients
WHEN NEW.deleted_at IS NULL
BEGIN
  INSERT INTO clients_fts (client_id, user_id, name, phone, allergies, taste_notes)
  VALUES (NEW.id, NEW.user_id, NEW.name, coalesce(NEW.phone, ''), NEW.allergies_json, coalesce(NEW.taste_preferences_notes, ''));
END;

-- Trigger: Synchronize on Client Update
CREATE TRIGGER IF NOT EXISTS trg_clients_fts_update AFTER UPDATE ON clients
BEGIN
  DELETE FROM clients_fts WHERE client_id = OLD.id;
  INSERT INTO clients_fts (client_id, user_id, name, phone, allergies, taste_notes)
  SELECT NEW.id, NEW.user_id, NEW.name, coalesce(NEW.phone, ''), NEW.allergies_json, coalesce(NEW.taste_preferences_notes, '')
  WHERE NEW.deleted_at IS NULL;
END;

-- Trigger: Synchronize on Client Delete
CREATE TRIGGER IF NOT EXISTS trg_clients_fts_delete AFTER DELETE ON clients
BEGIN
  DELETE FROM clients_fts WHERE client_id = OLD.id;
END;
```

---

## 3. Step-by-Step Implementation Plan

### Step 1: Drizzle Configuration & Migration Script Generation
- Configure `drizzle.config.ts` targeting dialect `'sqlite'` with driver `'expo'`.
- Run `npx drizzle-kit generate` to compile schema definitions into numbered SQL migration artifacts under `drizzle/migrations/`.

### Step 2: Database Bootstrap & Connection Wrapper
- Implement `DatabaseBootstrapService` in `src/database/bootstrap.ts`.
- Wrap Expo SQLite initialization to execute `PRAGMA journal_mode = WAL;` and `PRAGMA foreign_keys = ON;` unconditionally on database open.
- Execute SQL migrations sequentially inside a protected transaction.

```typescript
// src/database/bootstrap.ts
import * as SQLite from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

export class DatabaseBootstrapService {
  private static dbInstance: ReturnType<typeof drizzle> | null = null;

  static async initialize() {
    if (this.dbInstance) return this.dbInstance;

    const sqlite = await SQLite.openDatabaseAsync('bakecost.db');
    
    // Critical Pragmas
    await sqlite.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      PRAGMA synchronous = NORMAL;
      PRAGMA cache_size = -8000; -- 8MB cache
    `);

    this.dbInstance = drizzle(sqlite, { schema });
    await this.runRawSqlMigrations(sqlite);
    return this.dbInstance;
  }

  private static async runRawSqlMigrations(sqlite: SQLite.SQLiteDatabase) {
    // Deploy FTS5 Virtual Tables and Synchronization Triggers
    await sqlite.execAsync(`
      CREATE VIRTUAL TABLE IF NOT EXISTS clients_fts USING fts5(
        client_id UNINDEXED,
        user_id UNINDEXED,
        name,
        phone,
        allergies,
        taste_notes,
        tokenize = 'unicode61 remove_diacritics 2'
      );
    `);
  }
}
```

### Step 3: FTS5 Sanitized Search Helper
- Implement `src/database/ftsSearch.ts` with sanitizer regex escaping reserved FTS5 syntax characters (`*`, `"`, `(`, `)`, `+`, `-`, `^`) to prevent runtime query crashes.

### Step 4: Unit & Migration Verification Suite
- Write automated test verifying foreign key cascading deletes (`ON DELETE CASCADE` on `users` cleans child records; `ON DELETE RESTRICT` protects ingredients referenced in recipes).
- Verify FTS5 query latency against 2,000 synthetic client records.

---

## 4. Edge Cases & Resilience Engineering

| Edge Case Scenario | Risk / Failure Mode | Engineering Mitigation |
| :--- | :--- | :--- |
| **Foreign Keys disabled by default in SQLite** | Orphaned records, silent relational corruption during deletions. | `PRAGMA foreign_keys = ON;` is executed on every cold start right after `openDatabaseAsync`. Verified by test asserting delete restriction failure. |
| **FTS5 special characters in user search query (`+`, `*`, `"` )** | SQLite syntax error: `fts5: syntax error near "+"` crashes client. | Implement strict TypeScript sanitizer `query.replace(/[^\p{L}\p{N}\s]/gu, '').trim() + '*'` before dispatching query. |
| **Float rounding errors in currency (IEEE 754)** | Inaccurate order sums like `1499.9999999999998 ₽`. | Unit prices stored to 4 decimals; all order totals and selling prices formatted with `Math.round(val * 100) / 100`. Retail prices rounded up to 50 ₽ via `Math.ceil(p / 50) * 50`. |
| **Circular dependency in sub-recipe nesting ($A \to B \to A$)** | Stack overflow / infinite loop during recursive cost calculations. | The service layer runs a Directed Acyclic Graph (DAG) cycle check using Depth-First Search (DFS) prior to committing any sub-recipe item insertion. |
| **Intermittent collision during layer drag-and-drop** | Error: `UNIQUE constraint failed: idx_dessert_layer_order`. | Layer reordering executes in a single SQLite transaction with temporary negative indices (`UPDATE dessert_components SET layer_order = -layer_order WHERE ...`). |

---

## 5. Acceptance Criteria & Definition of Done

### Acceptance Criteria
- [ ] **AC-1 (Schema Integrity):** All 18 relational tables and junction tables instantiate successfully without SQL syntax errors.
- [ ] **AC-2 (Foreign Key Enforcement):** Attempting to delete an ingredient referenced in `sub_recipe_items` throws a SQLite foreign key constraint violation (`RESTRICT`).
- [ ] **AC-3 (FTS5 Search Performance):** Querying `clients_fts` with 1,000 preloaded clients returns matching results in $<15$ ms.
- [ ] **AC-4 (FTS5 Triggers):** Inserting, updating, or soft-deleting a client record automatically reflects in `clients_fts` without requiring manual index rebuilds.
- [ ] **AC-5 (CHECK Constraints):** Inserting a dessert with `targetMarginPercent + taxRatePercent >= 100` is rejected by SQLite check constraint `check_dessert_margin_tax`.
- [ ] **AC-6 (Topological Migration):** Drizzle migration runner executes cleanly from clean state to v1.0 without circular foreign key errors.

### Definition of Done (DoD)
1. Complete schema is exported and typed with Drizzle ORM in `src/database/schema.ts`.
2. Automated test suite validates DDL constraints, foreign key restrictions, and FTS5 search synchronization.
3. Database open hook configures WAL mode and Foreign Keys unconditionally.
