# Screen 4. Orders Calendar and Deadline Tracker (Orders Calendar)

> **Status:** Approved (V1 MVP Screen Architecture)  
> **Date:** September 2026  
> **Section:** Screens (Screen 4)  
> **Expo Router Route:** `app/(tabs)/orders.tsx` (Fourth Tab)  
> **Feature Specifications:**  
> * ⚙️ [VF-10: Dynamic SBP Payment QR](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)  
> * ⚙️ [VF-11: Orders Calendar](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md)  
> **Related Screens:**  
> * ➔ [Screen 1: Main Dashboard](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)  
> * ➔ [Screen 3: Dessert Calculator](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * ➔ [Screen 5.2: Max/WA Estimate Generator](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  
> * 📄 [Technical Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  

---

## 1. Purpose and Usage Context

The Orders Calendar shields the pastry chef from the chaos of fragmented paper notebooks and lost chat agreements in messaging apps.  
It provides:
1. Chronological deadline tracking (due today, tomorrow, over the weekend);
2. Tracking of collected deposits (50%) and remaining balance due upon cake handover;
3. 1-click transmission of visual client estimates with SBP QR directly to WhatsApp or Telegram.

---

## 2. Interface Wireframe (ASCII)

```
┌────────────────────────────────────────────────────────┐
│ 📅 Календарь заказов                        [ + Новый ]│
├────────────────────────────────────────────────────────┤
│ ФИЛЬТРЫ: [ [Все] ]  [ В работе (4) ]  [ Готовы (2) ]   │
├────────────────────────────────────────────────────────┤
│ 📌 СЕГОДНЯ, 24 СЕНТЯБРЯ:                               │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🎂 Торт «Сникерс» (2.2 кг)         ⏰ 18:00 (Через 4ч)│ │
│ │ Клиент: Елена • +7 (913) 456-78-90 (WhatsApp)      │ │
│ │ 🔒 Цена: 3 960 ₽ (зафиксирована) • [ ✅ 2 000 ₽ задаток ]│ │
│ │ К доплате при вручении:                    1 960 ₽ │ │
│ │ ℹ️ С/с выросла на +72 ₽ после заказа (чистыми 1888₽)│ │
│ │ ────────────────────────────────────────────────── │ │
│ │ Статус: [ 🟡 В сборке ▾ ]     [ 💬 Отправить смету ]│ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ 📌 ЗАВТРА, 25 СЕНТЯБРЯ:                                │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🍓 Бенто «Клубника-Ваниль» (500 г)         ⏰ 12:00 │ │
│ │ Клиент: Ольга С. • +7 (923) 111-22-33              │ │
│ │ Сумма: 1 400 ₽   •   Задаток: [ ⏳ Ожидает 700 ₽ ] │ │
│ │ К доплате при вручении:                      700 ₽ │ │
│ │ ────────────────────────────────────────────────── │ │
│ │ Статус: [ ⚪ Новый ▾ ]        [ 💬 Отправить смету ]│ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ 📌 СУББОТА, 28 СЕНТЯБРЯ (ВЫХОДНЫЕ):                    │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 👑 Свадебный 2 яруса (4.5 кг)              ⏰ 15:00 │ │
│ │ Клиент: Анастасия (Telegram)                       │ │
│ │ Сумма: 9 800 ₽   •   Задаток: [ ✅ 5 000 ₽ внесен ] │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
├────────────────────────────────────────────────────────┤
│ [ 🏠 Главная ] [ 📦 Кладовая ] [ 🍰 Десерты ] [ 📅 Заказы ]│
└────────────────────────────────────────────────────────┘
```

---

## 3. Quick Order Modal Workflow

Tapping button `[ + Новый ]` (or routing via Dashboard `/(tabs)/orders?openCreate=true` / `/(tabs)/orders?orderId=<id>`) opens the streamlined order creation / edit modal:
* **Editable Quick Dessert Template Cards (`useOrderTemplatesStore`):** Quick template cards (with `✕` delete icon on each card) allow deleting **all** template cards via `clearTemplates()` without them re-appearing/resurrecting, leaving the template slot empty until new catalog desserts are assigned via **«Назначить»** (and persisting `templateIds` across sessions in SQLite `usage_events` on Android/iOS and `bakecost_order_template_ids_v1` in Web `localStorage`).
* **Weight Tolerance Buffer Integration (`10 / 50 / 100 / 150 / 200 г`):** The order creation modal lets the baker pick `weightBufferG` (auto-filled from the selected catalog dessert), forwards it to [Screen 5.2](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md), and applies the real `dessertWeightBufferG` during scale handover verification (`recordOrderHandover`).
* **Direct Order Editing & Relevance Sync:** Tapping `[ Редактировать ]` on an order card — or opening `/(tabs)/orders?orderId=<id>` from the Dashboard urgent order widget — opens the real SQLite order for editing (e.g. changing delivery date/time or status), immediately updating its priority slot on the Dashboard.
* Due date and pickup time (with quick presets «Сегодня», «Завтра», «Суббота», time slots, and native date picker);
* Client name and phone number;
* Order total and automated calculation of 50% deposit amount;
* Action buttons:
  - **`[ Сохранить и сформировать смету с QR СБП ]`** ➔ navigates to [Screen 5.2](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md);
  - **`[ Редактировать ]`** ➔ allows modifying an existing order directly from its card;
  - **`[ В калькулятор ]`** ➔ opens the dessert in the calculator for custom recipe and cost adjustments.

---

## 4. Calendar View Architecture

* **Strict 7-Day Grid:** Built with fixed 7-column rows (`width: 14.28%`) eliminating wrapping and layout distortion on all screen densities.
* **Month Navigation:** Header with `<` (Previous Month), `>` (Next Month), and `[ Сегодня ]` button for fast return to current reality. Current month and year auto-detected dynamically via `dayjs`.
* **Indicator Badges:** Days with active orders display badge counters indicating order volume.

---

## 5. Technical Stack Integration

* **Chronology Engine:** Built on [`dayjs`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md) (`ru` locale) with `isToday` and `isTomorrow` plugins for real-time section grouping.
* **Direct Communication:** Client phone dialing (`tel:`) and chat initiation (`whatsapp://send`) execute via [`expo-linking`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md) in 1 tap without intermediate copy-paste steps.
