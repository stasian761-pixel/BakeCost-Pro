# Screen 4.2. Order Details & Setup Form

> **Status:** Approved (Specification & UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Route:** `app/(modals)/order-edit.tsx` (Fullscreen Modal Window)  
> **URL Parameters:** `?id=[order_id]` (editing existing) or `?dessertId=[id]&clientId=[id]` (pre-filled creation) or empty (blank new order)  
> **Purpose:** Master commercial order setup configurator for bespoke cakes and celebration desserts. Integrates catalog item selection, customer CRM profile, pickup/courier delivery logistics (TF-1), dual-tier pricing with handmade weight tolerance buffers (TF-3), SBP instant deposit accounting (TF-2), and 1-tap customer estimate generation for Max/WhatsApp.

---

## 1. Problem Statement & Business Value

* **Fragmented Order Negotiation:** In typical custom baking workflows, the pastry chef negotiates in messengers, calculates costs in spreadsheets or paper notebooks, keeps phone numbers in standard phone contacts, and tracks delivery dates in a wall calendar. As order volume scales to 10–15 cakes per week, cake inscriptions get forgotten, filling choices get mixed up, and deposits are lost or untracked.
* **Seamless Integration of Bespoke Confectionery Features (Task Features):**
  1. **TF-1 (Logistics & Delivery):** Handover method selector (*«Self-pickup»*, *«Yandex Delivery»*, *«Personal delivery»*) with auto-populated bakery address, time slot picker, and automated safe transit notice (*"Transport on a flat floor with air conditioning ON!"*);
  2. **TF-2 (SBP Payment Gateway & Deposits):** Instant deposit ratio chips (30%, 50%, 100%, Custom ₽), SBP QR code generation, deposit receipt tracking, and live balance due calculation;
  3. **TF-3 (Dual-Tier Pricing & $\pm 150$g Weight Tolerance Buffer):** Clear breakdown between base cake weight rate and custom artisanal decor add-ons, explicit handmade weight tolerance window, and actual scale weight input field after assembly for final balance adjustments.
* **1-Tap Customer Estimate Generation:** All form fields seamlessly translate into the graphical client estimate card for Max ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-52-screen-max-client-quote-generator)), eliminating repetitive typing in chat apps.

---

## 2. Kitchen UI Ergonomics & Key Features

* **Custom Lettering & Decor Builder:** Dedicated text field for chocolate plaque lettering with character limits and spellcheck hints. Quick-add chips: `[ + Candles (5 pcs) ]`, `[ + Acrylic Topper ]`, `[ + Chocolate Spheres ]`.
* **Automated Weight Tolerance Buffer ($\pm 150$ g):** When the baker sets a target weight ($2.0$ kg), the UI automatically computes the allowable customer range: *1.85 – 2.15 kg*. When actual baked weight is entered (e.g., $2.08$ kg), the system offers to recompute the remaining balance or keep the agreed flat price.
* **Instant SBP Deposit Ratio Selector:** Segmented toggles `[ 30% ]`, `[ 50% ]`, `[ 100% ]`, `[ Custom ₽ ]`. Switching recalculates the remaining balance on the fly.
* **Kitchen Touch Targets & Quick Call:** Phone dialer button directly in the customer header block for instant verification of berry colors or courier delivery notes.

