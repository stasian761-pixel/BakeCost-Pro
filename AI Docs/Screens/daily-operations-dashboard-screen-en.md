# Screen 1.1. Daily Operations Dashboard

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Route:** `app/(tabs)/index.tsx` (Tab 1: "Home")  
> **Purpose:** The baker's central command post for each working day. Provides instant visibility over pressing orders with deadline countdowns, one-tap voice mode activation ("Hands-Free Kitchen"), raw material inflation alerts, and fast shortcuts to core costing calculators and tools.

---

## 1. Kitchen UI Concept & Operational Ergonomics

The Daily Operations Dashboard is the first screen the baker encounters upon opening the application in the morning or during active kitchen operations.

### Practical Kitchen Constraints:
1. **Distance & Angle:** The smartphone frequently sits on a countertop stand 0.5–1 meter away from the baker, surrounded by bowls, scales, and flour.
2. **Soiled Hands / Latex Gloves:** The baker's hands may be covered in powdered sugar, batter, melted chocolate, or disposable nitrile gloves.
3. **Ergonomic Imperatives:**
   - **Touch Target Sizing:** Minimum clickable dimensions of **$48 \times 48$ dp** across all interactive tiles, cards, and buttons.
   - **Prominent Hands-Free Voice Button:** Dedicated mic trigger ($56 \times 56$ dp) styled with high contrast and pulsating accent, accessible with the back of a wrist or gloved knuckle.
   - **High Visual Contrast:** Distinct urgency markers for upcoming deadlines (🔴 Critical today, 🟡 Tomorrow, 🟢 Ready).
   - **Zero Deep Menus:** Daily briefing and vital tools are reachable directly in 1 tap without nested navigation trees.

---

## 2. ASCII Interface Wireframe

### 2.1. Primary State: Active Production Day (Urgent Orders & Inflation Alert)

```
┌──────────────────────────────────────────────────┐
│ 09:41                        📶 5G  🔋 98%       │
├──────────────────────────────────────────────────┤
│ 👋 Good morning, Anna!            ┌────────────┐ │
│ 📅 Tuesday, September 22          │ 🎙 KITCHEN │ │
│ BakeCost PRO                      │  Hands-Free│ │
│                                   └────────────┘ │
├──────────────────────────────────────────────────┤
│ ⚠️ INGREDIENT INFLATION ALERT           [ View ] │
│ 3 items increased in price (Butter 82.5%, Cream) │
│ 4 desserts have dropped below target margin!     │
├──────────────────────────────────────────────────┤
│ ⏰ URGENT ORDERS (TODAY & TOMORROW)     [ All (5) ]│
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🔴 TODAY at 16:00  •  Due in: 2h 15m         │ │
│ │ 🎂 «Snickers Caramel Cake» (2.2 kg)          │ │
│ │ 👤 Elena Smirnova  •  📞 +7 913 892-XX-XX    │ │
│ │ Total: 3,600 ₽ | Paid Deposit: 1,500 ₽       │ │
│ │ ❗️ Balance due on pickup: 2,100 ₽            │ │
│ │ ──────────────────────────────────────────── │ │
│ │ [ 📞 Call Client ]      [ ✅ Mark as Ready ] │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🟡 TOMORROW at 11:30  •  Morning             │ │
│ │ 🧁 Bento Cake + 5 Cupcakes Box               │ │
│ │ 👤 Daria M.  •  3,100 ₽ (Fully Prepaid)      │ │
│ │ ──────────────────────────────────────────── │ │
│ │ [ 💬 Chat in Max ]      [ 📋 Order Details ] │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ 📊 FINANCIAL SNAPSHOT     [ [WEEK] |   Month   ] │
│ ┌──────────────────────┬───────────────────────┐ │
│ │ Scheduled Orders: 7  │ Revenue: 24,800 ₽     │ │
│ │ Prime Costs: 9,920 ₽ │ Net Profit: 14,880 ₽  │ │
│ └──────────────────────┴───────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ⚡ QUICK KITCHEN ACTIONS                         │
│ ┌──────────────────────┐ ┌─────────────────────┐ │
│ │ 🎂                   │ │ ➕                   │ │
│ │ Cost New Dessert     │ │ Book New Order      │ │
│ │ (Pricing Calculator) │ │ (Client & Date)     │ │
│ ├──────────────────────┤ ├─────────────────────┤ │
│ │ 📐                   │ │ 🛒                  │ │
│ │ Scale Pan Dimension  │ │ Store Receipt       │ │
│ │ (16 ➔ 20 / 22 cm)    │ │ (Quick Price Update)│ │
│ └──────────────────────┘ └─────────────────────┘ │
├──────────────────────────────────────────────────┤
│        [ TIMERS: Sponge Cake 18:24 ⏳ ]          │
├──────────────────────────────────────────────────┤
│   [🏠]       [🎂]       [📦]       [📋]      [⚙️]  │
│   Home     Desserts    Pantry     Orders   Settings│
└──────────────────────────────────────────────────┘
```

