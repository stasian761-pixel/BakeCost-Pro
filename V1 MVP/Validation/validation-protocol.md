# V1 MVP Hypothesis Validation Protocol: «15 Pastry Chefs Field Test»

> **Status:** Approved Rapid Validation Protocol (14-Day Sprint)  
> **Date:** September 2026  
> **Section:** Validation  
> **Objective:** Validate 4 key value propositions and unit-economics hypotheses in live kitchens prior to commercial launch via 100% zero-budget guerrilla recruitment.

---

## 1. Four Key Hypotheses for Validation

* **Hypothesis H1 (Value of Cascading Repricing):** At least 80% of pastry chefs will identify the ability to *“update butter price once and immediately see recalculated prices across all desserts”* as the primary reason to abandon paper notebooks and Excel ([VF-003](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)).
* **Hypothesis H2 (Kitchen Ergonomics):** First-time calculation of a multi-layer dessert by a new user will take less than **180 seconds (3 minutes)** without prior training or documentation ([VF-001](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md), [VF-012](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)).
* **Hypothesis H3 (Dispute Reduction via Max Quotes):** Sending visual PNG quote cards with SBP QR codes will raise the rate of 50% deposit collection to **$\ge 90\%$** of total inquiries ([VF-009](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md), [VF-010](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)).
* **Hypothesis H4 (Willingness to Pay - WTP):** At least 25% of closed beta participants will pre-order a PRO subscription (at a promo price of 990 ₽/year or 149 ₽/month) after exhausting free trial limits ([paywall-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/paywall-screen.md)).

---

## 2. Zero-Budget Guerrilla Recruitment Channels

Recruiting 15 active pastry chefs is executed **strictly without paid target advertising** across 3 organic channels with high concentrations of the target audience:

```mermaid
flowchart TD
    subgraph Channels["Guerrilla Channels (0 ₽ Ad Spend)"]
        VK["1. Pastry Chef VK Communities<br>(Я кондитер, Типичный кондитер)"]
        TG["2. Online School Graduate Chats in TG<br>(Pauline School, Bakers School)"]
        STORE["3. Offline Confectionery Stores<br>(Тортомастер, Baker Store, Синьор Антонио)"]
    end

    subgraph Funnel["Recruitment Funnel (14 Days)"]
        Touch["100 Targeted Dialogues / Visits"]
        Qual["25 Chefs Qualified<br>(>= 3 cakes/week)"]
        Active["15 Chefs Installed APK<br>committed to 3 real bakes"]
        Report["12 Detailed CustDev Reports"]
        WTP["4+ Paid PRO Pre-orders (WTP)"]
    end

    VK --> Touch
    TG --> Touch
    STORE --> Touch
    Touch --> Qual --> Active --> Report --> WTP
```

### 2.1. Channel 1: Specialized VK Communities & Mutual Aid Groups
* **Target Public Groups:**
  - *«Я — кондитер!»* (vk.com/ya_konditer, >320k members) — discussion threads on butter price spikes and recipe scaling;
  - *«Типичный кондитер»* (>180k members) — posts complaining about ingredient inflation and difficult clients;
  - *«Торты на заказ [Москва / СПб / Казань / Екатеринбург]»* — regional home-baker communities;
  - *«Барахолка кондитеров»* — community members selling baking rings and molds.
* **Outreach Tactic:** Native search for recent comments asking: *«Девочки, почем сейчас ставите Красный бархат с новым маслом?»* or *«Как пересчитать рецепт с формы 16 на 22?»*. Provide an expert answer with calculations and offer to test an automated tool.

### 2.2. Channel 2: Pastry Telegram Communities & Online School Chats
* **Target Chats:**
  - Alumni chats of *Pauline School*, *Bakers School*, *Cake Pro*;
  - Open Telegram groups: *«Чат кондитеров РФ»*, *«Кондитерский клуб»*, *«Кондитерка & Рецепты»*;
  - Local group-buying chats for wholesale pastry ingredients in major cities.
* **Outreach Tactic:** Share a free baking pan scaling calculation and invite 5 active bakers into a closed testing pool with lifetime PRO access.

