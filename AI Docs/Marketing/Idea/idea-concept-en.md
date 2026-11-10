# Product Concept & Technical Specification: «BakeCost Pro» (Bakery & Cake Costing)

> **Status:** MVP Concept, Architecture & PRD  
> **Date:** September 2026  
> **Target Platform:** Android (Google Play / RuStore)  
> **Target Audience:** Home bakers, confectioners, craft chocolatiers, micro-pastry chefs (Prosumer)  
> **Financial Goal:** 50,000 – 100,000 RUB/month (~$550 – $1,100/mo) net recurring profit (250–500 active paying subscribers at 200 RUB/mo)  
> **Development Model:** Vibe Coding (Solo founder, 1.5–2 hours per day)

---

## 1. Project Passport & Executive Summary

### 1.1. Product Essence
**BakeCost Pro** is a specialized mobile application for self-employed confectioners, home bakers, and micro-pastry shops. It automates exact food costing calculations by factoring in hidden culinary overheads (baking shrinkage/evaporation, trimming and leveling waste, packaging kits, kitchen utilities, taxes, manual labor hours) and shields the baker’s margins against raw ingredient inflation through one-click, cascading recipe repricing.

### 1.2. The Core Problem (Pain Point) in September 2026
* **Ingredient Price Volatility:** Between 2024 and 2026, market prices for essential confectionery raw goods (cocoa beans, Belgian chocolate, 82.5% butter, mascarpone, 33% whipping cream) surged and continue to fluctuate sharply. When butter price jumps by 30%, a solo baker with 25–40 signature desserts lacks the time to manually update desktop spreadsheets, continuing to sell outdated recipes at an operational loss.
* **Hidden Production Losses:** Up to 70% of emerging craft bakers fail to account for:
  1. Technological baking losses (sponge cake moisture evaporation of 10–12%, crust leveling and trimming waste of 12–15%);
  2. Packaging overhead (heavy-duty 3.2mm cake board, transparent display box, satin ribbon, branding sticker, kraft carrier bag add 200–400 RUB to every single cake);
  3. Manual labor (bakers calculate raw groceries only, inadvertently working for less than 100 RUB/hour).
* **Deficiencies in Existing Competitors:** Current offerings on Google Play (*My Cake Calculator*, *Flour & Order*, *CakeManager*, *Cake&Cost*) are either overloaded with complex enterprise CRM calendars that are frustrating to use during active cooking, haven't updated their UI since 2018, or lack instant cascading recalculation when an ingredient's purchase price changes.

### 1.3. Unique Value Proposition (UVP)
1. **«Smart Pantry with Cascading Repricing»:** When the retail price of butter is updated in the Pantry, the engine instantly recalculates prime costs and profit margins across the entire catalog in 1 second, alerting the baker: *«Warning: Margin on "Snickers Cake" dropped by 12%. Recommended selling price: 2,400 RUB/kg (+200 RUB)»*.
2. **Built-in Kitchen Presets:** The user does not need formal food tech training — standard sponge shrinkage factors, cake pan scaling formulas (converting 16cm to 20cm/22cm forms), and pre-bundled packaging kits are integrated out of the box.
3. **Instant WhatsApp / Telegram Client Quote Generator:** In one tap, produces an aesthetic graphic card or formatted message for clients: photo, flavor description, target weight, final cost, deposit requirement, and delivery date.

---

## 2. Market Analysis & Target Audience

### 2.1. Market Sizing (Russia & CIS)
* **Total Self-Employed Individuals (Federal Tax Service, 2026):** >17.2 million people.
* **Home Confectionery & Bakery Niche Statistics:**
  * Active listings on major marketplaces/classifieds (Avito, Yula for "Custom cakes"): **60,000 – 80,000 active makers**.
  * Registered local merchant storefronts on Flowwow (specialty desserts, confectionery): **~15,000+**.
  * Aggregated active subscriber base in baker communities (VK, Telegram): **~300,000 users**.
* **Serviceable Obtainable Market (SOM):** The core active commercial audience baking on order 3+ times a week is **approximately 80,000 – 120,000 individuals**.
* **Market Share Required to Hit the Financial Goal:** Achieving 75,000 RUB/month with a 200 RUB/month subscription requires **375 active subscribers** (which is only **0.38%** of the addressable market / SOM of ~100,000).

