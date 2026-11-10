# Ideal Customer Profile (ICP)
# Project: «BakeCost Pro» (Mobile Food-Costing & Cascading Repricing App for Bakers)

> **Document Status:** Customer Discovery & ICP Segmentation Analysis  
> **Date:** September 2026  
> **Methodology:** Conforming to [prompt.md](file:///F:/%D0%9E%D0%B1%D1%83%D1%87%D0%B0%D0%BB%D0%BA%D0%B8%202026/%5BSuperSliv.biz%5D%20%5BAlexeyTripleA%5D%20%D0%92%D0%B0%D0%B9%D0%B1%D0%BA%D0%BE%D0%B4%D0%B8%D0%BD%D0%B3%20%D0%B2%D0%B5%D0%B1-%D0%BF%D1%80%D0%B8%D0%BB%D0%BE%D0%B6%D0%B5%D0%BD%D0%B8%D1%8F%20%D1%81%20%D0%BD%D1%83%D0%BB%D1%8F%20%D0%B4%D0%BE%20%D1%80%D0%B5%D0%BB%D0%B8%D0%B7%D0%B0.%20%D0%A2%D0%B0%D1%80%D0%B8%D1%84%20%D0%92%D0%B8%D0%B4%D0%B5%D0%BE%20%D1%83%D1%80%D0%BE%D0%BA%D0%B8%20%282026%29/%5BSuperSliv.biz%5D%20vibecoding-saas-materials/prompts-lib-v1.0.0/marketing/project-concept/icp-by-idea/prompt.md) from the course "Vibecoding Web Applications from Scratch to Release"  
> **Source Documents:** Product PRD [idea-concept-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Idea/idea-concept-en.md) and Validated Market Signals [market-signals-validation-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Market%20search/market-signals-validation-en.md)  
> **Market Scope:** Russian Federation & CIS (economic backdrop, raw ingredient pricing, and self-employment tax regulations of September 2026)

---

## 1. Executive Summary

This research establishes the Ideal Customer Profiles (ICPs) for the **BakeCost Pro** mobile application — a dedicated culinary food-costing tool featuring instant cascading recipe repricing in response to raw ingredient inflation, built-in culinary loss presets (shrinkage, leveling waste, packaging kits), and one-tap client quote cards.

### 1.1. Target Audience Segment Ranking (Opportunity Score)

| Rank | Target Segment | Opportunity Score (out of 10) | Market Size (SOM in Russia) | Willingness to Pay (WTP) | Problem Urgency (Hair-on-Fire) |
| :---: | :--- | :---: | :---: | :---: | :---: |
| 🥇 **1** | **«Solo Craft Baker at Home» (Established Home Baker)** | **9.65 / 10** | 60,000 – 80,000 people | High (200 RUB/mo — recovered on a single bento cake) | **Critical (10/10)** — selling at an operational loss due to butter/cream inflation |
| 🥈 **2** | **«Micro-Pastry Shop / Coffee & Dessert Bar Owner»** | **8.55 / 10** | 15,000 – 25,000 locations | Very High (1,990 RUB/yr without corporate approval cycles) | **High (8.5/10)** — weekly supplier invoices with volatile raw material prices |
| 🥉 **3** | **«Aspiring Baker / Pastry School Graduate»** | **8.25 / 10** | 30,000 – 45,000 people | Good (high freemium conversion once order volume picks up) | **High (8.0/10)** — imposter syndrome, fear of quoting prices, lack of formulas |

### 1.2. Key Market Insights & Surprises

1. **The Dairy & Chocolate Inflation Trap (2024–2026):**  
   Sharp price surges in 82.5% butter (+30–45%), 33% whipping cream (+250 RUB/liter), Cremette cream cheese (+25%), and cocoa beans turned static price sheets into direct cash drains. Bakers adjusting prices once every six months frequently discover that their net profit for 5–6 hours of artisanal baking is merely 700–800 RUB ($7–8), while grocery and packaging costs consumed all revenue.
2. **The "Messy Hands" Factor & Mobile Form-Factor:**  
   During active production, a baker cannot walk over to a laptop and open an Excel sheet. Hands are covered in flour, batter, or disposable gloves. The smartphone rests directly on the kitchen counter beside the digital scales. The app must feature oversized touch targets, high contrast, zero nested modal dropdowns, and 2-to-3-tap workflows.
3. **The Decline of Legacy Competitors (BakeMaster, Cake Wizard):**  
   User sentiment analysis across Google Play and the App Store reveals intense dissatisfaction with incumbent apps: aggressive full-screen video ads (up to 10 ad clips within 5 minutes), crippling free-tier limits (restricted to 3 orders), and unstable cloud synchronization that wipes out user order books months ahead. Reviewers explicitly state: *"I'd happily switch to any other app just to escape this nightmare."*
4. **Packaging as an Invisible Margin Leech:**  
   A heavy-duty 3.2mm cake board (70 RUB), window display box (140 RUB), satin ribbon (25 RUB), and kraft carrier bag (45 RUB) add up to **280–350 RUB** of direct non-food expenditure per cake. Up to 70% of emerging bakers overlook packaging entirely, absorbing it as an unmeasured personal expense.

### 1.3. Recommended Go-to-Market (GTM) Strategy

* **Guerrilla Community Marketing:** Distribute free, high-value micro-tools and reference cheat-sheets (e.g., cake tin converter from 16cm to 20/22cm forms without formulas) across Telegram channels and VK communities of craft confectioners (aggregated reach >300,000 subscribers).
* **App Store Optimization (ASO) for RuStore & Google Play:** Target high-intent search queries: *"cake cost calculator", "bakery recipe costing", "cake tin scaler", "home baker order ledger"*.
* **Point-of-Sale Offline Outreach:** Deploy QR-code tabletop displays and flyers at checkout counters of local specialty pastry supply shops (e.g., Tortomaster, regional packaging and chocolate distributors) where home bakers physically purchase ingredients and boxes.

---

## 2. Market Landscape & Sizing (TAM / SAM / SOM)

### 2.1. Market Sizing Breakdown

```mermaid
flowchart TD
    subgraph TAM ["1. TAM: Total Addressable Market (350,000 – 450,000 people)"]
        TAM_DESC["Registered self-employed food makers, home cooks, and caterers in Russia"]
        subgraph SAM ["2. SAM: Serviceable Addressable Market (150,000 – 180,000 people)"]
            SAM_DESC["Active craft bakers in social media, Telegram groups, Flowwow, and Avito"]
            subgraph SOM ["3. SOM: Serviceable Obtainable Market (80,000 – 120,000 people)"]
                SOM_DESC["Commercial makers fulfilling orders regularly (3 to 15 cakes/week)"]
                subgraph TARGET ["4. BakeCost Pro Target Audience (375 subscribers)"]
                    TARGET_DESC["375 subscribers × 200 RUB/mo = 75,000 RUB/mo profit (0.38% of SOM)"]
                end
            end
        end
    end
```

* **TAM (Total Addressable Market):**  
  Over **17.2 million self-employed individuals** are officially registered in Russia as of 2026. The food micro-business, home pastry, catering, and micro-HoReCa segment accounts for approximately **350,000 – 450,000 people**.
* **SAM (Serviceable Addressable Market):**  
  The aggregate active audience of custom pastry makers, home bakers, chocolatiers, and dessert display operators in Russia and the Russian-speaking CIS (active storefronts on Avito, Yula, Flowwow, and members of baking VK/Telegram groups) stands at **150,000 – 180,000 people**.
* **SOM (Serviceable Obtainable Market):**  
  The core base of commercial bakers who bake on order on a consistent basis (3 to 15 custom cakes per week) and operate Android/iOS smartphones — **80,000 – 120,000 individuals**.
* **Market Share Required to Achieve Financial Goal:**  
  Achieving a stable recurring profit of **75,000 RUB/month** (~$825/mo) at a **200 RUB/month** subscription requires only **375 active subscribers** — representing merely **0.38% of the SOM**. Capturing a conservative 1% of SOM (1,000 subscribers) yields **200,000 RUB/month** in net recurring revenue.

### 2.2. Problem Space Mapping

```mermaid
flowchart LR
    A["Raw Ingredient Inflation
(butter, cheese, cocoa)"] --> B["Outdated Cost Calculations
in Excel & Paper Notebooks"]
    C["Hidden Culinary Losses
(10% shrinkage, 12% trimming)"] --> B
    D["Unaccounted Packaging
(box, board, ribbon 280-350 RUB)"] --> B
    B --> E{"Catastrophic Impact"}
    E --> F["Working for 100-150 RUB/hr
or Selling at a Direct Loss"]
    E --> G["Severe Burnout &
Fear of Raising Client Prices"]
```

---

## 3. Detailed ICP Profiles

---

### Segment #1 (Primary ICP): «Solo Craft Baker at Home» (Established Home Baker)

> **Rank:** 1st Place (Primary MVP Focus)  
> **Opportunity Score:** 9.65 / 10  
> **Archetype:** Anna, 29, solo self-employed craft baker

#### 1. Segment Identity, Size & Geography
* **Name:** Craft Home Baker / Self-Employed Custom Cake Maker.
* **Segment Volume:** **60,000 – 80,000 individuals** across the Russian Federation.
* **Geographic Concentration:** Major metropolitan areas and agglomerations with strong demand for custom event catering (Moscow, St. Petersburg, Novosibirsk, Yekaterinburg, Kazan, Krasnodar, Nizhny Novgorod).
* **Growth Trajectory:** Consistent growth (+12% YoY) driven by local e-commerce storefronts (Flowwow, Avito Services, and social media platforms).

#### 2. Demographics & Firmographics
* **Age:** 25–38 years (core bracket: 28–34).
* **Gender:** Female (94%).
* **Family Status:** Married, frequently 1–2 young children (baking began as a maternity leave hobby that transitioned into a commercial enterprise).
* **Legal Status:** Registered Self-Employed (NPD tax regime: 4% on B2C sales, 6% on B2B orders).
* **Experience:** 1.5 to 5 years of commercial baking on order.
* **Weekly Output:** 4–10 custom cakes + cupcakes, bento cakes, macarons, cake pops.
* **Monthly Revenue:** 60,000 – 140,000 RUB.
* **Net Profit:** 25,000 – 60,000 RUB (artificially depressed by uncalculated ingredient inflation and packing waste).
* **Tech Environment:** Android smartphone (Samsung, Xiaomi, Realme, Tecno) or iPhone; primary business communication via WhatsApp, Telegram, and VKontakte.

#### 3. Day-in-the-Life Scenario
* **08:30 – 10:00:** Reviewing overnight WhatsApp/Telegram chats. Clients ask: *"How much for a 2.5kg custom berry cake?"*. Anna struggles to recall current wholesale prices for strawberries and cream cheese, attempting to guess a ballpark quote.
* **10:00 – 11:30:** Sourcing fresh dairy and berries via quick-commerce delivery or at a local pastry depot. At checkout, she experiences price shock: 82.5% butter increased by another 20 RUB per block.
* **11:30 – 17:00:** Active baking in the kitchen. Baking sponge layers, cooking fruit fillings, whipping frostings. Hands are covered in flour, melted chocolate, or disposable nitrile gloves. Opening a laptop is impossible due to space constraints and hygiene.
* **17:00 – 20:30:** Cake assembly, ganache crumb coating, intricate modeling decor, packing into boxes tied with satin ribbon.
* **21:00:** Handing orders to couriers or clients. Exhaustion sets in, accompanied by anxiety: *"Did I actually make a profit today, or did grocery bills and boxes consume everything?"*.

#### 4. Pain Point Analysis

| Pain Rank | Pain Point | Severity (1–10) | Verified Market Evidence (Verbatim Quote) |
| :---: | :--- | :---: | :--- |
| **P1** | **Ingredient inflation & selling at an operational loss** | **10 / 10** | *«Sugar price changed — I had to recalculate everything from scratch... I've been home baking for 5 years and always kept it all in my head or notebooks...»* (T. Kovalchuk)<br>*«Butter is just the tip of the iceberg... From one cake, my net earnings are around 700–800 rubles, the rest goes straight to supplies.»* (Elina, 26.ru) |
| **P2** | **Kitchen form-factor: impossible to use desktop spreadsheets** | **9.5 / 10** | *«I've finally forgotten about Excel sheets. Now I effortlessly calculate the prime cost of each cake... and most importantly, I do it right from my phone.»* (E. Garicheva, CakeCalc) |
| **P3** | **Unaccounted packaging kits and sponge baking shrinkage** | **9.0 / 10** | *«Thus, taking groceries and packaging into account, the prime cost of a custom cake can exceed 60% of its selling price... To be frank, it's very hard to earn much on cakes.»* (tsw.veronika, Pikabu)<br>*«Packaging is a direct expenditure and must be built into product cost.»* (Babyblog) |
| **P4** | **Stress scaling recipes across pan dimensions (16cm ➔ 20/22cm)** | **8.5 / 10** | *«I used to constantly get confused with calculations, especially when clients requested different cake sizes. Now everything scales in two clicks!»* (M. Fedorova)<br>*«Doesn't provide the required pan dimensions for the target cake weight. Total waste of money.»* (1★ review for Cake Wizard) |
| **P5** | **Cloud data wipeouts and intrusive video ads in old apps** | **9.0 / 10** | *«All my saved orders vanished, account reset to blank... Since ads appeared the app crashes, 10 ads in 5 seconds, it gets in the way and wastes precious time!»* (1★ reviews for BakeMaster) |

* **Current Workarounds:** Stained paper notebooks; smartphone notes app; downloaded outdated Excel files; setting prices based on competitors' social media posts.
* **Cost of Inaction:** Losing **15,000 to 35,000 RUB each month** in unpriced ingredient spikes, missing packaging allowances, and working for sub-minimum wage rates.

#### 5. Buying Behavior
* **Decision Maker:** Sole proprietor / baker herself (100%).
* **Purchase Triggers:** Another price increase at the grocery store; realizing at month-end that only 3,000 RUB remain in profit; app crash or unskippable ad in an existing app.
* **Vendor Selection Criteria:**
  1. Instant mobile workflow operated with one hand, zero lagging, zero ads.
  2. Changing butter price once automatically recalculates the entire catalog.
  3. Pre-populated culinary loss presets (shrinkage, trimming, packaging bundled in).
  4. 100% offline-first local storage (never loses client orders when internet fails).
* **Price Sensitivity:** **200 RUB/month** ($2.20/mo) or **1,990 RUB/year** ($22/yr) is perceived as an effortless impulse buy (less than a single cappuccino), fully paid for by saving margin on a single small bento cake.

#### 6. Opportunity Assessment
* **Market Accessibility:** Exceptionally high (reachable via baking Telegram groups, VKontakte pastry communities, and specialty baking supply stores).
* **Unit Economics Projection:**
  * Estimated CAC: 120 – 250 RUB (organic, ASO, niche communities).
  * Average Lifespan: 8 – 12 months.
  * LTV (Lifetime Value): 8 months × 200 RUB = **1,600 RUB** (monthly subscription) or **1,990 RUB** (annual plan).
  * LTV / CAC Ratio: **> 15x**.

---

### Segment #2 (Secondary ICP): «Micro-Pastry Shop / Coffee & Dessert Bar Owner»

> **Rank:** 2nd Place  
> **Opportunity Score:** 8.55 / 10  
> **Archetype:** Natalia, 35, owner of an artisanal coffee & pastry bar

#### 1. Segment Identity, Size & Geography
* **Name:** Micro-Bakery & Specialty Coffee-Pastry Shop Owner.
* **Segment Volume:** **15,000 – 25,000 storefronts / entrepreneurs** in Russia.
* **Geographic Concentration:** Urban centers with 250,000+ population, new residential developments, historic downtown corridors.
* **Growth Trajectory:** Rapid expansion of the "neighborhood specialty coffee & artisanal dessert" format (+18% YoY).

#### 2. Demographics & Firmographics
* **Age:** 30–45 years.
* **Business Structure:** Individual Entrepreneur (IP) or Self-Employed.
* **Staff Size:** 1–3 employed pastry chefs/baristas or family-operated team.
* **Product Catalog:** 20–50 recurring showcase desserts (cheesecakes, tarts, choux, eclairs, croissants) + custom celebration cakes.
* **Monthly Gross Revenue:** 250,000 – 800,000 RUB.
* **Procurement:** Wholesale distributor deliveries with recurring weekly invoices.

#### 3. Day-in-the-Life Scenario
* **09:00:** Distributor truck delivers raw goods (Cremette cartons, flour bags, cream, Callebaut chocolate). The delivery invoice has updated prices: chocolate rose by 15%, packaging cartons by 8%.
* **11:00:** The owner needs to determine current gross margins across showcase items and decide whether retail dessert prices need adjustment.
* **14:00:** Reviewing figures. Complex accounting software (1C) is maintained strictly for tax compliance, making detailed culinary waste adjustments tedious. The owner performs food costing herself.
* **18:00:** Evening waste audit: writing off two unsold artisan desserts immediately wipes out the daily pastry margin.

#### 4. Pain Point Analysis

| Pain Rank | Pain Point | Severity (1–10) | Verified Market Evidence (Verbatim Quote) |
| :---: | :--- | :---: | :--- |
| **P1** | **Supplier invoice prices jump with every single delivery** | **10 / 10** | *«Dairy, cocoa, chocolate, butter — everything grew in price, alarmingly fast. Literally with every new delivery we had new prices... prime cost grows, but customer purchasing power drops.»* (E. Kuzmin, MoySklad / Habr) |
| **P2** | **Lack of time to manually recalculate 30–50 menu items** | **9.0 / 10** | *«As a pastry technologist, I calculate raw food costs... but cake prime cost changes practically every day depending on supplier prices... I monitor variance against the last price revision.»* (T—Zh) |
| **P3** | **Enterprise ERPs (1C, iiko) are over-engineered for craft bakeries** | **8.5 / 10** | *«I have a small coffee shop with desserts, and previously had to keep everything in my head... now I can accurately track all costs including packaging... optimized our menu and boosted profit!»* (N. Vishnevskaya, CakeCalc) |
| **P4** | **Necessity to budget utilities, taxes, and labor overhead** | **8.0 / 10** | *«New taxes were introduced, and we had to bake that 10% into product cost... while purchasing power dropped.»* (Habr) |

* **Cost of Inaction:** Display margin erosion down to single digits (10–15%), operating "in break-even mode" purely for cash flow, cash flow deficits during rent and supplier invoice dates.

#### 5. Buying Behavior
* **Decision Maker:** Business founder directly; instant 1-day decision.
* **Budget Flexibility:** High (1,990 RUB/year is expensed as a negligible software cost).
* **Core Requirements:** Clean inventory pantry, delivery invoice updates, batch/portion costing, offline reliability.

#### 6. Opportunity Assessment
* **LTV:** Highest retention among all segments; operational lifespan spans multiple years with minimal churn. LTV reaches **6,000 – 10,000 RUB**.
* **Acquisition Channels:** Local HoReCa business communities, retail merchant forums, industry exhibitions (PIR Expo), B2B articles on VC.ru and Habr.

---

### Segment #3 (Tertiary ICP): «Aspiring Baker / Pastry School Graduate»

> **Rank:** 3rd Place  
> **Opportunity Score:** 8.25 / 10  
> **Archetype:** Alina, 24, recent graduate of an online baking academy

#### 1. Segment Identity, Size & Geography
* **Name:** Aspiring Pastry Baker / Baking Novice.
* **Segment Volume:** **30,000 – 45,000 individuals annually** (replenished continuously by online pastry academies such as Pauline School, Coup de Coeur, etc.).
* **Geography:** Nationwide across Russia and CIS (including regional towns).
* **Growth Trajectory:** Consistent influx of people seeking self-employment and culinary monetization.

#### 2. Demographics & Firmographics
* **Age:** 20–32 years.
* **Status:** Young mother on maternity leave, university student, or career changer.
* **Commercial Experience:** Under 6–12 months.
* **Order Volume:** 1–3 custom orders weekly (friends, family, first marketplace leads).
* **Monthly Revenue:** 10,000 – 30,000 RUB.
* **Psychological Hurdle:** Intense imposter syndrome, anxiety quoting prices to strangers, lack of culinary math knowledge.

#### 3. Day-in-the-Life Scenario
* Receives a first commercial inquiry via Avito: *"Can you make a heart-shaped vintage sponge cake for two with buttercream for an anniversary?"*.
* Freezes in panic: How much batter for two servings? Which pan size? How to calculate the cream price? How to set a price that won't frighten the client yet won't result in a personal loss?
* Turns to online baking forums with an urgent plea: *"Girls, please help! How do I calculate prime cost? Is there a formula?"*.

#### 4. Pain Point Analysis

| Pain Rank | Pain Point | Severity (1–10) | Verified Market Evidence (Verbatim Quote) |
| :---: | :--- | :---: | :--- |
| **P1** | **Fear of quoting a price and working at a loss** | **10 / 10** | *«At the start of my baking career I was always terrified of naming a price to clients... What if I calculate wrong and go into the red? Now I am confident in my numbers and can set a fair price!»* (L. Porechnaya, CakeCalc) |
| **P2** | **Total absence of culinary yield and shrinkage formulas** | **9.5 / 10** | *«Good evening girls! I'm a beginner and got an order today, but have no idea how to calculate cost? The client didn't specify weight... please help, is there some formula or how?»* (Khlebopechka forum) |
| **P3** | **Struggle converting pan diameters and geometries** | **9.0 / 10** | *«In my case it's super relevant not to worry about remembering geometric area formulas...»* (Somichka / Skalolaskovy, App Store) |
| **P4** | **Unprofessional order communication & awkward billing** | **8.5 / 10** | *«In Instagram DMs there are 15 messages asking 'how much?'. On WhatsApp clients claim they sent a deposit, but payment screenshots get lost in the feed... they need a clean tool.»* (Yuriy, VC.ru / Ollys) |

* **Cost of Inaction:** Subsidizing celebratory cakes out of family savings, emotional burnout, and abandoning custom baking within the first 3–6 months.

#### 5. Buying Behavior
* **Mindset:** Highly budget-conscious at first; starts with free tools.
* **Conversion Path:** Installs Free Starter tier (up to 5 recipes, 20 ingredients) ➔ gains price confidence and delivers first 5 orders ➔ hits the 5-recipe limit ➔ seamlessly upgrades to PRO for **200 RUB/month** (or 1,990 RUB/year) without hesitation, having validated direct ROI.

---

## 4. Segment Scoring Matrix

Evaluation across 5 weighted criteria (scale 1 to 10):

| Evaluation Criteria | Weight | Segment 1: Solo Craft Baker | Segment 2: Micro-Bakery / Coffee Shop | Segment 3: Aspiring Baker |
| :--- | :---: | :---: | :---: | :---: |
| **Need Urgency (Hair-on-Fire)** | 25% | 10 / 10 (critical) | 9.0 / 10 (high) | 8.5 / 10 (high) |
| **Willingness to Pay (WTP)** | 25% | 10 / 10 (200 RUB eliminates barrier) | 10 / 10 (micro-expense for business) | 8.5 / 10 (200 RUB easily affordable) |
| **Channel Accessibility** | 20% | 10 / 10 (social media, chats, ASO) | 7.5 / 10 (requires targeted outreach) | 9.5 / 10 (online schools, groups) |
| **Market Scale (SOM in Russia)** | 15% | 9.5 / 10 (up to 80,000 makers) | 6.5 / 10 (up to 25,000 shops) | 8.0 / 10 (up to 45,000/year) |
| **Customer Retention & LTV** | 15% | 8.5 / 10 (8–12 months) | 9.5 / 10 (>18 months) | 6.0 / 10 (some churn out of industry) |
| **WEIGHTED TOTAL SCORE** | **100%** | ⭐️ **9.65 / 10** | ⭐️ **8.55 / 10** | ⭐️ **8.25 / 10** |

---

## 5. Competitive Positioning & Differentiation

### 5.1. Solution Comparison Matrix (Russian Market)

| Comparison Attribute | Excel / Google Sheets | BakeMaster (App Store / GP) | CakeCalc (Web Service) | Cake Wizard (iOS App) | **BakeCost Pro (Our Solution)** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Mobile Kitchen Ergonomics** | ❌ Terrible (tiny cells) | ⚠️ Cluttered (ad-heavy) | ⚠️ Moderate (web responsive) | ✅ Clean layout | 🏆 **Flawless (Large Touch Targets, 1 hand)** |
| **1-Click Cascading Repricing**| ❌ Requires complex VBA | ❌ Manual re-entry | ✅ Available on web | ❌ Geometry only | 🏆 **Instant (1-click in Pantry)** |
| **100% Offline-First (SQLite)**| ⚠️ Partial | ❌ Cloud crashes, database loss| ❌ Requires active internet| ✅ Offline capable | 🏆 **100% Local SQLite on device** |
| **Built-in Culinary Loss Presets**| ❌ Manual formulas | ❌ None | ⚠️ Basic | ⚠️ Pan area only | 🏆 **10% shrinkage, 12% trim, 280₽ pack** |
| **Ad Intrusion Level** | ✅ Zero ads | ❌ Up to 10 video ads in 5 min | ✅ Zero ads | ✅ Zero ads | 🏆 **0% ads across all tiers** |
| **Client Order Receipt Generator**| ❌ None | ⚠️ Bulky invoice | ❌ None | ❌ None | 🏆 **Aesthetic PNG card for WhatsApp/TG** |
| **Pricing Model** | Free | Expensive subscription | 390–590 RUB/mo | Paid upfront app | **200 RUB/mo or 1,990 RUB/yr** |

---

## 6. Validation Roadmap

### 6.1. Core Hypotheses to Test

* **Hypothesis H1 (Cascading Repricing Core Value):**  
  At least 75% of surveyed craft bakers cite the ability to *"update butter price once and automatically refresh food costs across all 30 desserts"* as their primary motivation for switching from spreadsheets/notebooks to a mobile app.
* **Hypothesis H2 (Willingness to Pay 200 RUB/mo):**  
  Conversion from free tier (upon reaching the 5-recipe limit) to PRO subscription at 200 RUB/month will reach **8–12%** (well above standard SaaS benchmarks due to negligible price friction).
* **Hypothesis H3 (WhatsApp / Telegram Quote Virality):**  
  The *"Share Order Card"* feature will create an organic referral loop and elevate the baker's professional stature with clients, decreasing unconfirmed or unpaid orders.
* **Hypothesis H4 (Onboarding Speed & Kitchen UX):**  
  A first-time user must configure an ingredient and calculate a custom cake in less than **240 seconds (4 minutes)** without reading any tutorials.

### 6.2. 4-Week Validation Sprint Plan

```mermaid
flowchart LR
    subgraph W1 ["Week 1: Discovery Interviews"]
        W1A["15 Customer Interviews (TG/VK)"] --> W1B["Collect 20 real tech cards & prices"]
    end
    subgraph W2 ["Week 2: Offer Testing"]
        W2A["Seed micro-scaler tool in chats"] --> W2B["Track CTR & build Waitlist"]
    end
    subgraph W3 ["Week 3: Closed Beta"]
        W3A["Deploy test APK to 20 bakers"] --> W3B["Kitchen usability verification"]
    end
    subgraph W4 ["Week 4: Analysis & Launch"]
        W4A["Pre-order PRO at 50% discount"] --> W4B["Final preset tuning for release"]
    end
    W1 --> W2 --> W3 --> W4
```

| Sprint Week | Focus | Key Actions | Deliverable & Target Result |
| :---: | :--- | :--- | :--- |
| **Week 1** | Discovery Interviews | 15 in-depth problem interviews with home bakers (Telegram/VK) | 20 real recipe sheets analyzed, core pain validated |
| **Week 2** | Offer Testing | Seed free pan scaling cheat-sheet (16cm ➔ 20cm) in baker chats | Measure CTR and build waitlist via Telegram bot |
| **Week 3** | Closed Beta Testing | Deliver APK build to 20 active commercial bakers | Kitchen UX feedback on touch targets with messy hands |
| **Week 4** | WTP Validation & Polish | Offer 50% discount PRO pre-orders (99 RUB/mo or 990 RUB/yr) | Validate paying intent before RuStore/Google Play release |

### 6.3. Success Metrics & Validation KPIs

1. **Waitlist Conversion Rate:** $\ge$ 20% of landing page/post viewers register their contact in the waitlist bot.
2. **First Cake Time-to-Value (TTV):** $\le$ 240 seconds from initial app launch to complete cost calculation.
3. **Day 7 Retention:** $\ge$ 45% of beta bakers return to calculate incoming weekly orders.
4. **WTP Validation:** At least 30% of closed beta testers express willingness to pre-order PRO at early-bird pricing (99–149 RUB/mo or 990 RUB/yr).

---

## 7. Actionable Product Guidance for Implementation

1. **Eliminate Industrial Foodservice Jargon:**  
   Avoid confusing culinary tech terms (*"Yield sheet #4"*, *"Gross/Net tare"*, *"Fixed asset depreciation"*). Use friendly craft baker terminology: *«Ingredients»*, *«Pantry»*, *«Sponge Shrinkage»*, *«Trimmings»*, *«Packaging (box, ribbon, bag)»*, *«My Hourly Wage»*.
2. **Pre-Populated Seed Database (30 Common Pastry Goods):**  
   The application must not open to an empty screen. Out-of-the-box benchmark retail prices for September 2026:
   * Cremette / Cooking Cream Cheese — ~480 RUB / 800g;
   * 33% Whipping Cream (Chudskoe Ozero / Petmol) — ~460 RUB / 1L;
   * 82.5% Unsalted Butter — ~220 RUB / 180g;
   * Callebaut 54.5% Dark Chocolate — ~1,900 RUB / 1kg;
   * Sugar, premium pastry flour, grade C0 eggs, fruit purees (strawberry, passion fruit);
   * Standard packaging bundle (22x22cm box, 3.2mm board, ribbon).
3. **High-Visibility "Reprice Trigger" Banner:**  
   A prominent banner on the home dashboard: *«Did butter price change? Tap here, update one number, and all your 24 desserts recalculate instantly»*. This serves as the primary ongoing retention mechanism.
