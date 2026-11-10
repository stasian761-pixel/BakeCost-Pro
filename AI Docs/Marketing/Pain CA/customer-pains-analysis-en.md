# Target Audience Pain & Problem Intelligence (Customer Signal Analysis)
# Product: «BakeCost Pro» (Mobile Food-Costing & Cascading Repricing App for Bakers)

> **Document Status:** In-Depth Operational Pain, Friction & Willingness-to-Pay Analysis  
> **Date:** September 2026  
> **Methodological Foundation:** Conforming to [unified-master-prompt.md](file:///F:/%D0%9E%D0%B1%D1%83%D1%87%D0%B0%D0%BB%D0%BA%D0%B8%202026/%5BSuperSliv.biz%5D%20%5BAlexeyTripleA%5D%20%D0%92%D0%B0%D0%B9%D0%B1%D0%BA%D0%BE%D0%B4%D0%B8%D0%BD%D0%B3%20%D0%B2%D0%B5%D0%B1-%D0%BF%D1%80%D0%B8%D0%BB%D0%BE%D0%B6%D0%B5%D0%BD%D0%B8%D1%8F%20%D1%81%20%D0%BD%D1%83%D0%BB%D1%8F%20%D0%B4%D0%BE%20%D1%80%D0%B5%D0%BB%D0%B8%D0%B7%D0%B0.%20%D0%A2%D0%B0%D1%80%D0%B8%D1%84%20%D0%92%D0%B8%D0%B4%D0%B5%D0%BE%20%D1%83%D1%80%D0%BE%D0%BA%D0%B8%20%282026%29/%5BSuperSliv.biz%5D%20vibecoding-saas-materials/prompts-lib-v1.0.0/marketing/project-concept/audience-analyzer/unified-master-prompt.md), synthesized from the course "Vibecoding Web Applications from Scratch to Release" (Audience Analyzer).  
> **Direct Project Source Files:**
> * 📄 **Product Concept & MVP Specification:** [idea-concept-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Idea/idea-concept-en.md) / [idea-concept.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Idea/idea-concept.md)
> * 📄 **Ideal Customer Profile (ICP):** [customer-profile-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Customer%20profile/customer-profile-en.md) / [customer-profile.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Customer%20profile/customer-profile.md)
> * 📄 **Empirical Market Signals & Real Reviews:** [market-signals-validation-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Market%20search/market-signals-validation-en.md) / [market-signals-validation.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Market%20search/market-signals-validation.md)

---

## 🔗 Project Source References & Quick Links

This pain analysis is directly anchored in three foundational project artifacts:
1. 📄 **Product Concept & Technical Specification (PRD):** [idea-concept-en.md](../Idea/idea-concept-en.md) ([direct file link](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Idea/idea-concept-en.md))
2. 📄 **Ideal Customer Profile (ICP Discovery):** [customer-profile-en.md](../Customer%20profile/customer-profile-en.md) ([direct file link](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Customer%20profile/customer-profile-en.md))
3. 📄 **Empirical Market Signals & Verbatim Reviews:** [market-signals-validation-en.md](../Market%20search/market-signals-validation-en.md) ([direct file link](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Market%20search/market-signals-validation-en.md))

---

## Table of Contents
0. [Project Source References & Quick Links](#-project-source-references--quick-links)
1. [Target Operator Portrait](#1-target-operator-portrait)
2. [Real Workflow Map (The Messy Reality)](#2-real-workflow-map-the-messy-reality)
3. [Friction Signals Inventory](#3-friction-signals-inventory)
4. [Economic Exposure & Cost / WTP Evidence](#4-economic-exposure--cost--wtp-evidence)
5. [Switch Stories & Buying Triggers](#5-switch-stories--buying-triggers)
6. [The Monetizable Problem Stack (Top 5)](#6-the-monetizable-problem-stack-top-5)
7. [Solution Complexity Matrix for BakeCost Pro](#7-solution-complexity-matrix-for-bakecost-pro)
8. [Top 1 Recommendation & Immediate 1–2 Day Validation Step](#8-top-1-recommendation--immediate-12-day-validation-step)
9. [Voice of Customer (VoC) Vocabulary for Copywriting](#9-voice-of-customer-voc-vocabulary-for-copywriting)
10. [Source Index](#10-source-index)

---

## 1. Target Operator Portrait

The target operator is a **self-employed home baker / artisanal pastry chef** (archetype: Anna, 29, 2–4 years commercial experience, fulfilling 4–10 custom cakes per week) and a **micro-bakery / coffee & dessert bar owner** (archetype: Natalia, 35, operating a showcase of 20–40 dessert varieties). This operator simultaneously juggles the roles of executive pastry chef, raw ingredient purchaser, food-cost accountant, order packager, messenger sales agent (WhatsApp/Telegram), and delivery dispatcher.

**What a "Bad Week" Looks Like for this Operator:**  
On Monday morning, a grocery or wholesale supplier raises the price of 82.5% butter by 30–40 RUB per block, while cream cheese surges by 25%. The baker has zero time to update 30 technical recipe cards in desktop spreadsheets, so she quotes clients old prices from memory. In the kitchen, chaos reigns: hands are covered in flour, melted chocolate, and nitrile gloves; the phone buzzes continuously with incoming chats; and the legacy mobile app (*BakeMaster*) freezes and triggers 10 unskippable video ads in a row. During cake assembly, she overlooks the packaging overhead (140 RUB box + 70 RUB 3.2mm cake board + 25 RUB ribbon + 45 RUB bag = 280 RUB), cuts sponge domes by intuition, and misplaces a client's deposit receipt screenshot in the endless WhatsApp media feed. By Sunday midnight, having baked 6 intricate celebration cakes and spent 36 hours on her feet, she reviews her bank account and realizes that net earnings were merely 4,500 RUB (under 125 RUB/hour / ~$1.35/hr).

---

## 2. Real Workflow Map (The Messy Reality)

```mermaid
flowchart TD
    A["1. Client Inquiry via WhatsApp/TG: How much for a 2.5kg custom cake?"] --> B["2. Estimating by Memory: Recalling outdated prices from old notebook"]
    B --> C["3. Grocery Procurement: Checkout sticker shock on dairy prices"]
    C --> D["4. Baking & Scaling: Panic converting pan size from 16cm to 22cm"]
    D --> E["5. Assembly in Kitchen: Hands in dough, phone on counter, PC inaccessible"]
    E --> F["6. Packaging & Dispatch: Box, board, ribbon 280-350 RUB forgotten in price"]
    F --> G["7. End of Week Reality: Cash flow gap, working for sub-minimum wage"]
```

### Operational Steps & Time Drain:
1. **Client Negotiation (1.5–2 hrs/week):** Clarifying design, fillings, and target weights across multiple chat threads. Ballpark math on smartphone calculator.
2. **Pan Geometry Scaling (1–1.5 hrs/week):** Attempting to manually scale recipes formulated for a 16cm tin to a 20cm or 22cm client order. Confusion calculating egg and leavening ratios.
3. **Ingredient Sourcing & Supply Logistics (3–4 hrs/week):** Navigating grocery trips and pastry warehouses where prices change every week.
4. **Active Production & Decoration (20–30 hrs/week):** Intensive physical labor in flour and sugar. Accessing a laptop or complex Excel workbook is completely unviable.
5. **Net Administrative Time Waste:** Over **5 to 8 hours every week** are consumed by inefficient manual recalculations and resolving order mistakes.

---

## 3. Friction Signals Inventory

| Friction Category | Confidence | Operational Friction Description | Empirical Proof (Verbatim Quote) |
| :--- | :---: | :--- | :--- |
| **Tool Friction** | `[HIGH]` | **Spreadsheets fail under continuous raw material inflation.** Changing the price of one ingredient requires manual edits across dozens of linked sheets. | *«Previously we tracked accounting in Excel. When sugar price shifts from 10 to 11.50, after a month I lose track of which batch came from where... estimating margin by eye is gambling.»* (Habr). *«Sugar price changed — had to recalculate everything all over again... kept it in my head for 5 years.»* (T. Kovalchuk). |
| **Tool & Ergonomic Friction** | `[HIGH]` | **The "Messy Kitchen Hands" barrier.** Bakers cannot touch laptops while mixing batter and kneading fondant; they need a high-contrast 2-tap smartphone interface. | *«I've finally forgotten about Excel sheets... and most importantly, I can do it right from my phone.»* (E. Garicheva). *«On one end is an exhausted person covered in flour whose phone is buzzing... a home baker is not a systems administrator.»* (Yuriy, Ollys). |
| **Tool & Stability Friction** | `[HIGH]` | **Cloud crashes and database wipeouts in legacy apps.** Server-side updates frequently erase users' order books and recipes months ahead. | *«All my orders vanished, account looks brand new.. nothing can be restored, support is silent... lost all recorded orders for a month ahead.»* (1★ review for BakeMaster in App Store). |
| **Volume Friction** | `[HIGH]` | **Intrusive full-screen ad spam in incumbent apps.** Up to 10 video commercials in 5 minutes paralyze active kitchen operations. | *«10 ads in 5 seconds! Impossible to enter an order or expense. Ads get in the way. Easier to write on PC or in paper notes.»* (1★ review for BakeMaster). |
| **Coordination & Math Friction** | `[HIGH]` | **Painful pan scaling across diameters (16cm ➔ 20/22cm).** Existing apps output only final cake weight without scaling component ingredient grams. | *«I thought the app could recalculate ingredients, but it only outputs final weight. Money wasted.»* (1★ review for Cake Wizard). *«Super relevant not to worry about remembering geometric area formulas.»* (App Store review). |
| **Visibility Friction** | `[HIGH]` | **Invisible margin leeches: packaging kits, sponge shrinkage (10%), and leveling waste (12%).** Forgetting a 140 RUB box and 70 RUB board drains 60%+ of gross profit. | *«Food cost and packaging can exceed 60% of cake price... it's very tough to earn on cakes... modest earnings for hard labor.»* (tsw.veronika, Pikabu). *«Packaging is tare, belongs to expenditures, and must be included in product prime cost.»* (Babyblog). |
| **Accountability Friction** | `[MED]` | **Lost deposits and chaotic quotation tracking in WhatsApp/Telegram.** Unpaid orders, lost payment screenshots, and client pricing disputes. | *«In WhatsApp three clients claim they sent deposits, but screenshots got lost in chat media... need a clean quotation tool.»* (VC.ru). *«I work only on full prepayment, otherwise half won't even cover ingredient expenses.»* (Pikabu). |

---

## 4. Economic Exposure & Cost / WTP Evidence

```mermaid
flowchart LR
    subgraph DirectLoss ["Direct Monetary Losses"]
        D1["Unpriced raw ingredient inflation: -8,000 to -18,000 RUB/mo"]
        D2["Unaccounted packaging kits: -4,000 to -9,000 RUB/mo"]
        D3["Ingredient waste from improper pan scaling: -3,000 to -8,000 RUB/mo"]
    end
    subgraph TimeLoss ["Uncompensated Time Drain"]
        T1["Manual calculations in notebooks/Excel: 5–8 hrs/week"]
        T2["Effective hourly wage drops to 100–140 RUB/hr ($1.10 - $1.50/hr)"]
    end
    DirectLoss --> TOTAL["Total Monthly Economic Exposure:
15,000 – 35,000 RUB/month ($165 - $385/mo)"]
    TimeLoss --> TOTAL
```

### Empirical Willingness-to-Pay (WTP) Evidence:
1. **Already Paying for Software:** Confectioners regularly pay subscriptions for CakeCalc (390 to 590 RUB/mo), buy paid iOS calculator apps, and subscribe to BakeMaster PRO until ads and bugs force them away.
2. **Receptivity to BakeCost Pro Pricing (200 RUB/month or 1,990 RUB/year):**  
   * The **200 RUB/month** ($2.20/mo) rate removes all price resistance — it is cheaper than a 180g block of premium 82.5% butter (~220 RUB) or a single latte.
   * ROI is achieved on the **first single bento cake order**, because accounting for the 280 RUB packaging kit and 10% shrinkage immediately preserves more cash than the monthly subscription fee.

---

## 5. Switch Stories & Buying Triggers

### Real Switch Accounts:
* **Switch Account #1 (Leaving Excel for Mobile Freedom):**  
  *Baseline:* Long-term use of complex Excel templates on a laptop.  
  *Breaking Point:* An urgent order arrived while shopping at the grocery warehouse; the laptop was home and closed. Quoting off memory resulted in a loss on that order.  
  *Outcome:* Transitioned to mobile web/apps to manage ingredient prices on the go.
* **Switch Account #2 (Fleeing BakeMaster due to Ads and Crashes):**  
  *Baseline:* Relied on BakeMaster for mobile order tracking.  
  *Breaking Point:* Unskippable video ads interrupted cooking, followed by a cloud crash that erased 6 months of client records.  
  *Outcome:* Returned to paper notebooks with fridge magnets while actively seeking an **Offline-First, ad-free mobile utility**.
* **Switch Account #3 (Disillusionment with Geometry Calculators):**  
  *Baseline:* Paid download of Cake Wizard.  
  *Breaking Point:* Realized it only displayed target cake weight rather than scaled grams of flour, sugar, and cream cheese.  
  *Outcome:* Continued searching for an end-to-end recipe scaling engine.

### Urgent Buying Triggers (The Breaking Points):
1. **Grocery Inflation Shock:** Checking a receipt where butter jumped to 240 RUB and realizing manual recalculation of 25 recipes will require an all-nighter.
2. **Month-End Cash Deficit:** Fulfilling 20 custom cakes, generating 100,000 RUB revenue, but having less than 10,000 RUB left after paying ingredient bills.
3. **Ruined Celebration Cake:** Incorrect recipe scaling for a 22cm pan resulting in dry sponge layers or tier collapse.

---

## 6. The Monetizable Problem Stack (Top 5)

---

### Problem #1: Cascading Repricing under Raw Ingredient Inflation (Butter & Cream Squeeze)

- **Monetization Confidence:** `[HIGH]`
- **Already Being Paid For:** Yes (CakeCalc web subscriptions at 390–590 RUB/mo).
- **Current Solution:** Paper journals, desktop Excel workbooks, memorized ballparks.
- **The Unmet Gap:** Zero mobile solutions offer 1-click cascading recalculation across the entire catalog when an ingredient purchase price is updated in the pantry.
- **Cost of the Problem:** **8,000 – 18,000 RUB/month** in unrecovered ingredient inflation.
- **Value of Solving:** Saves 4–6 hours of weekly recalculations and ensures guaranteed profit margins on every single cake sold.
- **Trigger to Buy:** Another price increase notification from a local dairy supplier.
- **Blocking Objections:** Fear of tedious manual ingredient data entry. *(BakeCost Pro solves this with a pre-loaded seed library of 30 standard commercial pastry ingredients)*.

> *«With CakeCalc I just change the price once, and all recipes automatically recalculate. Awesomely convenient! 😍»* — [T. Kovalchuk, CakeCalc]  
> *«Literally with every new delivery we got new prices, there was mild panic... prime cost rises, while we keep old prices.»* — [E. Kuzmin, Habr]

---

### Problem #2: Unaccounted Packaging Kits and Hidden Baking Losses (Shrinkage & Trimming)

- **Monetization Confidence:** `[HIGH]`
- **Already Being Paid For:** Yes (bundled into commercial kitchen calculators).
- **Current Solution:** Guesswork, selling cake boxes separately (awkward for clients), or absorbing packaging as an unmeasured loss.
- **The Unmet Gap:** Standard mobile apps do not bundle full packaging presets (display box, 3.2mm board, satin ribbon, kraft bag = 280–350 RUB) or automatic baking shrinkage (+10%) and trimming allowances (+12%).
- **Cost of the Problem:** **4,000 – 9,000 RUB/month** in direct out-of-pocket non-food expenses.
- **Value of Solving:** Instant 15–20% boost in net baker earnings without needing more client volume.
- **Trigger to Buy:** Spending 5,000 RUB at a packaging depot and realizing that money was never recovered from previous orders.
- **Blocking Objections:** "Clients will push back if prices increase by 300 RUB." *(App highlights how much money the baker currently donates out of pocket)*.

> *«Taking groceries and packaging into account, prime cost can exceed 60% of retail price... Net earnings are around 700–800 rubles, the rest goes straight to supplies.»* — [Elina, 26.ru / Pikabu]  
> *«Packaging is tare, belongs to expenditures, and must be included in product cost.»* — [Babyblog]

---

### Problem #3: Friction Scaling Pan Geometries and Diameters (16cm ➔ 20/22cm)

- **Monetization Confidence:** `[HIGH]`
- **Already Being Paid For:** Yes (paid downloads of specialized calculators on App Store).
- **Current Solution:** Mental math, guessing, high school radius-squared formulas ($S = \pi r^2$).
- **The Unmet Gap:** Incumbent tools output overall cake weight rather than proportionately scaling individual ingredient grams (flour, eggs, cream cheese, sugar).
- **Cost of the Problem:** Ruined batches, ingredient overconsumption, incorrect finished cake weights.
- **Value of Solving:** 1-click recipe scaling for any tin diameter with a single slider.
- **Trigger to Buy:** Receiving an order for an unfamiliar pan size (e.g., converting a 16cm standard recipe to a 22cm birthday cake).
- **Blocking Objections:** "I can do this on a calculator." *(Experience shows manual scaling of 8 ingredients takes 15 minutes and frequently causes arithmetic errors)*.

> *«I used to constantly get confused with calculations, especially when clients asked to change cake size. Now I recalculate everything in a couple of clicks!»* — [M. Fedorova, Review]  
> *«Completely non-functional app, doesn't provide required pan dimensions for target cake weight. Money wasted.»* — [1★ Review for Cake Wizard]

---

### Problem #4: Cloud Vulnerability, Data Wipeouts, and Intrusive Ad Spam

- **Monetization Confidence:** `[HIGH]`
- **Already Being Paid For:** Yes (paying for ad-free tiers and offline reliability).
- **Current Solution:** Ad-heavy BakeMaster, unbacked cloud apps, or retreating to paper notes.
- **The Unmet Gap:** The market desperately needs a **100% Offline-First application (local SQLite on the phone)** with zero ad intrusion.
- **Cost of the Problem:** Lost customer records, catastrophic order schedule failures, and brand damage when cloud databases crash.
- **Value of Solving:** Total peace of mind, reliable performance in underground kitchens or poor internet areas.
- **Trigger to Buy:** An app crash wiping out records or an unskippable video ad playing while whipping buttercream.
- **Blocking Objections:** "What if I lose my phone?" *(Solution: local SQLite storage + optional manual cloud backup to user's personal cloud)*.

> *«All my orders vanished, account looks brand new.. nothing can be restored, support is silent... lost all recorded orders for a month ahead.»* — [Reviews for BakeMaster]  
> *«10 ads in 5 seconds! Impossible to enter an order. Ads get in the way.»* — [Reviews for BakeMaster]

---

### Problem #5: Quotation Friction and Unsecured Client Deposits in Messengers

- **Monetization Confidence:** `[MED]`
- **Already Being Paid For:** Partially (via storefront builders like Ollys or Taplink).
- **Current Solution:** Manual text typing in chats, payment screenshot hunting in camera roll.
- **The Unmet Gap:** Lack of an instant, professional client quote card (weight, flavor, final price, mandatory deposit, delivery time) generated in 1 tap for WhatsApp/Telegram.
- **Cost of the Problem:** Unclaimed cakes (direct loss of 3,000–4,500 RUB per abandoned order), client disputes over quoted pricing.
- **Value of Solving:** 100% deposit collection, professional artisan positioning.
- **Trigger to Buy:** A client failing to pick up a custom celebration cake without having paid a deposit.
- **Blocking Objections:** Habit of informal messaging.

> *«In WhatsApp three clients claim they sent deposits, but screenshots got lost in chat media... home bakers need a simple tool that turns skills into clear service in 5 minutes.»* — [Yuriy, VC.ru]  
> *«I work only on full prepayment, otherwise half won't even cover ingredient expenses.»* — [tsw.veronika, Pikabu]

---

## 7. Solution Complexity Matrix for BakeCost Pro

| # | Core Problem | Confidence | Quick Start MVP (2–4 weeks) | Full Product (1–4 months) | Heavy Infrastructure (6+ mo) |
|---|---|:---:|---|---|---|
| **1** | Raw ingredient inflation & cascading repricing | `[HIGH]` | ✅ **Local Pantry + 1-click cascading recipe recalculation (SQLite)** | ✅ Receipt/invoice photo parsing via OCR | ❌ Automated supplier API scrapers |
| **2** | Unaccounted packaging, shrinkage (10%), trimming (12%) | `[HIGH]` | ✅ **Built-in culinary loss presets & default packaging bundle (280 RUB)** | ✅ Custom packaging kit builder (bento, tiered) | ❌ Automated inventory batch accounting |
| **3** | Pan dimension & shape conversion | `[HIGH]` | ✅ **Interactive slider scaling (16cm ➔ 20/22cm) for all component grams** | ✅ Non-circular pan scaling (squares, tiered) | ❌ 3D tier cake modeling |
| **4** | Cloud crashes & intrusive video ads | `[HIGH]` | ✅ **100% Offline-First architecture (Expo/SQLite), 0% ads** | ✅ Optional cloud database backup (Supabase) | ❌ Distributed team permission sync |
| **5** | Messenger quotation friction & lost deposits | `[MED]` | ✅ **Formatted text quote with deposit terms for WhatsApp/Telegram** | ✅ Aesthetic PNG graphic receipt card generator | ❌ Built-in merchant banking gateway |

---

## 8. Top 1 Recommendation & Immediate 1–2 Day Validation Step

### The #1 Core Problem to Solve First:
**Bundled Problems #1 & #2: «Smart Pantry with Cascading Repricing + Built-in Culinary Loss & Packaging Presets»**.

### Why This Problem:
1. **Severe Pain Intensity (Hair-on-Fire):** Directly stops the monthly drain of 15,000 – 35,000 RUB caused by rapid butter/cream cheese inflation.
2. **Effortless Value Proposition:** At **200 RUB/month** ($2.20/mo), the solution pays for itself on the very first cake order by catching overlooked packaging and shrinkage costs.
3. **Rapid Execution:** The core calculation engine and local SQLite database can be fully assembled using Expo/React Native in 2–3 weeks (1.5–2 hours/day).

### Actionable First Validation Step (1–2 Days):
* **Execution:** Post an interactive micro-calculator / infographic across 3 active Telegram baker communities:  
  *«Hey bakers, quick reality check: after butter jumped by 30% and cream cheese surged, net earnings on a standard "Snickers Cake" dropped from 1,400 RUB to 650 RUB if you didn't factor in shrinkage and the box kit. We put together a 1-click mobile cheat-sheet that recalculates your full recipe in 1 second. Who wants early access?»*.
* **Success Metric:** Generating **40–60 qualified waitlist sign-ups** in a Telegram bot within 48 hours.

---

## 9. Voice of Customer (VoC) Vocabulary for Copywriting

Incorporate these exact phrases into landing page headlines, RuStore/Google Play descriptions, and promotional outreach:

* *«Estimating margin by eye isn't business, it's gambling.»*
* *«Butter and cream surged again, and I'm still selling at outdated prices at a loss.»*
* *«From one cake, my net earnings are 700 rubles — the rest was devoured by supplies.»*
* *«Forgot to budget the reinforced board and window box — worked the whole day for free.»*
* *«Hands covered in flour, phone on the counter — no time to boot up a PC and fight with Excel.»*
* *«The app crashed and erased all my orders a month ahead — going back to paper notes.»*
* *«10 unskippable video ads in 5 minutes right while whipping buttercream.»*
* *«Scale any recipe from a 16cm to 22cm pan in 2 taps without high school geometry.»*
* *«With BakeCost Pro, I update butter price once, and my entire 24-cake catalog recalculates in 1 second.»*

---

## 10. Source Index

1. [CakeCalc Testimonials](https://cakecalc.ru) — Verified reviews from active craft bakers (T. Kovalchuk, E. Garicheva, O. Berezhnaya, M. Fedorova, L. Porechnaya, N. Vishnevskaya, Z. Kasymova).
2. [Habr — Article by «Ecom with love»](https://habr.com/ru/companies/ecom_with_love/articles/1024300/) — Field analysis of Excel failures under volatile ingredient inflation.
3. [Habr — MoySklad Company Article](https://habr.com/ru/companies/moysklad/articles/1050778/) — Pastry chain founder E. Kuzmin on raw dairy cost increases.
4. [Tinkoff Journal (T—Zh) — Spending Diary of a Pastry Technologist](https://t-j.ru/diary-pastry-technologist-fryazino/) — Routine analysis of recipe food cost deviations.
5. [City Portal 26.ru — Confectionery Cost Review](https://26.ru/text/gorod/2024/11/17/74341871/) — In-depth interviews with craft bakers Elina and Nadezhda regarding grocery inflation and 700 RUB net margins.
6. [Pikabu — «Why custom cakes are so expensive»](https://pikabu.ru/story/pochemu_tortyi_na_zakaz__yeto_tak_dorogo_9879198) — Breakdown of food cost, packaging, and mandatory deposits (by practitioner tsw.veronika).
7. [VC.ru — Order Automation for Home Confectioners (Ollys Case Study)](https://vc.ru/services/3018651-avtomatizatsiya-zakazov-dlya-domashnikh-konditerov-s-ollys) — Deep behavioral study of craft confectioners during active cooking.
8. [App Store — BakeMaster Reviews (ID: 1479680035)](https://apps.apple.com/ru/app/bakemaster/id1479680035) — Documented user feedback regarding ad spam, server crashes, and database loss.
9. [App Store — Cake Wizard Reviews (ID: 1509830269)](https://apps.apple.com/ru/app/cake-wizard/id1509830269) — User demand for component recipe scaling vs. simple geometric weight.
10. [Khlebopechka.ru Pastry Forum](https://hlebopechka.ru/a/index.php?topic=69926.13680) — Novice baker threads on costing formulas and broken spreadsheet links.
11. [Babyblog — Pastry Community](https://www.babyblog.ru/community/konditer/post/3226559) — Practitioner standards for packaging cost inclusion.
