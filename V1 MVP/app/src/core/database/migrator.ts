import { eq } from 'drizzle-orm';
import type { SQLiteDatabase } from 'expo-sqlite';
import type { AppDatabase } from './client';
import * as schema from './schema';

/**
 * Настройка высокопроизводительного и безопасного режима SQLite.
 * WAL-журналирование, включение каскадов и внешних ключей, кэш 8 МБ.
 */
export function configureDatabasePragmas(dbInstance: Pick<SQLiteDatabase, 'execSync'>): void {
  dbInstance.execSync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA synchronous = NORMAL;
    PRAGMA temp_store = MEMORY;
    PRAGMA cache_size = -8000;
  `);
}

/**
 * Топологически упорядоченные DDL-инструкции для создания всех 8 таблиц V1 MVP.
 * Порядок строго соответствует иерархии внешних ключей (foreign keys).
 */
export const DDL_STATEMENTS: readonly string[] = [
  // 1. bakery_settings (Singleton)
  `CREATE TABLE IF NOT EXISTS bakery_settings (
    id TEXT PRIMARY KEY DEFAULT 'default' NOT NULL,
    user_id TEXT DEFAULT 'local_user' NOT NULL,
    chef_name TEXT DEFAULT 'Анна Воронцова' NOT NULL,
    bakery_name TEXT DEFAULT 'Моя Кондитерская' NOT NULL,
    labor_hourly_rate_rub REAL DEFAULT 400 NOT NULL,
    kitchen_overhead_percent REAL DEFAULT 5 NOT NULL,
    default_tax_rate_percent REAL DEFAULT 4 NOT NULL,
    default_margin_percent REAL DEFAULT 50 NOT NULL,
    default_packaging_cost_rub REAL DEFAULT 280 NOT NULL,
    sbp_phone TEXT,
    sbp_bank_name TEXT,
    sbp_recipient_name TEXT,
    sbp_payment_url TEXT,
    bank_account TEXT,
    bank_bic TEXT,
    currency TEXT DEFAULT 'RUB' NOT NULL,
    enable_keep_awake INTEGER DEFAULT 1 NOT NULL,
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );`,

  // 2. ingredients (Кладовая)
  `CREATE TABLE IF NOT EXISTS ingredients (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT DEFAULT 'local_user' NOT NULL,
    name TEXT NOT NULL,
    package_weight_or_quantity REAL NOT NULL,
    package_price_rub REAL NOT NULL,
    cost_per_unit REAL NOT NULL,
    unit_type TEXT DEFAULT 'g' NOT NULL,
    piece_weight_g REAL,
    category TEXT DEFAULT 'other' NOT NULL,
    is_custom INTEGER DEFAULT 1 NOT NULL,
    is_archived INTEGER DEFAULT 0 NOT NULL,
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    deleted_at TEXT,
    CONSTRAINT check_v1_ingredient_qty CHECK(package_weight_or_quantity > 0),
    CONSTRAINT check_v1_ingredient_price CHECK(package_price_rub >= 0),
    CONSTRAINT check_v1_ingredient_piece_weight CHECK(piece_weight_g IS NULL OR piece_weight_g > 0)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_v1_ingredients_name ON ingredients (user_id, name);`,
  `CREATE INDEX IF NOT EXISTS idx_v1_ingredients_category ON ingredients (category, is_archived);`,
  `CREATE INDEX IF NOT EXISTS idx_v1_ingredients_is_archived ON ingredients (is_archived);`,

  // 3. sub_recipes (Полуфабрикаты)
  `CREATE TABLE IF NOT EXISTS sub_recipes (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT DEFAULT 'local_user' NOT NULL,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'other' NOT NULL,
    bake_loss_pct REAL DEFAULT 0 NOT NULL,
    trim_loss_pct REAL DEFAULT 0 NOT NULL,
    output_net_weight_g REAL NOT NULL,
    computed_cost_rub REAL NOT NULL,
    cost_per_100g_rub REAL NOT NULL,
    is_archived INTEGER DEFAULT 0 NOT NULL,
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    deleted_at TEXT,
    CONSTRAINT check_v1_sub_recipe_output CHECK(output_net_weight_g > 0),
    CONSTRAINT check_v1_sub_recipe_loss CHECK(bake_loss_pct >= 0 AND bake_loss_pct < 100 AND trim_loss_pct >= 0 AND trim_loss_pct < 100),
    CONSTRAINT check_v1_sub_recipe_cost CHECK(computed_cost_rub >= 0),
    CONSTRAINT check_v1_sub_recipe_cost_per_100g CHECK(cost_per_100g_rub >= 0)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_v1_sub_recipes_category ON sub_recipes (category, is_archived);`,
  `CREATE INDEX IF NOT EXISTS idx_v1_sub_recipes_is_archived ON sub_recipes (is_archived);`,

  // 4. sub_recipe_items (Состав полуфабрикатов)
  `CREATE TABLE IF NOT EXISTS sub_recipe_items (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT DEFAULT 'local_user' NOT NULL,
    sub_recipe_id TEXT NOT NULL,
    ingredient_id TEXT NOT NULL,
    item_order INTEGER DEFAULT 1 NOT NULL,
    gross_weight_g REAL NOT NULL,
    computed_cost_rub REAL NOT NULL,
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (sub_recipe_id) REFERENCES sub_recipes(id) ON UPDATE NO ACTION ON DELETE CASCADE,
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON UPDATE NO ACTION ON DELETE RESTRICT,
    CONSTRAINT check_v1_sub_recipe_item_weight CHECK(gross_weight_g > 0),
    CONSTRAINT check_v1_sub_recipe_item_cost CHECK(computed_cost_rub >= 0)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_v1_sub_recipe_items_recipe_order ON sub_recipe_items (sub_recipe_id, item_order);`,
  `CREATE INDEX IF NOT EXISTS idx_v1_sub_recipe_items_ing ON sub_recipe_items (ingredient_id);`,

  // 5. desserts (Витрина каталога)
  `CREATE TABLE IF NOT EXISTS desserts (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT DEFAULT 'local_user' NOT NULL,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'cake' NOT NULL,
    shape_type TEXT DEFAULT 'round' NOT NULL,
    base_diameter_cm REAL DEFAULT 18,
    base_width_cm REAL,
    base_length_cm REAL,
    base_weight_kg REAL DEFAULT 2 NOT NULL,
    weight_buffer_g REAL DEFAULT 150 NOT NULL,
    packaging_preset_code TEXT DEFAULT 'standard_cake_d24' NOT NULL,
    packaging_cost_rub REAL DEFAULT 280 NOT NULL,
    custom_decor_cost_rub REAL DEFAULT 0 NOT NULL,
    labor_hours REAL DEFAULT 3.5 NOT NULL,
    labor_cost_rub REAL DEFAULT 1400 NOT NULL,
    overhead_cost_rub REAL DEFAULT 150 NOT NULL,
    target_margin_percent REAL DEFAULT 50 NOT NULL,
    tax_rate_percent REAL DEFAULT 4 NOT NULL,
    previous_cost_price_rub REAL,
    calculated_cost_price_rub REAL NOT NULL,
    recommended_selling_price_rub REAL NOT NULL,
    selling_price_per_kg_rub REAL NOT NULL,
    net_profit_rub REAL NOT NULL,
    pocket_income_rub REAL NOT NULL,
    photo_uri TEXT,
    flavor_description TEXT,
    is_archived INTEGER DEFAULT 0 NOT NULL,
    last_repriced_at TEXT,
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    deleted_at TEXT,
    CONSTRAINT check_v1_dessert_geometry CHECK(
      (shape_type = 'round' AND coalesce(base_diameter_cm, 0) > 0) OR
      (shape_type = 'square' AND coalesce(base_width_cm, 0) > 0) OR
      (shape_type = 'rectangle' AND coalesce(base_width_cm, 0) > 0 AND coalesce(base_length_cm, 0) > 0)
    ),
    CONSTRAINT check_v1_dessert_weight CHECK(base_weight_kg > 0),
    CONSTRAINT check_v1_dessert_margin_tax CHECK(
      target_margin_percent >= 0 AND tax_rate_percent >= 0 AND (target_margin_percent + tax_rate_percent) < 100
    ),
    CONSTRAINT check_v1_dessert_cost_price CHECK(calculated_cost_price_rub >= 0),
    CONSTRAINT check_v1_dessert_selling_price CHECK(recommended_selling_price_rub >= 0)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_v1_desserts_is_archived ON desserts (is_archived);`,
  `CREATE INDEX IF NOT EXISTS idx_v1_desserts_user_cat ON desserts (user_id, category, is_archived);`,

  // 6. dessert_components (Послойная сборка десерта)
  `CREATE TABLE IF NOT EXISTS dessert_components (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT DEFAULT 'local_user' NOT NULL,
    dessert_id TEXT NOT NULL,
    component_type TEXT DEFAULT 'sub_recipe' NOT NULL,
    sub_recipe_id TEXT,
    ingredient_id TEXT,
    layer_order INTEGER DEFAULT 1 NOT NULL,
    quantity_g_or_units REAL NOT NULL,
    computed_cost_rub REAL NOT NULL,
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    FOREIGN KEY (dessert_id) REFERENCES desserts(id) ON UPDATE NO ACTION ON DELETE CASCADE,
    FOREIGN KEY (sub_recipe_id) REFERENCES sub_recipes(id) ON UPDATE NO ACTION ON DELETE RESTRICT,
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON UPDATE NO ACTION ON DELETE RESTRICT,
    CONSTRAINT check_v1_dessert_component_qty CHECK(quantity_g_or_units > 0),
    CONSTRAINT check_v1_dessert_comp_cost CHECK(computed_cost_rub >= 0),
    CONSTRAINT check_v1_dessert_component_ref CHECK(
      (component_type = 'sub_recipe' AND sub_recipe_id IS NOT NULL AND ingredient_id IS NULL) OR
      (component_type = 'ingredient' AND ingredient_id IS NOT NULL AND sub_recipe_id IS NULL)
    )
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_v1_dessert_components_order_unique ON dessert_components (dessert_id, layer_order);`,
  `CREATE INDEX IF NOT EXISTS idx_v1_dessert_components_sub_recipe ON dessert_components (sub_recipe_id);`,
  `CREATE INDEX IF NOT EXISTS idx_v1_dessert_components_ingredient ON dessert_components (ingredient_id);`,

  // 7. orders (Заказы)
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT DEFAULT 'local_user' NOT NULL,
    order_number TEXT NOT NULL,
    client_name TEXT NOT NULL,
    client_phone TEXT,
    dessert_id TEXT,
    dessert_title_snapshot TEXT,
    cake_weight_kg REAL,
    actual_weight_kg REAL,
    due_date TEXT NOT NULL,
    agreed_price_rub REAL NOT NULL,
    cost_price_snapshot_rub REAL NOT NULL,
    deposit_required_rub REAL NOT NULL,
    deposit_paid_rub REAL DEFAULT 0 NOT NULL,
    is_deposit_paid INTEGER DEFAULT 0 NOT NULL,
    deposit_paid_at TEXT,
    final_payment_rub REAL DEFAULT 0 NOT NULL,
    is_fully_paid INTEGER DEFAULT 0 NOT NULL,
    settled_at TEXT,
    status TEXT DEFAULT 'inquiry' NOT NULL,
    cancellation_reason TEXT,
    decor_notes TEXT,
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    deleted_at TEXT,
    FOREIGN KEY (dessert_id) REFERENCES desserts(id) ON UPDATE NO ACTION ON DELETE SET NULL,
    CONSTRAINT check_v1_orders_agreed_price CHECK(agreed_price_rub >= 0),
    CONSTRAINT check_v1_orders_cost_price CHECK(cost_price_snapshot_rub >= 0),
    CONSTRAINT check_v1_orders_deposit_required CHECK(deposit_required_rub >= 0),
    CONSTRAINT check_v1_orders_deposit_paid CHECK(deposit_paid_rub >= 0),
    CONSTRAINT check_v1_orders_final_payment CHECK(final_payment_rub >= 0),
    CONSTRAINT check_v1_orders_cake_weight CHECK(cake_weight_kg IS NULL OR cake_weight_kg > 0),
    CONSTRAINT check_v1_orders_actual_weight CHECK(actual_weight_kg IS NULL OR actual_weight_kg > 0)
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_v1_orders_user_order_number ON orders (user_id, order_number) WHERE deleted_at IS NULL;`,
  `CREATE INDEX IF NOT EXISTS idx_v1_orders_due_date ON orders (due_date);`,
  `CREATE INDEX IF NOT EXISTS idx_v1_orders_status ON orders (status);`,
  `CREATE INDEX IF NOT EXISTS idx_v1_orders_dessert_id ON orders (dessert_id);`,
  `CREATE INDEX IF NOT EXISTS idx_v1_orders_client_phone ON orders (client_phone);`,

  // 8. usage_events (Аудит квот и подписки)
  `CREATE TABLE IF NOT EXISTS usage_events (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT DEFAULT 'local_user' NOT NULL,
    event_type TEXT NOT NULL,
    resource_id TEXT,
    metadata_json TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_v1_usage_events_type_date ON usage_events (user_id, event_type, created_at);`,
  `CREATE INDEX IF NOT EXISTS idx_v1_usage_events_resource ON usage_events (resource_id);`,
];

/**
 * Идемпотентная инициализация локальной базы данных:
 * 1. Настройка PRAGMA (WAL, foreign_keys = ON, кэш 8 МБ).
 * 2. Создание всех 8 таблиц и индексов в строгом топологическом порядке.
 * 3. Создание дефолтной записи bakery_settings (синглтон).
 */
export async function bootstrapDatabase(
  sqliteDb: Pick<SQLiteDatabase, 'execSync'>,
  drizzleDb: AppDatabase,
): Promise<void> {
  // 1. Активация PRAGMA
  configureDatabasePragmas(sqliteDb);

  // 2. Создание таблиц и индексов в транзакции
  for (const statement of DDL_STATEMENTS) {
    sqliteDb.execSync(statement);
  }

  // 2.1 Безопасное добавление колонок для существующих инсталляций БД
  try {
    sqliteDb.execSync('ALTER TABLE bakery_settings ADD COLUMN sbp_payment_url TEXT;');
  } catch {
    // Колонка уже существует в схеме
  }
  try {
    sqliteDb.execSync(
      "ALTER TABLE bakery_settings ADD COLUMN chef_name TEXT DEFAULT 'Анна Воронцова';",
    );
  } catch {
    // Колонка уже существует в схеме
  }

  // 3. Гарантия наличия Singleton настроек
  const existingSettings = drizzleDb
    .select()
    .from(schema.bakerySettings)
    .where(eq(schema.bakerySettings.id, 'default'))
    .get();

  if (!existingSettings) {
    drizzleDb
      .insert(schema.bakerySettings)
      .values({
        id: 'default',
        userId: 'local_user',
        chefName: 'Анна Воронцова',
        bakeryName: 'Моя Кондитерская',
        laborHourlyRateRub: 400.0,
        kitchenOverheadPercent: 5.0,
        defaultTaxRatePercent: 4.0,
        defaultMarginPercent: 50.0,
        defaultPackagingCostRub: 280.0,
        currency: 'RUB',
        enableKeepAwake: true,
      })
      .run();
  }
}
