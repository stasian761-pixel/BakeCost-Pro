import { generateUUID } from '@/utils/uuid';
import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

// --------------------------------------------------------------------------
// 1. Таблица настроек кондитерской (Singleton)
// --------------------------------------------------------------------------
export const bakerySettings = sqliteTable('bakery_settings', {
  id: text('id').primaryKey().default('default'),
  userId: text('user_id').notNull().default('local_user'),
  chefName: text('chef_name').notNull().default('Анна Воронцова'),
  bakeryName: text('bakery_name').notNull().default('Моя Кондитерская'),
  laborHourlyRateRub: real('labor_hourly_rate_rub').notNull().default(400.0),
  kitchenOverheadPercent: real('kitchen_overhead_percent').notNull().default(5.0),
  defaultTaxRatePercent: real('default_tax_rate_percent').notNull().default(4.0),
  defaultMarginPercent: real('default_margin_percent').notNull().default(50.0),
  defaultPackagingCostRub: real('default_packaging_cost_rub').notNull().default(280.0),
  sbpPhone: text('sbp_phone'),
  sbpBankName: text('sbp_bank_name'),
  sbpRecipientName: text('sbp_recipient_name'),
  sbpPaymentUrl: text('sbp_payment_url'),
  bankAccount: text('bank_account'),
  bankBic: text('bank_bic'),
  currency: text('currency').notNull().default('RUB'),
  enableKeepAwake: integer('enable_keep_awake', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});

// --------------------------------------------------------------------------
// 2. Таблица сырья и упаковки (Кладовая)
// --------------------------------------------------------------------------
export const ingredients = sqliteTable(
  'ingredients',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => generateUUID()),
    userId: text('user_id').notNull().default('local_user'),
    name: text('name').notNull(),
    packageWeightOrQuantity: real('package_weight_or_quantity').notNull(),
    packagePriceRub: real('package_price_rub').notNull(),
    costPerUnit: real('cost_per_unit').notNull(),
    unitType: text('unit_type', { enum: ['g', 'ml', 'pcs', 'm'] })
      .notNull()
      .default('g'),
    pieceWeightG: real('piece_weight_g'),
    category: text('category', {
      enum: ['dairy', 'chocolate', 'flours_sugars', 'purees', 'packaging', 'decor', 'other'],
    })
      .notNull()
      .default('other'),
    isCustom: integer('is_custom', { mode: 'boolean' }).notNull().default(true),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    checkQty: check('check_v1_ingredient_qty', sql`${table.packageWeightOrQuantity} > 0`),
    checkPrice: check('check_v1_ingredient_price', sql`${table.packagePriceRub} >= 0`),
    checkPieceWeight: check(
      'check_v1_ingredient_piece_weight',
      sql`${table.pieceWeightG} IS NULL OR ${table.pieceWeightG} > 0`,
    ),
    nameIdx: index('idx_v1_ingredients_name').on(table.userId, table.name),
    categoryIdx: index('idx_v1_ingredients_category').on(table.category, table.isArchived),
    isArchivedIdx: index('idx_v1_ingredients_is_archived').on(table.isArchived),
  }),
);

// --------------------------------------------------------------------------
// 3. Таблица полуфабрикатов (Бисквиты, кремы, конфи)
// --------------------------------------------------------------------------
export const subRecipes = sqliteTable(
  'sub_recipes',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => generateUUID()),
    userId: text('user_id').notNull().default('local_user'),
    name: text('name').notNull(),
    category: text('category', {
      enum: ['sponge', 'cream', 'confit', 'caramel', 'crunch', 'syrup', 'other'],
    })
      .notNull()
      .default('other'),
    bakeLossPct: real('bake_loss_pct').notNull().default(0.0),
    trimLossPct: real('trim_loss_pct').notNull().default(0.0),
    outputNetWeightG: real('output_net_weight_g').notNull(),
    computedCostRub: real('computed_cost_rub').notNull(),
    costPer100gRub: real('cost_per_100g_rub').notNull(),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    checkOutput: check('check_v1_sub_recipe_output', sql`${table.outputNetWeightG} > 0`),
    checkLoss: check(
      'check_v1_sub_recipe_loss',
      sql`${table.bakeLossPct} >= 0 AND ${table.bakeLossPct} < 100 AND ${table.trimLossPct} >= 0 AND ${table.trimLossPct} < 100`,
    ),
    checkCost: check('check_v1_sub_recipe_cost', sql`${table.computedCostRub} >= 0`),
    checkCostPer100g: check('check_v1_sub_recipe_cost_per_100g', sql`${table.costPer100gRub} >= 0`),
    categoryIdx: index('idx_v1_sub_recipes_category').on(table.category, table.isArchived),
    isArchivedIdx: index('idx_v1_sub_recipes_is_archived').on(table.isArchived),
  }),
);

