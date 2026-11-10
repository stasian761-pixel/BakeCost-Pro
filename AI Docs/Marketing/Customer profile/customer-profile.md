# Ideal Customer Profile (ICP)
# Project: «BakeCost Pro» (Mobile Food-Costing & Cascading Repricing App for Bakers)

> **Document Status:** Customer Discovery & ICP Segmentation Analysis  
> **Date:** September 2026  
> **Methodology:** Conforming to the product discovery curriculum guidelines  
> **Source Documents:** Product PRD [idea-concept.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Idea/idea-concept.md) and Validated Market Signals [market-signals-validation.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Market%20search/market-signals-validation.md)  
> **Market Scope:** Russian Federation & CIS (economic backdrop, raw ingredient pricing, and self-employment tax regulations of September 2026)

---

## 1. Executive Summary

This research establishes the Ideal Customer Profiles (ICPs) for the **BakeCost Pro** mobile application — a dedicated culinary food-costing tool featuring instant cascading recipe repricing in response to raw ingredient inflation, built-in culinary loss presets (shrinkage, leveling waste, packaging kits), and one-tap client quote cards.

### 1.1. Target Audience Segment Ranking (Opportunity Score)

| Rank | Target Segment | Opportunity Score (out of 10) | Market Size (SOM in Russia) | Willingness to Pay (WTP) | Problem Urgency (Hair-on-Fire) |
| :--- | :--- | :---: | :---: | :---: | :---: |
| 🥇 **1** | **«Solo Craft Baker at Home» (Established Home Baker)** | **9.65 / 10** | 60,000 – 80,000 people | High (200 ₽/mo — recovered on a single bento cake) | **Critical (10/10)** — selling at an operational loss due to butter/cream inflation |
| 🥈 **2** | **«Micro-Pastry Shop / Coffee & Dessert Bar Owner»** | **8.55 / 10** | 15,000 – 25,000 locations | Very High (1,990 ₽/yr without corporate approval cycles) | **High (8.5/10)** — weekly supplier invoices with volatile raw material prices |
| 🥉 **3** | **«Aspiring Baker / Pastry School Graduate»** | **8.25 / 10** | 30,000 – 45,000 people | Good (high freemium conversion once order volume picks up) | **High (8.0/10)** — imposter syndrome, fear of quoting prices, lack of formulas |

### 1.2. Key Market Insights & Surprises

1. **The Dairy & Chocolate Inflation Trap (2024–2026):**  
   Sharp price surges in 82.5% butter (+30–45%), 33% whipping cream (+250 ₽/liter), Cremette cream cheese (+25%), and cocoa beans turned static price sheets into direct cash drains. Bakers adjusting prices once every six months frequently discover that their net profit for 5–6 hours of artisanal baking is merely 700–800 ₽ ($7–8), while grocery and packaging costs consumed all revenue.
2. **The "Messy Hands" Factor & Mobile Form-Factor:**  
   During active production, a baker cannot walk over to a laptop and open an Excel sheet. Hands are covered in flour, batter, or disposable gloves. The smartphone rests directly on the kitchen counter beside the digital scales. The app must feature oversized touch targets, high contrast, zero nested modal dropdowns, and 2-to-3-tap workflows.
3. **The Decline of Legacy Competitors (BakeMaster, Cake Wizard):**  
   User sentiment analysis across Google Play and the App Store reveals intense dissatisfaction with incumbent apps: aggressive full-screen video ads (up to 10 ad clips within 5 minutes), crippling free-tier limits (restricted to 3 orders), and unstable cloud synchronization that wipes out user order books months ahead. Reviewers explicitly state: *«Готова перейти в другое приложение, лишь бы не терпеть этот ад»* ("I'd happily switch to any other app just to escape this nightmare").
4. **Packaging as an Invisible Margin Leech:**  
   A heavy-duty 3.2mm cake board (70 ₽), window display box (140 ₽), satin ribbon (25 ₽), and kraft carrier bag (45 ₽) add up to **280–350 ₽** of direct non-food expenditure per cake. Up to 70% of emerging bakers overlook packaging entirely, absorbing it as an unmeasured personal expense.

### 1.3. Recommended Go-to-Market (GTM) Strategy