### 2.2. Buyer Persona
* **Name:** Anna, 29, self-employed craft baker.
* **Context:** Has been baking from home for 2 years. Fulfills 4–8 custom orders per week.
* **Current Workflow:** Stores recipe variations in Telegram "Saved Messages" or a paper notebook. Computed recipe costs once in an Excel sheet 6 months ago.
* **Core Fear:** Quoting an intuitive price off the top of her head, spending 6 hours on hand-made fondant or chocolate decor, and discovering at month-end that all revenue was consumed by dairy and chocolate grocery bills.
* **Operating Context:** Hands covered in flour or disposable gloves, phone resting on the kitchen counter. Requires large touch targets, high contrast, and zero deep nested dropdowns.

---

## 3. Mathematical Model & Culinary Formulas

The calculation engine adapts commercial restaurant food-costing principles for micro-craft bakery production:

$$\text{Final Cost} = (C_{raw} \times K_{loss}) + C_{pack} + C_{overhead} + C_{labor} + C_{tax}$$

```mermaid
flowchart TD
    A["Raw Ingredients (flour, cream cheese, eggs, chocolate)"] --> B["Raw Material Cost (C_raw)"]
    B --> C["Culinary Loss Factor: shrinkage & trimming (K_loss)"]
    D["Packaging: cake board, window box, ribbon, bag"] --> E["Total Product Prime Cost"]
    C --> E
    F["Utilities & Equipment Depreciation: oven power, water (C_overhead)"] --> E
    G["Labor Costs: hours spent × hourly rate (C_labor)"] --> E
    E --> H["Self-Employment Tax: 4% B2C / 6% B2B (C_tax)"]
    H --> I["Net Prime Cost"]
    I --> J["Target Profit Margin %"]
    J --> K["Recommended Selling Price (Total & per kg)"]
```

### Pre-Configured Default System Presets:
1. **Sponge Baking Shrinkage:** $+10\%$ to raw batter weight (moisture loss during baking).
2. **Cake Trimming & Leveling Waste:** $+12\%$ raw material buffer (removal of sponge crusts and dome leveling).
3. **Cake Pan Scaling Coefficient:**
   $$K_{form} = \frac{D_{target}^2}{D_{source}^2}$$
   *(Example: scaling a recipe formulated for a 16 cm tin to a 20 cm tin: $K = 20^2 / 16^2 = 400 / 256 = 1.56$ — all ingredient quantities are multiplied automatically).*
4. **Default Packaging Kit:**
   * Reinforced 3.2mm cake board — 70 RUB
   * Window display box — 140 RUB
   * Satin ribbon (2 meters) — 25 RUB
   * Heavy-duty kraft carrier bag — 45 RUB
   * *Total default bundle:* **280 RUB**

---

## 4. Data Architecture (Offline-First Schema)

Optimized for **Offline-First** operation using a local SQLite database (via WatermelonDB or Expo SQLite) with optional cloud backup to Supabase.

```mermaid
erDiagram
    INGREDIENT ||--o{ RECIPE_ITEM : contains
    RECIPE ||--o{ RECIPE_ITEM : includes
    RECIPE ||--o{ PRODUCT_PART : composes
    PRODUCT ||--o{ PRODUCT_PART : assembled_from
    PACKAGING ||--o{ PRODUCT_PACKAGING : packs
    PRODUCT ||--o{ PRODUCT_PACKAGING : packed_with
    PRODUCT ||--o{ ORDER_ITEM : ordered
    ORDER ||--o{ ORDER_ITEM : contains

    INGREDIENT {
        string id PK
        string name "Cremette Cream Cheese"
        float package_weight_grams "800"
        float package_price_rub "480.00"
        float cost_per_gram "0.60"
        string category "Dairy"
        datetime updated_at
    }

    RECIPE {
        string id PK
        string name "Vanilla Chiffon Sponge"
        float output_weight_grams "650"
        float prep_time_minutes "40"
        float cost_rub "computed"
    }

    PRODUCT {
        string id PK
        string name "Strawberry Sundae Cake"
        float total_weight_grams "2100"
        float labor_hours "3.5"
        float target_margin_percent "45"
        float calculated_cost "computed"
        float recommended_price "computed"
    }

    ORDER {
        string id PK
        string client_name "Elena"
        string client_phone "+7913..."
        datetime due_date "2026-09-15"
        float total_price "3900"
        float prepayment "1500"
        string status "New / InProgress / Ready / Delivered"
    }
```

