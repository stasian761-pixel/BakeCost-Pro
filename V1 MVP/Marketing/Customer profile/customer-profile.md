# Ideal Customer Profile (ICP): Anna, Self-Employed Home Baker

> **Status:** Approved Target User Profile V1 MVP  
> **Date:** September 2026  
> **Section:** Marketing / Customer profile  
> **Basis:** Market research [market-signals-validation.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Market%20search/market-signals-validation.md) and pain analysis [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  
> **Related Documents:**  
> * 📄 [Product Concept: idea-concept.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Idea/idea-concept.md)  
> * 📄 [Feature Registry: Features/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md)  
> * 📄 [Screen Map: Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md)  

---

## 1. Persona Profile (Buyer Persona)

```
┌────────────────────────────────────────────────────────┐
│  ARCHETYPE: Anna, 29, self-employed home pastry chef   │
├────────────────────────────────────────────────────────┤
│ • City: Novosibirsk (tier-1 Siberian regional center)  │
│ • Family Status: Married, 3-year-old child             │
│ • Business Inception: 2 years ago (maternity leave)    │
│ • Legal Entity: Self-Employed (NPD 4% tax payer)       │
│ • Production Volume: 4–8 cakes/week + bento / cupcakes │
│ • Average Order Value: 3,800 ₽ per cake (~2.0–2.2 kg)  │
│ • Top-line Revenue: 80,000 – 120,000 ₽ / month         │
│ • Actual Net Take-Home: only 28,000 – 38,000 ₽         │
│ • Smartphone: Xiaomi Redmi Note 12 / Samsung Galaxy A54│
│ • Sales Channels: WhatsApp, Telegram, socials, Avito   │
└────────────────────────────────────────────────────────┘
```

---

## 2. Chronology of Anna's Typical "Hell Week"

* **Monday (Lull and Chat Inquiries):**  
  Anna takes orders in WhatsApp. A client requests a 22 cm "Red Velvet" cake for Saturday. Anna hastily estimates a price on her phone's built-in calculator: 3,600 ₽. She hesitates to demand a deposit: *«Вдруг клиент передумает, если потребую предоплату?»* ("What if the customer cancels if I ask for prepayment?").
* **Wednesday (Ingredient Sourcing):**  
  Trip to wholesale confectionery suppliers and marketplace pickups. Sticker shock across categories (2025–2026 market reality): Cremette curd cheese 2 kg tub now costs **2,650 ₽** (fluctuating 2,200–3,500 ₽ across suppliers), 33% cream is 450–480 ₽/liter, 82.5% butter jumps between 205 and 245 ₽ per 180 g pack, and 2.5 kg of Callebaut chocolate is ~4,100 ₽. Anna realizes she priced Monday's cake at an outright loss, but cannot backtrack on her quoted figure.
* **Friday (Kitchen Production Shift):**  
  Prep tables crowded with digital scales, piping bags, and ring molds. Hands covered in flour and butter. Nowhere to set a laptop. Phone rests beside the kitchen scale. Attempting to open BakeMaster triggers an unskippable 30-second audio video ad, waking her toddler in the next room. In frustration, Anna closes the app.
* **Saturday (Assembly and Packaging):**  
  Ganache masking, complex chocolate floral decor (3 hours of manual labor). Packaging into a reinforced window box (140 ₽) and board (70 ₽). Anna catches herself realizing she forgot to charge for the packaging bundle yet again.
* **Sunday (Financial Reckoning):**  
  5 intricate custom cakes delivered. 19,000 ₽ deposited to her card. But grocery and packaging receipts totaled 14,500 ₽. Net earnings for 32 hours of exhausting physical labor on her feet: **4,500 ₽ (140 ₽/hour)**. Deep exhaustion and burnout.

---

## 3. Psychological Profile and Cognitive Barriers

1. **Imposter Syndrome in Pricing:**  
   Anna feels awkward quoting 4,500 ₽ for a custom cake when mass-market grocery cakes cost 1,200 ₽. She needs **mathematical justification of pricing**: the software must visually demonstrate to both her and the client that premium ingredients and packaging alone cost 2,100 ₽ ([VF-06](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md), [VF-09](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)).
2. **Allergy to Accounting Bureaucracy:**  
   If an application introduces terms like "Debit/Credit", "Warehouse Postings", or "Batch Inventory Valuation" — Anna closes the app immediately. She responds to native culinary terminology: *«Кладовая»*, *«Коржи»*, *«Крем»*, *«Коробка»*, *«В карман»*.
3. **Requirement for Physical Kitchen Simplicity:**  
   Anna needs an app operated **with one hand**, requiring zero passwords or logins ([VF-01](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md)), that never dims its screen during active baking ([VF-12](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)), and recalculates catalog costs instantaneously when butter prices rise ([VF-03](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)).

---

## 4. Why BakeCost Pro V1 MVP Becomes Irreplaceable for Anna

| Anna's Real-Life Scenario | What BakeCost Pro V1 MVP Delivers | Emotional Outcome |
| :--- | :--- | :--- |
| Butter price surges at grocery register | Inputs 235 ₽ into Pantry ➔ all 24 catalog cakes recalculate within 0.5s | Peace of mind: *«Я больше не работаю себе в убыток»* ("I no longer work at a loss") |
| Client requests 22 cm cake instead of 16 cm | Slides Pan Scaler ➔ ingredient gram weights scale automatically | Confidence: *«Бисквит получится идеальным»* ("The sponge will bake perfectly") |
| Confirming order in WhatsApp chat | Sends polished PNG estimate card with SBP QR code | Professionalism: *«Клиент перевел задаток за 2 минуты»* ("Client sent deposit in 2 minutes") |
| Monthly financial wrap-up | Sees clean take-home net profit on Dashboard after tax and packaging | Pride: *«Я зарабатываю 65 000 ₽ чистыми, а не 28 000 ₽»* ("I earn 65,000 ₽ net instead of 28,000 ₽") |
