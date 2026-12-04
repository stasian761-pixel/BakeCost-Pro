# Screen Specifications and Master Screen Map V1 MVP: «BakeCost Pro»

> **Status:** Approved and Confirmed (V1 MVP Screen Architecture)  
> **Date:** September 2026  
> **Section:** Screens  
> **Tech Stack:** Expo SDK 52+, Expo Router v4, React Native, NativeWind v4, Expo SQLite  
> **Core UX Principle:** "Kitchen First" — large touch targets ($\ge 48–56$ dp), readability from a 1-meter distance, absence of deep multi-level menus, 0% ads.  

---

## 1. Navigation Architecture (Expo Router File Tree)

In V1 MVP, the navigation strictly implements the **5 primary tabs** from `serene-ui-main` and focused utility modal screens:

```
app/
├── _layout.tsx                             # Root layout: SQLite, Zustand, Keep-Awake initialization
├── (tabs)/
│   ├── _layout.tsx                         # Bottom tab bar (5 primary tabs)
│   ├── index.tsx                           # [Screen 1] Daily operations dashboard
│   ├── desserts.tsx                        # [Screen 2] Desserts & sub-recipes catalog (FlatList, ?openCreateSubRecipe, ?prefillName)
│   ├── calculator.tsx                      # [Screen 3] Dessert constructor («Единый кухонный чек», ?mode=new, ?prefillName, ?voiceSaveMode)
│   ├── pantry.tsx                          # [Screen 3b] Raw material pantry (?openCreate=true, ?prefillName)
│   ├── orders.tsx                          # [Screen 4] Orders journal & calendar (FlatList, ?openCreate=true, ?prefillName, ?orderId=...)
│   └── settings.tsx                        # [Screen 5] Bakery settings & chef profile
├── pan-scaler.tsx                          # [Screen 7] Pan Scaler express conversion modal (real catalog dessert scaling)
└── (modals)/
    ├── quote-preview.tsx                   # [Screen 8] Client estimate generator for Max/WA with SBP QR
    └── paywall.tsx                         # [Screen 9] BakeCost PRO subscription paywall
```

---

## 2. Screen Catalog and Specification Links

| № | Screen | ASCII Specification File | Target Features | Brief Purpose |
|:---:|---|---|:---:|---|
| **1** | **Главный дашборд** | 📄 [daily-operations-dashboard-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md) | [VF-01](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md), [VF-11](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md), [VF-12](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md) | Real SQLite urgent order queue (editable on tap), period-switchable Net Profit (`Revenue - Cost - Tax`) with objective dynamics vs prior period, monthly profit sub-card, and inflation banner. |
| **2** | **Каталог десертов** | 📄 [desserts-catalog-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/desserts-catalog-screen.md) | [VF-04](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md), [VF-06](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md) | Showcase with `[Десерты \| Заготовки]` segment, reactive SQLite-backed order template toggle, contextual `+` (new dessert vs new sub-recipe modal), margin %, category chips. |
| **3** | **Кладовая сырья** | 📄 [pantry-catalog-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md) | [VF-02](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md), [VF-03](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md) | Ingredient price registry with pack details, inflation deltas (+8%, −3%), fast receipt price edit, cascading repricing. |
| **4** | **Журнал заказов** | 📄 [orders-calendar-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md) | [VF-10](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md), [VF-11](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md) | Chronological delivery schedule, `[Список \| Календарь]` views, deposit balance, direct call & estimate actions. |
| **5** | **Настройки кондитерской**| 📄 [bakery-settings-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/bakery-settings-screen.md) | Business Model | Pastry chef profile (Anna Vorontsova), PRO status, Finance (hourly rate, tax), Production presets, Data backups. |
| **6** | **Калькулятор десерта** | 📄 [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md) | [VF-04](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md), [VF-05](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md), [VF-06](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md), [VF-07](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md) | Step-by-step cake costing with auto-shrinkage (+10%), trimming (+12%), box bundle (280 ₽), and margin slider. |
| **7** | **Скейлер форм Pan Scaler**| 📄 [pan-scaler-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md) | [VF-08](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md) | Express recipe scaling ($K = D_2^2/D_1^2$) for any selected catalog dessert (`getDessertScalingBundle`) with scaled client price & delta preview and smart whole-egg rounding. |
| **8** | **Генератор сметы Max** | 📄 [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md) | [VF-07](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md), [VF-09](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md), [VF-10](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md) | Offline PNG 4:5 order card rendering with logistics care instructions, dynamic $\pm 10..200$ g tolerance buffer, SBP QR code, and 1-tap native OS Share Sheet. |
| **9** | **Пейволл BakeCost PRO** | 📄 [paywall-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/paywall-screen.md) | Business Model | Paid subscription upgrade screen displayed with Light PRO (290 ₽/mo) and Max PRO (490 ₽/mo) plans. |

---

## 3. End-to-End Screen Transition Flow (User Flow)

```mermaid
flowchart TD
    DASH["[Экран 1] Главный дашборд<br/>(Сводка дня)"]
    PANTRY["[Экран 2] Кладовая сырья<br/>(Цены закупки)"]
    CALC["[Экран 3] Калькулятор десерта<br/>('Единый чек')"]
    ORDERS["[Экран 4] Календарь заказов<br/>(Дедлайны)"]
    SCALER["[Экран 5.1] Pan Scaler<br/>(16 ➔ 22 см)"]
    QUOTE["[Экран 5.2] Смета с QR СБП<br/>(Max / WhatsApp)"]
    PAYWALL["[Экран 5.3] Paywall<br/>(PRO за 200 ₽/мес)"]

    %% Transitions
    DASH -->|Кнопка '+ Десерт' (mode=new)| CALC
    DASH -->|Кнопка 'Форма'| SCALER
    DASH -->|Алерт инфляции| PANTRY
    
    PANTRY -->|Каскадный пересчет за 0.5с| CALC
    PANTRY -->|Лимит >20 продуктов| PAYWALL
    
    CALC -->|Кнопка 'Пересчитать форму'| SCALER
    CALC -->|Кнопка 'Смета клиенту'| QUOTE
    CALC -->|Лимит >5 десертов| PAYWALL
    CALC -->|Кнопка 'Создать заказ'| ORDERS
    
    ORDERS -->|Кнопка 'Отправить смету'| QUOTE
    QUOTE -->|Снять водяной знак| PAYWALL
    SCALER -->|dessertId + scaledRatio| CALC
```
