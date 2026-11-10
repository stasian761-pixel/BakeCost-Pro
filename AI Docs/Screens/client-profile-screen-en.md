# Screen 6.2. Customer Profile, Preferences & Order History

> **Status:** Approved (Specification & UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens (Section 6: Client CRM / Customer Directory)  
> **Expo Router Route:** `app/clients/[id].tsx` (Stack Screen)  
> **URL Parameters:** `id=[client_id]` (Customer UUID in SQLite database)  
> **Purpose:** Comprehensive customer dossier and retention profile for artisanal bakeries. Consolidates verified personal contacts, lifetime relationship metrics (LTV, average order value), critical medical allergen alerts, preferred confectionery flavor profiles, family milestone reminders (children's birthdays, anniversaries) with instant outreach via **Max Messenger**, and complete order history with 1-tap reordering.

---

## 1. Problem Statement & Business Value

* **Personalized Care & Mistake Prevention:** Bespoke cake clients cherish attention to detail. When a pastry chef seamlessly remembers without prompting that the client's son has a severe peanut allergy, that she dislikes fondant, and prefers light mango-passionfruit mousses, customer retention approaches 100%. Forgetting an allergen is a catastrophic health hazard and reputational risk.
* **Maximizing LTV via Proactive Re-engagement:** Having a family milestone calendar embedded in the client profile enables bakers to reach out 10–14 days in advance rather than waiting for cold incoming inquiries: *«Hello Anna! Artyom's birthday is in 10 days. Let's reserve your cake slot before our weekend production fills up»*.
* **Financial Transparency & Loyalty Terms:** The pastry chef immediately grasps the client's lifetime worth (LTV $14,800$ ₽, 3 orders completed, average ticket $4,933$ ₽) and applies tailored loyalty perks (e.g., permanent 5% VIP discount or complimentary artisanal decor).
* **1-Tap Repeat Order Creation:** Tapping `[ 🎂 Create New Order ]` launches [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md) with all client attributes pre-populated (name, phone, delivery address, allergy flags), saving minutes of repetitive data entry.

---

## 2. Kitchen UI Ergonomics & Safety

* **High-Contrast Medical Safety Banner:** Allergen notices are styled in a prominent amber-red card with alert icons, eliminating the possibility of overlooking health restrictions during recipe selection and kitchen prep.
* **Instant Communications at Hand:** One-tap action buttons for native phone calling and **Max Messenger** threads are embedded directly in the profile header with touch targets $\ge 48 \times 48$ dp.
* **Chronological Order Feed:** Complete ledger of past and active orders with dates, weights, flavor profiles, and execution statuses (`In Progress`, `Completed`, `Cancelled`). Tapping any row opens the full order view.
* **Sticky Action Bar:** Bakers can initiate a new order or message the client via Max at any time without scrolling back to the top of long profiles.

---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ [ ✕ Back ]        Customer Profile       [ ✏️ Edit ]│
├──────────────────────────────────────────────────┤
│ 👤 ANNA SMIRNOVA                ⭐ VIP CLIENT    │
│ 📞 +7 999 123-45-67    •    [ 💬 Max ]  [ 📞 Call ]│
│ 📍 Address: 12 Mira Street, Apt 45, Moscow       │
│ 🏷 Personal Loyalty Rate: 5% (VIP Program)       │
├──────────────────────────────────────────────────┤
│ 💰 FINANCIAL LTV & METRICS                       │
│ ┌──────────────┬──────────────┬────────────────┐ │
│ │ 14,800.00 ₽  │   3 orders   │   4,933.00 ₽   │ │
│ │ Lifetime Val │  Completed   │   Avg Ticket   │ │
│ └──────────────┴──────────────┴────────────────┘ │
├──────────────────────────────────────────────────┤
│ ⚠️ HEALTH & ALLERGENS (SAFETY CRITICAL)          │
│ ┌──────────────────────────────────────────────┐ │
│ │ ⚠️ ALLERGY: Peanuts, Hazelnuts               │ │
│ │ Strictly nut-free; zero trace on equipment!  │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ❤️ FLAVOR PREFERENCES & NOTES                    │
│ • Favorite Fillings: Mango-passion mousse, berry │
│ • Specific Requests: Less sugar, dislikes fondant│
├──────────────────────────────────────────────────┤
│ 📅 FAMILY MILESTONES & CELEBRATIONS              │
│ • 🎂 Son Artyom (10 yrs) — Sep 27 🎈 (In 5 days!)│
│   [ 💬 Offer Birthday Cake in Max (5% VIP) ]     │
│ • 🎂 Husband Alexey — January 14                 │
│ • 💍 Wedding Anniversary — May 18                │
├──────────────────────────────────────────────────┤
│ 📦 ORDER HISTORY (3)                             │
│ ┌──────────────────────────────────────────────┐ │
│ │ ORD-089  •  Sep 22, 2026        [In Progress]│ │
│ │ "Mango-Passion" Cake (2.0 kg)     4,800.00 ₽ │ │
│ ├──────────────────────────────────────────────┤ │
│ │ ORD-054  •  May 15, 2026         [Completed] │ │
│ │ "Red Velvet" Cake (2.5 kg)        5,500.00 ₽ │ │
│ ├──────────────────────────────────────────────┤ │
│ │ ORD-021  •  Dec 27, 2025         [Completed] │ │
│ │ Cupcakes Gift Box (12 pcs)        4,500.00 ₽ │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ══════════════ STICKY ACTION BAR ═══════════════ │
│ [ 🎂 Create New Order ]     [ 💬 Message in Max ]│
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component & Section Specification

### 4.1. Header Bar & Navigation
* **`[ ✕ Back ]`:** Returns to the Customer Directory ([Screen 6.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen-en.md)) or Orders Calendar ([Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen-en.md)).
* **Title:** *«Customer Profile»*.
* **`[ ✏️ Edit ]`:** Opens customer data editing form ([Screen 6.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-63-create--edit-client-contact)).

### 4.2. Identity & Contact Information
* **Name & Loyalty Tag:** Customer's full name, loyalty tier badge (`⭐ VIP CLIENT`, `Regular`, `New`).
* **Contacts & Rapid Access:**
  - Phone number with formatted mask `+7 (999) 123-45-67`;
  - `[ 💬 Max ]` button (direct deep link into Max Messenger thread);
  - `[ 📞 Call ]` button (native phone dialer).
* **Default Delivery Address:** Preset address for Yandex Delivery logistics (TF-1), auto-filling new order sheets.
* **Tailored Loyalty Terms:** Discount rate (`5%`) or bespoke payment rules (e.g., *«100% balance upon delivery»*).

### 4.3. Financial LTV Metrics Strip
Three-column metrics card:
* **Lifetime Value (LTV):** Gross revenue generated by the client to date ($14,800.00$ ₽);
* **Orders Completed:** Total fulfilled orders ($3$);
* **Average Ticket:** Mean expenditure per order ($4,933.00$ ₽).

### 4.4. Allergies & Dietary Restrictions (Critical Safety Block)
* High-contrast warning card:
  - Listed allergens: `⚠️ ALLERGY: Peanuts, Hazelnuts`;
  - Specific handling instructions: *«Strictly nut-free; zero traces on kitchen equipment!»*.
* If no restrictions exist, displays neutral text: *«No dietary restrictions reported»*.
* **Preventive Order Guard:** When transitioning into [Screen 4.2], menu items containing conflicting allergens are tagged with `⛔ Hazardous Client Allergen!` and blocked from accidental selection.

### 4.5. Flavor Notes & Baker Observations
* Preferred taste pairings: *«Favorite Fillings: Mango-passion mousse, fresh raspberry confit»*;
* Dietary nuances: *«Low sugar, dislikes dense buttercream or heavy fondant; prefers light cream-cheese frosting»*.

### 4.6. Family Milestones & Anniversaries
List of verified annual celebrations:
* Event description, date, and exact turning age computed from day and month (e.g., *«Son Artyom (10 yrs) — September 27»*);
* Impending reminder badge: if event is within $\le 14$ days, highlighted with a coral tag *«In 5 days! 🎈»*;
* **Daily 09:00 AM Morning Push Radar:** The `expo-notifications` scheduler wakes up every morning at 09:00 to alert the baker of events within 14/10 days;
* Action shortcut: `[ 💬 Offer Birthday Cake in Max (5% VIP) ]` (prepares personalized outreach in Max with safe `encodeURIComponent` URL handling).

### 4.7. Order History Feed
Chronological list of all orders associated with this customer:
* Order ID (*«ORD-089»*), scheduled due date, stage status (`In Progress`, `Completed`, `Cancelled`);
* Dessert name and weight (*«"Mango-Passion" Cake (2.0 kg)»*);
* Total order price ($4,800.00$ ₽);
* **Row Tap Behavior:** Opens order details modal [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md);
* **Swipe Left Behavior:** Reveals an 80 dp action button `[ 🔄 Repeat ]` opening an express modal to duplicate recipe and weights for a new target delivery date.

### 4.8. Sticky Action Bar
* **`[ 🎂 Create New Order ]` (Primary Action):** Navigates to [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md), passing `clientId` and pre-filling address, phone, and allergy warnings.
* **`[ 💬 Message in Max ]`:** Instant transition into messenger chat.

---

## 5. TypeScript Data Model (`ClientDossierModel`)

```typescript
export interface ClientPastOrderItem {
  orderId: string;                    // Order UUID
  orderNumber: string;                // "ORD-089"
  dueDate: string;                    // "2026-09-22"
  dessertName: string;                // "Mango-Passion Mousse Cake"
  targetWeightKg: number;             // 2.0
  totalPriceRub: number;              // 4800.00
  status: 'new' | 'in_progress' | 'ready' | 'completed' | 'cancelled';
}

export interface FamilyMilestone {
  id: string;                         // Milestone UUID
  relationship: 'child' | 'spouse' | 'parent' | 'self' | 'anniversary' | 'other';
  personName: string;                 // "Artyom"
  eventDate: string;                  // "09-27" (MM-DD)
  birthYear?: number;                 // 2016 (age: 10)
  notes?: string;                     // "Loves superheroes and blue theme"
  daysUntilEvent: number;             // 5
}

export interface ClientDossierModel {
  id: string;                         // Client UUID
  fullName: string;                   // "Anna Smirnova"
  phone: string;                      // "+7 999 123-45-67"
  avatarUri?: string;                 // file:///...
  defaultDeliveryAddress?: string;    // "12 Mira Street, Apt 45, Moscow"
  
  // Loyalty & Financials
  loyaltySegment: 'new' | 'regular' | 'vip' | 'corporate';
  personalDiscountPercent: number;    // 5 (%)
  lifetimeValueRub: number;           // 14800.00
  totalOrdersCompleted: number;       // 3
  averageOrderCheckRub: number;       // 4933.33
  
  // Medical & Dietary Safety
  hasAllergies: boolean;              // true
  allergensList: string[];            // ["Peanuts", "Hazelnuts"]
  allergyDetailedNotes?: string;      // "Strictly nut-free; zero trace on equipment!"
  
  // Flavor Profile
  favoriteDesserts: string[];         // ["Mango-passion mousse", "Raspberry"]
  tasteDislikes?: string;             // "Dislikes fondant, low sugar"
  
  // Family Celebrations
  milestones: FamilyMilestone[];
  
  // Order History
  orderHistory: ClientPastOrderItem[];
  
  createdAt: string;                  // ISO 8601
  updatedAt: string;                  // ISO 8601
}
```

---

## 6. Routing Map

```mermaid
flowchart TD
    CLIENT_PROFILE["[6.2] Customer Profile<br/>(app/clients/[id].tsx)"]
    
    %% Incoming navigation
    CLIENTS_LIST["[6.1] Clients Directory<br/>(Card Tap)"] --> CLIENT_PROFILE
    ORDERS_TAB["[4.1] Orders Ledger<br/>(Client Name Tap)"] --> CLIENT_PROFILE
    DASHBOARD["[1.1] Operations Dashboard<br/>(Birthday Alert Tap)"] --> CLIENT_PROFILE
    
    %% Outgoing navigation
    CLIENT_PROFILE -->|Tap 'Edit'| CLIENT_EDIT["[6.3] Edit Profile Form<br/>(app/clients/edit.tsx)"]
    CLIENT_PROFILE -->|Tap 'Create New Order'| ORDER_CREATE["[4.2] Order Details Form<br/>(?clientId=[id])"]
    CLIENT_PROFILE -->|Tap Order History Item| ORDER_VIEW["[4.2] View Order<br/>(?id=[orderId])"]
    CLIENT_PROFILE -->|Tap 'Offer Cake in Max'| MAX_CHAT["Max Messenger Thread"]
    CLIENT_PROFILE -->|Tap 'Call'| NATIVE_DIALER["OS Phone Dialer"]
    CLIENT_PROFILE -->|[✕ Back]| CLIENTS_LIST
```

---

## 7. Acceptance Criteria (AC)

* **AC-1 (LTV Aggregations Accuracy):** Metrics `lifetimeValueRub`, `totalOrdersCompleted`, and `averageOrderCheckRub` are reactively derived from completed orders in SQLite without ledger discrepancies.
* **AC-2 (High-Contrast Allergy Warnings & Preventive Picker Lock):** If `allergensList` contains any items, warning card renders in amber-red, and in order creation menu items containing matching allergens are tagged with `⛔ Hazardous Client Allergen!` and locked behind confirmation.
* **AC-3 (Day/Month Precision Turning Age & 09:00 AM Push Radar):** Days remaining and turning age consider both birth month and day; `expo-notifications` triggers an offline morning push at 09:00 AM for milestones within 14/10 days, with URL sanitization (`encodeURIComponent`).
* **AC-4 (Seamless Order Form Pre-population):** Tapping `[ 🎂 Create New Order ]` transitions to [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md) with `clientId`, address, and allergy badges fully populated.
* **AC-5 (Historical Order Navigation & Swipe-to-Repeat):** Selecting an order navigates into [Screen 4.2], while swiping left reveals the `[ 🔄 Repeat ]` action button opening an express modal to duplicate recipe and weights for a new date.
* **AC-6 (Touch Target Ergonomics):** All header action buttons, celebration outreach buttons, and sticky footer buttons maintain touch targets $\ge 48 \times 48$ dp.

---

## Features

- [`[F-066] One-Tap Communications & Max Messenger Deep Linking`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-066-one-tap-client-comms-max-integration-en.md) — 1-click native phone dialing and Max Messenger deep link conversation launching from dossier header and sticky footer with oversized hitboxes $\ge 48 \times 48$ dp.
- [`[F-067] Client Lifetime Value (LTV) Ledger & Tailored Loyalty Tier Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-067-client-ltv-loyalty-engine-en.md) — Instant financial audit of customer lifetime relationship (gross LTV, completed orders, average order value) with automated loyalty classification and tailored discount.
- [`[F-068] Medical Allergen Safety Passport & Culinary Cross-Contamination Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-068-medical-allergen-safety-passport-en.md) — High-contrast allergen passport, workshop safety rules, and proactive hazard badging and selection lock in order dessert picker.
- [`[F-069] Gastronomic Taste Preferences Dossier & Confectionery Notes`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-069-gastronomic-taste-preferences-dossier-en.md) — Structured client gastronomic dossier preserving favorite fillings, berry layers, dietary desires, and taboos for bespoke recipe suggestions.
- [`[F-070] Dossier Family Milestones Calendar, 1-Tap Tailored Max Promo Pitch & 09:00 Morning Push Radar`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-070-milestones-tailored-max-promo-pitch-en.md) — Exact turning age logic, daily 09:00 AM push notifications, and 1-tap tailored commercial pitches to Max Messenger with safe URL encoding.
- [`[F-071] Interactive Order History Feed, Swipe-to-Repeat & 1-Tap Order Dispatcher`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-071-order-history-repeat-dispatch-en.md) — Complete order ledger with tap-to-inspect, swipe-left `[ 🔄 Repeat ]` action for quick re-ordering, and sticky footer order creation.


