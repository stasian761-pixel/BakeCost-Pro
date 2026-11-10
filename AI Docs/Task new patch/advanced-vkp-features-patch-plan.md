# System Evolution Patch Plan via VKP & TRIZ IFR Methodology (Releases v0.2 – v0.5)

> **Status:** Approved Architectural Evolution Roadmap (Expansion Patch Plan)  
> **Date:** September 2026  
> **Section:** Develop / Architecture / Task new patch  
> **Target System:** «BakeCost Pro» (Mobile Ecosystem for Confectioners)  
> **Methodological Foundation:** VKP 2.0 System Model (`Polnaya_arhitektura_modeli_VKP`), TRIZ Ideal Final Result (IFR) Principles, 4 Value Creation Filters.  
> **Related Documents:**  
> * 📄 [idea-concept.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Marketing/Idea/idea-concept.md)  
> * 📄 [market-signals-validation.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Marketing/Market%20search/market-signals-validation.md)  
> * 📄 [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Marketing/Pain%20CA/customer-pains-analysis.md)  
> * 📄 [pantry-and-costing-alternatives-patch.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Task%20new%20patch/pantry-and-costing-alternatives-patch.md)  
> * 📄 [fns-ofd-receipt-sync-patch.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Task%20new%20patch/fns-ofd-receipt-sync-patch.md)

---

## 1. Architectural Release Scale by Complexity Level

To prevent architectural drift and uphold the VKP principle of "Simplicity and Gradual Progression", all 6 key initiatives are grouped into **4 sequential releases** according to engineering complexity, external integrations, and network dependencies:

```mermaid
flowchart TD
    subgraph R1 ["Release v0.2: Quick Wins & Financial Shield (Autonomous, SQLite, Zero Backend)"]
        F1["«Анти-заказ» Guard (Red button against unviable labor)"]
        F2["Financial Safety Reserve («Конверты кондитера» / Baker Envelopes)"]
        F3["Order-Driven Smart Procurement (Shopping list from Calendar)"]
    end

    subgraph R2 ["Release v0.3: Smart Automation & Yield (Local Intelligence + External APIs)"]
        F4["Dynamic Workshop Yield Management (Capacity Pricing)"]
        F5["Background Fiscal Receipt Ingestion via FNS/OFD"]
    end

    subgraph R3 ["Release v0.4: Community & Network Effect (P2P & Data Sharing)"]
        F6["Open Tech Card Library («Community Tech Cards» / «Библиотека рецептур»"]
        F7["Crowdsourced Regional Raw Material Price Index"]
    end

    subgraph R4 ["Release v0.5: Ecosystem & Value Arcs (B2B Partnerships & Platform)"]
        F8["Localized Group Buying Pools for Packaging & Ingredients"]
        F9["Direct Supplier Integration & Retailer-Subsidized PRO Tier"]
    end

    R1 --> R2 --> R3 --> R4
```

---

## 2. Release & Patch Specifications

---

### RELEASE v0.2: «Financial Shield and Smart Procurement» (Quick Wins)
* **Implementation Complexity:** Low (100% client-side code, local SQLite, zero backend overhead).
* **Agent Implementation Time:** 2–3 days.
* **Core Focus:** Turning the app from a simple "calculator" into an on-device margin protector.

#### Patch 2.1. «Анти-заказ» Feature (Red Button «Откажись от убытка»)
* **Problem:** Solo bakers accept custom orders requiring 6–8 hours of intricate sugar sculpting or modeling chocolate without realizing their effective wage drops below 50–100 ₽/hour.
* **Architectural Solution:**
  * Embed an effective hourly wage heuristic inside the Dessert Calculator ([Экран 2.2](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)) and Order Editor ([Экран 4.2](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/order-edit-screen.md)):
    $$\text{Effective Hourly Rate} = \frac{\text{Client Price} - (\text{FoodCost} + \text{Packaging} + \text{Tax})}{\text{Decor Hours} + \text{Baking Hours}}$$
  * If the calculated wage is below the baker's target rate from settings (e.g. $< 350$ ₽/hr), the UI displays a warning amber-red banner with heavy haptic feedback:
    > 🛑 **Внимание: Токсичный заказ!**  
    > Чистый заработок составит всего **55 ₽ в час** (400 ₽ за 7 часов ручного труда).  
    > **Рекомендация:** Увеличьте цену декора на **+1 800 ₽** либо вежливо откажитесь от заказа шаблоном: *«К сожалению, на эту дату все слоты для сложной лепки уже забронированы»*.