### Detailed Entity Definitions:
1. **Ingredient (`INGREDIENT`):**
   - `id`: string (UUID)
   - `name`: string (e.g., "Cremette Cream Cheese")
   - `package_weight_grams`: float (e.g., 800)
   - `package_price_rub`: float (e.g., 480.00)
   - `cost_per_gram`: float (computed: $480 / 800 = 0.60$)
   - `category`: string ("Dairy", "Chocolate", "Flours & Sugars", "Purees", "Packaging")
   - `updated_at`: datetime

2. **Sub-Recipe (`RECIPE`):**
   - `id`: string (UUID)
   - `name`: string ("Vanilla Chiffon Sponge")
   - `items`: array of `{ingredient_id, weight_grams}`
   - `loss_rate_percent`: float (10% baking shrinkage)
   - `output_weight_grams`: float
   - `cost_rub`: float (computed sum)

3. **Finished Product (`PRODUCT`):**
   - `id`: string (UUID)
   - `name`: string ("Strawberry Sundae Cake")
   - `components`: array of `{recipe_id, quantity}`
   - `extra_decor_cost`: float (berries, custom acrylic toppers)
   - `packaging_cost`: float (packaging kit)
   - `labor_hours`: float (e.g., 3.5 hrs)
   - `target_margin_percent`: float (e.g., 45%)
   - `calculated_cost`: float (computed net cost)
   - `recommended_price`: float (computed retail price)

4. **Order (`ORDER`):**
   - `id`: string (UUID)
   - `client_name`: string
   - `client_phone`: string
   - `product_id`: string
   - `due_date`: datetime
   - `total_price`: float
   - `prepayment`: float
   - `status`: string ("New" | "InProgress" | "Ready" | "Delivered")

---

## 5. UI Architecture & MVP User Experience Flow

```mermaid
graph LR
    A["Dashboard / Home Screen"] --> B["Pantry (Ingredients & Prices)"]
    A --> C["My Sub-Recipes (Batches)"]
    A --> D["Dessert Showcase (Finished Cakes)"]
    A --> E["Orders Calendar"]
    D --> F["Cake Costing Screen"]
    F --> G["One-Tap WhatsApp Client Quote"]
    B --> H["Cascading Catalog Repricing on Price Change"]
```

### Screen 1: «Pantry» (Price & Inventory Tracker)
* Fast catalog of raw goods by categories (Dairy, Chocolate, Flours & Sugars, Purees, Packaging).
* 2-tap item creation: *Name -> Pack size (g/ml/pcs) -> Pack price*.
* **Inflation Indicator:** Green/Red badges when an ingredient price shifts.

### Screen 2: «Sub-Recipe Builder» (Batches & Components)
* Assemble sub-recipes: Sponges, Buttercreams, Fruit Compotes, Syrups.
* Automatic yield calculation and unit cost per 100g.

### Screen 3: «Dessert Calculator» (Core Engine)
* Combine sub-recipes (e.g., 600g Sponge + 700g Cream Cheese Frosting + 250g Strawberry Compote).
* Add-ons section: Fresh berries, modeling chocolate, custom toppers.
* One-tap packaging preset selector.
* Interactive slider: "Labor hours spent" and "Desired net income".
* **Prominent Output Metrics:**
  * Net Prime Cost: **1,420 ₽**
  * Recommended Retail Price: **3,600 ₽ (1,800 ₽/kg)**
  * Net Baker Profit: **2,035 ₽** (after 4% tax)

### Screen 4: «Client Quote Generator»
* Single button: **«Share Quote with Client»**.
* Generates an elegant, branded PNG receipt or formatted text for WhatsApp/Telegram:
  > *«Hello [Client Name]! Your order summary: "Strawberry Sundae Cake", approx. weight 2.0 kg. Pickup date: Sept 15, 2:00 PM. Total: 3,600 RUB. Deposit to confirm: 1,500 RUB. Thank you for choosing artisan quality! 🎂»*

---

## 6. Business Model & Monetization Strategy

### 6.1. Freemium Tier Comparison