---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ [ Cancel ]          Order ORD-089        [ Save ]│
├──────────────────────────────────────────────────┤
│ 👤 CUSTOMER                         [ 🔍 Search ] │
│ [ 👤 Anna Smirnova  •  +7 999 123-45-67        ] │
│ History: 3 orders (12,400 ₽) • Allergy: Nuts ⚠️  │
│ Actions: [ 📞 Call Client ]  [ 💬 Chat in Max ]   │
├──────────────────────────────────────────────────┤
│ 🎂 DESSERT FROM CATALOG            [ Catalog ➔ ] │
│ [ 🎂 "Mango-Passionfruit" Mousse Cake          ] │
│ Layers: Chiffon sponge, mango confit, cream-cheese│
├──────────────────────────────────────────────────┤
│ ⚖️ WEIGHT, DUAL PRICING & BUFFER (TF-3)           │
│ Base Rate:   2,000.00 ₽ / kg                     │
│ Target Wt:   [ - 0.2kg ]  [ 2.0 kg ✏️ ]  [ + 0.2] │
│ Weight Cost: 4,000.00 ₽ (serves 10-12 guests)    │
│ Buffer Window: 1.85 – 2.15 kg (±150 g tolerance) │
│                                                  │
│ Custom Decor & Extras:                           │
│ [ + Acrylic Topper (350 ₽) ] [ + Candles (150 ₽)]│
│ Decor Subtotal: 800.00 ₽                         │
│ ──────────────────────────────────────────────── │
│ TOTAL ORDER PRICE: 4,800.00 ₽                    │
│ Raw Cost: 1,420.00 ₽ • Gross Margin: 3,380.00 ₽  │
├──────────────────────────────────────────────────┤
│ 💳 SBP PAYMENT & DEPOSIT TRACKING (TF-2)         │
│ Deposit Ratio:  [ 30% ] [ [50%] ] [ 100% ] [Fix] │
│ Deposit Amount: 2,400.00 ₽                       │
│ Deposit Status: [✓] Paid via SBP (T-Bank)        │
│                                                  │
│ ⚠️ REMAINING BALANCE DUE: 2,400.00 ₽             │
│ (Due upon cake handover: Cash / SBP)             │
│ [ 🔗 Generate SBP Payment QR for Customer ]      │
├──────────────────────────────────────────────────┤
│ 🚚 DATE, TIME & HANDOVER LOGISTICS (TF-1)        │
│ Due Date: [ Sep 22, 2026 ▾ ]  Time: [ 14:00 ▾ ]  │
│                                                  │
│ Handover Method:                                 │
│ [ [🚗 Pickup] ] [ 🛵 Yandex Delivery ] [ 🚶 Self]│
│ Bakery Address: 12 Mira Street, Moscow           │
│ 💡 Notice: Transport on flat car floor with AC ON│
├──────────────────────────────────────────────────┤
│ 🎨 CUSTOM LETTERING & PREFERENCES                │
│ Cake Plaque Inscription: [ Happy Birthday, Sofia!]│
│ Color Palette:           [ Pastel Pink & Gold   ]│
│ Special Diet/Notes:      [ Nut-Free & Honey-Free]│
├──────────────────────────────────────────────────┤
│ 🥣 PRODUCTION STAGE PIPELINE                     │
│ [ New ] ➔ [ Baking ] ➔ [ [🎨 Decor] ] ➔ [ Ready ]│
├──────────────────────────────────────────────────┤
│ ═══════════════ STICKY FOOTER ══════════════════ │
│ Total: 4,800 ₽ • Deposit: 2,400 ₽ • Due: 2,400 ₽  │
│    [ 💬 Generate Max Quote ]      [ 💾 Save ]    │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component & Section Specification

### 4.1. Form Header
* **`[ Cancel ]`:** Dismisses the modal. Prompts for discard confirmation if unsaved changes exist.
* **Title:** *«Order ORD-089»* (in edit mode) or *«New Order»* (in creation mode).
* **`[ Save ]`:** Validates form inputs, creates or updates the record in the SQLite `orders` table, recalculates the schedule in [Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen-en.md), and navigates back.

### 4.2. Section 1: Customer & Fast Communications
* **Customer Selection Input:**
  - Tapping opens the CRM contact picker ([Screen 6.1: Client CRM Directory](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-61-client-crm-directory));
  - `[ + New Client ]` button enables inline creation of name and phone without leaving the order modal;
* **Customer Summary Card:**
  - Customer name and verified phone number;
  - Order history: total past orders count and cumulative LTV;
  - Allergies and taste preferences badge: `⚠️ Allergy: Nuts`.
