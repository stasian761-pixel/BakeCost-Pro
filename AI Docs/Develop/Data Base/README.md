# Database Schema: «BakeCost Pro» (Target Architecture)

> **Status:** ✅ Approved Architectural Database Specification  
> **Updated:** October 2026  
> **RDBMS:** Expo SQLite (WAL Mode, FTS5) + Drizzle ORM (100% schema compatibility with PostgreSQL / Supabase)  
> **Section:** Develop / Data Base  
> **Related Documents:**  
> * 📄 [Product Concept: idea-concept.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Marketing/Idea/idea-concept.md)  
> * 📄 [Complete Features Registry: Features/README.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/README.md)  
> * 📄 [Technical Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [Backup Architecture: offline-sync-s3-backup.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)  

---

## 1. Schema Overview

The database schema is engineered for fully autonomous mobile on-device execution (Offline-First) guaranteeing zero latency during cascading calculations ($\le 35$ ms) with seamless snapshot synchronization to Cloudflare R2 / S3 or a managed PostgreSQL cluster (Supabase).

* **Total Tables:** 18 primary relational entities + 1 SQLite FTS5 virtual table for full-text customer search (`clients_fts`).
* **Core Domains:**
  1. *User & Production Setup:* `users`, `bakery_settings`.
  2. *Pantry & Raw Material Price History:* `ingredients`, `ingredient_price_history`, `packaging_presets`.
  3. *Receipt OCR & Fuzzy Matching:* `receipt_scans`, `receipt_aliases`.
  4. *Confectionery Production (Sub-recipes and Desserts):* `sub_recipes`, `sub_recipe_items`, `desserts`, `dessert_components`, `dessert_images`.
  5. *Pastry CRM & Re-order Radar:* `clients`, `client_milestones`.
  6. *Orders & Payment Tracking:* `orders`, `order_items`.
  7. *Billing, Quotas & AI Telemetry:* `usage_events`, `ai_telemetry_logs`.

---

## 2. Entity Relationships

### 2.1. Structural Description of Relations
* **User Isolation:** Table `users` serves as root tenant. All operational tables include `user_id` with `ON DELETE CASCADE` for clean local sandbox isolation and multi-user sync.
* **Bakery Settings:** `bakery_settings` has a strict 1:1 relation with `users` and references the default packaging bundle via `default_packaging_preset_id` (`ON DELETE SET NULL`).
* **Pantry & Price History:** Each `ingredients` row can hold multiple `ingredient_price_history` records (`ON DELETE CASCADE`) recording inflation metrics. Historical purchase rows can optionally reference recognized receipts in `receipt_scans` (`ON DELETE SET NULL`).
* **Receipt Synonyms:** Table `receipt_aliases` maps abbreviated grocery POS receipt line items from OCR to a specific `ingredients.id` (`ON DELETE CASCADE`).
* **Culinary Sub-recipes:** `sub_recipes` comprises one or more rows in `sub_recipe_items` (`ON DELETE CASCADE`). Each item points to raw stock `ingredients.id` (`ON DELETE RESTRICT`) or to a nested sub-recipe `sub_recipes.id` (`ON DELETE RESTRICT`) guarded by DAG checks against cyclic recursion.
* **Multi-Layer Desserts:** `desserts` references a packaging preset `packaging_presets.id` (`ON DELETE SET NULL`). Dessert structure is assembled via `dessert_components` (`ON DELETE CASCADE`), where each row references either a sub-recipe `sub_recipes.id` (`ON DELETE RESTRICT`) or direct ingredient `ingredients.id` (`ON DELETE RESTRICT`) with strict `CHECK` constraints and layer uniqueness `(dessert_id, layer_order)`.
* **Media Gallery:** `dessert_images` links to `desserts.id` (`ON DELETE CASCADE`) with display sorting order and a cover flag `is_cover`.
* **CRM Client Book & Anniversaries:** `clients` holds contact info, medical allergy profiles, and LTV. Recurring calendar dates link via `client_milestones` (`ON DELETE CASCADE`). Fast searching is powered by FTS5 with database triggers.
* **Commercial Orders:** An `orders` record references customer `clients.id` (`ON DELETE RESTRICT`) and optionally dessert `desserts.id` (`ON DELETE SET NULL`). For single custom cakes, the dessert is referenced directly; for multi-item orders, items are detailed via `order_items` (`ON DELETE CASCADE`), while `orders` freezes the financial agreement snapshot (`cost_price_snapshot_rub`, `agreed_price_rub`).
* **Billing & Telemetry:** `usage_events` records creation events for ingredients, recipes, OCR scans, and PRO activations. `ai_telemetry_logs` audits latency and token consumption metrics for On-Device OCR and generative features.

---

### 2.2. ASCII Structure Diagram

```
                        ┌──────────────────┐
                        │      users       │
                        └────────┬─────────┘
                                 │ 1:1
                                 ├───► bakery_settings
                                 │
     ┌───────────────────────────┼───────────────────────────┐
     │ 1:N                       │ 1:N                       │ 1:N
┌────▼──────────┐         ┌──────▼────────┐           ┌──────▼────────┐
│  ingredients  │         │  sub_recipes  │           │   desserts    │
└────┬──────────┘         └──────┬────────┘           └──────┬────────┘
     │ 1:N                       │ 1:N                       │ 1:N
     ├───► price_history         │                           ├───► dessert_images
     │                           │                           │
     ├───► receipt_aliases       │                           │ 1:N
     │                           │                           ├───► dessert_components
     │                           │                           │            │
     │        N:1                │ 1:N                       │            │ N:1
     └───────◄───────────────────┼─────── sub_recipe_items   │            ├───► (sub_recipes)
                                 │                           │            │ N:1
                                 └───────────────────────────┼────────────┴───► (ingredients)
                                                             │
                                                             │ 1:N (Ordered in)
                        ┌──────────────────┐                 │
                        │     clients      │                 │
                        └────────┬─────────┘                 │
                                 │ 1:N                       │
                                 ├───► client_milestones     │
                                 │                           │
                                 │ 1:N                       ▼
                                 └─────────────────────►  orders
                                                             │ 1:N
                                                             └───► order_items

Additional system logs (isolated by user_id):
├── receipt_scans (OCR processing queue and results)
├── packaging_presets (Packaging bundle presets)
├── usage_events (Immutable billing and quota audit log)
└── ai_telemetry_logs (AI latency, token, and cost telemetry)
```

---

### 2.3. Mermaid Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| BAKERY_SETTINGS : configures
    USERS ||--o{ INGREDIENTS : owns
    USERS ||--o{ SUB_RECIPES : owns
    USERS ||--o{ DESSERTS : owns
    USERS ||--o{ CLIENTS : owns
    USERS ||--o{ ORDERS : manages
    USERS ||--o{ PACKAGING_PRESETS : creates
    USERS ||--o{ RECEIPT_SCANS : uploads
    USERS ||--o{ USAGE_EVENTS : logs
    USERS ||--o{ AI_TELEMETRY_LOGS : monitors

    INGREDIENTS ||--o{ INGREDIENT_PRICE_HISTORY : tracks
    INGREDIENTS ||--o{ RECEIPT_ALIASES : aliased_by
    INGREDIENTS ||--o{ SUB_RECIPE_ITEMS : used_in
    INGREDIENTS ||--o{ DESSERT_COMPONENTS : direct_item
    INGREDIENTS ||--o{ PACKAGING_PRESET_ITEMS : item_source

    SUB_RECIPES ||--|{ SUB_RECIPE_ITEMS : contains
    SUB_RECIPES ||--o{ DESSERT_COMPONENTS : composed_in

    PACKAGING_PRESETS ||--|{ PACKAGING_PRESET_ITEMS : contains
    PACKAGING_PRESETS ||--o{ DESSERTS : packaged_with
    PACKAGING_PRESETS ||--o| BAKERY_SETTINGS : default_pack

    DESSERTS ||--|{ DESSERT_COMPONENTS : assembled_from
    DESSERTS ||--o{ DESSERT_IMAGES : displayed_with
    DESSERTS ||--o{ ORDERS : ordered_in
    DESSERTS ||--o{ ORDER_ITEMS : specified_in

    CLIENTS ||--o{ CLIENT_MILESTONES : celebrates
    CLIENTS ||--o{ ORDERS : places

    ORDERS ||--o{ ORDER_ITEMS : contains
    RECEIPT_SCANS ||--o{ INGREDIENT_PRICE_HISTORY : sourced_from
```

---

## 3. Database Table Index

Adhering to project documentation standards ("One entity = one file"), each table is exhaustively specified in an individual file:

| № | Table Specification | Table Name | Entity Summary |
|:---:|:---|:---|:---|
| 01 | [01-users.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/01-users.md) | `users` | Pastry chef user accounts, multi-auth (Zero-Auth guest, VK, SMS), and subscription status |
| 02 | [02-bakery-settings.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/02-bakery-settings.md) | `bakery_settings` | Global economic presets (labor, overhead, tax, GOST SBP details, kitchen limits F-080) |
| 03 | [03-ingredients.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/03-ingredients.md) | `ingredients` | Raw material pantry catalog with unit cost (₽/g, ₽/ml, ₽/pc) and piece weight |
| 04 | [04-ingredient-price-history.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/04-ingredient-price-history.md) | `ingredient_price_history` | Chronological purchase audit and inflation tracking from store receipts |
| 05 | [05-receipt-scans.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/05-receipt-scans.md) | `receipt_scans` | Queue and processing status of On-Device ML Kit receipt OCR |
| 06 | [06-receipt-aliases.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/06-receipt-aliases.md) | `receipt_aliases` | Local synonym cache and fuzzy matcher between store receipts and pantry items |
| 07 | [07-sub-recipes.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/07-sub-recipes.md) | `sub_recipes` | Sub-recipe formulations (sponges, creams, confits) accounting for shrinkage and trimming |
| 08 | [08-sub-recipe-items.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/08-sub-recipe-items.md) | `sub_recipe_items` | Recipe item junction table with `item_order` (multi-stage addition) and DAG cycle protection |
| 09 | [09-desserts.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/09-desserts.md) | `desserts` | Finished showcase desserts, geometry, food cost, take-home earnings `pocket_income_rub` and `photo_uri` |
| 10 | [10-dessert-components.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/10-dessert-components.md) | `dessert_components` | Layer constructor (sub-recipe layers + direct pantry ingredients) |
| 11 | [11-dessert-images.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/11-dessert-images.md) | `dessert_images` | Media gallery of dessert photos, sliced views, and cover selection |
| 12 | [12-packaging-presets.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/12-packaging-presets.md) | `packaging_presets` (+ `packaging_preset_items`) | Packaging bundle library and normalized packaging item specifications |
| 13 | [13-clients.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/13-clients.md) | `clients` | Pastry CRM, allergy passport, LTV, nullable phone, and sanitized TypeScript FTS5 search |
| 14 | [14-client-milestones.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/14-client-milestones.md) | `client_milestones` | Customer family anniversaries and birthdays for proactive repeat sales |
| 15 | [15-orders.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/15-orders.md) | `orders` | Order book, lifecycle stages (+ alias `baking`), SBP deposits, `is_fully_paid`, unique order numbers |
| 16 | [16-order-items.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/16-order-items.md) | `order_items` | Secondary order items and accessories (cupcakes, toppers, candles) |
| 17 | [17-usage-events.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/17-usage-events.md) | `usage_events` | Immutable billing and quota usage event log for tier restrictions |
| 18 | [18-ai-telemetry-logs.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/18-ai-telemetry-logs.md) | `ai_telemetry_logs` | Performance and cost telemetry for AI modules (OCR, STT, copywriting) |

---

## 4. Migration Order (Table Dependencies)

Due to foreign key dependencies, Drizzle ORM migrations execute strictly in the following topological sequence:

```
Phase 1 (Core Authentication and Constants):
  1. users
  2. packaging_presets (required for default reference in settings)
  3. bakery_settings (references users and packaging_presets)

Phase 2 (Pantry & Receipt Recognition):
  4. ingredients (references users)
  5. packaging_preset_items (references packaging_presets and ingredients)
  6. receipt_scans (references users)
  7. ingredient_price_history (references ingredients and receipt_scans)
  8. receipt_aliases (references ingredients)

Phase 3 (Sub-recipes & Desserts):
  9. sub_recipes (references users)
  10. sub_recipe_items (references sub_recipes and ingredients)
  11. desserts (references users and packaging_presets)
  12. dessert_components (references desserts, sub_recipes, and ingredients)
  13. dessert_images (references desserts)

Phase 4 (CRM Module & Orders):
  14. clients (references users)
  15. client_milestones (references clients)
  16. orders (references users, clients, desserts)
  17. order_items (references orders and desserts)

Phase 5 (Audit Logs, Telemetry & Full-Text Search):
  18. usage_events (references users)
  19. ai_telemetry_logs (references users)
  20. clients_fts (SQLite FTS5 virtual table synchronized via Raw SQL triggers)
```

---

## 5. Architectural Standards and Engineering Guidelines

1. **UUIDs as TEXT and Primary Key Generation:**
   * *Decision:* Primary keys use standard UUID v4 (`id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16))))`), and in TypeScript Drizzle ORM schemas strictly: `id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID())`.
   * *Rationale:* Vital for Offline-First operation. Record creation happens on-device without contacting a remote server, eliminating ID collision risks during synchronization.
2. **Standardized ISO-8601 UTC Timestamps:**
   * *Decision:* All `created_at`, `updated_at`, `due_date`, `purchase_date`, and `settled_at` columns adhere to canon format `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`.
   * *Rationale:* Eliminates client time-zone skew, guarantees lexicographical SQL sorting, and simplifies cross-platform date parsing.
3. **Monetary Representation, Rounding Precision (2 & 4 decimals), and Retail Price (50 ₽ increments):**
   * *Decision:* Monetary fields store as `REAL` (`real()` in Drizzle) with strict architectural boundaries:
     - **Raw Material Unit Cost (`cost_per_unit`):** Stored to 4 decimal places (e.g. `0.1850` ₽/g or `0.0750` ₽/g). This prevents margin loss on micro-doses (3 g pectin, 1 g salt, 15 g sugar).
     - **Totals for Orders, Estimates, Cost Prices, and Per-Kg Pricing:** Strictly rounded to 2 decimal places ($\frac{\text{Math.round}(x \times 100)}{100}$ in TypeScript and `ROUND(SUM(...), 2)` in SQLite), eliminating IEEE 754 floating-point artifacts (e.g. `3499.9999999999995 ₽`).
     - **Client Retail Cake Price (`recommended_selling_price_rub`):** Rounded up to 50 ₽ increments according to F-007 / VF-006 (AC-3): `Math.ceil(rawPrice / 50) * 50`.
4. **Mold Geometry & Scaling Proportions (Pan Scaler):**
   * *Decision:* Table `desserts` supports round, square, and rectangular molds (`shape_type`: `'round'`, `'square'`, `'rectangle'`), diameter (`base_diameter_cm`), width, and length (`base_width_cm`, `base_length_cm`).
   * *DDL Constraint:* Constraint `check_dessert_geometry` validates dimensions:
     - For `'round'`: `base_diameter_cm > 0`
     - For `'square'`: `base_width_cm > 0`
     - For `'rectangle'`: `base_width_cm > 0 AND base_length_cm > 0`
   * *Rationale:* Prevents division by zero and scaling distortions ($k = \frac{S_2}{S_1}$) when resizing rectangular baking tins.
5. **Culinary Loss Accounting in Sub-recipes (Zero Double-Counting):**
   * *Decision:* Sub-recipe batch cost $C_{total}$ equals the exact sum of raw ingredient costs. Oven shrinkage (`bake_loss_pct`) and trimming (`trim_loss_pct`) reduce net output mass ($output\_net\_weight\_g$), naturally elevating cost per 100 g ($cost\_per\_100g\_rub$) without doubling financial expense.
6. **Financial Sanity Guards (CHECK Margin + Tax):**
   * *Decision:* Constraint `check_dessert_margin_tax` (`targetMarginPercent >= 0 AND taxRatePercent >= 0 AND (targetMarginPercent + taxRatePercent) < 100`) ensures validity of reverse pricing:
     $$P = \frac{C}{1 - \frac{M + T}{100}}$$
     where $C$ is cost price, $M$ is margin %, and $T$ is tax %.
7. **Cascading Packaging Repricing via `ingredient_id`:**
   * *Decision:* Preset items in `packaging_presets.items_breakdown_json` can reference `ingredient_id`.
   * *Rationale:* Updating box or board prices updates packaging presets and all linked cakes in 1 click.
8. **Freezing Cost and Titles in Orders (`dessert_title_snapshot`, `cost_price_snapshot_rub`):**
   * *Decision:* Tables `orders` and `order_items` freeze snapshots of product title (`dessert_title_snapshot`), cost price (`cost_price_snapshot_rub`), and agreed selling price.
   * *Rationale:* Protects historical profit reports (F-076). If a dessert is deleted in the future (`orders.dessert_id` set to `NULL` via `ON DELETE SET NULL`) or ingredient costs change, the order retains its original terms.
9. **Offline Payment QR Generation per GOST R 56042-2014 (VF-010 / F-011):**
   * *Decision:* `bakery_settings` includes `bank_account` (20 digits) and `bank_bic` (9 digits) alongside `sbp_phone` and `sbp_recipient_name`.
   * *Rationale:* Russian banking standards require `PersonalAcc`, `BIC`, and `Name` for merchant-less QR transfers, enabling offline QR generation in basement kitchens without network connectivity.
10. **Kitchen Daily Workload Limits (F-080):**
    * *Decision:* `bakery_settings` incorporates production limits: `max_daily_orders`, `max_daily_weight_kg`, `track_labor_hours_enabled`, and `max_daily_labor_hours`.
    * *Rationale:* Calendar integration (F-038) warns the baker when refrigerator capacity or daily baking weight limits are exceeded.
11. **Soft Delete (`is_archived` / `deleted_at`) & Foreign Key Safety:**
    * *Decision:* Ingredients, sub-recipes, desserts, and clients employ soft deletion. `ON DELETE RESTRICT` protects recipes from broken references, while `orders.dessert_id` applies `ON DELETE SET NULL`.
12. **Quota Tracking via Append-Only Logs (`usage_events`):**
    * *Decision:* Free tier quotas (up to 20 pantry ingredients, up to 5 desserts) are counted from active records (`WHERE is_archived = 0 AND deleted_at IS NULL`) and recorded in an append-only event log.
13. **FTS5 Full-Text Search and Native Triggers:**
    * *Decision:* The `clients_fts` index is synchronized via SQLite native triggers (`AFTER INSERT`, `AFTER UPDATE`, `AFTER DELETE`), filtering soft-deleted records (`deleted_at IS NOT NULL`). FTS5 is deployed via Raw SQL migrations in Expo SQLite.
14. **Strict DDL Validation and Drizzle ORM Typing:**
    * *Decision:* All indexes are declared via `sqliteTable` callbacks, and validation rules use helper `check('name', sql`...`)`.
15. **Mandatory Foreign Key Enforcement (`PRAGMA foreign_keys = ON`):**
    * *Decision:* On every Expo SQLite connection initialization (`openDatabaseAsync`), `PRAGMA foreign_keys = ON;` executes unconditionally.
    * *Rationale:* SQLite disables foreign keys by default; this directive guarantees referential integrity.
16. **Partial Unique Indexes for Soft-Deleted Tables:**
    * *Decision:* Unique indexes on soft-deleted tables (`idx_clients_user_phone` in `clients`, `idx_orders_user_order_number` in `orders`) are created with `.where(sql`deleted_at IS NULL`)`.
    * *Rationale:* Prevents false collision errors when re-creating a contact or order number previously soft-deleted.
17. **Multi-Stage Ingredient Addition (`item_order` in `sub_recipe_items`):**
    * *Decision:* Uniqueness constraint `UNIQUE(sub_recipe_id, ingredient_id)` replaced with step uniqueness `UNIQUE(sub_recipe_id, item_order)`.
    * *Rationale:* Allows pastry chefs to add the same raw material (sugar, butter) across multiple preparation steps.
18. **Drag-and-Drop Layer Reordering Safety:**
    * *Decision:* Layer updates in `dessert_components` execute within a transaction utilizing temporary negative shifts (`UPDATE dessert_components SET layer_order = -layer_order ...`).
    * *Rationale:* Prevents intermittent violations of `UNIQUE(dessert_id, layer_order)`.
19. **Single Source of Truth in Orders (`orders` vs `order_items`):**
    * *Decision:* Field `orders.dessert_id` acts as a shortcut for single-cake orders. For multi-item orders, `orders.dessert_id` can be `NULL` while items are itemized in `order_items`.
20. **Client Outstanding Balance Tracking (`clients.outstanding_debt_rub`):**
    * *Decision:* In the client card, `outstanding_debt_rub` tracks unpaid balances across active orders (F-042, F-065).
21. **Ingredient Piece Weight (`piece_weight_g`) & Raw Batter Mass ($M_{\text{raw}}$):**
    * *Decision:* Added `piece_weight_g` to `ingredients`. In sub-recipe calculations, piece units scale to grams:
      $$M_{\text{raw\_item}} = \begin{cases} \text{gross\_weight\_g} \times \text{coalesce}(piece\_weight\_g, 55.0), & unit\_type = 'pcs' \\ \text{gross\_weight\_g}, & unit\_type \in \{'g', 'ml'\} \end{cases}$$
    * *Rationale:* Adding 3 eggs and 150 g flour yields 315 g raw batter mass instead of flawed 153 g.
22. **Relational Packaging Preset Items (`packaging_preset_items`):**
    * *Decision:* Normalized into table `packaging_preset_items` with foreign key `ingredient_id REFERENCES ingredients(id) ON DELETE RESTRICT`. Field `packaging_presets.items_breakdown_json` acts as a fast denormalized UI cache.
    * *Rationale:* Prevents accidental deletion of active packaging components and maintains relational integrity.
23. **DAG Cyclic Recursion Guard:**
    * *Decision:* Service layer runs Depth-First Search (DFS) when saving nested sub-recipes to ensure directed acyclic graph (DAG) validity.
    * *Rationale:* Prevents stack overflows and infinite loops ($A \to B \to A$) during recursive cost calculation.
24. **Standardized Payment Flag (`is_fully_paid`):**
    * *Decision:* Standardized as `is_fully_paid` across all specifications and Drizzle schemas in AI Docs and V1 MVP.
25. **Take-Home Net Income Metric (`pocket_income_rub`):**
    * *Decision:* Introduced transparent metric `pocket_income_rub = labor_cost_rub + net_profit_rub`.
    * *Rationale:* Reflects total take-home earnings of a solo pastry chef (labor hours + net business profit).
26. **Sanitized TypeScript FTS5 Phone Search:**
    * *Decision:* Fixed `+` prefix in UI and sanitized search query in TypeScript to prevent FTS5 crashes on reserved characters.
27. **Backward Compatibility with V1 MVP (`photo_uri`):**
    * *Decision:* Retained `photo_uri` in `desserts` alongside `dessert_images` gallery.
    * *Rationale:* Guarantees seamless data migration from V1 MVP into AI Docs without losing cover photos.
28. **Canonical 8-Stage Order Lifecycle Status (F-039 / VF-011):**
    * *Decision:* Standardized across 8 stages:
      `'inquiry'` (Заявка) $\to$ `'confirmed'` (Бронь / задаток 50%) $\to$ `'baking'` (Выпечка бисквитов D-2) $\to$ `'stabilization'` (Стабилизация начинки D-1) $\to$ `'decorating'` (Декор D-Day) $\to$ `'ready'` (В коробке в холодильнике) $\to$ `'delivered'` (Выдан, расчет закрыт) / `'cancelled'` (Отменен).
29. **V1 MVP $\to$ AI Docs Transactional Migration Protocol (8 $\to$ 18 Tables):**
    * *Strict Subset Principle:* Difference in table count is intentional scoping: V1 MVP is a lightweight local calculator; AI Docs is an enterprise offline-first CRM with receipt OCR and telemetry.
    * *Compatibility Guarantees:* V1 MVP tables carry `user_id DEFAULT 'local_user'`. AI Docs preserves `client_name`, `client_phone`, `packaging_preset_code`, and `photo_uri`.
    * *Transactional Migration Steps:*
      1. Create `users` record (`id = 'local_user'`, `auth_provider = 'guest'`).
      2. Migrate `bakery_settings` and `ingredients` (initializing `ingredient_price_history`).
      3. Migrate `sub_recipes` and `sub_recipe_items`.
      4. Populate `packaging_presets` and `packaging_preset_items`, linking `desserts.packaging_preset_id`.
      5. Migrate `desserts` and `dessert_components`.
      6. Extract unique `(client_name, client_phone)` pairs into `clients`, updating `orders.client_id`.
      7. Migrate orders into `orders` preserving financial snapshots (`agreed_price_rub`, `cost_price_snapshot_rub`) and generating `order_items`.
      8. Transfer event logs into `usage_events`.
    * Ensures 100% data preservation without destructive DDL actions.