* **Guerrilla Community Marketing:** Distribute free, high-value micro-tools and reference cheat-sheets (e.g., cake tin converter from 16cm to 20/22cm forms without formulas) across Telegram channels and VK communities of craft confectioners (aggregated reach >300,000 subscribers).
* **App Store Optimization (ASO) for RuStore & Google Play:** Target high-intent search queries: *«себестоимость торта», «калькулятор кондитера», «пересчет формы для выпечки», «учет заказов кондитера»*.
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
                    TARGET_DESC["375 subscribers × 200 ₽/mo = 75,000 ₽/mo profit (0.38% of SOM)"]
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
  Achieving a stable recurring profit of **75,000 ₽/month** (~$825/mo) at a **200 ₽/month** subscription requires only **375 active subscribers** — representing merely **0.38% of the SOM**. Capturing a conservative 1% of SOM (1,000 subscribers) yields **200,000 ₽/month** in net recurring revenue.

### 2.2. Problem Space Mapping

```mermaid
flowchart LR
    A["Raw Ingredient Inflation\n(butter, cheese, cocoa)"] --> B["Outdated Cost Calculations\nin Excel & Paper Notebooks"]
    C["Hidden Culinary Losses\n(10% shrinkage, 12% trimming)"] --> B
    D["Unaccounted Packaging\n(box, board, ribbon 280-350 ₽)"] --> B
    B --> E{"Catastrophic Impact"}
    E --> F["Working for 100-150 ₽/hr\nor Selling at a Direct Loss"]
    E --> G["Severe Burnout &\nFear of Raising Client Prices"]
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
* **Legal Status:** Registered Self-Employed (НПД tax regime: 4% on B2C sales, 6% on B2B orders).
* **Experience:** 1.5 to 5 years of commercial baking on order.
* **Weekly Output:** 4–10 custom cakes + cupcakes, bento cakes, macarons, cake pops.
* **Monthly Revenue:** 60,000 – 140,000 ₽.
* **Net Profit:** 25,000 – 60,000 ₽ (artificially depressed by uncalculated ingredient inflation and packing waste).
* **Tech Environment:** Android smartphone (Samsung, Xiaomi, Realme, Tecno) or iPhone; primary business communication via WhatsApp, Telegram, and VKontakte.

#### 3. Day-in-the-Life Scenario
* **08:30 – 10:00:** Reviewing overnight WhatsApp/Telegram chats. Clients ask: *"How much for a 2.5kg custom berry cake?"*. Anna struggles to recall current wholesale prices for strawberries and cream cheese, attempting to guess a ballpark quote.
* **10:00 – 11:30:** Sourcing fresh dairy and berries via quick-commerce delivery or at a local pastry depot. At checkout, she experiences price shock: 82.5% butter increased by another 20 ₽ per block.
* **11:30 – 17:00:** Active baking in the kitchen. Baking sponge layers, cooking fruit fillings, whipping frostings. Hands are covered in flour, melted chocolate, or disposable nitrile gloves. Opening a laptop is impossible due to space constraints and hygiene.
* **17:00 – 20:30:** Cake assembly, ganache crumb coating, intricate modeling decor, packing into boxes tied with satin ribbon.
* **21:00:** Handing orders to couriers or clients. Exhaustion sets in, accompanied by anxiety: *"Did I actually make a profit today, or did grocery bills and boxes consume everything?"*.

#### 4. Pain Point Analysis

| Pain Rank | Pain Point | Severity (1–10) | Verified Market Evidence (Verbatim Quote) |
| :---: | :--- | :---: | :--- |
| **P1** | **Ingredient inflation & selling at an operational loss** | **10 / 10** | *«Сахар изменился в цене — пришлось всё пересчитывать с нуля... Я уже 5 лет пеку на дому и всегда держала всё в голове или блокнотах...»* (Т. Ковальчук)<br>*«Масло — это только вершина айсберга... С одного торта моя чистая прибыль составляет около 700–800 рублей, остальное уходит на закупку.»* (Элина, 26.ru) |
| **P2** | **Kitchen form-factor: impossible to use desktop spreadsheets** | **9.5 / 10** | *«Наконец-то я забыла про экселевские таблицы. Теперь без труда считаю себестоимость каждого тортика... и главное, делаю это прямо с телефона.»* (Е. Гаричева, CakeCalc) |
| **P3** | **Unaccounted packaging kits and sponge baking shrinkage** | **9.0 / 10** | *«Таким образом, с учётом продуктов и упаковки себестоимость заказного торта может превышать 60% от его продажной цены... Если честно, на тортах заработать очень сложно.»* (tsw.veronika, Пикабу)<br>*«Упаковка — это прямые расходы, и её обязательно нужно закладывать в стоимость изделия.»* (Babyblog) |
| **P4** | **Stress scaling recipes across pan dimensions (16cm ➔ 20/22cm)** | **8.5 / 10** | *«Раньше постоянно путалась с расчётами, особенно когда клиенты просили разные размеры тортов. Теперь всё масштабируется в два клика!»* (М. Федорова)<br>*«Не выдаёт нужный диаметр формы под вес торта. Зря потраченные деньги.»* (1★ review for Cake Wizard) |
| **P5** | **Cloud data wipeouts and intrusive video ads in old apps** | **9.0 / 10** | *«Все мои сохранённые заказы пропали, аккаунт сбросился... С появлением рекламы приложение вылетает, 10 реклам за 5 секунд, мешает и отнимает драгоценное время!»* (1★ reviews for BakeMaster) |

* **Current Workarounds:** Stained paper notebooks; smartphone notes app; downloaded outdated Excel files; setting prices based on competitors' social media posts.
* **Cost of Inaction:** Losing **15,000 to 35,000 ₽ each month** in unpriced ingredient spikes, missing packaging allowances, and working for sub-minimum wage rates.

#### 5. Buying Behavior
* **Decision Maker:** Sole proprietor / baker herself (100%).
* **Purchase Triggers:** Another price increase at the grocery store; realizing at month-end that only 3,000 ₽ remain in profit; app crash or unskippable ad in an existing app.
* **Vendor Selection Criteria:**
  1. Instant mobile workflow operated with one hand, zero lagging, zero ads.
  2. Changing butter price once automatically recalculates the entire catalog.
  3. Pre-populated culinary loss presets (shrinkage, trimming, packaging bundled in).
  4. 100% offline-first local storage (never loses client orders when internet fails).
* **Price Sensitivity:** **200 ₽/month** ($2.20/mo) or **1,990 ₽/year** ($22/yr) is perceived as an effortless impulse buy (less than a single cappuccino), fully paid for by saving margin on a single small bento cake.

#### 6. Opportunity Assessment
* **Market Accessibility:** Exceptionally high (reachable via baking Telegram groups, VKontakte pastry communities, and specialty baking supply stores).
* **Unit Economics Projection:**
  * Estimated CAC: 120 – 250 ₽ (organic, ASO, niche communities).
  * Average Lifespan: 8 – 12 months.
  * LTV (Lifetime Value): 8 months × 200 ₽ = **1,600 ₽** (monthly subscription) or **1,990 ₽** (annual plan).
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
* **Business Structure:** Individual Entrepreneur (ИП) or Self-Employed.
* **Staff Size:** 1–3 employed pastry chefs/baristas or family-operated team.
* **Product Catalog:** 20–50 recurring showcase desserts (cheesecakes, tarts, choux, eclairs, croissants) + custom celebration cakes.
* **Monthly Gross Revenue:** 250,000 – 800,000 ₽.
* **Procurement:** Wholesale distributor deliveries with recurring weekly invoices.

#### 3. Day-in-the-Life Scenario
* **09:00:** Distributor truck delivers raw goods (Cremette cartons, flour bags, cream, Callebaut chocolate). The delivery invoice has updated prices: chocolate rose by 15%, packaging cartons by 8%.
* **11:00:** The owner needs to determine current gross margins across showcase items and decide whether retail dessert prices need adjustment.
* **14:00:** Reviewing figures. Complex accounting software (1C) is maintained strictly for tax compliance, making detailed culinary waste adjustments tedious. The owner performs food costing herself.
* **18:00:** Evening waste audit: writing off two unsold artisan desserts immediately wipes out the daily pastry margin.

#### 4. Pain Point Analysis

| Pain Rank | Pain Point | Severity (1–10) | Verified Market Evidence (Verbatim Quote) |
| :---: | :--- | :---: | :--- |
| **P1** | **Supplier invoice prices jump with every single delivery** | **10 / 10** | *«Молочка, какао, шоколад, масло — всё дорожало с пугающей скоростью. Буквально с каждой поставкой новые цены... себестоимость растёт, а покупательская способность падает.»* (Е. Кузьмин, МойСклад / Хабр) |
| **P2** | **Lack of time to manually recalculate 30–50 menu items** | **9.0 / 10** | *«Как технолог кондитерского производства, я считаю сырьевую себестоимость... но себестоимость торта меняется практически ежедневно в зависимости от цен поставщиков... я смотрю динамику к прошлому пересчету.»* (Т—Ж) |
| **P3** | **Enterprise ERPs (1C, iiko) are over-engineered for craft bakeries** | **8.5 / 10** | *«У меня небольшая кофейня с десертами, раньше всё держала в голове... теперь точно учитываю расходы включая упаковку... оптимизировала меню и подняла прибыль!»* (Н. Вишневская, CakeCalc) |
| **P4** | **Necessity to budget utilities, taxes, and labor overhead** | **8.0 / 10** | *«Ввели новые налоги, и нам пришлось заложить эти 10% в себестоимость... при этом платежеспособность снизилась.»* (Хабр) |

* **Cost of Inaction:** Display margin erosion down to single digits (10–15%), operating "in break-even mode" purely for cash flow, cash flow deficits during rent and supplier invoice dates.

#### 5. Buying Behavior
* **Decision Maker:** Business founder directly; instant 1-day decision.
* **Budget Flexibility:** High (1,990 ₽/year is expensed as a negligible software cost).
* **Core Requirements:** Clean inventory pantry, delivery invoice updates, batch/portion costing, offline reliability.

#### 6. Opportunity Assessment
* **LTV:** Highest retention among all segments; operational lifespan spans multiple years with minimal churn. LTV reaches **6,000 – 10,000 ₽**.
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
* **Monthly Revenue:** 10,000 – 30,000 ₽.
* **Psychological Hurdle:** Intense imposter syndrome, anxiety quoting prices to strangers, lack of culinary math knowledge.

#### 3. Day-in-the-Life Scenario
* Receives a first commercial inquiry via Avito: *"Can you make a heart-shaped vintage sponge cake for two with buttercream for an anniversary?"*.
* Freezes in panic: How much batter for two servings? Which pan size? How to calculate the cream price? How to set a price that won't frighten the client yet won't result in a personal loss?
* Turns to online baking forums with an urgent plea: *«Девочки, миленькие, подскажите! Я новичок, взяла первый заказ, как посчитать себестоимость? Клиент не назвал вес... помогите, есть формула или как?»*.

#### 4. Pain Point Analysis

| Pain Rank | Pain Point | Severity (1–10) | Verified Market Evidence (Verbatim Quote) |
| :---: | :--- | :---: | :--- |
| **P1** | **Fear of quoting a price and working at a loss** | **10 / 10** | *«В начале кондитерского пути мне всегда было безумно страшно называть цену клиенту... А вдруг посчитаю неправильно и уйду в минус? Теперь уверена в цифрах и ставлю адекватный прайс!»* (Л. Поречная, CakeCalc) |
| **P2** | **Total absence of culinary yield and shrinkage formulas** | **9.5 / 10** | *«Добрый вечер, девочки! Я новичок, поступил заказ, но понятия не имею, как рассчитать себестоимость? Клиент не назвал вес... помогите, есть ли какая-то формула или как?»* (Форум Хлебопечка) |
| **P3** | **Struggle converting pan diameters and geometries** | **9.0 / 10** | *«В моем случае очень актуально не париться по поводу воспоминаний формул площадей геометрии...»* (Somichka / Скалоласковый, App Store) |
| **P4** | **Unprofessional order communication & awkward billing** | **8.5 / 10** | *«В директе Инстаграма 15 сообщений 'сколько стоит?'. В WhatsApp клиенты пишут, что перевели задаток, но скрины теряются в ленте... нужен удобный инструмент.»* (Юрий, VC.ru / Ollys) |

* **Cost of Inaction:** Subsidizing celebratory cakes out of family savings, emotional burnout, and abandoning custom baking within the first 3–6 months.

#### 5. Buying Behavior
* **Mindset:** Highly budget-conscious at first; starts with free tools.
* **Conversion Path:** Installs Free Starter tier (up to 5 recipes, 20 ingredients) ➔ gains price confidence and delivers first 5 orders ➔ hits the 5-recipe limit ➔ seamlessly upgrades to PRO for **200 ₽/month** (or 1,990 ₽/year) without hesitation, having validated direct ROI.

---

## 4. Segment Scoring Matrix

Evaluation across 5 weighted criteria (scale 1 to 10):

| Evaluation Criteria | Weight | Segment 1: Solo Craft Baker | Segment 2: Micro-Bakery / Coffee Shop | Segment 3: Aspiring Baker |
| :--- | :---: | :---: | :---: | :---: |
| **Need Urgency (Hair-on-Fire)** | 25% | 10 / 10 (critical) | 9.0 / 10 (high) | 8.5 / 10 (high) |
| **Willingness to Pay (WTP)** | 25% | 10 / 10 (200 ₽ eliminates barrier) | 10 / 10 (micro-expense for business) | 8.5 / 10 (200 ₽ easily affordable) |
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
| **1-Click Cascading Repricing**| ❌ Requires complex VBA | ❌ Manual re-entry | ✅ Available on web | ❌ Geometry only | 🏆 **Instant (1-click in «Кладовая»)** |
| **100% Offline-First (SQLite)**| ⚠️ Partial | ❌ Cloud crashes, database loss| ❌ Requires active internet| ✅ Offline capable | 🏆 **100% Local SQLite on device** |
| **Built-in Culinary Loss Presets**| ❌ Manual formulas | ❌ None | ⚠️ Basic | ⚠️ Pan area only | 🏆 **10% shrinkage, 12% trim, 280 ₽ pack** |
| **Ad Intrusion Level** | ✅ Zero ads | ❌ Up to 10 video ads in 5 min | ✅ Zero ads | ✅ Zero ads | 🏆 **0% ads across all tiers** |
| **Client Order Receipt Generator**| ❌ None | ⚠️ Bulky invoice | ❌ None | ❌ None | 🏆 **Aesthetic PNG card for WhatsApp/TG/Max** |
| **Pricing Model** | Free | Expensive subscription | 390–590 ₽/mo | Paid upfront app | **200 ₽/mo or 1,990 ₽/yr** |

---

## 6. Validation Roadmap

### 6.1. Core Hypotheses to Test

* **Hypothesis H1 (Cascading Repricing Core Value):**  
  At least 75% of surveyed craft bakers cite the ability to *"update butter price once and automatically refresh food costs across all 30 desserts"* as their primary motivation for switching from spreadsheets/notebooks to a mobile app.
* **Hypothesis H2 (Willingness to Pay 200 ₽/mo):**  
  Conversion from free tier (upon reaching the 5-recipe limit) to PRO subscription at 200 ₽/month will reach **8–12%** (well above standard SaaS benchmarks due to negligible price friction).
* **Hypothesis H3 (WhatsApp / Telegram / Max Quote Virality):**  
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
| **Week 4** | WTP Validation & Polish | Offer 50% discount PRO pre-orders (99 ₽/mo or 990 ₽/yr) | Validate paying intent before RuStore/Google Play release |

### 6.3. Success Metrics & Validation KPIs

1. **Waitlist Conversion Rate:** $\ge$ 20% of landing page/post viewers register their contact in the waitlist bot.
2. **First Cake Time-to-Value (TTV):** $\le$ 240 seconds from initial app launch to complete cost calculation.
3. **Day 7 Retention:** $\ge$ 45% of beta bakers return to calculate incoming weekly orders.
4. **WTP Validation:** At least 30% of closed beta testers express willingness to pre-order PRO at early-bird pricing (99–149 ₽/mo or 990 ₽/yr).

---

## 7. Actionable Product Guidance for Implementation

1. **Eliminate Industrial Foodservice Jargon:**  
   Avoid confusing culinary tech terms (*"Техкарта №4"*, *"Брутто/Нетто тара"*, *"Амортизация основных средств"*). Use friendly craft baker terminology: *«Ингредиенты»*, *«Кладовая»*, *«Упёк бисквита»*, *«Срезка купола»*, *«Упаковка (коробка, лента, пакет)»*, *«Мой почасовой труд»*.
2. **Pre-Populated Seed Database (30 Common Pastry Goods):**  
   The application must not open to an empty screen. Out-of-the-box benchmark retail prices for September 2026:
   * Cremette / Cooking Cream Cheese — ~480 ₽ / 800g;
   * 33% Whipping Cream (Chudskoe Ozero / Petmol) — ~460 ₽ / 1L;
   * 82.5% Unsalted Butter — ~220 ₽ / 180g;
   * Callebaut 54.5% Dark Chocolate — ~1,900 ₽ / 1kg;
   * Sugar, premium pastry flour, grade C0 eggs, fruit purees (strawberry, passion fruit);
   * Standard packaging bundle (22x22cm box, 3.2mm board, ribbon).
3. **High-Visibility "Reprice Trigger" Banner:**  
   A prominent banner on the home dashboard: *«Подорожало масло? Нажми сюда, обнови одну цифру, и все 24 десерта пересчитаются мгновенно»*. This serves as the primary ongoing retention mechanism.
