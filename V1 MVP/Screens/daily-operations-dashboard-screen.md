# Screen 1. Daily Operations Summary Dashboard

> **Status:** Approved (V1 MVP Screen Architecture)  
> **Date:** September 2026  
> **Section:** Screens (Screen 1)  
> **Expo Router Route:** `app/(tabs)/index.tsx` (First Tab)  
> **Feature Specifications:**  
> * ⚙️ [VF-01: Autonomous Guest Start](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md)  
> * ⚙️ [VF-11: Orders Calendar](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md)  
> * ⚙️ [VF-12: Kitchen Guard (Keep-Awake)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)  
> **Related Screens:**  
> * ➔ [Screen 2: Pantry Catalog](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md)  
> * ➔ [Screen 3: Dessert Calculator](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * ➔ [Screen 4: Orders Calendar](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> * ➔ [Screen 5.1: Pan Scaler Express Modal](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)  
> * ➔ [Screen 5.3: BakeCost PRO Paywall](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/paywall-screen.md)  

---

## 1. Purpose and Usage Context

The Main Dashboard serves as the central operational command post when launching the application. It is engineered so the pastry chef understands the situation in **2 seconds**:
1. Which orders are due today and tomorrow (deadlines);
2. How much clean take-home profit was earned during the current week;
3. Whether critical price spikes occurred for dairy butter or cream cheese;
4. Immediate access to the cake calculator and pan scaler via large touch targets.

---

## 2. Interface Wireframe (ASCII)

```
┌────────────────────────────────────────────────────────┐
│ 🎂 BakeCost Pro                 24 сен, Вт   [ ⭐ PRO ] │
├────────────────────────────────────────────────────────┤
│ Привет, Анна! 👋                                       │
│                                                        │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 💰 ЧИСТАЯ ПРИБЫЛЬ ЭТОЙ НЕДЕЛИ:       24 600 ₽      │ │
│ │ Выполнено заказов: 6 шт   •   Средняя маржа: 52%   │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ ⚠️ ИНФЛЯЦИОННЫЙ АЛЕРТ:                                 │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🔴 Масло 82.5% подорожало на +18% (235 ₽/пачка)    │ │
│ │ [ ⚡ Пересчитать все 24 торта каскадом ] (Кнопка)  │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ ⏰ СРОЧНЫЕ ЗАКАЗЫ (СЕГОДНЯ И ЗАВТРА):                 │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🎂 Торт «Сникерс» (2.2 кг)         Сегодня, 18:00  │ │
│ │ Клиент: Елена (WhatsApp)      Остаток к доплате:   │ │
│ │ Статус: [ 🟡 В сборке ]                    1 800 ₽ │ │
│ └────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🍓 Бенто «Клубника-Ваниль»         Завтра, 12:00   │ │
│ │ Клиент: Ольга (+7 913...)     Остаток к доплате:   │ │
│ │ Статус: [ ⚪ Новый ]                         900 ₽ │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ ══════════════ БЫСТРЫЕ ДЕЙСТВИЯ (>=56dp) ═════════════ │
│ [ 🎂 ПОСЧИТАТЬ НОВЫЙ ТОРТ ]    [ 📐 ПЕРЕСЧИТАТЬ ФОРМУ ]│
│                                                        │
├────────────────────────────────────────────────────────┤
│ [ 🏠 Главная ] [ 📦 Кладовая ] [ 🍰 Десерты ] [ 📅 Заказы ]│
└────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Component Specifications

### 3.1. Weekly Financial Widget
* Displays total net take-home earnings of the baker across the last 7 days (formula: $\text{Revenue} - \text{Cost} - \text{Tax}$).
* Typography: large bold monospace numerals (32 sp, vibrant green `#16A34A` against dark card background).

### 3.2. Inflation Alert Banner
* Displays dynamically if within the last 14 days any key ingredient price in the Pantry ([Screen 2](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md)) surged by over 10%.
* Action button `[ ⚡ Пересчитать все 24 торта каскадом ]` triggers the SQLite transaction ([VF-03](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)) and dismisses the alert banner immediately.

### 3.3. Urgent Orders Widget
* Displays up to 3 impending orders from the calendar ([Screen 4](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)).
* Tapping a card opens detailed order info and quote transmission action ([Screen 5.2](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)).

### 3.4. Kitchen Action Buttons (Kitchen Buttons)
* Button height: **$\ge 56$ dp** for effortless tapping with flour-dusted fingers or knuckles on the prep table.
* Button *«Посчитать новый торт»* routes to [Screen 3 (Dessert Calculator)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md).
* Button *«Пересчитать форму»* opens the express scaler modal [Screen 5.1](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md).
