# Screen 4.1. Orders Ledger & Production Calendar

> **Status:** Approved (Specification and UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Path:** `app/(tabs)/orders.tsx` (Bottom Tab 4: «Заказы»)  
> **Purpose:** Central production calendar and commercial orders ledger for artisanal bakers. Delivers end-to-end deadline tracking (baking, filling stabilization, final decorating), financial cash flow management (SBP advance deposits and remaining balance due on handover), handover logistics (pickup vs. courier delivery), and visual kitchen workload capacity tracking across the month.

---

## 1. Problem Statement & Business Value

* **Multi-Stage Pastry Production Timeline:** Unlike on-demand restaurant cooking, custom cakes require strict multi-phase scheduling:
  1. **48 Hours Prior (D-2):** Baking sponge cakes and blast-freezing fruit compote/confit inserts;
  2. **24 Hours Prior (D-1):** Cake assembly in pastry rings, syrup soaking, and stabilization under press in refrigeration (6–8 hours for mousse/cream firming);
  3. **Due Date (D-Day):** Ganache/velour coating, delicate fresh berry arrangement, custom acrylic toppers, and boxing 1–2 hours before client handover.
* **Cash Flow Control on Advances (SBP Deposits):** The craft pastry standard in Russia and CIS is booking the production date with a 30–50% advance deposit. Confectioners need immediate clarity: *«Who paid their deposit? How much remains to be collected upon handover via cash or bank transfer?»*.
* **Kitchen Capacity Bottlenecks (Capacity Limit):** A home bakery or boutique studio physically cannot output more than 3–5 multi-tier cakes on a single date due to refrigerator shelf limits and intricate decorating hours. A color-coded workload indicator ("traffic light") prevents burnout and catastrophic delivery delays.

---

## 2. Kitchen UI Ergonomics & Dual-View Modes
 
* **Dual-View Modes & PRO Tier Boundary (Dual View & PRO Paywall):**
  - **«Хронология (Список дедлайнов)» (Available on Free & PRO):** Chronological order grouping with exact handover milestones (`Today, 14:00`, `Tomorrow, 11:30`). Optimized for morning kitchen briefings.
  - **«Календарная сетка (Сетка месяца)» (BakeCost PRO Feature):** Compact $7 \times 5$ calendar grid showing adaptive daily workload indicators:
    - 🟢 Green dot — comfortable production level ($\le 50\%$ of studio capacity limit);
    - 🟡 Yellow dot — high utilization (up to $100\%$ limit);
    - 🔴 Red dot — capacity overload (exceeded cake count limit or weight $\ge 12$ kg configured in [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)).
    - *On Free Plan:* tapping the Month Grid mounts an informative modal preview routing to BakeCost PRO subscription ([Screen 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)).
* **Countdown Engine & Offline Push Alerts (Urgency Engine):** If handover is due in $<2$ hours on the current day, the badge flashes in high-contrast amber-red: `🔥 Due Today at 14:00 (1.5 hrs remaining)`. System schedules local offline push alerts via `expo-notifications` at 60 and 30 minutes without requiring active internet connection.
* **Cascading Customer Communications (Cascade Comms):** Every card provides 1-tap call `[ 📞 Позвонить ]` (native dialer) and messenger `[ 💬 Max ]` with automated fallback: *Max ➔ WhatsApp / Telegram ➔ clipboard copy of SBP details and cake car transport guidelines*.
* **Financial Payment Balance:** Prominently highlights collected funds vs outstanding receivables: `Advance: 2,400 ₽ (SBP) [✓]` and `Balance: 2,400 ₽ due upon handover`.
* **Guarded Quick-Menu Status Stepper:** Tapping the status pill opens an oversized ActionSheet / BottomSheet menu ($\ge 48$ dp touch targets), preventing accidental status skips while handling devices with flour-coated kitchen hands.

---

## 3. ASCII-схема интерфейса (Wireframe)

```
┌──────────────────────────────────────────────────┐
│ 📅 Заказы кондитера        [ Сентябрь 2026 ▾ ]   │
│ 8 активных • Выручка: 38 400 ₽ (Остаток: 16 800 ₽)│
├──────────────────────────────────────────────────┤
│ Вид: [ (•) Список дедлайнов ]  [ ( ) Сетка месяца ]│
│                                                  │
│ Статусы:                                         │
│ [ [Все (8)] ] [ В работе (3) ] [ Готовы (2) ] ➔  │
├──────────────────────────────────────────────────┤
│ СЕГОДНЯ, 22 СЕНТЯБРЯ (Вторник) — 2 заказа        │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🔥 14:00 (через 1 ч 15 мин)   [ 🚗 Самовывоз ]│ │
│ │ 🎂 Торт «Манго-Маракуйя» • 2.2 кг            │ │
│ │ 👤 Анна Смирнова          [ 📞 ] [ 💬 Max ]  │ │
│ │ ──────────────────────────────────────────── │ │
│ │ Сумма: 4 800 ₽ | Аванс: 2 400 ₽ (СБП) [✓]    │ │
│ │ ⚠️ К ПОЛУЧЕНИЮ: 2 400 ₽ ПРИ ВЫДАЧЕ           │ │
│ │ Декор: Топпер «С днем рождения!», свечи 5 шт │ │
│ │ Статус: [ 🎨 Нанесение декора ▾ ]            │ │
│ ├──────────────────────────────────────────────┤ │
│ │ ⏰ 18:30                      [ 🛵 Яндекс Дост]│ │
│ │ 🧁 Капкейки «Красный бархат» (12 шт)         │ │
│ │ 👤 Михаил Гордеев         [ 📞 ] [ 💬 Max ]  │ │
│ │ ──────────────────────────────────────────── │ │
│ │ Сумма: 3 600 ₽ | ОПЛАЧЕНО 100% [✓]           │ │
│ │ 📦 Адрес: ул. Ленина, д. 42, кв. 15          │ │
│ │ Статус: [ ✅ Готов к отправке ▾ ]            │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ЗАВТРА, 23 СЕНТЯБРЯ (Среда) — 1 заказ            │
│ ┌──────────────────────────────────────────────┐ │
│ │ ⏰ 12:00                      [ 🚗 Самовывоз ]│ │
│ │ 🎂 Торт «Шоколадный трюфель» • 2.0 кг        │ │
│ │ 👤 Екатерина Волкова      [ 📞 ] [ 💬 Max ]  │ │
│ │ ──────────────────────────────────────────── │ │
│ │ Сумма: 4 200 ₽ | Аванс: 2 000 ₽ • Ост: 2200 ₽│ │
│ │ Статус: [ 🥣 Пропитка и сборка (D-1) ▾ ]     │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ СУББОТА, 26 СЕНТЯБРЯ — СВАДЕБНЫЙ ДЕНЬ (3 торта) 🔴│
│ ┌──────────────────────────────────────────────┐ │
│ │ ⚠️ ВНИМАНИЕ: Максимальная загрузка цеха!     │ │
│ │ 3 ярусных торта (общий вес: 14.5 кг)         │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│                    [ + Новый заказ ] (FAB)       │
├──────────────────────────────────────────────────┤
│ ══════════════ НИЖНИЙ ТАБ-БАР ══════════════════ │
│ [ 📊 Сводка ] [ 🎂 Десерты ] [ 🏪 Склад ] [📅 ЗАКАЗЫ] │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component Specification

### 4.1. App Bar Header & Financial Summary
* **Title:** *"Pastry Orders Ledger"* with calendar month selector `[ September 2026 ▾ ]`.
* **Revenue & Outstanding Balance Bar:**
  - Active Orders Count: `8 active orders`;
  - Projected Monthly Revenue: `38,400 ₽`;
  - Pending Receivables Tracker: `Pending: 16,800 ₽` (sum of all uncollected order balances).

### 4.2. Dual-View Toggle (Segment Control)
* **`[ Agenda Timeline ]`:** Chronological cards grouped by delivery milestones (`Today`, `Tomorrow`, `Saturday`, `Later`).
* **`[ Month Grid ]`:** Monthly calendar matrix:
  - Color-coded workload dots beneath each day;
  - Days with $\ge 5$ cakes shaded in soft red to signal capacity limit;
  - Tapping a date filters the agenda below.

### 4.3. Status Filter Chips
* `[ All (8) ]`
* `[ 🥣 In Prep (3) ]` (baking and stabilization)
* `[ 🎨 Decor (1) ]` (finishing and packaging)
* `[ ✅ Ready (2) ]` (in refrigerator awaiting customer)
* `[ 🚚 Delivery (1) ]` (handed over to courier)
* `[ 📦 Completed (Archive) ]`

### 4.4. Order Ledger Card Architecture
1. **Time & Logistics Strip:**
   - Handover target: `⏰ 14:00`;
   - Urgency warning if $<2$ hours today: `🔥 Due in 1 hr 15 mins`;
   - Handover Mode: `[ 🚗 Self-Pickup ]` or `[ 🛵 Courier ]` with delivery address.
2. **Dessert Title & Scale:**
   - Prominent font (e.g., *"🎂 Mango Passion Cake • 2.2 kg"*).
3. **Customer Info & Communication Actions:**
   - Client name (tapping navigates to [Screen 6.2: Customer Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-62-customer-profile-preferences--order-history));
   - Quick Call `[ 📞 ]` triggers native system dialer;
   - Messenger `[ 💬 Max ]` opens customer conversation.
4. **Financial Settlement Block:**
   - Total retail price: `4,800 ₽`;
   - Advance deposit: `Deposit: 2,400 ₽ (SBP) [✓]`;
   - Outstanding balance: `⚠️ Due on Pickup: 2,400 ₽` (or `Paid in Full 100% [✓]`).
5. **Decoration Notes & Customizations:**
   - Custom lettering, candle packs, packaging color (e.g. *"Acrylic 'Happy B-Day' topper, 5 candles"*).
6. **Live Production Status Stepper:**
   - Interactive dropdown button (`[ 🎨 Нанесение декора ▾ ]`) changing order lifecycle with tactile feedback.

### 4.5. Floating Action Button (FAB) `[ + New Order ]`
* Pinned in bottom-right corner above tab bar.
* Minimum touch target $56 \times 56$ dp.
* Opens order setup form ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-42-order-details--setup-form)).

---

## 5. TypeScript Data Model (`OrderLedgerItem` & `WorkloadDay`)

```typescript
export type OrderProductionStatus = 
  | 'new'               // New inquiry (pending deposit confirmation)
  | 'baking'            // D-2: Sponges baked, confit blast-frozen
  | 'stabilization'     // D-1: Ring assembly, soaking, refrigerated press
  | 'decorating'        // D-Day: Ganache, frosting, fresh berry mount
  | 'ready'             // Boxed in refrigerator awaiting pickup
  | 'in_delivery'       // Handed to courier driver
  | 'completed'         // Handover confirmed, balance paid
  | 'cancelled';        // Cancelled

export type HandoverMethod = 'pickup' | 'yandex_delivery' | 'personal_delivery';

export interface OrderLedgerItem {
  id: string;                         // Order UUID
  orderNumber: string;                // "ORD-2026-089"
  
  // Handover Scheduling
  dueDate: string;                    // "2026-09-22"
  dueTime: string;                    // "14:00"
  isUrgentToday: boolean;             // true (if <2h left today)
  
  // Dessert Details
  dessertId: string;                  // Referenced dessert UUID
  dessertName: string;                // "Mango Passion Cake"
  targetWeightKg: number;             // 2.2
  servingsCount: number;              // 10-12
  decorNotes?: string;                // "Topper 'Happy B-Day', 5 candles"
  
  // Customer Details
  clientId: string;                   // Customer UUID
  clientName: string;                 // "Anna Smirnova"
  clientPhone: string;                // "+7 999 123-45-67"
  
  // Financials & SBP Deposits
  totalPriceRub: number;              // 4800.00
  depositAmountRub: number;           // 2400.00
  depositPaid: boolean;               // true
  depositPaymentMethod: 'sbp' | 'card' | 'cash';
  remainingBalanceRub: number;        // 2400.00
  isFullyPaid: boolean;               // false
  
  // Logistics
  handoverMethod: HandoverMethod;     // 'pickup'
  deliveryAddress?: string;           // "42 Lenin St, Apt 15"
  
  // Production Stage
  status: OrderProductionStatus;      // 'decorating'
  
  createdAt: string;                  // ISO 8601
  updatedAt: string;                  // ISO 8601
}

export interface WorkloadDay {
  date: string;                       // "2026-09-26"
  ordersCount: number;                // 3
  totalWeightKg: number;              // 14.5
  loadLevel: 'low' | 'medium' | 'overload'; // 'overload' (red badge)
}
```

---

## 6. Inter-Screen Navigation Map (Routing Map)

```mermaid
flowchart TD
    ORDERS["[4.1] Orders Ledger & Production Calendar<br/>(app/(tabs)/orders.tsx)"]
    
    %% Inbound Routes
    TAB_BAR["Bottom Tab Bar (Tab 4 'Orders')"] --> ORDERS
    DASHBOARD["[1.1] Operations Dashboard<br/>(Click on 'Today's Deadlines')"] --> ORDERS
    VOICE["[5.1] Hands-Free Kitchen Mode<br/>('What is on my schedule today?')"] --> ORDERS
    
    %% Outbound Routes
    ORDERS -->|Card Tap / FAB '+'| ORDER_EDIT["[4.2] Order Setup & Details Form<br/>(app/(modals)/order-edit.tsx)"]
    ORDERS -->|"[ 💬 Max ] / Send Quote"| QUOTE_GEN["[5.2] Max Quote Generator<br/>(app/(modals)/quote-preview.tsx)"]
    ORDERS -->|Customer Name Tap| CLIENT_PROFILE["[6.2] Customer Profile & History<br/>(app/clients/[id].tsx)"]
    ORDERS -->|"[ 📞 Call ]"| DIALER["Native Phone Dialer"]
    
    %% Synchronization
    ORDER_EDIT -->|Save Order| ORDERS
    ORDERS -.->|Today's Schedule Broadcast| DASHBOARD_SYNC["[1.1] Operations Dashboard"]
```

---

## 7. Screen Acceptance Criteria

* **AC-1 (Instant Mode Toggling & PRO Paywall):** On PRO plans, toggling between Agenda Timeline and Monthly Workload Grid executes in $<16$ ms. On Free plans, switching to the Monthly Grid mounts a conversion modal leading to BakeCost PRO subscription ([Screen 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)).
* **AC-2 (Urgency Triggers & Offline Local Push):** If an order is not marked `ready` / `completed` and the handover `dueTime` is $<120$ minutes from current device time today, the card flashes an urgent amber-red badge, sorts to the top of the schedule, and schedules local push notifications via `expo-notifications` at 60 and 30 minutes without cellular data.
* **AC-3 (Financial Settlement Precision):** Total revenue, collected advances, and pending receivables aggregate reactively across non-cancelled orders for the selected month. `remainingBalanceRub` strictly equals $P_{total} - P_{deposit}$.
* **AC-4 (Adaptive Studio Capacity Overload Guard):** Workload indicators calculate dynamically based on capacity limits from [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md) (`maxDailyOrders`, `maxDailyWeightKg`, and optional `labor_hours`). When thresholds are exceeded, the date cell renders in high-visibility crimson `overload` alert styling.
* **AC-5 (Cascading Max, WhatsApp & SBP Comms):** Tapping `[ 💬 Max ]` initiates client communication with auto-drafted status, SBP balance reminder, and vehicle cake transit advice via intelligent fallback (Max ➔ WhatsApp / Telegram ➔ clipboard copy).
* **AC-6 (Kitchen Ergonomics & Guarded Status Stepper):** All clickable controls (`📞` call button, `💬` chat button, status stepper, and FAB) guarantee touch target areas $\ge 48 \times 48$ dp. Status transitions execute via guarded ActionSheet / BottomSheet menus to eliminate erroneous stage skipping.

---

## 8. Linked Features (Features)

- [`[F-011] SBP Payment Gateway & Deposit Flow`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow.md) — Configures SBP banking details, automates 50% deposit calculations, generates messenger booking messages, and locks order production dates in 1 click.
- [`[F-017] Allergen Safety & Shelf-Life Manager`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-017-allergen-safety-shelflife-manager.md) — Quick chips for 8 allergen categories and sanitary refrigeration guidelines (+2...+6°C) for legal protection and client handover safety notes.
- [`[F-038] Dual-View Production Calendar & Kitchen Workload Capacity Monitor`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-038-orders-dual-calendar-workload.md) — Seamless toggling between Agenda Timeline and Monthly $7 \times 5$ Grid with traffic light refrigerator capacity indicators to prevent studio overbooking.
- [`[F-039] Multi-Stage Pastry Production Lifecycle & Rapid Status Stepper`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-039-multi-stage-order-status-stepper.md) — Manages 8 confectionery milestone stages (D-2 baking, D-1 stabilization, D-Day decor, ready) with 1-tap in-card status cycling and horizontal chip filtering.
- [`[F-040] Dynamic Handover Urgency Alerts & Deadline Countdown Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-040-handover-deadline-urgency-alerts.md) — Real-time countdown engine triggering pulsing amber-red urgency badges when $<2$ hours remain today and offline local push notifications.
- [`[F-041] One-Tap Customer Communications & Handover Logistics Dispatcher`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-041-one-tap-client-comms-logistics.md) — 1-tap native phone dialing, deep-linking into Max / WhatsApp with pre-filled status and payment texts, and car transit cake safety instructions.
- [`[F-042] SBP Deposit Tracking & Handover Balance Cash Settlement`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-042-sbp-deposit-handover-settlement.md) — Financial balance segregation between SBP advance deposits and remaining balance due upon handover, 1-tap cash reconciliation, and accounts receivable tracking.
- [`[F-046] Commercial Order Draft Lifecycle, Form Validation & Atomic Booking Commit`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-046-order-draft-validation-atomic-commit.md) — In-memory draft persistence across phone calls, rigorous form validation, and atomic SQLite transaction commits with schedule sync.


