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
1. Which orders from the SQLite database are due today (or ready for pickup) and what is next in queue (`selectUrgentDashboardOrders`);
2. How much clean take-home profit ($\text{Revenue} - \text{Cost} - \text{Tax}$) was earned over the selected period (`Неделя` / `Месяц` / `Полгода` / `Год`) compared against the previous period, alongside current month net profit;
3. Whether critical price spikes occurred in the pantry ingredients;
4. Immediate one-tap access via kitchen touch targets ($\ge 56$ dp) to create a new order, create a new dessert from scratch, or open the Pan Scaler.

---

## 2. Interface Wireframe (ASCII)

```
┌────────────────────────────────────────────────────────┐
│ 🎂 BakeCost Pro                 24 ноя, Вт             │
├────────────────────────────────────────────────────────┤
│ Добрый день, Анна                                      │
│                                                        │
│ ┌────────────────────────────────────────────────────┐ │
│ │ Сводка: [Неделя][Месяц][Полгода][Год]   [ +12% ↗ ] │ │
│ │ 💰 ЧИСТАЯ ПРИБЫЛЬ:                 <Period Profit> │ │
│ │ ┌────────────────────┐ ┌─────────────────────────┐ │ │
│ │ │ Заказов            │ │ Прибыль за месяц        │ │ │
│ │ │ N · Выручка ₽ [📊] │ │ <Current Month Profit>  │ │ │
│ │ └────────────────────┘ └─────────────────────────┘ │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ ⚠️ ИНФЛЯЦИОННЫЙ АЛЕРТ:                                 │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🔴 Масло 82.5% подорожало на +18% (235 ₽/пачка)    │ │
│ │ [ ⚡ Пересчитать все 24 торта каскадом ] (Кнопка)  │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ ⏰ СРОЧНЫЕ ЗАКАЗЫ (РЕАЛЬНЫЕ ДАННЫЕ SQLITE):             │
│ ┌────────────────────────────────────────────────────┐ │
│ │ ● СЕГОДНЯ / ГОТОВ К ВЫДАЧЕ        Сегодня, 18:30   │ │
│ │ Реальный заказ из БД (`selectUrgentDashboardOrders`)│ │
│ │ Клиент · Телефон (`tel:`)    [ ✓ Готов ]  [ 📞 ]   │ │
│ └────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────┐ │
│ │ ● БЛИЖАЙШИЙ ПО СРОКУ              Завтра, 14:00    │ │
│ │ Следующий актуальный заказ в очереди   [ Открыть ] │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ ══════════════ БЫСТРЫЕ ДЕЙСТВИЯ (>=56dp) ═════════════ │
│ [ ➕ Заказ ]       [ 🍲 + Десерт ]       [ ↔️ Форма ]  │
│                                                        │
├────────────────────────────────────────────────────────┤
│ [ 🏠 Главная ] [ 📦 Кладовая ] [ 🍰 Десерты ] [ 📅 Заказы ]│
└────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Component Specifications

### 3.1. Period Financial Summary & Statistics Widget
* Implemented via `computeDashboardStats({ orders, period, desserts, defaultTaxRatePercent, now })` in [dashboard-stats.ts](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/src/core/services/dashboard-stats.ts).
* **Hero Metric (Net Profit Only):** Displays strictly clean net profit for the selected period (`Revenue - Cost - Tax`), never adding revenue and profit together.
* **Period Selector (`DashboardStatsPeriod`):** Switchable between `week` (`Неделя`), `month` (`Месяц`), `half_year` (`Полгода`), and `year` (`Год`).
* **Objective Dynamics Badge:** Computes percentage change vs. the immediately preceding period and opens a detailed statistics modal when tapped.
* **Sub-cards Row:**
  * *Orders Card:* Displays order count and total revenue for the selected period with a quick button to inspect period statistics in the modal.
  * *Monthly Net Profit Card («Прибыль за месяц»):* Always shows net profit earned in the current calendar month.

### 3.2. Inflation Alert Banner
* Displays dynamically if within the last 14 days any key ingredient price in the Pantry ([Screen 2](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md)) surged by over 10%.
* Action button `[ ⚡ Пересчитать все 24 торта каскадом ]` triggers the SQLite transaction ([VF-03](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)) and dismisses the alert banner immediately.

### 3.3. Urgent Orders Widget (Real SQLite Data)
* Powered by `selectUrgentDashboardOrders(orders, now)` returning `{ primaryOrder, secondaryOrder }` sorted by relevance and delivery deadline (no hardcoded sample orders).
* **Primary Card (Today / Ready):**
  * Displays real dessert name, client name, delivery time, and status (`ГОТОВ К ВЫДАЧЕ` when marked ready).
  * Tapping the card routes to the real order edit modal via `/(tabs)/orders?orderId=${order.id}` so delivery time/date changes immediately recalculate slot relevance.
  * Tapping `[Готов]` updates the order status to `'ready'` in SQLite (or opens the order when already ready).
  * Tapping `[📞]` triggers a phone call (`tel:`) using the real client phone number stored on the order.
* **Secondary Card (Next Relevant Order):**
  * Displays the next closest pending order in the queue after the primary card.
  * Tapping the card or `[Открыть]` routes directly to `/(tabs)/orders?orderId=${order.id}` for editing or quote sharing ([Screen 4](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md), [Screen 5.2](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)).

### 3.4. Kitchen Action Buttons (Kitchen Buttons)
* Button height: **$\ge 56$ dp** for effortless tapping with flour-dusted fingers or knuckles on the prep table.
* **«Заказ»** (rendered without duplicate `+` text next to the `+` icon) routes to `/(tabs)/orders?openCreate=true` and immediately opens the New Order creation sheet.
* **«+ Десерт»** routes to `/(tabs)/calculator?mode=new`, opening an empty New Dessert creation card rather than a default Snickers stub.
* **«Форма»** routes to `/pan-scaler` ([Screen 5.1](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)) to pick an existing catalog dessert and scale its pan diameter.