* **Instant Action Buttons:**
  - `[ 📞 Call Client ]` (triggers native phone dialer);
  - `[ 💬 Chat in Max ]` (deep links into the messenger thread).

### 4.3. Section 2: Dessert Selection & Recipe Binding
* **Dessert Selector Field:** Launches item selector from the catalog ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md)) or opens the costing calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)).
* **Automatic Field Population:** Pulls unit raw cost, flavor layer composition, and standard retail price per 1 kg.

### 4.4. Section 3: Weight, Dual-Tier Pricing & Tolerance Buffer (TF-3)
* **Base Rate:** e.g., $2,000.00$ ₽ per 1 kg.
* **Target Weight Stepper:** Step size $\pm 0.2$ kg / $\pm 0.5$ kg or direct keyboard input ($2.0$ kg).
* **Automated Servings Hint:** *«2.0 kg serves 10–12 guests (standard allowance: 160–180 g/person)»*.
* **Handmade Weight Tolerance Buffer:** Automatically displays allowable range: **`1.85 – 2.15 kg (±150 g)`**.
* **Artisanal Decor Section:**
  - Quick-add chips: `[ + Acrylic Topper 350 ₽ ]`, `[ + Candle Set 150 ₽ ]`, `[ + Chocolate Spheres 500 ₽ ]`, `[ + Berry Crown 600 ₽ ]`;
  - Custom decor price entry;
* **Total Order Price:** Base weight subtotal ($4,000$ ₽) + decor subtotal ($800$ ₽) = **`4,800.00 ₽`**.
* **Baker Profitability Indicator:** Compact indicator showing raw food cost ($1,420$ ₽) and gross profit margin ($3,380$ ₽, $70\%$ margin).

### 4.5. Section 4: Payment & SBP Deposit Accounting (TF-2)
* **Deposit Share Selector:**
  - `[ 30% ]` ($1,440$ ₽)
  - `[ 50% ]` ($2,400$ ₽, default)
  - `[ 100% ]` ($4,800$ ₽, full prepayment)
  - `[ Custom ₽ ]` (freeform deposit entry).
* **Deposit Status Toggle:** `[✓] Deposit Received` with timestamp and bank tag (T-Bank / Sber).
* **Live Balance Due:** Prominent banner **`⚠️ REMAINING BALANCE DUE: 2,400.00 ₽`**.
* **`[ 🔗 Generate SBP Payment QR ]` Button:** Produces an NSPK SBP payment QR code for zero-fee transfer to the baker's phone account.

### 4.6. Section 5: Logistics, Delivery & Handover Rules (TF-1)
* **Due Date & Time Slot:** Native date picker and delivery time dropdown (e.g., *Sep 22, 2026, 14:00*).
* **Handover Method Segmented Switch:**
  - `[ 🚗 Self-pickup ]`: displays bakery pickup address from profile settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-71-bakery-settings--baker-profile));
  - `[ 🛵 Yandex Delivery ]`: unfolds delivery address form (street, building, entrance, apt, courier instructions);
  - `[ 🚶 Personal delivery ]`: baker delivers in person.
* **Safe Handling Memo:** Automatic reminder badge: *«⚠️ Warning: Transport cake strictly on a flat vehicle floor with AC ON!»*.

### 4.7. Section 6: Custom Decor & Dietary Notes
* **Cake Inscription:** Text input with preview (e.g., *«Happy Birthday, Sofia!»*).
* **Color Palette:** Preset color chips or custom description (*«Pastel pink with gold accents»*).
* **Dietary Restrictions:** Critical safety warnings (*«Strictly nut-free and honey-free!»*).

### 4.8. Section 7: Production Stage Stepper
Interactive stage progression bar:
`[ New ]` ➔ `[ Baking D-2 ]` ➔ `[ Assembly D-1 ]` ➔ `[ 🎨 Decor D-Day ]` ➔ `[ ✅ Ready ]` ➔ `[ 📦 Handed Over ]`.