---

### 2.2. Alternative State: Day Off / Empty Orders Queue (Empty State)

```
┌──────────────────────────────────────────────────┐
│ 10:15                        📶 5G  🔋 95%       │
├──────────────────────────────────────────────────┤
│ 👋 Good morning, Anna!            ┌────────────┐ │
│ 📅 Monday, September 28           │ 🎙 KITCHEN │ │
│ BakeCost PRO                      │  Hands-Free│ │
│                                   └────────────┘ │
├──────────────────────────────────────────────────┤
│ ⏰ URGENT ORDERS                                │
│ ┌──────────────────────────────────────────────┐ │
│ │           ✨ No orders scheduled for today    │ │
│ │       Great time to experiment with recipes  │ │
│ │            or restock your pantry goods!     │ │
│ │                                              │ │
│ │             [ ➕ Create New Order ]           │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ 📊 FINANCIAL SNAPSHOT     [ [WEEK] |   Month   ] │
│ ┌──────────────────────┬───────────────────────┐ │
│ │ Scheduled Orders: 3  │ Revenue: 11,200 ₽     │ │
│ │ Prime Costs: 4,500 ₽ │ Net Profit: 6,700 ₽   │ │
│ └──────────────────────┴───────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ⚡ QUICK KITCHEN ACTIONS                         │
│ ┌──────────────────────┐ ┌─────────────────────┐ │
│ │ 🎂 Cost New Dessert  │ │ ➕ Book New Order   │ │
│ ├──────────────────────┤ ├─────────────────────┤ │
│ │ 📐 Scale Pan Size    │ │ 🛒 Store Receipt    │ │
│ └──────────────────────┘ └─────────────────────┘ │
├──────────────────────────────────────────────────┤
│   [🏠]       [🎂]       [📦]       [📋]      [⚙️]  │
│   Home     Desserts    Pantry     Orders   Settings│
└──────────────────────────────────────────────────┘
```

---

## 3. UI Block & Component Breakdown

### 3.1. Header Bar
* **Personalized Greeting:** Responsive to time of day (*"Good morning / afternoon / evening, [Name]!"*).
* **Date Badge:** Weekday and date rendered according to the system locale.
* **Tier Status:** Clear visual pill indicator (*BakeCost PRO* vs *Free Tier*).
* **«🎙 KITCHEN Hands-Free» Button:**
  - Placed in the prominent upper-right corner.
  - Large touch target ($56 \times 56$ dp) with soft circular gradient and glowing ripple animation.
  - Route: Launches the fullscreen voice assistant terminal `app/kitchen-mode/index.tsx` ([Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant)) with active `expo-keep-awake`.

### 3.2. Ingredient Inflation Alert Banner
* **Trigger Condition:** Renders automatically when purchase prices in the Pantry have shifted in the past 14 days and caused finished dessert margins to fall below target thresholds.
* **Key Visuals:** Amber warning badge (`AlertTriangle`), list of spiked raw commodities (e.g. *Butter 82.5%, 33% Cream*), and count of affected dessert formulas.
* **Action «View»:** Redirects to Pantry `app/(tabs)/pantry.tsx` filtered by recently updated items or invokes the cascading recipe recalculation wizard.

### 3.3. «Urgent Orders (Today & Tomorrow)» Module
* **Purpose:** Ensures the baker stays ahead of immediate pickup deadlines without scrambling through calendars.
* **Sorting Rule:** Chronological due timestamp (`due_date ASC`).
* **Urgent Card Highlights:**
  - **Color-coded Urgency Tag:**
    - 🔴 **Red:** Due today in $<3$ hours with real-time remaining countdown (*"Due in: 2h 15m"*).
    - 🟠 **Orange:** Due today afternoon/evening.
    - 🟡 **Yellow:** Due tomorrow morning.
  - **Financial Summary:** Total order price, paid deposit, and unpaid balance to collect at the door.
  - **Quick Card Actions:**
    - `[ 📞 Call Client ]` — Native phone dialer or messenger voice call.
    - `[ 💬 Chat in Max ]` — Opens customer chat thread inside the Max messenger with status preset.
    - `[ ✅ Mark as Ready ]` — One-tap status transition to `Ready` with haptic confirmation (`expo-haptics`).

