# Database Schema: «BakeCost Pro» (V1 MVP Architecture)

> **Status:** ✅ Approved V1 MVP Database Specification  
> **Date:** October 2026 (Synchronized: bakery_settings, layer_order, PRAGMA foreign keys)  
> **DBMS:** Expo SQLite (WAL Mode, synchronous) + Drizzle ORM  
> **Section:** Develop / Data Base (V1 MVP)  
> **Methodology:** Radical scope reduction (scoping out 88 non-essential features to release the 12 core features VF-01—VF-12 within 2–3 weeks).  
> **Related Documents:**  
> * 📄 [V1 MVP Concept: Marketing/Idea/idea-concept.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Marketing/Idea/idea-concept.md)  
> * 📄 [Core Features Registry: Features/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/README.md)  
> * 📄 [V1 Technical Stack: Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [V1 Screens Map: Screens/Readme.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/Readme.md)  

---

## 1. Overview (V1 MVP Schema Architecture)

The V1 MVP database is architected around the core principle of **«Absolute autonomy, sub-35ms cascading recalculation, and seamless cloud migration»**. It deliberately excludes heavy remote user schemas, background receipt OCR, and voice processing. The primary objective is sub-800ms cold boot on entry-level Android devices, deterministic cost freezing, and instant recipe recalculations in $<35$ ms whenever butter price is modified in «Кладовая».

* **Total Tables:** 8 compact relational entities.
* **Key Entities:**
  1. `bakery_settings` — Singleton configuration for the bakery (labor rate 400 ₽/h, 4% NPD tax, 280 ₽ packaging bundle, SBP phone number, Kitchen Guard).
  2. `ingredients` — Pantry inventory (30 baseline ingredients for Autumn 2026 + custom ingredients; units: g, ml, pcs, m, with piece weight `piece_weight_g`).
  3. `sub_recipes` & `sub_recipe_items` — Sub-recipes categorized by type (`category`: `sponge`, `cream`, etc.) with dynamic shrinkage/trim coefficients (0.0% DB default, 10%/12% UI presets for sponge cakes) and raw batch mass formula $M_{\text{raw}}$ taking egg piece weights into account.
  4. `desserts` & `dessert_components` — Showcase catalog with margin slider (30%..70%), geometric validation, and layered assembly (`layer_order`).
  5. `orders` — Chronological order journal with agreed weight (`cake_weight_kg`), optional client phone (`client_phone`), immutable price snapshots, SBP 50% deposit tracking, and cancellation status (`cancelled`).
  6. `usage_events` — Free tier quota auditing (up to 20 ingredients, up to 5 desserts).

---

## 2. Entity Relationship (V1 MVP Relationships)

### 2.1. Textual Description of Relationships
* **Autonomous Settings:** The `bakery_settings` table stores the local pastry chef configuration on the device.
* **Cloud-Ready Isolation (`user_id`):** Every table incorporates a `user_id DEFAULT 'local_user'` column. This enables future cloud synchronization without schema refactoring.
* **Sub-recipe Formulations & Multi-stage Input:** The `sub_recipes` table is linked to `ingredients` via the join table `sub_recipe_items` with a unique ordering index `UNIQUE(sub_recipe_id, item_order)`. This allows adding the same ingredient at multiple preparation stages (e.g. sugar in egg yolks and in meringue). Ingredient deletion is protected via `ON DELETE RESTRICT`.
* **Layer-by-Layer Dessert Assembly:** A finished product in `desserts` is assembled from sub-recipes and direct ingredients via `dessert_components` with a unique layer constraint `(dessert_id, layer_order)`. Deletion of child sub-recipes and raw ingredients is blocked via `ON DELETE RESTRICT`.
* **Order Journal:** An entry in `orders` references `desserts.id` (`ON DELETE SET NULL`, nullable for bespoke non-catalog orders). Supports optional client phone for messenger-originated requests, cake weight `cake_weight_kg`, standardized lifecycle statuses (`inquiry`..`cancelled`), and a partial unique index `WHERE deleted_at IS NULL`.
* **Quota Auditing:** The `usage_events` table tracks resource creation events to securely enforce free-tier usage boundaries.

---

### 2.2. ASCII Architecture Diagram of V1 MVP Database

```
   ┌──────────────────┐
   │ bakery_settings  │ (Singleton: labor rate, overheads, SBP, Keep-Awake, user_id)
   └──────────────────┘

   ┌──────────────────┐
   │   ingredients    │ (Pantry: 30 seeded essentials + custom, 7 categories, user_id)
   └────────┬─────────┘
            │ 1:N
            │
            │ N:1
   ┌────────▼─────────┐
   │ sub_recipe_items │ (Ingredient weights, UNIQUE(recipe, item_order))
   └────────▲─────────┘
            │ N:1
            │
            │ 1:N
   ┌────────┴─────────┐
   │   sub_recipes    │ (Sub-recipes: cost_per_100g, bake loss +10%, trim +12%, user_id)
   └────────┬─────────┘
            │ 1:N
            │
            │ N:1
   ┌────────▼───────────┐
   │ dessert_components │ (Dessert layers, UNIQUE(dessert, layer_order))
   └────────▲───────────┘
            │ N:1
            │
            │ 1:N
   ┌────────┴─────────┐
   │     desserts     │ (Showcase: target margin, labor_cost, pocket_income, CHECK(geom > 0))
   └────────┬─────────┘
            │ 1:N (0..1 optional)
            │
            │ N:1
   ┌────────▼─────────┐
   │      orders      │ (Order journal: frozen quotes, SBP deposit, UNIQUE active #)
   └──────────────────┘

   ┌──────────────────┐
   │   usage_events   │ (Quota tracker: up to 20 ingredients, up to 5 desserts, user_id)
   └──────────────────┘
```

---

### 2.3. Mermaid Entity-Relationship Diagram V1 MVP

```mermaid
erDiagram
    INGREDIENTS ||--o{ SUB_RECIPE_ITEMS : "used in"
    SUB_RECIPES ||--|{ SUB_RECIPE_ITEMS : "composed of"
    SUB_RECIPES ||--o{ DESSERT_COMPONENTS : "included in"
    INGREDIENTS ||--o{ DESSERT_COMPONENTS : "direct layer in"
    DESSERTS ||--|{ DESSERT_COMPONENTS : "assembled from"
    DESSERTS ||--o{ ORDERS : "ordered in"

    BAKERY_SETTINGS {
        string id PK
        string user_id
        string bakery_name
        float labor_hourly_rate_rub
        float kitchen_overhead_percent
        float default_tax_rate_percent
        float default_margin_percent
        float default_packaging_cost_rub
        string sbp_phone
        string sbp_bank_name
        string sbp_recipient_name
        string bank_account
        string bank_bic
        string currency
        boolean enable_keep_awake
        datetime created_at
        datetime updated_at
    }

    INGREDIENTS {
        string id PK
        string user_id
        string name
        float package_weight_or_quantity
        float package_price_rub
        float piece_weight_g
        float cost_per_unit
        string unit_type
        string category
        boolean is_archived
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    SUB_RECIPES {
        string id PK
        string user_id
        string name
        string category
        float cost_per_100g_rub
        float bake_loss_pct
        float trim_loss_pct
        float output_net_weight_g
        float computed_cost_rub
        boolean is_archived
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    SUB_RECIPE_ITEMS {
        string id PK
        string user_id
        string sub_recipe_id FK
        string ingredient_id FK
        int item_order
        float gross_weight_g
        float computed_cost_rub
        datetime created_at
        datetime updated_at
    }

    DESSERT_COMPONENTS {
        string id PK
        string user_id
        string dessert_id FK
        string component_type
        string sub_recipe_id FK
        string ingredient_id FK
        int layer_order
        float quantity_g_or_units
        float computed_cost_rub
        datetime created_at
        datetime updated_at
    }

    DESSERTS {
        string id PK
        string user_id
        string name
        string category
        string shape_type
        float base_diameter_cm
        float base_width_cm
        float base_length_cm
        float base_weight_kg
        float weight_buffer_g
        string packaging_preset_code
        float packaging_cost_rub
        float custom_decor_cost_rub
        float labor_hours
        float labor_cost_rub
        float overhead_cost_rub
        float tax_rate_percent
        float target_margin_percent
        float calculated_cost_price_rub
        float previous_cost_price_rub
        float recommended_selling_price_rub
        float selling_price_per_kg_rub
        float net_profit_rub
        float pocket_income_rub
        string photo_uri
        string flavor_description
        datetime last_repriced_at
        boolean is_archived
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    ORDERS {
        string id PK
        string user_id
        string order_number
        string client_name
        string client_phone
        string dessert_id FK
        string dessert_title_snapshot
        float cake_weight_kg
        datetime due_date
        float agreed_price_rub
        float cost_price_snapshot_rub
        float deposit_required_rub
        float deposit_paid_rub
        boolean is_deposit_paid
        datetime deposit_paid_at
        float final_payment_rub
        boolean is_fully_paid
        datetime settled_at
        string status
        string decor_notes
        string cancellation_reason
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    USAGE_EVENTS {
        string id PK
        string user_id
        string event_type
        string resource_id
        string metadata_json
        datetime created_at
    }
```

---

## 3. V1 MVP Table Index

Each entity in V1 MVP is documented in a dedicated file:

| # | Table Specification File | Table Name | Purpose in V1 MVP |
|:---:|:---|:---|:---|
| 01 | [01-bakery-settings.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/01-bakery-settings.md) | `bakery_settings` | Global bakery defaults (labor rate, 4% tax, 280 ₽ packaging, SBP phone, Kitchen Guard) |
| 02 | [02-ingredients.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/02-ingredients.md) | `ingredients` | 30 seeded essentials for Autumn 2026, 7 categories (g, ml, pcs, m) with piece weight `piece_weight_g` |
| 03 | [03-sub-recipes.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/03-sub-recipes.md) | `sub_recipes` | Sub-recipes with `cost_per_100g_rub`, bake loss (10%), and dome trimming loss (12%) |
| 04 | [04-sub-recipe-items.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/04-sub-recipe-items.md) | `sub_recipe_items` | Links ingredients to sub-recipes with multi-stage input support (`item_order`) |
| 05 | [05-desserts.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/05-desserts.md) | `desserts` | Showcase (cakes, bento, cheesecakes, tarts), revenue including labor (`pocket_income_rub`), geometry |
| 06 | [06-dessert-components.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/06-dessert-components.md) | `dessert_components` | Layered dessert assembly from sub-recipes and direct raw ingredients (`layer_order`) |
| 07 | [07-orders.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/07-orders.md) | `orders` | Deadline calendar, frozen quote snapshots, unified statuses (`inquiry`..`cancelled`), SBP QR |
| 08 | [08-usage-events.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/08-usage-events.md) | `usage_events` | Quota audit for free tier (20 ingredients, 5 desserts) and PRO paywall trigger with `metadata_json` |

---

## 4. Migration Order (V1 MVP DDL Execution Flow)

Tables must be created in strict topological order respecting `FOREIGN KEY` constraints:

```
1. bakery_settings (no foreign keys)
2. ingredients (no foreign keys)
3. sub_recipes (no foreign keys)
4. sub_recipe_items (references sub_recipes and ingredients, unique index)
5. desserts (no foreign keys)
6. dessert_components (references desserts, sub_recipes and ingredients, unique layer index)
7. orders (references desserts optionally)
8. usage_events (autonomous quota log)
```

---

## 5. Architectural Decisions & Engineering Standards V1 MVP

1. **Mandatory Foreign Key Enforcement (`PRAGMA foreign_keys = ON`):**
   * *Decision:* Unconditionally call `PRAGMA foreign_keys = ON;` on every SQLite connection initialization (`openDatabaseAsync`).
   * *Rationale:* In Expo SQLite, foreign key constraints are disabled by default. This directive ensures `ON DELETE RESTRICT` integrity rules prevent accidental deletion of referenced ingredients.
2. **100% Alignment with AI Docs Target Architecture:**
   * Configuration entity is named `bakery_settings` and desserts entity is `desserts`. Columns `calculated_cost_price_rub`, `computed_cost_rub`, `gross_weight_g`, `cost_per_100g_rub`, and `kitchen_overhead_percent` are identical.
3. **Layer-by-Layer Assembly & Repeating Layers (`layer_order`):**
   * Instead of a rigid `UNIQUE(dessert, sub_recipe)` constraint, the schema uses `UNIQUE(dessert, layer_order)`, allowing bakers to stack multi-tier cakes repeating the same sponge cake or cream at different heights.
4. **Direct Ingredient Support in Desserts:**
   * The `dessert_components` table accommodates both sub-recipes (`sub_recipe_id`) and direct ingredients (`ingredient_id`), safeguarded by a `CHECK` constraint.
5. **Pan Geometry Validation (Pan Scaler):**
   * The `desserts` table enforces triple geometry constraints: circle (`base_diameter_cm > 0`), square (`base_width_cm > 0`), and rectangle (`base_width_cm > 0 AND base_length_cm > 0`), plus `CHECK (base_weight_kg > 0)` to prevent `NaN` or division by zero in scaling formulas.
6. **Culinary Loss Formula (VF-004):**
   * Net output weight is calculated via: $\text{output\_net} = M_{\text{raw}} \times (1 - \text{bake\_loss}/100) \times (1 - \text{trim\_loss}/100)$.
7. **Financial Pricing Model (VF-006):**
   * Selling price formula: $P_{\text{retail}} = \text{Cost} / (1 - \text{Margin} - \text{Tax})$, protecting self-employed income from margin dilution. The constraint `CHECK (target_margin_percent >= 0 AND tax_rate_percent >= 0 AND target_margin_percent + tax_rate_percent < 100)` guards against zero-division and negative taxes.
8. **Strict Financial Rounding (2 decimals), Unit Costing (4 decimals), and Retail Price (50 ₽ step):**
   * Ingredient unit cost is preserved up to 4 decimal places (0.1850 ₽/g).
   * Total prime cost (`calculated_cost_price_rub`), NPD tax, order quotes, and price per kg (`selling_price_per_kg_rub`) are rounded strictly to 2 decimal places (`ROUND(..., 2)`).
   * Recommended retail dessert price `recommended_selling_price_rub` is rounded up to the nearest 50 ₽ per VF-006 (AC-3): `Math.ceil(rawPrice / 50) * 50`.
9. **Timestamp and Identifier Standards:**
   * Primary keys across all Drizzle ORM schemas are generated in TypeScript via `id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID())` following RFC 4122.
   * Timestamps are stored in ISO-8601 UTC via `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`.
10. **Offline SBP / GOST QR Generation (VF-010):**
    * The `bakery_settings` table includes `bank_account`, `bank_bic`, and `sbp_recipient_name` for offline generation of the Russian national payment QR standard GOST R 56042-2014 (`ST00012`).
11. **Order History Protection & Balance Tracking (VF-011):**
    * In `orders`, `dessert_title_snapshot` protects historical records when a catalog dessert is deleted (`ON DELETE SET NULL`). Fields `deposit_required_rub`, `deposit_paid_rub`, `is_fully_paid`, `final_payment_rub`, and `settled_at` provide unambiguous deposit and final payment tracking.
12. **Piece Weight of Ingredients (`piece_weight_g`) & Raw Batch Mass ($M_{\text{raw}}$):**
    * When using piece-based ingredients (Grade C1 eggs — 55 g, apples — 120 g), summing 3 eggs and 150 g flour yields 315 g raw mass rather than a distorted 153 g:
      $$M_{\text{raw\_item}} = \begin{cases} \text{gross\_weight\_g} \times \text{coalesce}(piece\_weight\_g, 55.0), & unit\_type = 'pcs' \\ \text{gross\_weight\_g}, & unit\_type \in \{'g', 'ml'\} \end{cases}$$
13. **Sub-recipe Categories & Safe Defaults (0% DB default):**
    * The `sub_recipes` table contains a `category` column (`sponge`, `cream`, `confit`, `caramel`, `crunch`, `syrup`, `other`). Database default loss percentages are strictly `0.0%` so creams and mousses do not deduct an arbitrary 22% weight. Loss presets (10% bake loss, 12% trim) are applied by the UI layer exclusively for `sponge`.
14. **Multi-Stage Ingredient Input (`item_order` in `sub_recipe_items`):**
    * Replaced the restrictive `UNIQUE(sub_recipe_id, ingredient_id)` constraint with `UNIQUE(sub_recipe_id, item_order)`, enabling pastry chefs to add sugar or butter at different preparation stages (in yolks, in meringue, in soaking syrup).
15. **Pocket Revenue Metric (`pocket_income_rub`):**
    * Replaced ambiguous terms with the clear metric "take-home income including labor":
      $$\text{pocket\_income\_rub} = \text{labor\_cost\_rub} + \text{net\_profit\_rub}$$
    * Reflects total income for a solo pastry chef (paid labor hours + net entrepreneurial profit).
16. **Partial Unique Indexes with `WHERE deleted_at IS NULL`:**
    * In `orders`, the index `idx_v1_orders_user_order_number` specifies `.where(sql'deleted_at IS NULL')`, preventing conflicts if an active order reuses a deleted order number.
17. **Canonical 8-Stage Production Status Flow (VF-011 / F-039):**
    * Standardized order lifecycle statuses:
      `'inquiry'` (Заявка) $\to$ `'confirmed'` (Бронь / задаток 50%) $\to$ `'baking'` (Выпечка D-2) $\to$ `'stabilization'` (Стабилизация D-1) $\to$ `'decorating'` (Декор D-Day) $\to$ `'ready'` (В коробке в холодильнике) $\to$ `'delivered'` (Выдан, расчет закрыт) / `'cancelled'` (Отменен).
    * Status `'baking'` marks the tangible start of kitchen production.
18. **Seamless Transactional Migration Bridge to AI Docs Target Schema (8 $\to$ 18 Tables):**
    * V1 MVP is a strict subset of the AI Docs database.
    * All tables include `user_id DEFAULT 'local_user'`. Snapshots `client_name` and `client_phone` in `orders`, packaging preset `packaging_preset_code`, and cover image `photo_uri` in `desserts` are retained as a backward-compatibility bridge.
    * Step-by-step migration from V1 MVP to full AI Docs schema:
      1. Create system profile in `users` (`id = 'local_user'`, `auth_provider = 'guest'`).
      2. Migrate `bakery_settings` and `ingredients` (inserting initial record in `ingredient_price_history`).
      3. Migrate `sub_recipes` and join table `sub_recipe_items`.
      4. Create packaging bundles in `packaging_presets` and `packaging_preset_items`, linking to `desserts.packaging_preset_id`.
      5. Migrate `desserts` and layered recipes `dessert_components`.
      6. Extract unique `(client_name, client_phone)` pairs from `orders` into `clients` CRM, updating `orders.client_id`.
      7. Migrate orders into `orders`, preserving financial snapshots (`agreed_price_rub`, `cost_price_snapshot_rub`) and generating `order_items`.
      8. Migrate audit trail to `usage_events`.
    * Guarantees zero data loss and flawless transactional integrity.