### 2.3. Channel 3: Confectionery Supply Store Partnerships (Offline Guerrilla)
* **Touchpoints:** Physical retail stores: *«Тортомастер» (Tortomaster)*, *«Синьор Антонио Петти»*, *«Baker Store»*, *«Пеки Самъ»*.
* **Zero-Budget Mechanics:**
  - Agreement with store manager/cashier: in exchange for featuring the store in the app's "Where to buy ingredients" directory, place an A6 acrylic table tent or QR code sticker at the checkout counter;
  - Counter Offer: *«Пока стоите в очереди — рассчитайте точную себестоимость торта с учетом новых цен на коробки и масло. Сканируйте QR»*.

### 2.4. Closed-Pool Selection & Anti-Parasitism Rules (Alpha Gate)
* **Anti-All-Access Positioning:** The landing page (`bakecost.ru` — design spec: [alpha-landing-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Design/alpha-landing-design.md), Lovable mockup: [pixel-perfect-screenshot-main](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/routes/index.tsx)) explicitly filters out non-target visitors (*"Not suitable if you bake once a month, seek 1C factory accounting, or aren't ready to test 3 real orders in 14 days"*) and pulls live capacity from `GET /api/alpha/slots`.
* **4-Question Qualification Funnel in Bot:** Candidates apply via Telegram bot (`https://t.me/Bake_inform_bot?start=alpha`, platform check: Android vs iOS waitlist; weekly volume $\ge 3$ orders; current costing method; explicit acceptance of the 7-day activity rule).
* **7-Day Inactivity Auto-Revocation:** Before receiving a personal Chef Key (`CHEF-2026-01` .. `CHEF-2026-15`), the participant accepts the pool rule: if no real usage/feedback occurs within 7 days (verified via anonymous key pulse + chat activity), the key is remotely switched to `revoked` and the slot passes to the next candidate in the waitlist without restoration.

---

## 3. Communication Templates & Outreach Scripts

### 3.1. Direct Message Script (Cold DM on VK / Telegram)

> **Subject:** Question regarding cake cost recalculation due to butter price increases  
> 
> *«Анна, здравствуйте! Увидела ваши шикарные торты в сообществе кондитеров. Сама знаю, как сейчас штормит цены на масло 82.5% и Cremette — чуть ли не каждую неделю приходится думать, поднимать цену или работать в ноль.*  
>  
> *Мы с коллегами-разработчиками сделали маленькое бесплатное приложение для телефона специально для домашних кондитеров: вбиваешь один раз новую цену масла — и себестоимость всех твоих тортов пересчитывается сама за 1 секунду. Плюс сразу считает упёк бисквита, коробку и выдает красивую картинку сметы с QR-кодом на задаток 50% для отправки клиенту в WhatsApp.*  
>  
> *Мы сейчас отбираем ровно 15 кондитеров для закрытого полевого теста на кухне. Никакой оплаты, взамен дарим 3 месяца PRO бесплатно + персональную скидку на подписку навсегда за 15 минут обратной связи после 3 реальных заказов (база рецептов и клиентов сохраняется за вами при любом исходе). Скажите, интересно взглянуть на сборку?»*

### 3.2. Native Post for Open Pastry Chats & Social Walls

> **Title:** Кондитеры, как вы сейчас справляетесь с пересчетом себестоимости?  
>  
> *«Привет, коллеги по цеху! Заметили, что из-за подорожания сливочного масла на +35% и шоколада почти в 2 раза старые расчеты в блокнотах и Excel стали генерировать убыток?*  
>  
> *Мы сделали инструмент, который решает эту рутину раз и навсегда:*  
> *1. Меняете цену масла на складе — все 20 тортов пересчитываются моментально;*  
> *2. Скейлер форм: пересчет с 16 на 22 см с целыми яйцами без деления сырого желтка;*  
> *3. Автоматический учет упёка (+10%) и срезанной шапочки бисквита (+12%);*  
> *4. 1 тап — и готова картинка для заказчика с фото, описанием слоев и QR-кодом на задаток.*  
>  
> *Приложение работает полностью БЕЗ интернета и БЕЗ регистраций/паролей прямо на кухне (экран не тухнет во время замеса).*  
>  
> *Ищем 15 практикующих мастеров на 2 недели тестов. За честную обратную связь — 3 месяца PRO бесплатно + персональная скидка на подписку навсегда. Кому прислать тестовую ссылку — ставьте «+» в комментариях или пишите в ЛС!»*