### 3.4. Financial Snapshot Widget with Period Segmented Control (Week / Month)
* **Purpose:** Gives the baker instant clarity on workload and net take-home earnings without opening heavy accounting spreadsheets.
* **Period Segmented Control:**
  - Pills: `[ [WEEK] | Month ]` offering instant recalculation with zero network roundtrips.
  - Defaults to **«Week»** (active Monday–Sunday cycle).
  - Toggling to **«Month»** calculates month-to-date cumulative totals starting from the 1st of the active calendar month.
* **Metrics Tracked:**
  1. **Order Count:** Total confirmed orders for the active period.
  2. **Gross Revenue:** Total booked value.
  3. **Prime Cost:** Cumulative ingredient and packaging expenses.
  4. **Net Baker Profit:** Earnings retained after raw ingredients, packaging, and self-employment tax (4%/6%).
  5. **Average Margin:** Net margin percentage.

### 3.5. Quick Kitchen Actions Grid (2×2)
Four large tiles ($80+$ dp height) tailored for cooking conditions:
1. 🎂 **«Cost New Dessert»** ➔ Opens the step-by-step calculator modal `app/(modals)/dessert-calculator.tsx` ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-22-dessert-costing-calculator-core-engine)).
2. ➕ **«Book New Order»** ➔ Opens order setup modal `app/(modals)/order-edit.tsx` ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-42-order-details--setup-form)).
3. 📐 **«Scale Pan Dimension»** ➔ Launches the 16 ➔ 22 cm pan conversion tool `app/tools/pan-scaler.tsx` ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-53-pan-dimension-scaling-calculator-16--22-cm)).
4. 🛒 **«Store Receipt»** ➔ Express batch price entry modal `app/(modals)/quick-price-update.tsx` ([Screen 3.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-33-quick-batch-price-update-store-receipt)).

### 3.6. Sticky Floating Kitchen Timers Bar
* **Behavior:** Anchored above the bottom navigation bar (`position: 'absolute', bottom: TAB_BAR_HEIGHT`) whenever at least one background cooking timer is running.
* **Visual Presentation:**
  - High-contrast pill capsule with frosted glass blur effect (`BlurView`).
  - Text: `[ ⏳ Sponge: 18:24  |  Ganache: 01:12:00 ]` ticking down every second.
  - When a timer expires, the bar pulses gently in amber-red with rhythmic haptic clicks (`Haptics`).
* **Interactivity:**
  - Tap opens an expandable BottomSheet to pause, reset, or add $+5$ minutes to any running timer.
  - Swipe right on an expired timer provides a 1-second quick dismiss for the alert chime.

### 3.7. Persistent Bottom Tab Bar
Five primary application hubs:
* `[🏠 Home]` — Active tab (Screen 1.1).
* `[🎂 Desserts]` — Finished catalog and sub-recipes (Screen 2.1).
* `[📦 Pantry]` — Raw ingredients inventory and prices (Screen 3.1).
* `[📋 Orders]` — Production calendar and ledger (Screen 4.1).
* `[⚙️ Settings]` — Financial rates, baker profile, and S3 backup (Screen 7.1).

---

## 4. Navigation Graph & Inter-Screen Transitions

