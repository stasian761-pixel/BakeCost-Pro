# Screen 6.1. Client CRM Directory

> **Status:** Approved (Specification & UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens (Section 6: Client CRM / Customer Directory)  
> **Expo Router Route:** `app/clients/index.tsx` (Stack Screen)  
> **URL Parameters:** `?mode=picker` (customer selector mode launched from [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)) or empty (standard CRM directory browsing)  
> **Purpose:** Master customer directory and customer retention hub for craft bakery operations. Maintains complete purchase history, cumulative Lifetime Value (LTV), family milestones (children's birthdays, anniversaries) for proactive repeat bookings, dietary allergy records, and direct 1-tap communications via **Max Messenger** and native phone dialing.

---

## 1. Problem Statement & Business Value

* **Repeat Sales Economics in Artisanal Baking:** Acquiring a new cake client via social media ads costs 1,000–1,500 ₽. Up to 70% of net bakery profit is driven by repeat customers who purchase 3 to 6 cakes per year (children's birthdays, spouses' birthdays, wedding anniversaries, New Year, March 8th). Without a dedicated CRM, bakers forget key dates and forfeit high-margin repeat orders.
* **Disorganized Phonebook & Chat Fragmentation:** Customer contacts are typically scattered across WhatsApp/Telegram chat threads and basic phonebook entries (*«Anna strawberry cake»*, *«Lena cupcakes mom»*). It is impossible to rank customers by spending, measure average order value, or remember a child's nut allergy.
* **Proactive Re-engagement (Milestone Reminders):** The screen highlights upcoming customer family celebrations (*«Son's birthday in 5 days»*), empowering the baker with 1-tap outreach via Max Messenger: *«Hello Anna! Last year we made Artyom's 9th birthday cake. His 10th milestone is coming up — would you like to reserve the date with your VIP discount?»*.
* **Seamless Integration with Order Intake:** In `?mode=picker` mode, the baker selects an existing customer or creates a new profile directly inside the order form ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)), pulling verified phone numbers, delivery addresses, and allergy preferences.

---

## 2. Kitchen UI Ergonomics & Key Features

* **Two-Tier Smart Search:** Instant searching across names, verified phone numbers, company names, or dietary notes (e.g., *«lactose-free»*, *«passion fruit»*).
* **1-Tap Segment Filters:**
  - `[ All (48) ]` — complete customer roster;
  - `[ 🎂 Upcoming (3) ]` — customers with celebrations occurring within the configurable advance window ($T_{window} \in \{7, 14, 21, 30\}$ days from [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md), default 14 days);
  - `[ ⭐ VIP ]` — high-value clients with LTV $> 15,000$ ₽;
  - `[ 🆕 New ]` — first-time order clients.
* **Safety & Allergy Alerts:** Profiles with documented dietary restrictions prominently display a high-contrast warning badge: `⚠️ Allergy: Peanuts, Hazelnuts`.
* **Zero-Friction Direct Communications:** Each customer card integrates direct action buttons `[ 📞 Call ]` and `[ 💬 Chat in Max ]` with touch targets $\ge 48 \times 48$ dp.

---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ [ ✕ Back ]          My Clients (CRM)     [ ➕ New ]│
├──────────────────────────────────────────────────┤
│ 🔍 [ Search by name, phone, or notes...        ] │
├──────────────────────────────────────────────────┤
│ 👥 48 clients • Avg LTV: 8,400 ₽ • B-Days soon: 3🎂│
├──────────────────────────────────────────────────┤
│ Filters: [ [All (48)] ] [ 🎂 Upcoming (3) ] [ VIP]│
│ Sorting: [ By Revenue (LTV) ▾ ]    [ A-Z / Date ]│
├──────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────┐ │
│ │ 👤 ANNA SMIRNOVA             ⭐ VIP (14,800 ₽)│ │
│ │ 📞 +7 999 123-45-67   •   3 orders           │ │
│ │ ⚠️ Allergy: Peanuts, hazelnuts               │ │
│ │ 🎂 Event: Son Artyom (10 yrs) — Sep 27 🎈    │ │
│ │ Actions: [ 📞 Call Client ]  [ 💬 Max Chat ] │ │
│ └──────────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────────┐ │
│ │ 👤 ELENA VASILIEVA           First-time client│
│ │ 📞 +7 916 555-44-33   •   1 order (4,200 ₽)  │ │
│ │ ❤️ Preference: Bento cakes, raspberry        │ │
│ │ Actions: [ 📞 Call Client ]  [ 💬 Max Chat ] │ │
│ └──────────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────────┐ │
│ │ 👤 MIKHAIL KUZNETSOV         Corporate Client│ │
│ │ 📞 +7 903 777-88-99   •   5 orders (38,000 ₽)│ │
│ │ 🎂 Event: Vektor Corp Anniversary — Oct 15   │ │
│ │ Actions: [ 📞 Call Client ]  [ 💬 Max Chat ] │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│                        [ + ADD CLIENT (FAB) ]    │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component & Section Specification

### 4.1. Screen Header & Navigation
* **`[ ✕ Back ]`:** Returns to Dashboard [1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md) or Order Edit [4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md) (in picker mode).
* **Title:** *«My Clients (CRM)»* (standard view) or *«Select Customer»* (`?mode=picker`).
* **`[ ➕ New ]`:** Immediate shortcut to client creation form [Screen 6.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-63-create--edit-client-contact).

### 4.2. Search Input & CRM Overview Strip
* **Search Bar:** Real-time fuzzy query filtering on client name, digits, company title, or dietary tags.
* **CRM Metrics Strip:**
  - Total registered clients (`48`);
  - Average Customer LTV (`8,400 ₽`);
  - Impending family milestones within 14 days (`3 🎂`).

### 4.3. Segment Filter Chips & Sorting Control
* **Segment Chips:**
  - `[ All ]`: unfiltered customer list;
  - `[ 🎂 Upcoming ]`: filters events scheduled in $[Now, Now + T_{window}]$, where $T_{window} \in \{7, 14, 21, 30\}$ days (configured in [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md));
  - `[ ⭐ VIP ]`: clients with cumulative spend $\ge 15,000$ ₽;
  - `[ 🆕 New ]`: clients with 1 purchase.
* **Sorting Selector:**
  - By Cumulative Revenue (LTV descending);
  - By Last Order Date (recency);
  - By Upcoming Milestone Date;
  - Alphabetical (A–Z).

### 4.4. Client Card Item in Directory
Interactive card component:
* **Avatar / Initials:** Colored circle badge with initials or uploaded customer portrait.
* **Customer Name & Tier Tag:**
  - Full client name (*«Anna Smirnova»*);
  - Segment tag: `⭐ VIP` (gold), `New` (blue), `Corporate` (purple).
* **Financial Footprint:** Total order count and cumulative LTV (*«3 orders • 14,800 ₽»*).
* **Allergy Warning Tag:** Amber badge `⚠️ Allergy: Peanuts, hazelnuts` (rendered only if allergens exist in profile).
* **Upcoming Milestone Badge:**
  - Soft coral background: `🎂 Son Artyom (10 yrs) — Sep 27 🎈`;
  - Displays countdown days remaining and dynamically computes turning age.
* **Direct Communication Actions:**
  - `[ 📞 Call ]`: invokes native device phone dialer;
  - `[ 💬 Max Chat ]`: opens conversation in Max Messenger pre-loaded with personalized Tone of Voice template from [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md).
* **Card Tap Behavior:**
  - Standard mode: opens detailed dossier [Screen 6.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-62-customer-profile-preferences--order-history);
  - Picker mode (`?mode=picker`): selects the customer, dismisses directory, and returns customer object to Order Form [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md).

### 4.5. Floating Action Button (FAB)
* Circular button `+` ($56 \times 56$ dp) anchored to bottom-right for instant client creation.

---

## 5. TypeScript Data Model (`ClientSummaryItem`)

```typescript
export interface ClientEventReminder {
  id: string;                         // Event UUID
  eventType: 'child_birthday' | 'spouse_birthday' | 'client_birthday' | 'anniversary' | 'corporate';
  title: string;                      // "Son Artyom (10 yrs)"
  targetDate: string;                 // "2026-09-27"
  daysUntilEvent: number;             // 5
  isUpcomingSoon: boolean;            // true if <= 14 days
}

export interface ClientSummaryItem {
  id: string;                         // Customer UUID
  fullName: string;                   // "Anna Smirnova"
  phone: string;                      // "+7 999 123-45-67"
  avatarUri?: string;                 // file:///...
  
  // CRM & Financials
  totalOrdersCount: number;           // 3
  lifetimeValueRub: number;           // 14800.00
  averageOrderCheckRub: number;       // 4933.33
  lastOrderDate?: string;             // "2026-08-15"
  clientSegment: 'new' | 'regular' | 'vip' | 'corporate';
  
  // Health & Taste Preferences
  allergensList: string[];            // ["Peanuts", "Hazelnuts"]
  favoriteFlavors?: string;           // "Mango, strawberry"
  
  // Imminent Milestone
  upcomingEvent?: ClientEventReminder;
  
  // Communications
  maxChatUrl?: string;                // max://chat?id=...
  telegramUsername?: string;          // "@anna_smirnova"
  
  createdAt: string;                  // ISO 8601
  updatedAt: string;                  // ISO 8601
}
```

---

## 6. Routing Map

```mermaid
flowchart TD
    CLIENTS_LIST["[6.1] Client CRM Directory<br/>(app/clients/index.tsx)"]
    
    %% Incoming entry points
    DASHBOARD["[1.1] Operations Dashboard<br/>('Clients CRM' / 'Upcoming Milestones')"] --> CLIENTS_LIST
    ORDER_EDIT["[4.2] Order Details Form<br/>('Pick Customer')"] -->|Mode ?mode=picker| CLIENTS_LIST
    
    %% Outgoing navigation
    CLIENTS_LIST -->|Tap on Client Card| CLIENT_DOSSIER["[6.2] Customer Profile & History<br/>(app/clients/[id].tsx)"]
    CLIENTS_LIST -->|Select in ?mode=picker| ORDER_EDIT_RETURN["[4.2] Return to Order Form with Selected Customer"]
    CLIENTS_LIST -->|FAB '+' / [➕ New]| CLIENT_CREATE["[6.3] Create Customer Contact<br/>(app/clients/edit.tsx)"]
    CLIENTS_LIST -->|Tap 'Max Chat'| MAX_APP["Max Messenger Thread"]
    CLIENTS_LIST -->|Tap 'Call'| NATIVE_DIALER["OS Phone Dialer"]
```

---

## 7. Acceptance Criteria (AC)

* **AC-1 (Search Query Performance):** Filtering across names, notes, and phone numbers in a SQLite database with 500 records executes in $<15$ ms with smooth, non-blocking UI response.
* **AC-2 (Upcoming Milestone Calculation):** Family celebrations occurring within the configurable advance window ($T_{window} \in \{7, 14, 21, 30\}$ days, default 14) automatically receive the `Upcoming Milestone` tag with countdown days, turning age, and Tone of Voice template integration for Max Messenger.
* **AC-3 (Picker Mode Protocol):** When launched with `?mode=picker`, tapping a customer card does not navigate to [Screen 6.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-62-customer-profile-preferences--order-history); instead, it returns customer ID and contact data atomically to the Order Form ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)).
* **AC-4 (High-Contrast Allergy Flags):** Any client profile with registered allergens displays a vivid amber warning badge `⚠️ Allergy: [items]` in directory listings.
* **AC-5 (Instant Sorting by LTV and Dates):** Switching sorting parameters instantaneously reorders records while preserving the active segment filter.
* **AC-6 (Direct Action Touch Target Ergonomics):** The phone call and Max chat buttons on each card maintain touch target dimensions $\ge 48 \times 48$ dp, preventing accidental navigation into client profiles.

