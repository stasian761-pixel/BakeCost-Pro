# Product Concept & Mathematical Engine V1 MVP: «BakeCost Pro»

> **Status:** Approved Techno-Economic Specification V1 MVP  
> **Date:** September 2026  
> **Section:** Marketing / Idea  
> **Related Documents:**  
> * 📄 [Market Research: market-signals-validation.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Market%20search/market-signals-validation.md)  
> * 📄 [Pain Analysis: customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  
> * 📄 [Customer Profile: customer-profile.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Customer%20profile/customer-profile.md)  
> * 📄 [Tech Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [Feature Registry: Features/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md)  
> * 📄 [Screen Map: Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md)  

---

## 1. Product Passport & Core Value Proposition

* **Product Name:** BakeCost Pro (Cost calculator and order management engine for pastry chefs).
* **Product Essence:** A specialized mobile application for self-employed bakers that automates true net food costing including hidden culinary losses (10% bake shrinkage, 12% dome trimming, 280 ₽ packaging bundle) and shields baker margins from ingredient price inflation through instant single-click cascading catalog repricing.
* **Target Audience:** 80,000 – 120,000 commercial home pastry chefs and micro-bakery owners across Russia and CIS.
* **Financial Goal:** Reaching stable net recurring revenue of **75,000 – 100,000 ₽ / month** (at 375–500 active subscribers paying 200 ₽/month).

---

## 2. Mathematical Food Costing Model

The dessert calculator adapts professional restaurant food-costing principles to the operational realities of artisanal home bakeries:

$$\text{Product Cost Price} = \sum_{i=1}^{n} \left( C_{raw, i} \times K_{loss, i} \right) + C_{pack} + C_{labor} + C_{overhead}$$

$$\text{Recommended Retail Price} = \frac{\text{Product Cost Price}}{1 - \text{Target Margin} - \text{Tax}}$$

```mermaid
flowchart TD
    A["Raw materials: cream cheese, butter, chocolate, eggs"] --> B["Raw food cost C_raw"]
    B --> C["Loss factors: shrinkage +10%, trimming +12% (K_loss)"]
    D["Packaging: 3.2 mm board, box, ribbon, bag (C_pack = 280 ₽)"] --> E["Full product cost price"]
    C --> E
    F["Labor valuation: spent hours × 400 ₽/h (C_labor)"] --> E
    G["Depreciation & utilities: electricity, water (C_overhead)"] --> E
    E --> H["Self-employed tax: 4% B2C / 6% B2B"]
    H --> I["Margin slider: 30% – 70%"]
    I --> J["Recommended retail price & net take-home profit 'В карман'"]
```

### System Constants and Presets in V1 MVP:
1. **Oven Sponge Shrinkage ($K_{упек} = 1.10$):** Moisture evaporation during baking necessitates preparing 10% more raw batter than final target weight ([VF-04](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md)).
2. **Dome & Crown Leveling Trimming ($K_{обрезки} = 1.12$):** Trimming crowned dome tops and crust crumbs before layer assembly ([VF-04](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md)).
3. **Pre-configured Packaging Bundle ($C_{pack} = 280$ ₽) ([VF-05](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md)):**
   * Reinforced moisture-resistant 3.2 mm board — 70 ₽;
   * Tall transparent window box — 140 ₽;
   * Satin branded ribbon (2 m) — 25 ₽;
   * Heavy-duty craft carrier bag with wide base — 45 ₽.
4. **Mold Diameter Conversion Ratio ([VF-08](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md)):**
   $$K_{form} = \frac{D_{target}^2}{D_{source}^2}$$
   *(Example: scaling recipe from 16 cm mold to 22 cm: $K = 22^2 / 16^2 = 484 / 256 = 1.89$ — all gram weights scale automatically by 1.89 with smart egg rounding).*
5. **Artisanal Handcrafted Weight Buffer ($W_{buffer} = \pm 150$ g) ([VF-07](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md)):**
   Formalizes acceptable artisanal weight tolerance on customer quotes, eliminating disputes upon cake handover.

---

## 3. Pricing Matrix & Financial Model V1 MVP

| Parameter | Free Starter Plan | BakeCost PRO Subscription (200 ₽/mo or 1,990 ₽/yr) |
| :--- | :---: | :---: |
| Dessert Catalog | Up to 5 cakes | Unlimited |
| Ingredients in «Кладовая» | Up to 20 items | Unlimited |
| Cascading Auto-Repricing | ❌ Manual | ✅ Instant reactive cascade |
| Pan Scaler Mold Engine | Basic circle only | ✅ Circle, rectangle, square + direct estimate transfer |
| Max/WA Estimate Generator | Badge «BakeCost Pro» | ✅ Custom artisanal baker logo |
| Ads | **0% ads** | **0% ads** |

### Unit Economics to Reach Target (75,000 – 100,000 ₽/mo):
* Subscription price: **200 ₽ / month** (or 1,990 ₽ / year);
* Achieving **75,000 ₽/month** top-line recurring revenue requires only **375 active subscribers**;
* Serviceable Obtainable Market (SOM): ~100,000 bakers in the Russian Federation;
* Required market penetration: **just 0.38% of SOM**;
* Customer ROI: the 200 ₽ subscription pays for itself on the **very first bento cake** protected against butter inflation and unrecovered packaging costs (saving 280–450 ₽).