// --------------------------------------------------------------------------
// 4. Таблица состава полуфабрикатов (Многоэтапное добавление сырья)
// --------------------------------------------------------------------------
export const subRecipeItems = sqliteTable(
  'sub_recipe_items',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => generateUUID()),
    userId: text('user_id').notNull().default('local_user'),
    subRecipeId: text('sub_recipe_id')
      .notNull()
      .references(() => subRecipes.id, { onDelete: 'cascade' }),
    ingredientId: text('ingredient_id')
      .notNull()
      .references(() => ingredients.id, { onDelete: 'restrict' }),
    itemOrder: integer('item_order').notNull().default(1),
    grossWeightG: real('gross_weight_g').notNull(),
    computedCostRub: real('computed_cost_rub').notNull(),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    checkWeight: check('check_v1_sub_recipe_item_weight', sql`${table.grossWeightG} > 0`),
    checkCost: check('check_v1_sub_recipe_item_cost', sql`${table.computedCostRub} >= 0`),
    subRecipeOrderIdx: index('idx_v1_sub_recipe_items_recipe_order').on(
      table.subRecipeId,
      table.itemOrder,
    ),
    ingredientIdx: index('idx_v1_sub_recipe_items_ing').on(table.ingredientId),
  }),
);

// --------------------------------------------------------------------------
// 5. Таблица десертов (Витрина каталога)
// --------------------------------------------------------------------------
export const desserts = sqliteTable(
  'desserts',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => generateUUID()),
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
      sql`(${table.shapeType} = 'round' AND coalesce(${table.baseDiameterCm}, 0) > 0) OR
          (${table.shapeType} = 'square' AND coalesce(${table.baseWidthCm}, 0) > 0) OR
          (${table.shapeType} = 'rectangle' AND coalesce(${table.baseWidthCm}, 0) > 0 AND coalesce(${table.baseLengthCm}, 0) > 0)`,
    ),
    checkWeight: check('check_v1_dessert_weight', sql`${table.baseWeightKg} > 0`),
    checkMarginTax: check(
      'check_v1_dessert_margin_tax',
      sql`${table.targetMarginPercent} >= 0 AND ${table.taxRatePercent} >= 0 AND (${table.targetMarginPercent} + ${table.taxRatePercent}) < 100`,
    ),
    checkCostPrice: check('check_v1_dessert_cost_price', sql`${table.calculatedCostPriceRub} >= 0`),
    checkSellingPrice: check(
      'check_v1_dessert_selling_price',
      sql`${table.recommendedSellingPriceRub} >= 0`,
    ),
    isArchivedIdx: index('idx_v1_desserts_is_archived').on(table.isArchived),
    userCatIdx: index('idx_v1_desserts_user_cat').on(
      table.userId,
      table.category,
      table.isArchived,
    ),
  }),
);

// --------------------------------------------------------------------------
// 6. Таблица послойной сборки десерта (Полуфабрикаты и прямое сырье)
// --------------------------------------------------------------------------
export const dessertComponents = sqliteTable(
  'dessert_components',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => generateUUID()),
    userId: text('user_id').notNull().default('local_user'),
    dessertId: text('dessert_id')
      .notNull()
      .references(() => desserts.id, { onDelete: 'cascade' }),
    componentType: text('component_type', { enum: ['sub_recipe', 'ingredient'] })
      .notNull()
      .default('sub_recipe'),
    subRecipeId: text('sub_recipe_id').references(() => subRecipes.id, { onDelete: 'restrict' }),
    ingredientId: text('ingredient_id').references(() => ingredients.id, { onDelete: 'restrict' }),
    layerOrder: integer('layer_order').notNull().default(1),
    quantityGOrUnits: real('quantity_g_or_units').notNull(),
    computedCostRub: real('computed_cost_rub').notNull(),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    checkQuantity: check('check_v1_dessert_component_qty', sql`${table.quantityGOrUnits} > 0`),
    checkCost: check('check_v1_dessert_comp_cost', sql`${table.computedCostRub} >= 0`),
    checkPolymorphicRef: check(
      'check_v1_dessert_component_ref',
      sql`(${table.componentType} = 'sub_recipe' AND ${table.subRecipeId} IS NOT NULL AND ${table.ingredientId} IS NULL) OR
          (${table.componentType} = 'ingredient' AND ${table.ingredientId} IS NOT NULL AND ${table.subRecipeId} IS NULL)`,
    ),
    uniqueLayerOrder: uniqueIndex('idx_v1_dessert_components_order_unique').on(
      table.dessertId,
      table.layerOrder,
    ),
    subRecipeIdx: index('idx_v1_dessert_components_sub_recipe').on(table.subRecipeId),
    ingredientIdx: index('idx_v1_dessert_components_ingredient').on(table.ingredientId),
  }),
);