---

## Features

- [`[F-043] In-Order Quick Client Picker & Allergen Safety Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard-en.md) — Direct in-order CRM client picker in `?mode=picker`, inline contact registration, and automated cross-checking against cake allergen ingredients.
- [`[F-063] Smart Client Search, Segment Chips & Multi-Criteria Sorting Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-063-clients-smart-search-filter-sorting-en.md) — High-velocity (<15 ms) full-text search across client records, segment chips (`All`, `VIP`, `New`), and sorting by LTV, dates, and alphabet.
- [`[F-064] Upcoming Milestones & Proactive Retention Radar`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar-en.md) — Monitoring recurring family celebrations with 14-day lookahead window, coral card highlighting, and quick booking dialogs in Max Messenger.
- [`[F-065] Client LTV Ledger, Loyalty Tier Badging & Allergen Warning Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-065-client-ltv-loyalty-tier-allergen-guard-en.md) — Cumulative LTV analytics, automatic VIP tier allocation, and high-contrast amber allergen warnings directly inside directory cards.
- [`[F-066] One-Tap Communications & Max Messenger Deep Linking`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-066-one-tap-client-comms-max-integration-en.md) — One-click native OS phone dialing and Max Messenger direct chat threads with touch targets $\ge 48 \times 48$ dp.