#### Patch 2.2. Financial Safety Envelopes («Конверты кондитера»)
* **Problem:** Bakers treat incoming client deposits as pocket money, spending funds on household groceries and discovering cash deficits when ordering dairy or berries.
* **Architectural Solution:**
  * When a deposit is confirmed (Экран 4.2 / Экран 5.2), the system splits the order amount into 3 virtual sub-ledgers in the local DB:
    1. **Сырьевой фонд (FoodCost + Packaging):** untouchable reserve strictly for store restocking;
    2. **Налоговый резерв (4% B2C / 6% B2B):** auto-reserved for self-employment (НПД) tax obligations;
    3. **Чистая прибыль мастера («В карман»):** true compensation for billable hours worked.
  * The Daily Operations Dashboard ([Экран 1.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)) finance widget displays envelope status rather than raw revenue: *«Свободно к выводу себе: 18 400 ₽ | В сырьевом фонде: 14 200 ₽»*.

#### Patch 2.3. Order-Driven Smart Procurement (Shopping List from Calendar)
* **Problem:** Manual kitchen inventory logging fails because bakers forget to weigh leftover flour or butter.
* **Architectural Solution:**
  * Implement the proposal from [`pantry-and-costing-alternatives-patch.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Task%20new%20patch/pantry-and-costing-alternatives-patch.md): run a SQL aggregation on raw material demand across all confirmed orders in the calendar for a selected date window (e.g., "Пятница – Воскресенье").
  * 1-tap checklist generation: aggregated ingredient weights are converted into retail packaging units (`CEIL`).
  * Action button: **«Скопировать список в заметки / переслать мужу в Telegram»**.

---

### RELEASE v0.3: «Smart Automation and Yield»
* **Complexity:** Medium (local yield algorithms + background sync + lightweight Cloud Gateway for fiscal receipts).
* **Agent Implementation Time:** 4–6 days.
* **Core Focus:** Automated dynamic price management and elimination of manual receipt scanning.

#### Patch 3.1. Dynamic Workshop Capacity Pricing (Yield Management)
* **Problem:** Peak baking periods (Mother's Day, March 8th, graduation season) force bakers into exhaustion at flat rates while turning down surplus orders, losing peak annual margins.
* **Architectural Solution:**
  * Define production capacity limits in Bakery Settings ([Экран 7.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)) (e.g., *максимум 4 торта в день*).
  * Orders calendar continuously evaluates kitchen capacity utilization for each date:
    * $0\% - 50\%$ utilization: standard menu price;
    * $75\%$ utilization: proactive system prompt: *«Остался 1 слот. Рекомендуем поднять маржу на +10%»*;
    * $\ge 100\%$ utilization: automatic date block in the calendar or activation of «Срочный тариф» ($+25\%$ surcharge for overnight overtime production).

#### Patch 3.2. Background Fiscal Receipt Ingestion via FNS/OFD (Zero Touch)
* **Problem:** Even with On-Device OCR, photographing receipts in the kitchen is inconvenient (glare, crumpled thermal paper).
* **Architectural Solution:**
  * Implement the full-featured gateway described in [`fns-ofd-receipt-sync-patch.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Task%20new%20patch/fns-ofd-receipt-sync-patch.md).
  * The baker links their phone number in the Federal Tax Service "Мои Чеки Онлайн" service.
  * Upon card payment at pastry distributors or supermarket chains («Metro», «Ашан», «Лента», «Самокат»), fiscal receipts in JSON FFD 1.2 format are automatically ingested into the application queue.
  * The app performs fuzzy matching against Pantry nomenclature and updates purchase prices with zero screen touches from the baker.

---

### RELEASE v0.4: «Community and Network Effect»
* **Complexity:** Above Medium (Supabase/PostgreSQL backend, peer-to-peer data sync, moderation).
* **Agent Implementation Time:** 5–7 days.
* **Core Focus:** Transforming an isolated calculator into a self-reinforcing network with genuine network effects.

#### Patch 4.1. Open Tech Card Library («Community Tech Cards»)
* **Problem:** Novice bakers spend weeks testing sponges and creams, making mistakes in shrinkage and receiving complaints about dryness or overweight.
* **Architectural Solution:**
  * Unified secure repository of confectionery tech cards hosted within BakeCost Cloud.
  * Experienced pastry chefs and brand chefs can publish verified formulas with locked physical coefficients:
    * Sponge baking shrinkage: $11.5\%$;
    * Dome leveling loss: $13\%$;
    * Mousse freezing stability.
  * **TRIZ IFR Import Mechanism:** Baker taps «Импортировать рецепт» ➔ ingredients automatically map to the baker's local «Кладовая» ➔ the recipe **instantly recalculates its prime cost at the specific baker's current local purchase prices**.