// --------------------------------------------------------------------------
// 7. Таблица заказов (Календарь и фиксация смет)
// --------------------------------------------------------------------------
export const orders = sqliteTable(
  'orders',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => generateUUID()),
    userId: text('user_id').notNull().default('local_user'),
    orderNumber: text('order_number').notNull(),
    clientName: text('client_name').notNull(),
    clientPhone: text('client_phone'),
    dessertId: text('dessert_id').references(() => desserts.id, { onDelete: 'set null' }),
    dessertTitleSnapshot: text('dessert_title_snapshot'),
    cakeWeightKg: real('cake_weight_kg'),
    actualWeightKg: real('actual_weight_kg'),
    dueDate: text('due_date').notNull(),
    agreedPriceRub: real('agreed_price_rub').notNull(),
    costPriceSnapshotRub: real('cost_price_snapshot_rub').notNull(),
    depositRequiredRub: real('deposit_required_rub').notNull(),
    depositPaidRub: real('deposit_paid_rub').notNull().default(0.0),
    isDepositPaid: integer('is_deposit_paid', { mode: 'boolean' }).notNull().default(false),
    depositPaidAt: text('deposit_paid_at'),
    finalPaymentRub: real('final_payment_rub').notNull().default(0.0),
    isFullyPaid: integer('is_fully_paid', { mode: 'boolean' }).notNull().default(false),
    settledAt: text('settled_at'),
    status: text('status', {
      enum: [
        'inquiry',
        'confirmed',
        'baking',
        'stabilization',
        'decorating',
        'ready',
        'delivered',
        'cancelled',
      ],
    })
      .notNull()
      .default('inquiry'),
    cancellationReason: text('cancellation_reason'),
    decorNotes: text('decor_notes'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    deletedAt: text('deleted_at'),
  },
  (table) => ({
    userOrderNumUnique: uniqueIndex('idx_v1_orders_user_order_number')
      .on(table.userId, table.orderNumber)
      .where(sql`deleted_at IS NULL`),
    dueDateIdx: index('idx_v1_orders_due_date').on(table.dueDate),
    statusIdx: index('idx_v1_orders_status').on(table.status),
    dessertIdx: index('idx_v1_orders_dessert_id').on(table.dessertId),
    clientPhoneIdx: index('idx_v1_orders_client_phone').on(table.clientPhone),
    checkAgreedPrice: check('check_v1_orders_agreed_price', sql`${table.agreedPriceRub} >= 0`),
    checkCostPrice: check('check_v1_orders_cost_price', sql`${table.costPriceSnapshotRub} >= 0`),
    checkDepositRequired: check(
      'check_v1_orders_deposit_required',
      sql`${table.depositRequiredRub} >= 0`,
    ),
    checkDepositPaid: check('check_v1_orders_deposit_paid', sql`${table.depositPaidRub} >= 0`),
    checkFinalPayment: check('check_v1_orders_final_payment', sql`${table.finalPaymentRub} >= 0`),
    checkCakeWeight: check(
      'check_v1_orders_cake_weight',
      sql`${table.cakeWeightKg} IS NULL OR ${table.cakeWeightKg} > 0`,
    ),
    checkActualWeight: check(
      'check_v1_orders_actual_weight',
      sql`${table.actualWeightKg} IS NULL OR ${table.actualWeightKg} > 0`,
    ),
  }),
);

// --------------------------------------------------------------------------
// 8. Таблица аудита квот и подписки
// --------------------------------------------------------------------------
export const usageEvents = sqliteTable(
  'usage_events',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => generateUUID()),
    userId: text('user_id').notNull().default('local_user'),
    eventType: text('event_type').notNull(),
    resourceId: text('resource_id'),
    metadataJson: text('metadata_json').default('{}'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    userTypeDateIdx: index('idx_v1_usage_events_type_date').on(
      table.userId,
      table.eventType,
      table.createdAt,
    ),
    resourceIdx: index('idx_v1_usage_events_resource').on(table.resourceId),
  }),
);

// --------------------------------------------------------------------------
// TypeScript Model Types (Zero Any, Strict Type Inference)
// --------------------------------------------------------------------------
export type BakerySettings = typeof bakerySettings.$inferSelect;
export type NewBakerySettings = typeof bakerySettings.$inferInsert;

export type Ingredient = typeof ingredients.$inferSelect;
export type NewIngredient = typeof ingredients.$inferInsert;

export type SubRecipe = typeof subRecipes.$inferSelect;
export type NewSubRecipe = typeof subRecipes.$inferInsert;

export type SubRecipeItem = typeof subRecipeItems.$inferSelect;
export type NewSubRecipeItem = typeof subRecipeItems.$inferInsert;

export type Dessert = typeof desserts.$inferSelect;
export type NewDessert = typeof desserts.$inferInsert;

export type DessertComponent = typeof dessertComponents.$inferSelect;
export type NewDessertComponent = typeof dessertComponents.$inferInsert;

export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;

export type UsageEvent = typeof usageEvents.$inferSelect;
export type NewUsageEvent = typeof usageEvents.$inferInsert;
