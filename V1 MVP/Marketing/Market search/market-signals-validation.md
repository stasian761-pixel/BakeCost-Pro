# Market Signals, Authentic Customer Reviews, and Empirical Evidence: V1 MVP Demand Validation

> **Status:** Analytical Foundation of Concept & Functional Requirements for V1 MVP  
> **Date:** September 2026  
> **Section:** Marketing / Market search  
> **Related Documents:**  
> * 📄 [Product Concept: idea-concept.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Idea/idea-concept.md)  
> * 📄 [Pain Analysis: customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  
> * 📄 [Customer Profile: customer-profile.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Customer%20profile/customer-profile.md)  
> * 📄 [Feature Registry: Features/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md)  
> * 📄 [Screen Map: Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md)  

---

## 1. Research Methodology

This study relies on verbatim customer quotes, public app store reviews (App Store, Google Play, RuStore), specialized culinary forums (Khlebomochka.ru, Babyblog), industry blog publications (Habr, VC.ru, Pikabu, Tinkoff Journal), and closed Telegram baker community channels across 2024–2026.

The primary objective is to uncover real consumer behaviors and infrastructure failures of existing solutions to avoid repeating fatal mistakes in BakeCost Pro V1 MVP.

---

## 2. Competitive Analysis: Ratings, Authentic Feedback, and Functional Defects

```mermaid
quadrantChart
    title Competitor Matrix: Kitchen Usability vs Inflation Margin Protection
    x-axis "Low Inflation Resilience" --> "Instant Cascading Repricing"
    y-axis "Unusable on Kitchen (Excel / Web / Ads)" --> "Flawless Kitchen Ergonomics (Kitchen UI / Offline)"
    quadrant-1 "UNCONTESTED BLUE OCEAN (BakeCost Pro V1)"
    quadrant-2 "Ergonomic but Margins Unprotected"
    quadrant-3 "Burnout & Frustration Zone (Notebooks, Excel)"
    quadrant-4 "Tracks Inflation but Unfit for Kitchen"
    "Excel / Google Sheets": [0.15, 0.20]
    "BakeMaster (App Store 2.8★)": [0.25, 0.35]
    "Cake Wizard (App Store 3.2★)": [0.30, 0.65]
    "CakeCalc (Web SaaS 4.8★)": [0.85, 0.40]
    "BakeCost Pro V1 MVP": [0.92, 0.95]
```

### 2.1. BakeMaster (Mobile App, App Store / Google Play)
* **Current Russian App Store Rating:** **2.8★ – 3.1★** (massive rating decline across 2024–2026).
* **Monetization Model:** Aggressive Freemium (hard barrier after 3 orders, followed by 499 ₽/month subscription) + intrusive video advertisements.
* **Documented User Verbatim Quotes:**
  > *«С появлением рекламы приложение вылетает и тупит. На 1 действие может выйти несколько реклам. Также реклама не просто в всплывающих роликах, а еще дополнительными баннерами в центре и внизу экрана. Это реально перебор. Тарифы без рекламы считаю завышенными. Возвращаюсь к письменной форме с магнитом на холодильник»* — **Skoodika, App Store (1★)**.  
  > *«Читала отзывы, что рано или поздно обнуляется аккаунт. И вот у меня пропали все заказы, аккаунт как новый.. ничего не вернуть, поддержка молчит 😣 так жалко, я считала статистику своих заказов... сегодня, спустя полгода приложение дало сбой и его невозможно восстановить»* — **Seytyagya, App Store (1★)**.  
  > *«Беспредел, полное неуважение своих пользователей, я потеряла все записанные заказы на месяц вперед Надо было удалять приложение походу, когда еще были сбои с постоянным вылетом из аккаунта»* — **KateVan15, App Store (1★)**.
* **Key Takeaways for BakeCost Pro V1 MVP:**
  1. **Strict Zero-Ad Policy (0% Ads):** Banner and video ads in an active kitchen context provoke extreme user churn.
  2. **100% Offline-First SQLite Architecture:** Third-party cloud servers must never hold the power to wipe out a pastry chef's records. All business data resides securely on the device filesystem ([VF-01](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md), [VF-11](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md)).

### 2.2. CakeCalc (Web Service / SaaS)
* **Rating:** Strong among desktop/laptop users (**4.7★ – 4.9★**), but fundamentally constrained by form factor.
* **Monetization Model:** 390 – 590 ₽/month.
* **Documented User Verbatim Quotes:**
  > *«Боже мой, какое же это спасение для меня! Я уже 5 лет занимаюсь домашней кондитеркой, и всегда приходилось держать все в голове или записывать в блокнот. Стоимость сахара изменилась — надо все пересчитывать заново... С CakeCalc я просто меняю цену один раз, и все рецепты автоматически пересчитываются. Обалденно удобно! 😍»* — **Tatyana Kovalchuk**.  
  > *«Я наконец забыла про таблицы Excel. Теперь я с легкостью подсчитываю себестоимость каждого тортика, держу учет расходов и доходов, а главное могу делать это прямо с телефона.»* — **Elena Garicheva**.
* **CakeCalc Vulnerabilities Identified via User Interviews:**
  1. Web application accessed via mobile browser: minuscule dropdown selectors, accidental tab reloading when toggling to camera or chat apps;
  2. Requires permanent internet connectivity;
  3. Pricing of 390–590 ₽/month presents a psychological barrier for entry-level bakers.
* **Key Takeaway for BakeCost Pro V1 MVP:**
  Adopt CakeCalc's winning core mechanic — **cascading catalog repricing** ([VF-03](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)), but deliver it inside a blazing fast native mobile app priced at **200 ₽/month** functioning completely offline.

### 2.3. Cake Wizard / Tortometer (iOS / Android)
* **Rating:** **3.2★ – 3.8★**.
* **Core Product Defect (Expectation Mismatch):**
  > *«К сожалению, я думала, что приложение может пересчитать ингредиенты для тортов, а он даёт только конечный вес. Я очень расстроена. Деньги впустую»* — **Mary280199, App Store (1★)**.  
  > *«Абсолютно не рабочее приложение, в интерфейсе нет ни описания, ни инструкций. Не даёт нужные размеры формы, под конечный вес торта.»* — **Niucta, App Store (1★)**.  
  > *«Хороший тортовый калькулятор... В моём случае как раз очень актуально не париться, вспоминая формулы для пересчета площадей фигур. Хотя любителям математики лучше в уме считать...»* — **Skalolaskovy, App Store (5★)**.
* **Key Takeaway for BakeCost Pro V1 MVP:**
  Bakers do not need abstract geometric weights; they require **full itemized recipe scaling** (flour, sugar, eggs, cream cheese) with smart whole-egg rounding ([VF-08](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md), [Screen 5.1](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)).

### 2.4. Excel Spreadsheets and Google Sheets
* **Documented Evidence:**
  > *«Раньше учёт вели в Excel. Проблема была простая: закупаю сахар по 10 рублей, потом по 11,50, и уже через месяц не понимаю, откуда какая партия и какая реальная себестоимость. Маржа на глазок — это не управление, это угадывание»* — **Habr ("Ecom with love")**.  
  > *«девочки, помогите! Когда-то на форуме выставлялась таблица расчета себестоимости тортов, а теперь она неактивна. Может у кого-то осталась, и Вы сможете мне помочь? Может сбросите ссылку? Буду очень благодарна!!! это был ХL файл.»* — **Khlebomochka.ru Forum**.
* **Key Takeaway for BakeCost Pro V1 MVP:**
  Excel is unsuited for mobile kitchen operation. Accidental cell shifts break formulas and destroy calculations. The baker requires a resilient native interface with pre-calibrated loss coefficients ([VF-04](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md), [VF-05](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md)).

---

## 3. Confectionery Ingredient Inflation & Volatility Facts (2025–2026 Snapshot)

Across 2025–2026, Russian home pastry chefs faced two compounding shocks: a massive surge in dairy and cocoa prices in 2024–2025, followed by **continuous price volatility and high-plateau pricing** across marketplaces and pastry suppliers in 2026:
* **Dairy Butter 82.5%:** Surged by 17–42% across regions during the 2024–2025 peak to **220–250+ ₽ per 180 g pack** (1,100–1,200+ ₽/kg). In 2026, baseline retail corrected downward by 5–9% (averaging ~205 ₽/180 g and 1,000–1,100 ₽/kg), while premium 82.5% pastry butter and non-promo purchases remain volatile in the **200–250 ₽** range.
* **Heavy Cream 33% (Chudskoye Ozero / Petmol):** Rose sharply during the 2024–2025 dairy-fat crisis (small retail packs 200–500 ml reaching 150–250 ₽; 1 L professional packs **430–480 ₽**), stabilizing in 2026 with local wholesale promo swings.
* **Curd Cream Cheese (Hochland Cremette, 2–2.2 kg tub):** In 2025–2026 marketplace (Ozon, Wildberries) and specialized confectionery store channels, prices fluctuate widely between **2,200 and 3,500 ₽ per 2–2.2 kg tub** (typical range **2,400–3,500 ₽** depending on platform and promos).
* **Belgian Callebaut 811 Dark Chocolate (54.5%):** Following the global cocoa crisis ($12,000–$13,000/t peak in late 2024 – early 2025), Russian retail and pastry store prices in 2025–2026 stabilized on a new high plateau of **3,800–4,600 ₽ per 2.5 kg pack** (**1,520–1,840 ₽/kg**; 1 kg packs at 1,500–2,000 ₽), without returning to pre-crisis levels.
* **Confectionery Packaging (Window Box + 3.2 mm Reinforced Board):** In 2025–2026, reinforced 3.2 mm boards cost **50–150 ₽** retail (25–70 ₽ wholesale) and tall window boxes cost **90–250 ₽** retail, putting a complete packaging bundle (box + 3.2 mm board + ribbon + carrier bag) at **280–320 ₽** (up from 180–200 ₽ previously).

> *«С одного торта мой заработок составляет около 700-800 рублей, остальное уходит на расходники. При этом мне ещё помогает муж, который оплачивает коммуналку и иногда докупает продукты»* — **Elina, home pastry chef (26.ru)**.

Without automated cascading repricing, a baker completing 20 bespoke orders per month **loses 15,000 to 35,000 rubles in net profit**, fulfilling orders at outdated prices at an outright loss.

---

## 4. Summary Decision Matrix for V1 MVP

| Observed Market Fact | Target User Behavioral Habit | Architectural Solution in BakeCost Pro V1 MVP | Feature |
| :--- | :--- | :--- | :---: |
| Butter price spikes with every delivery | Baker recalls grocery prices from 6 months ago | Cascading repricing of entire catalog in 0.5s on single price edit | [VF-03](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md) |
| Baker forgets to charge for box bundle (280 ₽) | "A box is negligible, I'll calculate it later" | Pre-selected packaging bundle enabled by default in calculator | [VF-05](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md) |
| Cream whipping, hands covered in butter & flour | Phone rests nearby, screen dims after 30 seconds | `expo-keep-awake` module, large touch targets $\ge 48$ dp | [VF-12](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md) |
| BakeMaster cloud server crashes | Panic fear of losing a month's scheduled orders | 100% Offline-First SQLite with zero external dependencies | [VF-01](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md), [VF-11](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md) |
| Client disputes regarding cake overweight | Awkwardness over 150 g weight variance | Official artisanal tolerance buffer $\pm 150$ g on quote graphic | [VF-07](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md), [VF-09](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md) |
| Clients forget to pay deposit in chat | Long unstructured text message exchanges | Visual estimate card with embedded SBP QR for 1-click 50% deposit | [VF-09](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md), [VF-10](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md) |