#### Patch 4.2. Crowdsourced Regional Raw Material Price Index
* **Problem:** Bakers lack visibility into where 82.5% butter or Cremette cheese is cheapest in their city.
* **Architectural Solution:**
  * Anonymized price aggregation by geographic cluster (Moscow, Saint Petersburg, Novosibirsk, Kazan, Krasnodar, etc.).
  * Pantry Screen ([Экран 3.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)) displays market corridor benchmarks:  
    *«Масло 82.5%: Ваша закупка — 240 ₽ | Средняя цена по городу — 215 ₽ | Найдено со скидкой в Metro — 189 ₽»*.
  * System value grows proportionally as more local bakers join the platform (pure network effect according to Rule #29 of VKP).

---

### RELEASE v0.5: «Ecosystem and Value Arcs»
* **Complexity:** High (B2B integrations with retail, payment clearing, partner contracts).
* **Agent Implementation Time:** 7–10 days (plus B2B partner alignment time).
* **Core Focus:** Win-Win monetization via value arcs, rendering the subscription friction-free or fully subsidized.

#### Patch 5.1. Localized Group Buying Pools (Group Buys)
* **Problem:** Solo craft bakers pay a $30–40\%$ retail markup on packaging and chocolate because they cannot buy 25kg bulk cartons or 500 boards individually.
* **Architectural Solution:**
  * Local purchasing pool module within a 5–10 km geo-radius.
  * Bakers can pool volume in 1 click:  
    *«Формируется коллективный заказ на бельгийский шоколад Callebaut 54% (мешок 10 кг со скидкой 25%). Свободно еще 4 кг. Присоединиться?»*.
  * Direct savings for each baker: 3,000 to 8,000 ₽ per month.

#### Patch 5.2. Supplier Integration & Retailer-Subsidized PRO Tier (B2B Value Arc)
* **Problem:** Psychological barrier to paying even 200 ₽/month among beginner bakers.
* **Architectural Solution:**
  * Value arc implementation from section 17B of the VKP master prompt:
    1. Partner confectionery stores («Тортомастер», «Синьор Антонио Петти», regional wholesalers) connect their product catalogs to BakeCost API;
    2. From the generated shopping list, the baker forwards the cart to the partner with a $5–7\%$ promotional discount in 1 click;
    3. **Counterintuitive Business Model:** If the baker makes purchases through verified retail partners totaling 5,000+ ₽/month, the **BakeCost PRO subscription is activated completely FREE** — its cost is subsidized by the retailer out of wholesale margins.
  * **Win-Win-Win Result:** Baker saves on groceries and software; store gains a loyal recurring B2B buyer; BakeCost Pro earns predictable platform revenue without paywall friction.

---

## 3. Traceability & Implementation Prioritization Matrix

| Release | Patch / Feature | Screen Binding | Architectural Complexity | Client IFR Value Gain |
| :---: | :--- | :--- | :---: | :--- |
| **v0.2** | **«Анти-заказ»** | [Экран 2.2](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Экран 4.2](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/order-edit-screen.md) | Low (Pure Logic) | Protects against 20+ hours of unviable slave labor per month |
| **v0.2** | **«Конверты кондитера»** | [Экран 1.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Экран 4.2](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/order-edit-screen.md) | Low (SQLite Sub-Ledger) | Eliminates cash deficits and secures self-employment tax reserves |
| **v0.2** | **Тянущий Shopping List** | [Экран 3.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Экран 4.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/orders-calendar-screen.md) | Low (SQL Aggregation) | 0 minutes spent auditing shelves, instant aggregated cart |
| **v0.3** | **Yield-менеджмент** | [Экран 4.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/orders-calendar-screen.md), [Экран 7.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/bakery-settings-screen.md) | Medium (Rules Engine) | Boosts holiday peak revenue by 15–25% |
| **v0.3** | **Фоновый ФНС/ОФД** | [Экран 3.3](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/quick-price-update-screen.md), Background Task | Medium (Gateway + Proxy) | Auto-updated pantry prices with zero screen taps |
| **v0.4** | **Community Tech Cards** | [Экран 2.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md), Supabase Sync | Above Medium (P2P Data) | Launch new recipes without blind kitchen trial-and-error |
| **v0.4** | **Региональный индекс цен** | [Экран 3.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), Cloud Geo-Aggregator | Medium (Anonymized stats) | Immediate transparency on cheapest local supplier rates |
| **v0.5** | **Group Buying** | New screen `tools/group-buys.tsx` | High (Realtime pool) | Wholesale volume pricing for micro-bakers (up to 30% savings) |
| **v0.5** | **Субсидирование PRO** | [Экран 7.3](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/paywall-screen.md), B2B Affiliate API | High (Partnership API) | Software fee covered entirely by grocery supply discounts |
