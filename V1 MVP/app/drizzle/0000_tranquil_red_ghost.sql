CREATE TABLE `bakery_settings` (
	`id` text PRIMARY KEY DEFAULT 'default' NOT NULL,
	`user_id` text DEFAULT 'local_user' NOT NULL,
	`bakery_name` text DEFAULT 'Моя Кондитерская' NOT NULL,
	`labor_hourly_rate_rub` real DEFAULT 400 NOT NULL,
	`kitchen_overhead_percent` real DEFAULT 5 NOT NULL,
	`default_tax_rate_percent` real DEFAULT 4 NOT NULL,
	`default_margin_percent` real DEFAULT 50 NOT NULL,
	`default_packaging_cost_rub` real DEFAULT 280 NOT NULL,
	`sbp_phone` text,
	`sbp_bank_name` text,
	`sbp_recipient_name` text,
	`bank_account` text,
	`bank_bic` text,
	`currency` text DEFAULT 'RUB' NOT NULL,
	`enable_keep_awake` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dessert_components` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text DEFAULT 'local_user' NOT NULL,
	`dessert_id` text NOT NULL,
	`component_type` text DEFAULT 'sub_recipe' NOT NULL,
	`sub_recipe_id` text,
	`ingredient_id` text,
	`layer_order` integer DEFAULT 1 NOT NULL,
	`quantity_g_or_units` real NOT NULL,
	`computed_cost_rub` real NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`dessert_id`) REFERENCES `desserts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sub_recipe_id`) REFERENCES `sub_recipes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "check_v1_dessert_component_qty" CHECK("dessert_components"."quantity_g_or_units" > 0),
	CONSTRAINT "check_v1_dessert_comp_cost" CHECK("dessert_components"."computed_cost_rub" >= 0),
	CONSTRAINT "check_v1_dessert_component_ref" CHECK(("dessert_components"."component_type" = 'sub_recipe' AND "dessert_components"."sub_recipe_id" IS NOT NULL AND "dessert_components"."ingredient_id" IS NULL) OR
          ("dessert_components"."component_type" = 'ingredient' AND "dessert_components"."ingredient_id" IS NOT NULL AND "dessert_components"."sub_recipe_id" IS NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_v1_dessert_components_order_unique` ON `dessert_components` (`dessert_id`,`layer_order`);--> statement-breakpoint
CREATE INDEX `idx_v1_dessert_components_sub_recipe` ON `dessert_components` (`sub_recipe_id`);--> statement-breakpoint
CREATE INDEX `idx_v1_dessert_components_ingredient` ON `dessert_components` (`ingredient_id`);--> statement-breakpoint
CREATE TABLE `desserts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text DEFAULT 'local_user' NOT NULL,
	`name` text NOT NULL,
	`category` text DEFAULT 'cake' NOT NULL,
	`shape_type` text DEFAULT 'round' NOT NULL,
	`base_diameter_cm` real DEFAULT 18,
	`base_width_cm` real,
	`base_length_cm` real,
	`base_weight_kg` real DEFAULT 2 NOT NULL,
	`weight_buffer_g` real DEFAULT 150 NOT NULL,
	`packaging_preset_code` text DEFAULT 'standard_cake_d24' NOT NULL,
	`packaging_cost_rub` real DEFAULT 280 NOT NULL,
	`custom_decor_cost_rub` real DEFAULT 0 NOT NULL,
	`labor_hours` real DEFAULT 3.5 NOT NULL,
	`labor_cost_rub` real DEFAULT 1400 NOT NULL,
	`overhead_cost_rub` real DEFAULT 150 NOT NULL,
	`target_margin_percent` real DEFAULT 50 NOT NULL,
	`tax_rate_percent` real DEFAULT 4 NOT NULL,
	`previous_cost_price_rub` real,
	`calculated_cost_price_rub` real NOT NULL,
	`recommended_selling_price_rub` real NOT NULL,
	`selling_price_per_kg_rub` real NOT NULL,
	`net_profit_rub` real NOT NULL,
	`pocket_income_rub` real NOT NULL,
	`photo_uri` text,
	`flavor_description` text,
	`is_archived` integer DEFAULT false NOT NULL,
	`last_repriced_at` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`deleted_at` text,
	CONSTRAINT "check_v1_dessert_geometry" CHECK(("desserts"."shape_type" = 'round' AND coalesce("desserts"."base_diameter_cm", 0) > 0) OR
          ("desserts"."shape_type" = 'square' AND coalesce("desserts"."base_width_cm", 0) > 0) OR
          ("desserts"."shape_type" = 'rectangle' AND coalesce("desserts"."base_width_cm", 0) > 0 AND coalesce("desserts"."base_length_cm", 0) > 0)),
	CONSTRAINT "check_v1_dessert_weight" CHECK("desserts"."base_weight_kg" > 0),
	CONSTRAINT "check_v1_dessert_margin_tax" CHECK("desserts"."target_margin_percent" >= 0 AND "desserts"."tax_rate_percent" >= 0 AND ("desserts"."target_margin_percent" + "desserts"."tax_rate_percent") < 100),
	CONSTRAINT "check_v1_dessert_cost_price" CHECK("desserts"."calculated_cost_price_rub" >= 0),
	CONSTRAINT "check_v1_dessert_selling_price" CHECK("desserts"."recommended_selling_price_rub" >= 0)
);
--> statement-breakpoint
CREATE INDEX `idx_v1_desserts_is_archived` ON `desserts` (`is_archived`);--> statement-breakpoint
CREATE INDEX `idx_v1_desserts_user_cat` ON `desserts` (`user_id`,`category`,`is_archived`);--> statement-breakpoint
CREATE TABLE `ingredients` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text DEFAULT 'local_user' NOT NULL,
	`name` text NOT NULL,
	`package_weight_or_quantity` real NOT NULL,
	`package_price_rub` real NOT NULL,
	`cost_per_unit` real NOT NULL,
	`unit_type` text DEFAULT 'g' NOT NULL,
	`piece_weight_g` real,
	`category` text DEFAULT 'other' NOT NULL,
	`is_custom` integer DEFAULT true NOT NULL,
	`is_archived` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`deleted_at` text,
	CONSTRAINT "check_v1_ingredient_qty" CHECK("ingredients"."package_weight_or_quantity" > 0),
	CONSTRAINT "check_v1_ingredient_price" CHECK("ingredients"."package_price_rub" >= 0),
	CONSTRAINT "check_v1_ingredient_piece_weight" CHECK("ingredients"."piece_weight_g" IS NULL OR "ingredients"."piece_weight_g" > 0)
);
--> statement-breakpoint
CREATE INDEX `idx_v1_ingredients_name` ON `ingredients` (`user_id`,`name`);--> statement-breakpoint
CREATE INDEX `idx_v1_ingredients_category` ON `ingredients` (`category`,`is_archived`);--> statement-breakpoint
CREATE INDEX `idx_v1_ingredients_is_archived` ON `ingredients` (`is_archived`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text DEFAULT 'local_user' NOT NULL,
	`order_number` text NOT NULL,
	`client_name` text NOT NULL,
	`client_phone` text,
	`dessert_id` text,
	`dessert_title_snapshot` text,
	`cake_weight_kg` real,
	`due_date` text NOT NULL,
	`agreed_price_rub` real NOT NULL,
	`cost_price_snapshot_rub` real NOT NULL,
	`deposit_required_rub` real NOT NULL,
	`deposit_paid_rub` real DEFAULT 0 NOT NULL,
	`is_deposit_paid` integer DEFAULT false NOT NULL,
	`deposit_paid_at` text,
	`final_payment_rub` real DEFAULT 0 NOT NULL,
	`is_fully_paid` integer DEFAULT false NOT NULL,
	`settled_at` text,
	`status` text DEFAULT 'inquiry' NOT NULL,
	`cancellation_reason` text,
	`decor_notes` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`dessert_id`) REFERENCES `desserts`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "check_v1_orders_agreed_price" CHECK("orders"."agreed_price_rub" >= 0),
	CONSTRAINT "check_v1_orders_cost_price" CHECK("orders"."cost_price_snapshot_rub" >= 0),
	CONSTRAINT "check_v1_orders_deposit_required" CHECK("orders"."deposit_required_rub" >= 0),
	CONSTRAINT "check_v1_orders_deposit_paid" CHECK("orders"."deposit_paid_rub" >= 0),
	CONSTRAINT "check_v1_orders_final_payment" CHECK("orders"."final_payment_rub" >= 0),
	CONSTRAINT "check_v1_orders_cake_weight" CHECK("orders"."cake_weight_kg" IS NULL OR "orders"."cake_weight_kg" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_v1_orders_user_order_number` ON `orders` (`user_id`,`order_number`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX `idx_v1_orders_due_date` ON `orders` (`due_date`);--> statement-breakpoint
CREATE INDEX `idx_v1_orders_status` ON `orders` (`status`);--> statement-breakpoint
CREATE INDEX `idx_v1_orders_dessert_id` ON `orders` (`dessert_id`);--> statement-breakpoint
CREATE INDEX `idx_v1_orders_client_phone` ON `orders` (`client_phone`);--> statement-breakpoint
CREATE TABLE `sub_recipe_items` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text DEFAULT 'local_user' NOT NULL,
	`sub_recipe_id` text NOT NULL,
	`ingredient_id` text NOT NULL,
	`item_order` integer DEFAULT 1 NOT NULL,
	`gross_weight_g` real NOT NULL,
	`computed_cost_rub` real NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`sub_recipe_id`) REFERENCES `sub_recipes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "check_v1_sub_recipe_item_weight" CHECK("sub_recipe_items"."gross_weight_g" > 0),
	CONSTRAINT "check_v1_sub_recipe_item_cost" CHECK("sub_recipe_items"."computed_cost_rub" >= 0)
);
--> statement-breakpoint
CREATE INDEX `idx_v1_sub_recipe_items_recipe_order` ON `sub_recipe_items` (`sub_recipe_id`,`item_order`);--> statement-breakpoint
CREATE INDEX `idx_v1_sub_recipe_items_ing` ON `sub_recipe_items` (`ingredient_id`);--> statement-breakpoint
CREATE TABLE `sub_recipes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text DEFAULT 'local_user' NOT NULL,
	`name` text NOT NULL,
	`category` text DEFAULT 'other' NOT NULL,
	`bake_loss_pct` real DEFAULT 0 NOT NULL,
	`trim_loss_pct` real DEFAULT 0 NOT NULL,
	`output_net_weight_g` real NOT NULL,
	`computed_cost_rub` real NOT NULL,
	`cost_per_100g_rub` real NOT NULL,
	`is_archived` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`deleted_at` text,
	CONSTRAINT "check_v1_sub_recipe_output" CHECK("sub_recipes"."output_net_weight_g" > 0),
	CONSTRAINT "check_v1_sub_recipe_loss" CHECK("sub_recipes"."bake_loss_pct" >= 0 AND "sub_recipes"."bake_loss_pct" < 100 AND "sub_recipes"."trim_loss_pct" >= 0 AND "sub_recipes"."trim_loss_pct" < 100),
	CONSTRAINT "check_v1_sub_recipe_cost" CHECK("sub_recipes"."computed_cost_rub" >= 0),
	CONSTRAINT "check_v1_sub_recipe_cost_per_100g" CHECK("sub_recipes"."cost_per_100g_rub" >= 0)
);
--> statement-breakpoint
CREATE INDEX `idx_v1_sub_recipes_category` ON `sub_recipes` (`category`,`is_archived`);--> statement-breakpoint
CREATE INDEX `idx_v1_sub_recipes_is_archived` ON `sub_recipes` (`is_archived`);--> statement-breakpoint
CREATE TABLE `usage_events` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text DEFAULT 'local_user' NOT NULL,
	`event_type` text NOT NULL,
	`resource_id` text,
	`metadata_json` text DEFAULT '{}',
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_v1_usage_events_type_date` ON `usage_events` (`user_id`,`event_type`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_v1_usage_events_resource` ON `usage_events` (`resource_id`);