### 3.3. POS Table Tent Copy at Confectionery Store Checkout (A6 Format)

```
┌──────────────────────────────────────────────────────────┐
│                   ВНИМАНИЕ КОНДИТЕРАМ!                   │
│                                                          │
│        Сколько вы реально зарабатываете на торте         │
│               с учетом новых цен на сырье?               │
│                                                          │
│   • Учитываете ли вы упёк бисквита и срезку купола?      │
│   • Закладываете ли коробку и подложку (280 ₽)?          │
│   • Пересчитали ли сметы после подорожания масла?        │
│                                                          │
│         [ КРУПНЫЙ QR-КОД: БЕСПЛАТНЫЙ КАЛЬКУЛЯТОР ]       │
│                                                          │
│   Сканируйте камерой телефона:                           │
│   Мгновенный расчет себестоимости за 60 секунд.          │
│   Без регистрации. Без интернета. Прямо на кухне.        │
│                                                          │
│  *Первым 15 — 3 мес PRO бесплатно + скидка навсегда      │
└──────────────────────────────────────────────────────────┘
```

---

## 4. 14-Day Sprint Schedule

| Days | Stage | Tasks & Milestones | Owner | Deliverable |
| :---: | :--- | :--- | :---: | :--- |
| **1–3** | **Guerrilla Recruitment** | Send 60 targeted DMs, 5 posts in TG chats, set up POS table tents in 2 retail stores. | Founder | 15 confirmed participants, closed beta chat group. |
| **4–8** | **Kitchen Field Test** | Execute 3 core user journeys (inputting prices, scaling pan dimensions, exporting quote card). | Pastry Chefs | 45 real calculations performed, error logging. |
| **9–11** | **CustDev Interviews** | 1-on-1 15-minute voice calls or Telegram audio notes debriefing. | Founder | Friction assessment sheets, UX bottleneck identification. |
| **12–14** | **WTP Measurement (Paywall)** | Trigger «Пейволл» (Paywall) screen with special offer: 149 ₽/mo or 990 ₽/yr lifetime. | System / Founder | Minimum 4 real payments or confirmed pre-orders. |

---

## 5. Field Interview Questionnaire (CustDev After 3 Orders)

1. **Cascade Repricing Value:** *«Сколько времени у вас раньше занимал пересчет цен после подорожания масла, и сколько занял сейчас в приложении?»*
2. **Kitchen Ergonomics:** *«Погас ли экран хоть раз во время взбивания крема? Удобно ли было нажимать на кнопки, если руки были в муке?»*
3. **Client Reaction to Quotes:** *«Как отреагировал клиент на карточку сметы с QR-кодом СБП? Были ли споры по цене или весу торта?»*
4. **Willingness to Pay (WTP):** *«Если бы приложение стоило 200 ₽ в месяц (цена половины пачки сливочного масла), оформили бы вы подписку, чтобы сохранить базу и автопересчет?»*

---

## 6. Stop Criteria & Correction Triggers (VKP Methodology)

| Observed Fact During Testing | Inference | Stop Severity | Management Decision |
| :--- | :--- | :---: | :--- |
| Chef spends $> 3$ minutes on first dessert | Interface overloaded with inputs | **CRITICAL** | Strip 50% of secondary fields; leave only: Название ➔ Вес ➔ Пресет тары. |
| After changing butter price, cascading impact is missed | Visual feedback lacks clarity | **MEDIUM** | Emphasize Toast notification: *«Обновлено 4 торта. Себестоимость выросла на +80 ₽»*. |
| Less than 20% of clients pay via SBP QR code | Clients hesitant to scan QR in chat | **MEDIUM** | Append raw text payment details below the exported quote card image when sharing. |
| Less than 15% agree to paid subscription | Price barrier or weak value perception | **CRITICAL** | Introduce ROI calculator on «Пейволл»: *«Приложение экономит вам 3 400 ₽ в месяц при цене 199 ₽»*. |

---

## 7. Related Entities

* **All MVP Features:** [Features/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md)
* **Market Review Analysis:** [market-signals-validation.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Market%20search/market-signals-validation.md)
* **Chef Profile (ICP):** [customer-profile.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Customer%20profile/customer-profile.md)
* **Paywall Screen:** [paywall-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/paywall-screen.md)