### 4.9. Sticky Footer
* Summary metrics: `Total: 4,800 ₽ • Deposit: 2,400 ₽ • Balance Due: 2,400 ₽`.
* `[ 💬 Generate Max Quote ]` Button: instantly compiles the order data and opens [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-52-screen-max-client-quote-generator) for sharing an export-ready PNG card.
* `[ 💾 Save Order ]` Button.

---

## 5. TypeScript Data Model (`OrderDetail`)

```typescript
export interface OrderDetail {
  id: string;                         // Order UUID
  orderNumber: string;                // "ORD-2026-089"
  
  // Client info
  clientId: string;                   // Customer UUID
  clientName: string;                 // "Anna Smirnova"
  clientPhone: string;                // "+7 999 123-45-67"
  clientNotes?: string;               // "Peanut allergy"
  
  // Dessert selection
  dessertId: string;                  // Catalog dessert UUID
  dessertName: string;                // "Mango-Passionfruit Mousse Cake"
  basePricePerKgRub: number;          // 2000.00
  targetWeightKg: number;             // 2.0
  weightToleranceGrams: number;       // 150 (±150 g)
  actualFinishedWeightKg?: number;    // 2.08 (post-assembly weighing)
  servingsCount: number;              // 10-12
  
  // Decor & Extras
  decorPriceRub: number;              // 800.00
  decorDescription?: string;          // "Acrylic topper, 5 gold candles"
  cakeInscription?: string;           // "Happy Birthday, Sofia!"
  colorPalette?: string;              // "Pastel pink"
  
  // Financials & SBP (TF-2, TF-3)
  weightSubtotalRub: number;          // 4000.00
  totalPriceRub: number;              // 4800.00
  depositPercentage: number;          // 50 (%)
  depositAmountRub: number;           // 2400.00
  depositPaid: boolean;               // true
  depositPaidAt?: string;             // ISO 8601
  depositPaymentMethod: 'sbp' | 'card' | 'cash';
  remainingBalanceRub: number;        // 2400.00
  rawCostRub: number;                 // 1420.00 (raw ingredients cost)
  profitMarginRub: number;            // 3380.00
  
  // Logistics (TF-1)
  dueDate: string;                    // "2026-09-22"
  dueTime: string;                    // "14:00"
  handoverMethod: 'pickup' | 'yandex_delivery' | 'personal_delivery';
  deliveryAddress?: string;           // "42 Lenin Street, Apt 15"
  deliveryCostRub?: number;           // 450.00
  deliveryPaidBy: 'client' | 'baker'; // 'client'
  
  // Production Workflow Status
  status: 'new' | 'baking' | 'stabilization' | 'decorating' | 'ready' | 'in_delivery' | 'completed' | 'cancelled';
  
  createdAt: string;                  // ISO 8601
  updatedAt: string;                  // ISO 8601
}
```

---

## 6. Routing Map

```mermaid
flowchart TD
    ORDER_FORM["[4.2] Order Setup & Details<br/>(app/(modals)/order-edit.tsx)"]
    
    %% Incoming navigation
    DASHBOARD["[1.1] Operations Dashboard<br/>('New Order')"] --> ORDER_FORM
    DESSERT_CALC["[2.2] Dessert Calculator<br/>('Create Order')"] --> ORDER_FORM
    ORDERS_TAB["[4.1] Orders Ledger<br/>(FAB '+' or Card Tap)"] --> ORDER_FORM
    CLIENT_PROFILE["[6.2] Customer Profile<br/>('New Order for Client')"] --> ORDER_FORM
    
    %% Helper pickers
    ORDER_FORM -->|"[ Catalog ➔ ]"| DESSERT_CATALOG["[2.1] Desserts Catalog"]
    ORDER_FORM -->|"[ 🔍 Find Client ]"| CLIENTS_LIST["[6.1] Client CRM Directory"]
    ORDER_FORM -->|"[ + New Client ]"| CLIENT_CREATE["[6.3] Create Client"]
    
    %% Outgoing actions
    ORDER_FORM -->|"[ 💬 Quote in Max ]"| QUOTE_GEN["[5.2] Max/WhatsApp Quote Generator<br/>(PNG Card + SBP QR)"]
    ORDER_FORM -->|"[ Save Order ]"| COMMIT["Atomic SQLite Commit"]
    COMMIT --> ORDERS_TAB
    COMMIT --> DASHBOARD_UPDATE["[1.1] Refresh Daily Briefing"]
```

