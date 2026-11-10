# Patch Roadmap: System Evolution towards VKP & IKR (Releases v0.2 – v0.5)

> **Status:** Approved Architectural Evolution Roadmap (Expansion Patch Plan)  
> **Date:** September 2026  
> **Section:** Develop / Architecture / Task new patch  
> **Target System:** «BakeCost Pro» (Mobile Ecosystem for Confectioners)  
> **Methodological Foundation:** VKP 2.0 System Model (`Polnaya_arhitektura_modeli_VKP`), TRIZ Ideal Final Result (IKR) Principles, 4 Value Creation Filters.  
> **Related Documents:**  
> * 📄 [idea-concept-en.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Marketing/Idea/idea-concept-en.md)  
> * 📄 [market-signals-validation-en.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Marketing/Market%20search/market-signals-validation-en.md)  
> * 📄 [customer-pains-analysis-en.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Marketing/Pain%20CA/customer-pains-analysis-en.md)  
> * 📄 [pantry-and-costing-alternatives-patch-en.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Task%20new%20patch/pantry-and-costing-alternatives-patch-en.md)  
> * 📄 [fns-ofd-receipt-sync-patch-en.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Task%20new%20patch/fns-ofd-receipt-sync-patch-en.md)

---

## 1. Architectural Release Scale by Complexity

To prevent architectural drift and uphold the VKP principle of "Simplicity and Gradual Progression", all 6 key initiatives are grouped into **4 sequential releases** according to engineering complexity, external integrations, and network dependencies:

```mermaid
flowchart TD
    subgraph R1 ["Release v0.2: Quick Wins & Financial Shield (Autonomous, SQLite, Zero Backend)"]
        F1["«Anti-Order» Guard (Red Button against unviable labor)"]
        F2["Financial Safety Reserve («Baker Envelopes»)"]
        F3["Order-Driven Smart Procurement (Shopping List from Calendar)"]
    end

    subgraph R2 ["Release v0.3: Smart Automation & Yield (Local Intelligence + Cloud API)"]
        F4["Dynamic Workshop Yield Management (Capacity Pricing)"]
        F5["Background Fiscal Receipt Ingestion via FNS/OFD"]
    end

    subgraph R3 ["Release v0.4: Community & Network Effect (P2P & Data Sharing)"]
        F6["Open Tech Card Library («Community Tech Cards»)"]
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

### RELEASE v0.2: «Financial Shield & Smart Procurement» (Quick Wins)
* **Complexity:** Low (100% client-side code, local SQLite, zero backend overhead).
* **Agent Implementation Time:** 2–3 days.
* **Core Focus:** Turning the app from a simple "calculator" into an on-device margin protector.

#### Patch 2.1. «Anti-Order» Feature (Red Button «Decline Unprofitable Order»)
* **Problem:** Solo bakers accept custom orders requiring 6–8 hours of intricate sugar sculpting or modeling chocolate without realizing their effective wage drops below 50–100 RUB/hour.
* **Architectural Solution:**
  * Embed an effective hourly wage heuristic inside the Dessert Calculator ([Screen 2.2](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)) and Order Editor ([Screen 4.2](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/order-edit-screen.md)):
    $$\text{Effective Hourly Rate} = \frac{\text{Client Price} - (\text{FoodCost} + \text{Packaging} + \text{Tax})}{\text{Decor Hours} + \text{Baking Hours}}$$
  * If the calculated wage is below the baker's target rate (e.g. $< 350$ RUB/hr), a prominent amber-red banner with heavy haptic feedback triggers:
    > 🛑 **Warning: Unprofitable Order Detected!**  
    > Your net take-home pay is only **55 RUB/hour** (400 RUB for 7 hours of manual work).  
    > **Recommendation:** Increase decor surcharge by **+1,800 RUB** or decline using a polite template: *«Regrettably, all custom sculpting slots for this date are fully booked»*.

#### Patch 2.2. Financial Safety Envelopes («Baker Envelopes»)
* **Problem:** Bakers treat incoming client deposits as pocket money, spending funds on household groceries and discovering cash deficits when ordering dairy or berries.
* **Architectural Solution:**
  * When a deposit is confirmed (Screen 4.2 / Screen 5.2), the system splits the amount into 3 virtual sub-ledgers:
    1. **FoodCost & Packaging Reserve:** Sacred fund strictly for pantry restocking;
    2. **Tax Reserve (4% B2C / 6% B2B):** Auto-reserved for self-employment tax obligations;
    3. **Net Baker Profit («Take Home»):** True compensation for billable hours worked.
  * The Daily Operations Dashboard ([Screen 1.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)) displays: *«Available to withdraw: 18,400 RUB | Reserved for groceries: 14,200 RUB»*.

#### Patch 2.3. Order-Driven Smart Procurement (Shopping List from Calendar)
* **Problem:** Manual kitchen inventory logging fails because bakers forget to weigh leftover flour or butter.
* **Architectural Solution:**
  * Implement the proposal from [`pantry-and-costing-alternatives-patch-en.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Task%20new%20patch/pantry-and-costing-alternatives-patch-en.md): run a SQL aggregation on all confirmed orders across a selected date window (e.g., "Friday – Sunday").
  * Automatically convert net ingredient weights into retail packaging units (`CEIL`).
  * One-tap action: **«Copy shopping list / Forward to Telegram»**.

