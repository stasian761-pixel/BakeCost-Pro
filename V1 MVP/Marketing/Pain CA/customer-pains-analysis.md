# In-Depth Customer Pain & Operational Friction Analysis: BakeCost Pro V1 MVP

> **Status:** Analytical Foundation of Functional Requirements for V1 MVP  
> **Date:** September 2026  
> **Section:** Marketing / Pain CA  
> **Sources:** Empirical Market Research [market-signals-validation.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Market%20search/market-signals-validation.md)  
> **Related Documents:**  
> * 📄 [Product Concept: idea-concept.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Idea/idea-concept.md)  
> * 📄 [Customer Profile: customer-profile.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Customer%20profile/customer-profile.md)  
> * 📄 [Feature Registry: Features/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md)  
> * 📄 [Screen Map: Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md)  

---

## 1. Pastry Chef Pain Flow: From Kitchen Friction to Cash Leakages

```mermaid
flowchart TD
    subgraph P1 ["Pain 1: Ingredient Inflation Trap"]
        A1["Butter price surges by 30%"] --> A2["Prices recalled from 6 months ago"]
        A2 --> A3["Selling at obsolete prices = minus 8,000 - 18,000 ₽/mo"]
    end

    subgraph P2 ["Pain 2: Packaging & Shrinkage Blindness"]
        B1["Forgot 140 ₽ box & 70 ₽ board"] --> B2["10% bake shrinkage & 12% trimming uncounted"]
        B2 --> B3["Baker gives away up to 350 ₽ on every single cake"]
    end

    subgraph P3 ["Pain 3: Kitchen Physical Environment Friction"]
        C1["Hands covered in batter, butter, gloves"] --> C2["Smartphone screen dims every 30 seconds"]
        C2 --> C3["Competitor BakeMaster runs 10 video ads in 5 minutes"]
    end

    subgraph P4 ["Pain 4: Chat Negotiation & Deposit Collection Stress"]
        D1["Unstructured WhatsApp text chat chaos"] --> D2["Clients misplace payment info & delay deposit"]
        D2 --> D3["Unclaimed custom cake = 100% write-off of food cost"]
    end
```

---

## 2. Itemized Registry of 6 Critical Pain Points

### Pain #1. Continuous Price Volatility of Butter, Cream Cheese, and Cocoa (2025–2026)
* **Pain Severity:** `P1` (Critical, 10/10).
* **Problem Essence:** In 2025–2026, purchase prices for 82.5% dairy butter (200–250 ₽/180 g), Hochland Cremette 2 kg tubs (2,200–3,500 ₽ depending on marketplace and promos), and Callebaut chocolate (1,520–1,840 ₽/kg) fluctuate almost every procurement cycle. A solo baker physically lacks time to recalculate 25–40 recipe tech cards in Excel or paper journals after every shopping trip.
* **Consequence:** Outdated prices are quoted to customers, profit margins evaporate at the grocery checkout, and net earnings drop to 700 ₽ for 6 hours of exhausting physical labor.
* **Monthly Financial Leak:** **8,000 to 18,000 ₽**.
* **V1 MVP Resolution:** [VF-03 (Cascading Catalog Repricing)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md) on [Screen 2 (Pantry)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md) — updating an ingredient purchase price recalculates the entire catalog in $<35$ ms.

### Pain #2. "The Invisible Margin Thief": Overlooked Packaging and Bake Shrinkage
* **Pain Severity:** `P2` (Critical, 9.5/10).
* **Problem Essence:** Up to 70% of home pastry chefs calculate food costs based strictly on the raw weight of unbaked ingredients. In practice, oven moisture shrinkage consumes $10–12\%$, dome crown trimming discards $12–15\%$, and complete packaging (reinforced 3.2 mm board, tall window box, satin ribbon, heavy carrier bag) costs **280–320 ₽**.
* **Consequence:** The baker assumes they made 1,500 ₽ profit, but in reality paid for the customer's packaging and shrinkage losses out of their own pocket.
* **Monthly Financial Leak:** **5,000 to 9,000 ₽**.
* **V1 MVP Resolution:** Pre-configured default constants in [VF-04 (Culinary Loss Sliders)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md) and [VF-05 (280 ₽ Packaging Bundle)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md) on [Screen 3 (Dessert Calculator)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md).

### Pain #3. Kitchen Physical Environment: "Messy Hands and Sleeping Screens"
* **Pain Severity:** `P3` (High, 9.0/10).
* **Problem Essence:** When whipping ganache or rolling dough layers, hands are coated in butter or sealed in disposable gloves. Smartphone displays dim every 30 seconds. Unlocking the phone requires washing hands, removing gloves, and interrupts culinary workflow rhythm.
* **Consequence:** The baker abandons mobile software and reverts to grease-stained paper notes magnetically attached to the refrigerator.
* **V1 MVP Resolution:** [VF-12 (Kitchen Guard / Screen Wake Lock)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md) holds the display awake continuously. All buttons feature generous touch targets ($\ge 48–56$ dp).

### Pain #4. Panic Over Data Loss and Intrusive In-App Video Ads
* **Pain Severity:** `P4` (High, 9.0/10).
* **Problem Essence:** Competitor BakeMaster introduced up to 10 unskippable video ads per 5 minutes of usage and repeatedly suffered cloud outages resetting accounts, erasing weeks of scheduled customer orders.
* **Consequence:** Deep distrust towards fragile cloud software, intense anxiety over missing prep deadlines or failing wedding order deliveries.
* **V1 MVP Resolution:** [VF-01 (100% Offline-First)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md) powered by local SQLite, zero third-party cloud dependence, and a strict zero-ad policy (**0% Ads**).

### Pain #5. Stress of Scaling Mold Diameters (16 ➔ 20/22 cm)
* **Pain Severity:** `P5` (Moderately High, 8.5/10).
* **Problem Essence:** A customer requests a 22 cm cake instead of the baseline 16 cm ring. Manual geometric scaling ($S = \pi r^2$) causes confusion: how much flour and sugar are needed, and how do you multiply 3 raw eggs by a 1.89 ratio?
* **Consequence:** Sponge density defects, excessive waste of expensive cream cheese, or 400 g of unrecoverable cake overweight that the customer refuses to pay for.
* **V1 MVP Resolution:** [VF-08 (Pan Scaler)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md) on [Screen 5.1](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md) — automated quadratic recipe scaling with smart whole-egg rounding in 1 click.

### Pain #6. Negotiation Chaos and Unpaid Deposits in WhatsApp Chats
* **Pain Severity:** `P6` (High, 8.5/10).
* **Problem Essence:** Loose wall-of-text messaging causes clients to misplace payment numbers, delay deposit transfers, or contest final totals upon delivery. An unclaimed cake leaves the baker with a 100% loss on raw ingredient costs.
* **V1 MVP Resolution:** [VF-09 (Graphic Quote Generator)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md) and [VF-10 (Dynamic SBP QR)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md) on [Screen 5.2](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md).

---

## 3. Monetizable Problems & 200 ₽/mo Subscription ROI

$$\text{BakeCost Pro ROI} = \frac{\text{Saved Net Margin (15,000 – 35,000 ₽)}}{\text{Subscription Fee (200 ₽)}} \ge 75\times$$

At **200 ₽ per month** (or 1,990 ₽ per year), the subscription pays for itself on the **very first customer order**:
* Automatically factoring in cake board and box saves **280 ₽** (already exceeding the monthly subscription cost);
* Timely price adjustments when butter surges preserves an additional **300–500 ₽** per kilogram of finished cake.