```mermaid
flowchart TD
    DASH["[1.1] Daily Operations Dashboard<br/>(app/(tabs)/index.tsx)"]
    
    %% Outgoing routes
    DASH -->|"🎙 Header Mic Button"| S5_1["[5.1] Hands-Free Kitchen<br/>(app/kitchen-mode/index.tsx)"]
    DASH -->|"🎂 Cost New Dessert Tile"| S2_2["[2.2] Dessert Costing Calculator<br/>(app/(modals)/dessert-calculator.tsx)"]
    DASH -->|"➕ Book New Order Tile"| S4_2["[4.2] Order Details Form<br/>(app/(modals)/order-edit.tsx)"]
    DASH -->|"📐 Scale Pan Tile"| S5_3["[5.3] Pan Dimension Scaler<br/>(app/tools/pan-scaler.tsx)"]
    DASH -->|"🛒 Store Receipt Tile"| S3_3["[3.3] Quick Price Update<br/>(app/(modals)/quick-price-update.tsx)"]
    DASH -->|"⚠️ Inflation Alert «View»"| S3_1["[3.1] Pantry Inventory<br/>(app/(tabs)/pantry.tsx)"]
    DASH -->|"Tap on Order Card"| S4_2
    DASH -->|"Tap on Client Name"| S6_2["[6.2] Client CRM Profile<br/>(app/clients/[id].tsx)"]
    
    %% Bottom tabs
    DASH -.->|"Tab 2"| S2_1["[2.1] Desserts Catalog"]
    DASH -.->|"Tab 3"| S3_1
    DASH -.->|"Tab 4"| S4_1["[4.1] Orders Ledger"]
    DASH -.->|"Tab 5"| S7_1["[7.1] Bakery Settings"]
```

---

## 5. Screen Data Model (SQLite & Zustand Store)

```typescript
interface DashboardState {
  bakerName: string;
  isPro: boolean;

  urgentOrders: Array<{
    id: string;
    productName: string;
    weightKg: number;
    clientName: string;
    clientPhone: string;
    dueDate: string;
    remainingMinutes: number;
    totalPrice: number;
    prepayment: number;
    balanceDue: number;
    status: 'New' | 'InProgress' | 'Ready' | 'Delivered';
  }>;

  financialPeriod: 'week' | 'month';
  financialSummary: {
    periodLabel: string;
    ordersCount: number;
    grossRevenue: number;
    totalPrimeCost: number;
    netProfit: number;
    profitMarginPercent: number;
  };

  inflationAlert: {
    hasAlert: boolean;
    changedCount: number;
    topChangedIngredients: string[];
    affectedDessertsCount: number;
  } | null;

  activeTimers: Array<{
    id: string;
    label: string;
    remainingSeconds: number;
    isFinished: boolean;
  }>;
}
```

---

## 6. Acceptance Criteria (AC)

* **AC-1 (Instant Hands-Free Transition):** Tapping the «🎙 KITCHEN Hands-Free» button opens [Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant) in $<300$ ms, triggering `Keep-Awake` and speech recognition immediately.
* **AC-2 (Deadline Awareness in Vertical List):** Orders due in $<24$ hours are displayed as a vertical card stack sorted chronologically. When $<3$ hours remain, the countdown tag pulses in warning red.
* **AC-3 (Frictionless Communication):** Tapping "Call Client" launches the native phone app directly. Tapping "Chat in Max" opens the customer conversation with an auto-drafted order update.
* **AC-4 (One-Tap Status Update):** Tapping "Mark as Ready" updates the database record to `Ready`, fires a haptic feedback click (`Haptics.notificationAsync`), and updates order counters in real-time.
* **AC-5 (Period Switcher):** Toggling between «Week» and «Month» immediately updates aggregated orders, revenue, and profit numbers from SQLite with zero network delay.
* **AC-6 (Sticky Timers Pill):** Whenever cooking timers run, a sticky floating bar docks right above the bottom tabs, refreshing seconds in real time and opening timer controls on tap.
* **AC-7 (Kitchen Ergonomics):** All touch targets strictly respect the $\ge 48 \times 48$ dp guideline to accommodate gloved or messy hands.
* **AC-8 (Offline Readiness):** Dashboard cold load from SQLite completes in $<50$ ms with zero network latency.

---

## 7. Linked Features (Features)

- [`[F-002] Bakery Setup Wizard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard-en.md) — 4-step first run setup wizard preloading starter market prices and transitioning to the Operations Dashboard.
- [`[F-037] Async Receipt Capture & Processing Queue`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-037-async-receipt-queue-en.md) — Unprocessed receipts queue widget (`pending_receipts`) on the Dashboard with on-device OCR background processing badges and 1-tap review navigation.
- [`[F-040] Dynamic Handover Urgency Alerts & Deadline Countdown Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-040-handover-deadline-urgency-alerts-en.md) — Today's active deadlines monitor widget with urgent color highlighting ($< 2$ hours remaining) and 1-tap jump to the orders ledger.
- [`[F-064] Upcoming Milestones & Proactive Retention Radar`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar-en.md) — Customer celebration radar widget and upcoming milestone notifications on the dashboard with 1-tap navigation to the client directory.