---

### RELEASE v0.3: «Smart Automation & Yield»
* **Complexity:** Medium (local yield algorithms + background sync + lightweight Cloud Gateway for receipts).
* **Agent Implementation Time:** 4–6 days.
* **Core Focus:** Dynamic capacity pricing and hands-free receipt digitization.

#### Patch 3.1. Dynamic Workshop Capacity Pricing (Yield Management)
* **Problem:** Peak baking periods (Mother's Day, March 8th, graduation season) force bakers into exhaustion at flat rates while turning down surplus orders.
* **Architectural Solution:**
  * Define production capacity limits in Bakery Settings ([Screen 7.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)) (e.g., *maximum 4 cakes per day*).
  * Real-time capacity evaluation:
    * $0\% - 50\%$ utilization: standard menu price;
    * $75\%$ utilization: proactive suggestion: *«1 slot left. Recommended margin boost: +10%»*;
    * $\ge 100\%$ utilization: automatic date block or emergency surcharge ($+25\%$ for overnight production).

#### Patch 3.2. Background Fiscal Receipt Ingestion via FNS/OFD
* **Problem:** Even with On-Device OCR, photographing physical receipts in a kitchen is hindered by crumpled thermal paper and uneven lighting.
* **Architectural Solution:**
  * Implement the Cloud Gateway described in [`fns-ofd-receipt-sync-patch-en.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Task%20new%20patch/fns-ofd-receipt-sync-patch-en.md).
  * The baker links their phone number via the Federal Tax Service "My Receipts Online" gateway.
  * Supermarket or pastry distributor receipts are fetched automatically in JSON format (FFD 1.2) upon card payment.
  * Fuzzy matching links catalog items to pantry records and updates prices with zero screen interaction.

---

### RELEASE v0.4: «Community & Network Effect»
* **Complexity:** Above Medium (Supabase/PostgreSQL backend, peer-to-peer data sync, moderation).
* **Agent Implementation Time:** 5–7 days.
* **Core Focus:** Transforming a standalone utility into a self-reinforcing network with genuine network effects.

#### Patch 4.1. Open Tech Card Library («Community Tech Cards»)
* **Problem:** Novice bakers spend weeks testing sponges, suffering shrinkage miscalculations and dry crumb complaints.
* **Architectural Solution:**
  * Shared confectionery repository hosted on BakeCost Cloud.
  * Experienced pastry chefs publish verified formulas with locked technological constants (Baking shrinkage: $11.5\%$; Trimming loss: $13\%$).
  * **IKR Import Mechanism:** When imported, ingredients automatically map to the baker's local pantry, recalculating costs instantly at local purchase rates.

#### Patch 4.2. Crowdsourced Regional Raw Material Price Index
* **Problem:** Bakers lack visibility into whether their dairy or chocolate suppliers offer fair prices compared to local market benchmarks.
* **Architectural Solution:**
  * Anonymized price aggregation by geographic cluster (Moscow, Saint Petersburg, Novosibirsk, etc.).
  * Pantry Screen ([Screen 3.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)) shows market corridor benchmarks:  
    *«Butter 82.5%: Your purchase — 240 RUB | City average — 215 RUB | Deal spotted at Metro — 189 RUB»*.
  * System value grows directly as more local bakers join the platform.

---

### RELEASE v0.5: «Ecosystem & Value Arcs»
* **Complexity:** High (B2B merchant integrations, payment clearing, partner contracts).
* **Agent Implementation Time:** 7–10 days.
* **Core Focus:** Win-Win monetization via supplier value arcs, rendering the subscription friction-free or fully subsidized.

#### Patch 5.1. Localized Group Buying Pools (Group Buys)
* **Problem:** Micro-bakers pay a $30–40\%$ retail markup on packaging and chocolate because they cannot buy 25kg bulk cartons individually.
* **Architectural Solution:**
  * Hyperlocal purchasing pools within a 5–10 km radius.
  * Bakers co-order high-volume commodities: *«Bulk order forming for Callebaut 54% chocolate (10kg bag at 25% discount). 4kg remaining. Join pool?»*.
  * Average monthly savings per baker: 3,000 to 8,000 RUB.

#### Patch 5.2. Supplier Integration & Retailer-Subsidized PRO Tier (B2B Value Arc)
* **Problem:** Reluctance among beginner bakers to pay a monthly SaaS subscription.
* **Architectural Solution:**
  * Confectionery supply retailers connect product feeds to BakeCost API.
  * In one tap, the baker converts their weekly shopping list into an order with a $5–7\%$ distributor discount.
  * **Contraintuitive Business Model:** Ordering more than 5,000 RUB of supplies monthly through verified partners activates the **BakeCost PRO subscription completely FREE**, funded by supplier distribution margins.
  * **Win-Win-Win:** Baker saves on groceries and software; supplier secures recurring wholesale loyalty; BakeCost Pro earns predictable platform revenue.

---

## 3. Traceability & Implementation Prioritization Matrix

| Release | Patch / Feature | Screen Binding | Architectural Complexity | Client IKR Value Gain |
| :---: | :--- | :--- | :---: | :--- |
| **v0.2** | **«Anti-Order» Guard** | [Screen 2.2](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 4.2](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/order-edit-screen.md) | Low (Pure Logic) | Protects against 20+ hours of unviable slave labor per month |
| **v0.2** | **«Baker Envelopes»** | [Screen 1.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 4.2](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/order-edit-screen.md) | Low (SQLite Sub-Ledger) | Eliminates cash deficits and secures self-employment tax reserves |
| **v0.2** | **Shopping List from Calendar** | [Screen 3.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Screen 4.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/orders-calendar-screen.md) | Low (SQL Aggregation) | 0 minutes spent auditing shelves, instant aggregated cart |
| **v0.3** | **Yield Capacity Pricing** | [Screen 4.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/orders-calendar-screen.md), [Screen 7.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/bakery-settings-screen.md) | Medium (Rules Engine) | Boosts holiday peak revenue by 15–25% |
| **v0.3** | **Background FNS/OFD Ingestion**| [Screen 3.3](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/quick-price-update-screen.md), Background Task | Medium (Gateway + Proxy) | Auto-updated ingredient rates with zero screen taps |
| **v0.4** | **Community Tech Cards** | [Screen 2.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md), Supabase Sync | Above Medium (P2P Data) | Launch new recipes without blind kitchen trial-and-error |
| **v0.4** | **Regional Price Index** | [Screen 3.1](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), Cloud Geo-Aggregator | Medium (Anonymized stats) | Immediate transparency on cheapest local supplier rates |
| **v0.5** | **Group Buying Pools** | New screen `tools/group-buys.tsx` | High (Realtime pool) | Wholesale volume pricing for micro-bakers (up to 30% savings) |
| **v0.5** | **Retailer Subsidized PRO** | [Screen 7.3](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/paywall-screen.md), B2B Affiliate API | High (Partnership API) | Software fee covered entirely by grocery supply discounts |