| Feature | Free Starter Tier | PRO Subscription (200 ₽/mo or 1,990 ₽/yr) |
| :--- | :---: | :---: |
| Pantry items limit | Up to 20 items | Unlimited |
| Stored recipes/cakes | Up to 5 items | Unlimited |
| 1-Click Cascading Repricing | ❌ | ✅ Instant recalculation |
| Pan dimension scaling (16cm ➔ 22cm) | ❌ | ✅ Automated |
| Client WhatsApp quote generator | ❌ (watermarked) | ✅ Clean premium card |
| Order & deposit calendar | ❌ | ✅ Complete ledger |

### 6.2. Unit Economics to 50,000 – 100,000 RUB/month
* **Scenario A (Monthly recurring subscriptions):**
  * 375 active subscribers $\times$ 200 RUB = **75,000 RUB/mo** (or 400 subscribers $\times$ 200 RUB = **80,000 RUB/mo**).
* **Scenario B (Monthly + Annual mix):**
  * 200 monthly subscribers $\times$ 200 RUB = 40,000 RUB.
  * 25 new annual plans/month $\times$ 1,990 RUB = 49,750 RUB.
  * **Total Monthly Revenue: 89,750 RUB/mo.**

---

## 7. Tech Stack for Vibe Coding (1.5–2 hours/day)

| Layer | Technology | Strategic Rationale |
| :--- | :--- | :--- |
| **Framework** | **React Native (Expo)** or **FlutterFlow / Flutter** | Rapid assembly of cross-platform native Android UI in under 3 weeks. |
| **Local Storage** | **SQLite (Expo SQLite / WatermelonDB)** | 100% offline capability in commercial/home kitchen settings; zero initial server bills. |
| **Cloud Sync (PRO)** | **Supabase (PostgreSQL)** | Generous free tier, phone/Google OAuth, seamless cloud backup. |
| **Payments** | **RuStore In-App Pay / YooKassa / Robokassa** | Full compliance with Russian fiscal and banking regulations for self-employed/sole proprietors. |
| **AI Vibe-Coding Tools**| **Cursor IDE / Claude 3.7 Sonnet / Lovable** | Fast scaffolding of component screens and reactive calculation hooks from specs. |

---

## 8. 30-Day Execution Roadmap (1.5–2 hrs/day)

```mermaid
flowchart LR
    subgraph W1 ["Week 1: Data & Setup"]
        W1A["Seed 30 ingredients"] --> W1B["SQLite Schema"] --> W1C["Scaffold Repo"]
    end
    subgraph W2 ["Week 2: Core Modules"]
        W2A["Pantry CRUD Screen"] --> W2B["Recipe Builder & Shrinkage"]
    end
    subgraph W3 ["Week 3: Pricing & Quotes"]
        W3A["Cake Costing Engine"] --> W3B["WhatsApp / TG Card Generator"]
    end
    subgraph W4 ["Week 4: Testing & Launch"]
        W4A["Closed Beta (5-10 bakers)"] --> W4B["Release to RuStore / Google Play"]
    end
    W1 --> W2 --> W3 --> W4
```

### Detailed Sprint Breakdown:
* **Days 1–7 (Foundation & Data):** Curate seed JSON dataset of top 30 standard commercial pastry ingredients (Cremette, 33% whipping cream, Belgian chocolate 54%, butter 82.5%). Scaffold Expo / React Native repo.
* **Days 8–14 (Pantry & Recipes):** Build pantry item CRUD, categories, and sub-recipe builder with shrinkage coefficients.
* **Days 15–21 (Cake Costing Engine & Quote Card):** Implement final pricing algorithms, tax toggles, and PNG order receipt generation.
* **Days 22–30 (Polish & Launch):** Hook up local persistence, deploy closed beta APK to 10 baker contacts in exchange for lifetime PRO access, and release to RuStore & Google Play.

---

## 9. Zero-Budget Go-To-Market (GTM) Strategy

1. **ASO (App Store Optimization):**
   * Primary title: *«Cake Cost Calculator: Bakery Recipes & Orders»*.
   * Search queries: *baking cost calculator, cake price, recipe costing, home baker, cake order ledger, food cost*.
2. **Guerrilla Community Marketing:**
   * Value-first sharing in baker Telegram chats & VK groups: *«Hey everyone, created a free mobile cheat-sheet: scales cake pans from 16 to 22 cm and calculates true frosting waste. Free to use, no annoying popup ads»*.
3. **Local Storefront Leverage (Novosibirsk initial testbed):**
   * QR flyers at local specialty pastry supply shops (packaging, chocolate distributors) targeting walk-in bakers purchasing raw ingredients.
