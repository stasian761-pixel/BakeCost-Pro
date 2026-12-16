# BakeCost Pro: V1 MVP Architecture & Fast Validation Hub

> **Purpose:** Practical baseline for rapid development and validation of the BakeCost Pro core (MVP 0.1) using AI agents.  
> **Commit Date:** September 2026  
> **Methodological Foundation:** VKP 2.0 Model (`Polnaya_arhitektura_modeli_VKP`), TRIZ (IFR / Ideal Final Result), Kitchen First principles.  
> **Relation to Full Base:** This directory contains a filtered core of 5 screens and 12 features protected against combinatorial explosion, adapted to pastry chef workflows from `AI Docs/Marketing/Market search`. The remainder of the ecosystem (up to 100 features) is moved to the v0.2–v0.5 release patch plan in [`advanced-vkp-features-patch-plan.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Task%20new%20patch/advanced-vkp-features-patch-plan.md).

---

## 1. V1 MVP Directory Map and Navigation

| Section | Document Link | Description and Purpose |
| :--- | :--- | :--- |
| **Stack** | 🛠️ [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md) | Technology stack: Expo SDK 52+, SQLite, Drizzle, Zustand, 100% Offline-First |
| **Feature Registry** | ⚡ [Features/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md) | Registry of 12 core features (VF-01 — VF-12) and scoping matrix |
| **User Profile** | 👩‍🍳 [Marketing/Customer profile/customer-profile.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Customer%20profile/customer-profile.md) | User persona (Anna, 29 y.o.), daily kitchen workflow, and pain points |
| **Concept** | 💡 [Marketing/Idea/idea-concept.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Idea/idea-concept.md) | V1 MVP concept, food cost formulas, culinary constants, and subscription tiers |
| **Research** | 📊 [Marketing/Market search/market-signals-validation.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Market%20search/market-signals-validation.md) | Competitor reviews analysis, BakeMaster/Excel flaws, and real demand signals |
| **Customer Pains** | 💔 [Marketing/Pain CA/customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md) | Detailed analysis of 6 key pains and calculated hidden losses (15–35k ₽/month) |
| **Screens Master** | 📱 [Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md) | Architecture of strictly 7 Kitchen UI screens (4 tabs + 3 modals) with interactive User Flow |
| **Validation** | 🧪 [Validation/validation-protocol.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Validation/validation-protocol.md) | 14-day field test protocol on 15 pastry chefs with zero ad budget |
| **Rules** | 📜 [Rules/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/README.md) | Общие правила взаимодействия, регламент Zero Hallucination, простые объяснения и стандарты сборки MVP |

---

## 2. Key Architectural Differences Between V1 MVP and the Full AI Docs Base

| Criterion | Full `AI Docs` Base (v1.0 Vision) | Focused `V1 MVP` Core (v0.1 Release) | Rationale for V1 MVP |
| :--- | :--- | :--- | :--- |
| **Feature Count** | 100 specifications (F-001 — F-100) | **12 core features (VF-01 — VF-12)** | Eliminates combinatorial integration explosion and dev paralysis. |
| **Screen Count** | 15+ screens, tours, sandboxes, radars | **Strictly 7 Kitchen UI screens (4 tabs + 3 modals)** | Pastry chef masters the app in 2 minutes without tutorials. |
| **Authentication** | Multi-provider (SMS, VK, Yandex) | **Zero-Auth (Instant Local Start)** | Removes onboarding drop-off. 800 ms cold start to calculator. |
| **Infrastructure** | Hybrid SQLite + Supabase + FNS API | **100% Offline-First on SQLite** | Zero server dependency, 100% data loss protection. |
| **Development Timeline** | 2–3 months of monolithic build | **3–5 days with AI agents** | Fast transition to field tests with real pastry chefs. |
| **Subsequent Features** | Mixed in the general registry | Deferred to patch plan v0.2–v0.5 | Features layered strictly on top of a validated foundation. |

---

## 3. Catalog of 7 Key Kitchen UI Screens (4 Tabs + 3 Modals)

1. [**«Главный дашборд операционной сводки» (Daily Operations Dashboard)**](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md) — daily summary, fulfillment deadlines, net weekly profit.
2. [**«Кладовая сырья и экспресс-переоценка» (Pantry & Quick Repricing)**](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md) — 30 pantry items, cascading recalculation in 35 ms.
3. [**«Конструктор десерта («Единый чек»)» (Dessert Calculator / "Unified Receipt")**](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md) — baking shrinkage (+10%), sponge trimming (+12%), packaging bundle (280 ₽), margin slider, and 4% NPD tax.
4. [**«Календарь заказов и трекер дедлайнов» (Orders Calendar & Deadline Tracker)**](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md) — chronological list, 50% deposit status, remaining balance, WhatsApp call action.
5. **Modal Kitchen Tools:**
   - [**5.1. «Экспресс-скейлер форм Pan Scaler»**](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md) — recalculation $K = (D_2/D_1)^2$ and smart fractional egg conversion.
   - [**5.2. «Генератор графической сметы Max (PNG 4:5)»**](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md) — offline quote card with photo, $\pm 150$ g buffer, and SBP payment QR.
   - [**5.3. «Пейволл BakeCost PRO»**](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/paywall-screen.md) — 10x ROI guarantee, 200 ₽/month subscription.

---

## 4. Catalog of 12 Core Features (PRD & AC)

* **VF-01:** [«Автономный гостевой старт (Zero-Auth)»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md)
* **VF-02:** [«Предзагруженная база цен сырья осени 2026 г.»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md)
* **VF-03:** [«Каскадный реактивный пересчет себестоимости»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)
* **VF-04:** [«Встроенные коэффициенты кулинарных потерь (упёк и срезка)»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md)
* **VF-05:** [«Готовый пресет комплекта упаковки (280 ₽)»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md)
* **VF-06:** [«Симулятор чистой прибыли («В карман») и налог НПД»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md)
* **VF-07:** [«Весовой буфер ручной работы ($\pm 150$ г)»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md)
* **VF-08:** [«Экспресс-скейлер форм Pan Scaler и Smart Egg Converter»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md)
* **VF-09:** [«Офлайн-генератор графической сметы Max (PNG 4:5)»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)
* **VF-10:** [«Динамический платежный QR-код СБП на задаток (50%)»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)
* **VF-11:** [«Хронологический календарь дедлайнов заказов»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md)
* **VF-12:** [«Kitchen Guard: Непрерывная подсветка экрана и Heavy Haptics»](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)

---

## 5. External Alpha Acquisition Perimeter (`bakecost.ru`)

Outside the 7 offline mobile screens and 12 core features (`VF-01`–`VF-12`), closed alpha recruitment runs via an external Zero-PII web landing + Telegram qualification bot:
* **Landing Design Spec:** [alpha-landing-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Design/alpha-landing-design.md) ([English](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Design/alpha-landing-design-en.md))
* **Lovable Web Mockup:** [pixel-perfect-screenshot-main](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/routes/index.tsx) (static fallback: [landing/index.html](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/landing/index.html))
* **Deployment & Field Validation:** [deploy/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/deploy/README.md) | [validation-protocol.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Validation/validation-protocol.md)