---

## 7. Acceptance Criteria (AC)

* **AC-1 (Dual-Tier Calculation & Tolerance Buffer TF-3):** Modifying base rate per kg, target weight, or decor add-ons dynamically updates `totalPriceRub` and `remainingBalanceRub` in $<5$ ms. The allowable handmade weight tolerance window is strictly $[W_{target} - 0.15\text{ kg}, W_{target} + 0.15\text{ kg}]$.
* **AC-2 (SBP Deposit Management TF-2):** Toggling deposit percentage chips (`30%`, `50%`, `100%`) immediately recalculates deposit amount and unpaid balance due. Switching `depositPaid = true` records an ISO timestamp in `depositPaidAt`.
* **AC-3 (Logistics Address Validation TF-1):** Selecting `yandex_delivery` makes the address fields (street, building, apartment) mandatory prior to form submission. Selecting `pickup` automatically pulls the baker's workshop address.
* **AC-4 (Seamless Max Quote Generation):** Tapping `[ 💬 Generate Max Quote ]` validates inputs, creates a local draft in SQLite, and transitions to [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-52-screen-max-client-quote-generator) with all values prefilled, including safe transit notices and SBP QR codes.
* **AC-5 (Allergy Warnings):** When the selected customer profile contains known allergens (e.g., nuts), a high-contrast warning badge `⚠️ Allergy: Nuts` appears in the dessert section and requires explicit confirmation.
* **AC-6 (Kitchen Ergonomics):** All weight steppers, decor chips, logistics switches, and footer action buttons maintain touch target sizes $\ge 48 \times 48$ dp.

---

## Features

- [`[F-007] Dual Pricing & Weight Tolerance Breakdown`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md) — Itemizes base rate per 1 kg vs piece decor, supporting actual handover scale weight reconciliation and a $\pm 150$ g tolerance buffer.
- [`[F-009] Dessert Delivery & Handover Engine`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine-en.md) — Handover option manager (Self-Pickup vs Courier) with auto-populated profile addresses and passenger car floor transit safety notices.
- [`[F-011] SBP Direct Payment & Deposit Flow`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow-en.md) — Tracks SBP deposit receipts, computes remaining balance due, and confirms order dates in the production calendar.
- [`[F-043] In-Order Quick Client Picker & Allergen Safety Guard`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard-en.md) — Direct in-order CRM client picker, inline contact registration, and automated cross-checking against cake allergen ingredients.
- [`[F-044] In-Order Dessert Selector, Recipe Sync & Guest Portion Sizer`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-044-in-order-dessert-selector-portion-calc-en.md) — Links catalog recipe cards to orders, computes guest serving guidance from target weight, and displays live pocket margins.
- [`[F-045] Custom Cake Inscription, Decorative Themes & Accessories Configurator`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-045-custom-decor-inscription-configurator-en.md) — Formulates chocolate plaque greeting inscriptions (40-char limit), palette chips, and interactive confectionery accessory itemization.
- [`[F-046] Commercial Order Draft Lifecycle, Form Validation & Atomic Booking Commit`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-046-order-draft-validation-atomic-commit-en.md) — In-memory draft persistence across phone calls, rigorous form validation, and atomic SQLite transaction commits with schedule sync.
- [`[F-047] Instant One-Tap Order-to-Max Estimate Compiler & Bridge`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-047-order-to-max-quote-compiler-bridge-en.md) — Compiles complete order details into the Screen 5.2 Max quote generator with dynamic SBP deposit QR rendering.



