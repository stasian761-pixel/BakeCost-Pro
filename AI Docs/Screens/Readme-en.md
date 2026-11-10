# UI Specification & Screen Map: «BakeCost Pro»

> **Status:** Approved & Aligned (MVP Screen Architecture)  
> **Updated:** September 2026  
> **Target Platforms:** Android (RuStore / Google Play) & iOS (App Store)  
> **Tech Stack:** React Native (Expo SDK 52+), Expo Router (file-based navigation), NativeWind v4, Expo SQLite + Drizzle ORM  
> **Core UX Pattern:** «Kitchen UI» (large high-contrast touch targets, disruption resistance for flour/butter-covered hands, hands-free voice control)

---

## 1. Navigation Architecture (Expo Router File Tree)

The mobile application utilizes a hybrid navigation model:
1. **Bottom Tabs (5 Core Hubs)** — primary operational workflows for the baker.
2. **Modal Screens (`(modals)`)** — calculation builders, data entry forms, quote previews, and paywall.
3. **Fullscreen Stack Screens** — «Hands-Free Kitchen» terminal, onboarding wizard, client CRM, and backup.

`app/`  
├── `_layout.tsx` — Root stack, SQLite initialization, Zustand stores, Keep-Awake  
├── **`(onboarding)/`**  
│   ├── `index.tsx` — [Screen 0.1](#screen-01-onboarding--initial-setup-wizard) Onboarding & Initial Setup Wizard | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen-en.md)  
│   └── `tour.tsx` — [Screen 0.2](#screen-02-quick-feature-highlights-tour) Quick Feature Highlights Tour | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-tour-screen-en.md)  
├── **`guide/`**  
│   └── `index.tsx` — [Screen 0.3](#screen-03-feature-help-hub--interactive-guides) Feature Help Hub & Interactive Guides | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/feature-help-hub-screen-en.md)  
├── **`(tabs)/`**  

│   ├── `_layout.tsx` — Bottom tab bar (5 core tabs)  
│   ├── `index.tsx` — [Tab 1 / Screen 1.1](#screen-11-daily-operations-dashboard) Daily Operations Dashboard (Day Briefing) | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md)  
│   ├── `desserts.tsx` — [Tab 2 / Screen 2.1](#screen-21-desserts--batches-catalog) Desserts & Sub-Recipes Catalog | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md)  
│   ├── `pantry.tsx` — [Tab 3 / Screen 3.1](#screen-31-raw-materials--packaging-catalog) Pantry Inventory & Price Tracker | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)  
│   ├── `orders.tsx` — [Tab 4 / Screen 4.1](#screen-41-orders-ledger--calendar) Orders Ledger & Production Schedule | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen-en.md)  
│   └── `settings.tsx` — [Tab 5 / Screen 7.1](#screen-71-bakery-settings--baker-profile) Bakery Settings & Baker Profile | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)  
├── **`(modals)/`**  
│   ├── `dessert-calculator.tsx` — [Screen 2.2](#screen-22-dessert-costing-calculator-core-engine) Dessert Costing Calculator (Builder) | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)  
│   ├── `dessert-edit.tsx` — [Screen 2.3](#screen-23-create--edit-dessert-profile) Create / Edit Dessert Profile | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen-en.md)  
│   ├── `sub-recipe-edit.tsx` — [Screen 2.5](#screen-25-sub-recipe-tech-card-with-technological-losses) Sub-Recipe Tech Card (with Shrinkage) | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md)  
│   ├── `ingredient-edit.tsx` — [Screen 3.2](#screen-32-ingredient-card--price-history) Ingredient Card & Price History | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen-en.md)  
│   ├── `quick-price-update.tsx` — [Screen 3.3](#screen-33-quick-batch-price-update-store-receipt) Quick Batch Price Update ("Store Receipt") | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)  
│   ├── `order-edit.tsx` — [Screen 4.2](#screen-42-order-details--setup-form) Order Setup & Details Form | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)  
│   ├── `quote-preview.tsx` — [Screen 5.2](#screen-52-screen-max-client-quote-generator) Max Messenger PNG Quote Generator | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)  
│   └── `paywall.tsx` — [Screen 7.3](#screen-73-bakecost-pro-subscription-paywall) BakeCost PRO Subscription Paywall | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen-en.md)  
├── **`clients/`**  
│   ├── `index.tsx` — [Screen 6.1](#screen-61-client-crm-directory) Client CRM Directory | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen-en.md)  
│   ├── `[id].tsx` — [Screen 6.2](#screen-62-customer-profile-preferences--order-history) Client Profile, Preferences & Order History | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen-en.md)  
│   └── `edit.tsx` — [Screen 6.3](#screen-63-create--edit-client-contact) Create / Edit Client Contact | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen-en.md)  
├── **`tools/`**  
│   └── `pan-scaler.tsx` — [Screen 5.3](#screen-53-pan-dimension-scaling-calculator-16--22-cm) Pan Dimension Scaling Calculator (16 ➔ 22 cm) | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md)  
├── **`kitchen-mode/`**  
│   └── `index.tsx` — [Screen 5.1](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant) Fullscreen «Hands-Free Kitchen» Terminal | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md)  
└── **`backup/`**  
    └── `index.tsx` — [Screen 7.2](#screen-72-cloud-s3-backup--restore) S3 Cloud Backup & Database Sync | [Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen-en.md)

---

## 2. Detailed Screen Specification (MVP)

---

### SECTION 0: FIRST LAUNCH & INITIALIZATION

#### Screen 0.1. Onboarding & Initial Setup Wizard
* **Route:** `app/(onboarding)/index.tsx`
* **Detailed Specification & ASCII Wireframe:** [onboarding-auth-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen-en.md) ([Русская версия](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md))
* **Feature Specifications:** [F-001: Multi-Provider Auth](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode-en.md), [F-002: Bakery Setup Wizard](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard-en.md)
* **Type:** Fullscreen Step-by-Step Wizard.
* **Purpose:** Seamlessly guide the baker into the app without demanding tedious manual data entry from scratch.
* **UI Elements:**
  * **Step 1: Core Financial Parameters:**
    * Working currency selection (`₽` / `₸` / `$` / `€`);
    * Tax status: *Self-Employed (4% B2C / 6% B2B)* or *No Tax Accounting*;
    * Baker manual labor rate per hour (default: *400 ₽/hr*).
  * **Step 2: Seed Ingredient Dataset:**
    * Checkbox: *«Preload starter catalog of 30 standard commercial pastry ingredients»* (33% whipping cream, mascarpone, Cremette cream cheese, 82.5% butter, Callebaut 54% chocolate, almond flour, eggs, etc., with realistic 2026 market prices).
  * **Step 3: Hands-Free Voice Preview:**
    * 10-second interactive voice test: *«Add chocolate 200 grams»*.
  * Primary Action: **«Start Baking & Costing»**.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):** App cold start on first installation.
  * **Outgoing (To):**
    * Saves default labor, tax & currency to ➔ [Screen 7.1 (Bakery Settings)](#screen-71-bakery-settings--baker-profile);
    * Preloads 30 seed ingredients into ➔ [Screen 3.1 (Pantry Inventory)](#screen-31-raw-materials--packaging-catalog);
    * Voice recognition preview introduces ➔ [Screen 5.1 (Hands-Free Kitchen)](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant);
    * On completion («Start Baking & Costing») redirects to ➔ [Screen 1.1 (Daily Operations Dashboard)](#screen-11-daily-operations-dashboard).

#### Screen 0.2. Quick Feature Highlights Tour
* **Route:** `app/(onboarding)/tour.tsx`
* **Detailed Specification & ASCII Wireframe:** [onboarding-tour-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-tour-screen-en.md)
* **Feature Specifications:** [F-097: Interactive Feature Highlights Tour](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-097-interactive-feature-highlights-tour-en.md), [F-098: Tutorial Replay Hub](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-098-tutorial-replay-help-center-hub-en.md), [F-100: Interactive Sandbox Demo](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-100-interactive-sandbox-demo-dessert-en.md)
* **Format:** 4-slide horizontal carousel with swipe gestures and a prominent `[ Skip ]` button.
* **Purpose:** Introduces the 4 core superpowers (true food costing with oven shrinkage, cascading repricing, hands-free kitchen voice mode, and client quote generation with SBP deposit) in 20 seconds.
* **Navigation:**
  * **Incoming:** Cold start or replay from [Screen 7.1](#screen-71-bakery-settings--baker-profile) and [Screen 0.3](#screen-03-feature-help-hub--interactive-guides).
  * **Outgoing:** Skip or finish ➔ [Screen 0.1](#screen-01-onboarding--initial-setup-wizard) / [Screen 1.1](#screen-11-daily-operations-dashboard) / demo cake in [Screen 2.2](#screen-22-dessert-costing-calculator-core-engine).

#### Screen 0.3. Feature Help Hub & Interactive Guides
* **Route:** `app/guide/index.tsx`
* **Detailed Specification & ASCII Wireframe:** [feature-help-hub-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/feature-help-hub-screen-en.md)
* **Feature Specifications:** [F-098: Tutorial Replay Hub](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-098-tutorial-replay-help-center-hub-en.md), [F-099: Spotlight Walkthrough Engine](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-099-contextual-spotlight-walkthrough-engine-en.md)
* **Format:** Fullscreen knowledge center with interactive step-by-step guides.
* **Purpose:** Knowledge base and learning re-entry point for bakers wishing to refresh memory on voice commands or costing flows.
* **Navigation:**
  * **Incoming:** Menu in [Screen 7.1](#screen-71-bakery-settings--baker-profile) or banner on [Screen 1.1](#screen-11-daily-operations-dashboard).
  * **Outgoing:** Re-launch tour ➔ [Screen 0.2](#screen-02-quick-feature-highlights-tour); launch contextual Spotlight overlays on [Screen 2.2](#screen-22-dessert-costing-calculator-core-engine), [Screen 3.3](#screen-33-quick-batch-price-update-store-receipt), [Screen 5.2](#screen-52-screen-max-client-quote-generator).

---


### SECTION 1: DAILY OPERATIONS DASHBOARD

#### Screen 1.1. Daily Operations Dashboard
* **Route:** `app/(tabs)/index.tsx` (Tab 1)
* **Detailed Specification & ASCII Wireframe:** [daily-operations-dashboard-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md) ([Русская версия](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md))
* **Feature Specifications:** [F-002: Bakery Setup Wizard](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard-en.md), [F-037: Async Receipt Queue](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-037-async-receipt-queue-en.md)
* **Purpose:** Command center displayed when opening the application.
* **UI Elements:**
  * **Header:** Baker greeting, current date, quick launch button for **«Hands-Free Kitchen»** (pulsing microphone icon).
  * **«Urgent Orders for Today & Tomorrow» Block:**
    * Active cakes with "In Progress" status and countdown timers to delivery deadline.
    * Quick actions: «Call Client», «Mark as Ready».
  * **Weekly Revenue & Profit Snapshot:**
    * Number of orders scheduled for the current week and gross revenue;
    * Estimated net baker profit.
  * **Quick Actions Block:**
    * 🎂 *«Cost New Dessert»* (opens calculator);
    * 📐 *«Scale Pan (16 ➔ 22 cm)»* (opens pan scaler utility);
    * 🛒 *«Update Prices from Receipt»* (opens batch price update);
    * 👤 *«New Order»*.
  * **Inflation Warnings:**
    * Banner: *«Warning: 3 ingredients increased in price (cream, butter)»* ➔ «View» button.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 0.1 (Onboarding)](#screen-01-onboarding--initial-setup-wizard) upon initial setup;
    * Bottom Tab 1 persistent navigation.
  * **Outgoing (To):**
    * 🎙 Pulsing Mic Header Button ➔ [Screen 5.1 (Hands-Free Kitchen Terminal)](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant);
    * 🎂 Quick Action «Cost New Dessert» ➔ [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine);
    * 📐 Quick Action «Scale Pan» ➔ [Screen 5.3 (Pan Dimension Scaling)](#screen-53-pan-dimension-scaling-calculator-16--22-cm);
    * 🛒 Quick Action «Update Prices from Receipt» ➔ [Screen 3.3 (Quick Batch Price Update)](#screen-33-quick-batch-price-update-store-receipt);
    * 👤 Quick Action «New Order» ➔ [Screen 4.2 (Order Details & Setup Form)](#screen-42-order-details--setup-form);
    * ⚠️ Inflation Alert Banner «View» ➔ [Screen 3.1 (Pantry Inventory)](#screen-31-raw-materials--packaging-catalog) / [Screen 3.3](#screen-33-quick-batch-price-update-store-receipt);
    * Urgent Order Card tap ➔ [Screen 4.2 (Order Details)](#screen-42-order-details--setup-form) or [Screen 6.2 (Customer Profile)](#screen-62-customer-profile-preferences--order-history);
    * Banner PRO promotion ➔ [Screen 7.3 (Paywall)](#screen-73-bakecost-pro-subscription-paywall).

---

### SECTION 2: DESSERTS & SUB-RECIPES (COSTING ENGINE)

#### Screen 2.1. Desserts & Batches Catalog
* **Route:** `app/(tabs)/desserts.tsx` (Tab 2)
* **Detailed Specification & ASCII Wireframe:** [desserts-catalog-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md) ([Русская версия](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md))
* **Feature Specifications:** [F-003: Dessert Catalog & Margin Monitor](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor-en.md), [F-004: Sub-Recipe Matrix Registry](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry-en.md)
* **Purpose:** Unified catalog of finished artisan desserts and pre-made culinary components.
* **UI Elements:**
  * Segmented control at top: **«Finished Desserts»** | **«Sub-Recipes (Creams, Sponges)»**.
  * Search bar and category tags (Cakes, Bento, Cupcakes, Tarts, Mousse).
  * **Dessert Card:**
    * Dessert photo;
    * Title (e.g., *«Snickers Cake»*);
    * Target weight (e.g., *2.2 kg*);
    * Prime cost (e.g., *1,380 ₽*);
    * Recommended selling price (e.g., *3,500 ₽* / *1,590 ₽/kg*);
    * Profit margin percentage (e.g., *48%*);
    * Inflation badge: green/red indicator showing whether raw ingredient cost changed recently.
  * FAB button `+` («Create Dessert» / «Create Sub-Recipe»).
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * Bottom Tab 2 persistent navigation;
    * Redirect from [Screen 2.3 (Dessert Profile Editor)](#screen-23-create--edit-dessert-profile) on save;
    * Selector invoked from [Screen 4.2 (Order Details Form)](#screen-42-order-details--setup-form).
  * **Outgoing (To):**
    * Segment switch «Sub-Recipes» ➔ [Screen 2.4 (Sub-Recipes Directory)](#screen-24-sub-recipes-catalog);
    * Tap on Dessert Card ➔ [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine);
    * Edit Dessert button ➔ [Screen 2.3 (Create / Edit Dessert Profile)](#screen-23-create--edit-dessert-profile);
    * FAB `+` «Create Dessert» ➔ [Screen 2.3 (Create / Edit Dessert Profile)](#screen-23-create--edit-dessert-profile);
    * FAB `+` «Create Sub-Recipe» ➔ [Screen 2.5 (Sub-Recipe Tech Card)](#screen-25-sub-recipe-tech-card-with-technological-losses);
    * Free limit exceeded (>5 desserts) ➔ [Screen 7.3 (BakeCost PRO Paywall)](#screen-73-bakecost-pro-subscription-paywall).

#### Screen 2.2. Dessert Costing Calculator (Core Engine)
* **Route:** `app/(modals)/dessert-calculator.tsx`
* **Detailed Specification & ASCII Wireframe:** [dessert-calculator-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) ([Русская версия](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md))
* **Feature Specifications:** [F-005: Composite Dessert Costing Engine](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine-en.md), [F-006: Interactive Margin & Profit Simulator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-006-margin-tax-profit-simulator-en.md), [F-007: Dual Pricing & Weight Tolerance](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md)
* **Purpose:** Step-by-step assembly of the finished dessert, factoring in all hidden overheads, manual labor, packaging, taxes, and desired profit.
* **UI Elements:**
  * **Section 1: Sub-Recipe Components:**
    * Add batches (e.g., *Chocolate Sponge — 550 g*, *Caramel Buttercream — 700 g*, *Peanut Nougat Layer — 300 g*);
    * Automatic net weight calculation.
  * **Section 2: Piece Goods & Custom Decor:**
    * Fresh berries, acrylic toppers, gold leaf, isomalt gems, edible prints (unit price or portion cost).
  * **Section 3: Packaging Kit Preset:**
    * Preset selector (e.g., *«Standard: Heavy-duty 3.2mm cake board + Window display box + 2m satin ribbon + Kraft carrier bag» = 280 ₽*).
  * **Section 4: Labor Hours & Utilities:**
    * Labor time stepper: *3.5 hrs* $\times$ rate *400 ₽/hr* = *1,400 ₽*;
    * Utilities & oven power depreciation (percentage or fixed cost).
  * **Section 5: Taxes & Desired Margin:**
    * Self-employment tax toggle: *4% (B2C) / 6% (B2B) / Off*;
    * Interactive profit margin slider with haptic feedback (`expo-haptics`).
  * **Sticky Footer Bar:**
    * Prime Cost: **1,420 ₽**
    * Recommended Price: **3,600 ₽** (*1,800 ₽/kg*)
    * Net Baker Profit: **2,035 ₽**
  * **Action Toolbar:**
    * Button: «Hands-Free Kitchen Mode»;
    * Button: «Create Quote for Max»;
    * Button: «Scale to Another Pan Size».
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard) via «Cost New Dessert»;
    * [Screen 2.1 (Desserts Catalog)](#screen-21-desserts--batches-catalog) on dessert card tap;
    * [Screen 2.3 (Dessert Profile Editor)](#screen-23-create--edit-dessert-profile) after saving initial metadata;
    * Cascading recalculation triggered from [Screen 3.2 (Ingredient Card)](#screen-32-ingredient-card--price-history) and [Screen 3.3 (Price Update)](#screen-33-quick-batch-price-update-store-receipt).
  * **Outgoing (To):**
    * Section 1: Add batch ➔ picks from [Screen 2.4 (Sub-Recipes Directory)](#screen-24-sub-recipes-catalog) or creates via [Screen 2.5 (Sub-Recipe Tech Card)](#screen-25-sub-recipe-tech-card-with-technological-losses);
    * Section 2: Piece goods & decor ➔ pulls unit costs from [Screen 3.1 (Pantry Catalog)](#screen-31-raw-materials--packaging-catalog);
    * Section 3 & 4: Packaging presets, hourly labor rate and tax rates ➔ configured in [Screen 7.1 (Bakery Settings)](#screen-71-bakery-settings--baker-profile);
    * Toolbar: «Hands-Free Kitchen Mode» ➔ [Screen 5.1 (Fullscreen Voice Terminal)](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant);
    * Toolbar: «Create Quote for Max» ➔ [Screen 5.2 (Max Messenger Quote Generator)](#screen-52-screen-max-client-quote-generator);
    * Toolbar: «Scale to Another Pan Size» ➔ [Screen 5.3 (Pan Scaler 16 ➔ 22 cm)](#screen-53-pan-dimension-scaling-calculator-16--22-cm);
    * Action: «Create Order with this Dessert» ➔ opens [Screen 4.2 (Order Details & Setup Form)](#screen-42-order-details--setup-form);
    * Pro feature restriction ➔ [Screen 7.3 (Paywall)](#screen-73-bakecost-pro-subscription-paywall).

#### Screen 2.3. Create / Edit Dessert Profile
* **Route:** `app/(modals)/dessert-edit.tsx`
* **Detailed Specification & ASCII Wireframe:** [dessert-edit-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen-en.md) ([Русская версия](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md))
* **Fields:** Photo, title, category, flavor description, target standard weight, allergens, pan geometry.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 2.1 (Desserts Catalog)](#screen-21-desserts--batches-catalog) on FAB `+` or dessert card «Edit»;
    * [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine) on header edit button.
  * **Outgoing (To):**
    * On Save (New Dessert) ➔ forwards to [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine);
    * On Save (Existing Dessert) / Cancel ➔ returns to [Screen 2.1 (Desserts Catalog)](#screen-21-desserts--batches-catalog).

#### Screen 2.4. Sub-Recipes Catalog
* **Segment / Tab:** `app/(tabs)/desserts.tsx?tab=subrecipes`
* **Detailed Specification & ASCII Wireframe:** [sub-recipes-catalog-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md) ([Русская версия](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md))
* **Feature Specifications:** [F-004](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry-en.md), [F-019](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-019-reverse-ingredient-search-engine-en.md), [F-020](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing-en.md), [F-021](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-021-subrecipe-cloning-variant-forking-en.md), [F-022](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-022-sticky-kitchen-timers-overlay-en.md)
* **Categories:** Sponges, Creams & Frostings, Fillings (compotes, confit, curds), Mousses, Soaking Syrups.
* **Card:** Name, prime cost per 100 g and per 1 kg, list of ingredients, list of dependent finished desserts.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 2.1 (Desserts Catalog)](#screen-21-desserts--batches-catalog) via top segment switch;
    * Component picker inside [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine).
  * **Outgoing (To):**
    * Tap Sub-Recipe Card ➔ opens [Screen 2.5 (Sub-Recipe Tech Card)](#screen-25-sub-recipe-tech-card-with-technological-losses);
    * Dependent Desserts pill tag ➔ filters [Screen 2.1 (Desserts Catalog)](#screen-21-desserts--batches-catalog) or opens [Screen 2.2](#screen-22-dessert-costing-calculator-core-engine);
    * FAB `+` «Create Sub-Recipe» ➔ [Screen 2.5 (Sub-Recipe Tech Card)](#screen-25-sub-recipe-tech-card-with-technological-losses).

#### Screen 2.5. Sub-Recipe Tech Card (with Technological Losses)
* **Route:** `app/(modals)/sub-recipe-edit.tsx`
* **Detailed Specification & ASCII Wireframe:** [sub-recipe-tech-card-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md)
* **Purpose:** Formulate sub-recipes accounting for raw moisture evaporation and trimming waste.
* **UI Elements:**
  * Raw ingredients list from Pantry with gross weights;
  * **Culinary Loss Presets:**
    * Baking shrinkage / moisture loss in oven (default: **+10%**);
    * Dome leveling and crust trimming waste (default: **+12%**);
  * Automatic net finished yield calculation (grams);
  * Unit cost per 1 gram and per 100 grams.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 2.1 (Desserts Catalog)](#screen-21-desserts--batches-catalog) on FAB `+`;
    * [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine) on «New Sub-Recipe»;
    * [Screen 2.4 (Sub-Recipes Catalog)](#screen-24-sub-recipes-catalog) on card tap.
  * **Outgoing (To):**
    * Add Raw Ingredients ➔ selects products from [Screen 3.1 (Pantry Catalog)](#screen-31-raw-materials--packaging-catalog);
    * On Save ➔ triggers cascading recalculation across dependent desserts in [Screen 2.2 (Calculator)](#screen-22-dessert-costing-calculator-core-engine) and [Screen 2.1](#screen-21-desserts--batches-catalog);
    * Dismiss / Return ➔ returns to [Screen 2.4 (Sub-Recipes Catalog)](#screen-24-sub-recipes-catalog).

---

### SECTION 3: PANTRY INVENTORY & PRICE TRACKER (PANTRY)

#### Screen 3.1. Raw Materials & Packaging Catalog
* **Route:** `app/(tabs)/pantry.tsx` (Tab 3)
* **Detailed Specification & ASCII Wireframe:** [pantry-catalog-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)
* **Feature Specifications:** [F-023](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog-en.md), [F-024](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-024-pantry-inflation-cascade-repricing-en.md), [F-025](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-025-ingredient-dependency-matrix-inspector-en.md), [F-026](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-026-pantry-swipe-actions-archiving-en.md), [F-027](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-027-pantry-quota-pro-paywall-trigger-en.md)
* **Purpose:** Single source of truth for all purchased supplies, grocery prices, and packaging.
* **UI Elements:**
  * Category filters: Dairy, Chocolate & Cocoa, Flours & Sugars, Purees & Nuts, Decor, Packaging;
  * Sorting: Alphabetical, Price, Price Change Date;
  * Search bar;
  * **Ingredient Card:**
    * Brand and item name (e.g., *«Cremette Cream Cheese»*);
    * Package size and purchase price (e.g., *800 g / 480 ₽*);
    * Unit cost: *0.60 ₽/g*;
    * Price shift badge: green/red arrow with shift percentage;
  * Header button: **«Store Receipt»** (quick batch price update).
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * Bottom Tab 3 persistent navigation;
    * [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard) via Inflation Alert Banner;
    * Component picker within [Screen 2.5 (Sub-Recipe Tech Card)](#screen-25-sub-recipe-tech-card-with-technological-losses);
    * Preloaded by [Screen 0.1 (Onboarding Wizard)](#screen-01-onboarding--initial-setup-wizard).
  * **Outgoing (To):**
    * Tap on Ingredient Card ➔ [Screen 3.2 (Ingredient Card & Price History)](#screen-32-ingredient-card--price-history);
    * Header button «Store Receipt» ➔ [Screen 3.3 (Quick Batch Price Update)](#screen-33-quick-batch-price-update-store-receipt);
    * Free limit exceeded (>20 items) ➔ [Screen 7.3 (BakeCost PRO Paywall)](#screen-73-bakecost-pro-subscription-paywall);
    * Dependent recipes pill tag ➔ links to [Screen 2.1 (Desserts)](#screen-21-desserts--batches-catalog) / [Screen 2.4 (Sub-Recipes)](#screen-24-sub-recipes-catalog).

#### Screen 3.2. Ingredient Card & Price History
* **Route:** `app/(modals)/ingredient-edit.tsx`
* **Detailed Specification & ASCII Wireframe:** [ingredient-card-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen-en.md)
* **Fields:** Name, category, measurement unit (grams, ml, pcs), package size, package retail price.
* **Price History Log:** Chronological list of previous purchase prices with timestamps to track seasonal fluctuations.
* **Cascading Recalculation:** On price save, displays an alert: *«This change affects 4 sub-recipes and 7 cakes. Recalculate automatically?»* ➔ 1-second cascading recalculation across the SQLite database.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 3.1 (Pantry Catalog)](#screen-31-raw-materials--packaging-catalog) on item tap or FAB `+`.
  * **Outgoing (To):**
    * On Save with Price Change ➔ executes cascading recalculation updating costs in [Screen 2.5 (Sub-Recipes)](#screen-25-sub-recipe-tech-card-with-technological-losses) and [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine);
    * Triggers inflation warning badge visible on [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard);
    * Dismiss ➔ returns to [Screen 3.1 (Pantry Catalog)](#screen-31-raw-materials--packaging-catalog).

#### Screen 3.3. Quick Batch Price Update ("Store Receipt")
* **Route:** `app/(modals)/quick-price-update.tsx`
* **Detailed Specification & ASCII Wireframe:** [quick-price-update-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)
* **Feature Specifications:** [F-008](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner-en.md), [F-033](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-033-numpad-carousel-batch-entry-en.md), [F-034](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-034-basket-inflation-analytics-en.md), [F-035](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-035-batch-receipt-cascade-repricing-en.md), [F-036](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-036-fuzzy-receipt-matching-binding-en.md), [F-037](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-037-async-receipt-queue-en.md)
* **Purpose:** Rapid bulk price entry and receipt recognition via On-Device AI OCR with inline text editing ([F-008]), continuous NumPad carousel stepping ([F-033]), basket inflation analytics ([F-034]), atomic SQLite batch cascade repricing ([F-035]), fuzzy line item pantry matching ([F-036]), and async receipt capture queue ([F-037]) covering 10–20 items at once without opening each individual card in a 100% offline environment.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard) via Quick Action «Update Prices from Receipt»;
    * [Screen 3.1 (Pantry Catalog)](#screen-31-raw-materials--packaging-catalog) via header button «Store Receipt».
  * **Outgoing (To):**
    * On Save ➔ mass updates [Screen 3.1 (Pantry Inventory)](#screen-31-raw-materials--packaging-catalog) and triggers instant 1-second catalog recalculation across all items in [Screen 2.1 (Desserts)](#screen-21-desserts--batches-catalog) and [Screen 2.2 (Calculator)](#screen-22-dessert-costing-calculator-core-engine);
    * Dismiss / Done ➔ returns to [Screen 1.1](#screen-11-daily-operations-dashboard) or [Screen 3.1](#screen-31-raw-materials--packaging-catalog).

---

### SECTION 4: ORDERS & PRODUCTION SCHEDULE (ORDERS)

#### Screen 4.1. Orders Ledger & Calendar
* **Route:** `app/(tabs)/orders.tsx` (Tab 4)
* **Detailed Specification & ASCII Wireframe:** [orders-calendar-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen-en.md)
* **Purpose:** Track client commitments, production deadlines, and deposit payments.
* **View Modes:**
  * Toggle: **«Timeline List»** | **«Monthly Calendar»** (with color-coded daily workload dots);
  * Status filters: *New* | *In Progress* | *Ready* | *Delivered* | *Cancelled*.
* **Order Card:**
  * Due date and pickup time;
  * Dessert name and target weight;
  * Client name and phone number (quick call / chat buttons);
  * Financial metrics: Total Price, Prepayment Received, Balance Due;
  * Payment badge (50% Deposit Paid / Fully Paid);
  * Action button: «Send Quote to Client in Max».
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * Bottom Tab 4 persistent navigation;
    * Redirect from [Screen 4.2 (Order Details Form)](#screen-42-order-details--setup-form) on save.
  * **Outgoing (To):**
    * Tap Order Card ➔ [Screen 4.2 (Order Details & Setup Form)](#screen-42-order-details--setup-form);
    * FAB `+` «New Order» ➔ [Screen 4.2 (Order Details & Setup Form)](#screen-42-order-details--setup-form);
    * Action button «Send Quote to Client in Max» ➔ [Screen 5.2 (Max Quote Generator)](#screen-52-screen-max-client-quote-generator);
    * Client avatar / contact name tap ➔ [Screen 6.2 (Customer Profile & History)](#screen-62-customer-profile-preferences--order-history);
    * Today's urgent deadlines summary feed into ➔ [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard).

#### Screen 4.2. Order Details & Setup Form
* **Route:** `app/(modals)/order-edit.tsx`
* **Detailed Specification & ASCII Wireframe:** [order-edit-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)
* **Fields:**
  * Dessert selector from catalog;
  * Client selector from CRM (or quick-add new contact);
  * Pickup / Delivery date and time;
  * Total price and deposit amount;
  * Order status;
  * Custom decor notes: cake lettering, candle count, color scheme, special requests.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard) via Quick Action «New Order» or urgent order card;
    * [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine) via «Create Order with this Dessert»;
    * [Screen 4.1 (Orders Ledger)](#screen-41-orders-ledger--calendar) via FAB `+` or order card tap;
    * [Screen 6.2 (Customer Profile)](#screen-62-customer-profile-preferences--order-history) via «Create New Order for this Client»;
    * Voice command *«Create order»* from [Screen 5.1 (Hands-Free Terminal)](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant).
  * **Outgoing (To):**
    * Dessert selector ➔ opens picker from [Screen 2.1 (Desserts Catalog)](#screen-21-desserts--batches-catalog) (or [Screen 2.2](#screen-22-dessert-costing-calculator-core-engine) to customize);
    * Client selector ➔ opens picker from [Screen 6.1 (Client CRM Directory)](#screen-61-client-crm-directory);
    * «Add New Client» inline button ➔ opens [Screen 6.3 (Create / Edit Client Contact)](#screen-63-create--edit-client-contact);
    * Action button «Share Estimate in Max» ➔ [Screen 5.2 (Max Quote Generator)](#screen-52-screen-max-client-quote-generator);
    * On Save ➔ returns to [Screen 4.1 (Orders Ledger)](#screen-41-orders-ledger--calendar).

---

### SECTION 5: SPECIALIZED KITCHEN TOOLS (HANDS-FREE, MAX QUOTE, SCALER)

#### Screen 5.1. Fullscreen «Hands-Free Kitchen» Terminal (Voice Assistant)
* **Route:** `app/kitchen-mode/index.tsx`
* **Detailed Specification & ASCII Wireframe:** [hands-free-kitchen-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md)
* **Purpose:** Operate the app on the counter from 0.5–1.5 meters away without touching the screen with sticky, floury, or gloved hands.
* **UX/UI Highlights:**
  * **Keep-Awake:** Prevents the device from sleeping throughout the cooking session;
  * Extra-large, high-contrast typography and buttons;
  * Central animated microphone indicator (pulsing green state during active listening);
  * Speech-to-text transcript echo (e.g., *«Add mascarpone 400 grams»*);
  * Instant TTS audio confirmation (*«Mascarpone, 400 grams added. Plus 336 rubles»*);
  * Floating kitchen timers widget (e.g., *«Sponge: 28:40»*);
  * Large «Undo Last Action» button with haptic feedback;
  * Voice commands: *«Create quote»*, *«How much is the cake»*, *«Stop mode»*.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard) via pulsing mic header button;
    * [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine) via toolbar «Kitchen Mode»;
    * Introduced during onboarding in [Screen 0.1](#screen-01-onboarding--initial-setup-wizard).
  * **Outgoing (To):**
    * Voice STT query *«Add [ingredient] [amount]»* ➔ queries and mutates [Screen 3.1 (Pantry Catalog)](#screen-31-raw-materials--packaging-catalog);
    * Voice STT query *«Scale pan to [size]»* ➔ executes scaling logic from [Screen 5.3 (Pan Scaler)](#screen-53-pan-dimension-scaling-calculator-16--22-cm);
    * Voice STT query *«Create quote»* ➔ triggers [Screen 5.2 (Max Quote Generator)](#screen-52-screen-max-client-quote-generator);
    * Voice STT query *«Save as order»* ➔ redirects to [Screen 4.2 (Order Details Form)](#screen-42-order-details--setup-form);
    * Voice synthesis & sensitivity options ➔ configured in [Screen 7.1 (Bakery Settings)](#screen-71-bakery-settings--baker-profile);
    * PRO limits / gatekeeper ➔ [Screen 7.3 (Paywall)](#screen-73-bakecost-pro-subscription-paywall);
    * Exit / Close button ➔ returns to calling screen ([Screen 1.1](#screen-11-daily-operations-dashboard) or [Screen 2.2](#screen-22-dessert-costing-calculator-core-engine)).

#### Screen 5.2. Screen «Max» (Client Quote Generator)
* **Route:** `app/(modals)/quote-preview.tsx` (or `app/(modals)/max-quote.tsx`)
* **Detailed Specification & ASCII Wireframe:** [quote-preview-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)
* **Purpose:** Create an aesthetic, branded digital estimate card to send directly to clients in the **Max** messenger.
* **UI Elements:**
  * Interactive quote card preview:
    * Baker logo / Brand name;
    * Finished dessert photo;
    * Flavor layers description and estimated weight;
    * Total price and required deposit for date reservation;
    * Pickup/delivery date and exact time;
  * Style theme selector (Minimalist, Pastel Rose, Festive Kraft);
  * Action button: **«Send to Client in Max»** (renders high-resolution PNG via `react-native-view-shot` and triggers native Share Sheet for Max).
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine) via toolbar button «Create Quote for Max»;
    * [Screen 4.1 (Orders Ledger)](#screen-41-orders-ledger--calendar) via card quick-action «Send Quote»;
    * [Screen 4.2 (Order Details Form)](#screen-42-order-details--setup-form) via «Share Estimate in Max»;
    * [Screen 6.2 (Customer Profile)](#screen-62-customer-profile-preferences--order-history) via direct quote button;
    * Voice command from [Screen 5.1 (Hands-Free Terminal)](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant).
  * **Outgoing (To):**
    * Client contact details pulled from ➔ [Screen 6.2 (Customer Profile)](#screen-62-customer-profile-preferences--order-history);
    * Remove watermarked estimate (PRO feature) ➔ [Screen 7.3 (Paywall)](#screen-73-bakecost-pro-subscription-paywall);
    * Action «Send to Client in Max» ➔ renders PNG and opens OS native Share Sheet (Max, Telegram, WhatsApp);
    * Dismiss ➔ returns to calling screen ([Screen 2.2](#screen-22-dessert-costing-calculator-core-engine) or [Screen 4.2](#screen-42-order-details--setup-form)).

#### Screen 5.3. Pan Dimension Scaling Calculator (16 ➔ 22 cm)
* **Route:** `app/tools/pan-scaler.tsx`
* **Detailed Specification & ASCII Wireframe:** [pan-scaler-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md)
* **Purpose:** Standalone utility to scale any external recipe (from blogs/social media) to the baker's specific baking pan sizes without creating a formal dessert.
* **UI Elements:**
  * Source pan selector: diameter (e.g., 16 cm);
  * Target pan selector: diameter (e.g., 20 or 22 cm) or rectangular form ($A \times B$);
  * Auto-calculated scaling factor $K = D_2^2 / D_1^2$ (e.g., $K = 1.56$);
  * Quick conversion table: source ingredient weight $\rightarrow$ scaled weight.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard) via Quick Action «Scale Pan (16 ➔ 22 cm)»;
    * [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine) via toolbar «Scale to Another Pan Size»;
    * Voice command *«Scale pan»* from [Screen 5.1 (Hands-Free Terminal)](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant).
  * **Outgoing (To):**
    * Action «Apply to Active Recipe» ➔ returns calculated weights to [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine);
    * Dismiss / Done ➔ returns to [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard).

---

### SECTION 6: CLIENT CRM

#### Screen 6.1. Client CRM Directory
* **Route:** `app/clients/index.tsx`
* **Detailed Specification & ASCII Wireframe:** [clients-registry-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen-en.md)
* **Purpose:** Roster of recurring customers to foster repeat sales and personalized service.
* **UI Elements:**
  * Search by name and phone number;
  * Sorting: Lifetime Value (LTV), Last Order Date, Alphabetical;
  * **Client Card:**
    * Client name (e.g., *«Elena Smirnova»*);
    * Phone number and direct contact buttons (Max, Phone Call);
    * Total orders completed (e.g., *4 orders*);
    * Total revenue generated (LTV);
    * Upcoming date badge (e.g., *«Son's birthday in 5 days»*);
  * FAB button `+` («Add Client»).
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * Client picker opened from [Screen 4.2 (Order Details Form)](#screen-42-order-details--setup-form);
    * Deep-link from [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard).
  * **Outgoing (To):**
    * Tap on Client Card ➔ [Screen 6.2 (Customer Profile & History)](#screen-62-customer-profile-preferences--order-history);
    * FAB `+` «Add Client» ➔ [Screen 6.3 (Create / Edit Client Contact)](#screen-63-create--edit-client-contact);
    * Quick call/chat buttons ➔ opens Max messenger or phone dialer.

#### Screen 6.2. Customer Profile, Preferences & Order History
* **Route:** `app/clients/[id].tsx`
* **Detailed Specification & ASCII Wireframe:** [client-profile-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen-en.md)
* **UI Elements:**
  * Contact info and links to messenger accounts;
  * Important family dates: children's birthdays, anniversaries, family milestones;
  * Dietary restrictions and flavor preferences (e.g., *«Peanut allergy, prefers passion fruit fillings»*);
  * Complete order history with dates and transaction amounts;
  * Personal discount / payment terms;
  * Action button: «Create New Order for this Client».
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 6.1 (Client CRM Directory)](#screen-61-client-crm-directory) on client card tap;
    * [Screen 4.1 (Orders Ledger)](#screen-41-orders-ledger--calendar) on client name tap;
    * [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard) on urgent order client info.
  * **Outgoing (To):**
    * Edit profile button ➔ [Screen 6.3 (Create / Edit Client Contact)](#screen-63-create--edit-client-contact);
    * Action button «Create New Order for this Client» ➔ [Screen 4.2 (Order Details Form)](#screen-42-order-details--setup-form) with pre-filled customer details;
    * Order history item tap ➔ opens past order in [Screen 4.2 (Order Details)](#screen-42-order-details--setup-form);
    * Action button «Send Quote in Max» ➔ [Screen 5.2 (Max Quote Generator)](#screen-52-screen-max-client-quote-generator);
    * Back button ➔ returns to [Screen 6.1 (Client CRM Directory)](#screen-61-client-crm-directory).

#### Screen 6.3. Create / Edit Client Contact
* **Route:** `app/clients/edit.tsx`
* **Detailed Specification & ASCII Wireframe:** [client-edit-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen-en.md)
* **Fields:** Name, phone number, Max/Telegram username, delivery address, family birthdays, allergy notes.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 6.1 (Client CRM Directory)](#screen-61-client-crm-directory) via FAB `+`;
    * [Screen 6.2 (Customer Profile)](#screen-62-customer-profile-preferences--order-history) via «Edit Profile»;
    * Quick-create modal from [Screen 4.2 (Order Details Form)](#screen-42-order-details--setup-form).
  * **Outgoing (To):**
    * On Save ➔ returns to calling screen ([Screen 6.1](#screen-61-client-crm-directory), [Screen 6.2](#screen-62-customer-profile-preferences--order-history), or [Screen 4.2](#screen-42-order-details--setup-form)).

---

### SECTION 7: SETTINGS, BACKUP & MONETIZATION

#### Screen 7.1. Bakery Settings & Baker Profile
* **Route:** `app/(tabs)/settings.tsx` (Tab 5)
* **Detailed Specification & ASCII Wireframe:** [bakery-settings-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)
* **Sections:**
  * **Financial Rates:**
    * Baker hourly labor rate (₽/hr);
    * Tax rate (Self-Employed 4% B2C / 6% B2B);
    * Kitchen utilities & overhead percentage.
  * **Packaging Bundles:** Manage standard packaging kits (cake boards, display boxes).
  * **Hands-Free Assistant:** Select TTS voice, speech rate, microphone sensitivity.
  * **Data Management:** Sections for «Cloud Backup», «Export to CSV/Excel».
  * **Subscription Status:** Current plan badge (Free / PRO) and Paywall trigger.
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * Bottom Tab 5 persistent navigation;
    * Initial setup values saved by [Screen 0.1 (Onboarding)](#screen-01-onboarding--initial-setup-wizard).
  * **Outgoing (To):**
    * Financial rates & packaging presets feed into ➔ [Screen 2.2 (Dessert Costing Calculator)](#screen-22-dessert-costing-calculator-core-engine);
    * Voice assistant options feed into ➔ [Screen 5.1 (Hands-Free Kitchen Terminal)](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant);
    * Data Management «Cloud Backup» ➔ opens [Screen 7.2 (Cloud S3 Backup & Restore)](#screen-72-cloud-s3-backup--restore);
    * Subscription Status «Upgrade to PRO ⭐» ➔ opens [Screen 7.3 (BakeCost PRO Paywall)](#screen-73-bakecost-pro-subscription-paywall).

#### Screen 7.2. Cloud S3 Backup & Restore
* **Route:** `app/backup/index.tsx`
* **Detailed Specification & ASCII Wireframe:** [cloud-backup-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen-en.md)
* **Purpose:** Protect local SQLite data during device loss or migration (Android ➔ iOS) without maintaining heavy relational database servers.
* **Features:**
  * Timestamp and size of last backup (`bakecost.db.gz`);
  * Button: **«Back Up Database Now»** (compresses SQLite file and uploads to Cloudflare R2 / S3);
  * Button: **«Restore Data from Cloud»**;
  * Automated backup schedule settings (Daily / Weekly).
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 7.1 (Bakery Settings)](#screen-71-bakery-settings--baker-profile) via «Cloud Backup» row.
  * **Outgoing (To):**
    * Automated cloud sync is a PRO feature ➔ triggers [Screen 7.3 (Paywall)](#screen-73-bakecost-pro-subscription-paywall);
    * Back button ➔ returns to [Screen 7.1 (Bakery Settings)](#screen-71-bakery-settings--baker-profile).

#### Screen 7.3. BakeCost PRO Subscription Paywall
* **Route:** `app/(modals)/paywall.tsx`
* **Detailed Specification & ASCII Wireframe:** [paywall-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen-en.md)
* **Purpose:** Baker subscription purchase and upgrade workflow.
* **Subscription Plans & Features:**
  * **Free:** Up to 20 pantry items, up to 5 desserts, watermarked client estimates, Hands-Free 3 min/day;
  * **Lite PRO (290 ₽/mo or 780 ₽/3 mo with 10% discount):** Unlimited pantry & recipes, unbranded Max quotes, S3 cloud backup, receipt OCR, Hands-Free 30 min/day;
  * **Max PRO (490 ₽/mo or 1,320 ₽/3 mo with 10% discount):** All Lite PRO capabilities + completely unlimited Hands-Free kitchen terminal with mixer noise suppression;
  * **7-day free trial** for new users on all plans;
  * Transparent cancellation (access retained until period end), instant SBP refund clearing, and prorated upgrades (Prorated Credit).
* **Billing Adapters:** RuStore Billing (1-tap SBP, Mir Pay, T-Pay, Russian bank cards) for Android / Apple StoreKit 2 for iOS;
* **Action:** «Restore Purchases».
* **Inter-Screen Navigation (Cross-Links):**
  * **Incoming (From):**
    * [Screen 1.1 (Dashboard)](#screen-11-daily-operations-dashboard) via promotional banner;
    * [Screen 2.1 (Desserts Catalog)](#screen-21-desserts--batches-catalog) & [Screen 2.2](#screen-22-dessert-costing-calculator-core-engine) on exceeding 5 dessert limit;
    * [Screen 3.1 (Pantry Catalog)](#screen-31-raw-materials--packaging-catalog) on exceeding 20 pantry item limit;
    * [Screen 5.1 (Hands-Free Terminal)](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant) on PRO voice features;
    * [Screen 5.2 (Max Quote Generator)](#screen-52-screen-max-client-quote-generator) on watermark removal;
    * [Screen 7.1 (Bakery Settings)](#screen-71-bakery-settings--baker-profile) via «Upgrade to PRO ⭐» button;
    * [Screen 7.2 (S3 Backup)](#screen-72-cloud-s3-backup--restore) on enabling automated cloud backups.
  * **Outgoing (To):**
    * On successful purchase / restore ➔ updates user subscription state in SQLite/Zustand and dismisses modal back to originating screen.

---

## 2.8. Global Inter-Screen Transition Graph

```mermaid
flowchart TD
    S0_1["[0.1] Onboarding Wizard"] --> S1_1["[1.1] Operations Dashboard"]
    S0_1 --> S7_1["[7.1] Bakery Settings"]
    S0_1 --> S3_1["[3.1] Pantry Inventory"]
    
    %% Dashboard Hub
    S1_1 -->|Mic button| S5_1["[5.1] Hands-Free Terminal"]
    S1_1 -->|Cost New Dessert| S2_2["[2.2] Costing Calculator"]
    S1_1 -->|Scale Pan| S5_3["[5.3] Pan Scaler"]
    S1_1 -->|Receipt Update| S3_3["[3.3] Quick Price Update"]
    S1_1 -->|New Order| S4_2["[4.2] Order Details Form"]
    S1_1 -->|Inflation Alert| S3_1
    
    %% Desserts & Sub-Recipes Hub
    S2_1["[2.1] Desserts Catalog"] <-->|Segment Switch| S2_4["[2.4] Sub-Recipes Directory"]
    S2_1 -->|Card Tap| S2_2
    S2_1 -->|Create/Edit| S2_3["[2.3] Dessert Profile"]
    S2_3 --> S2_2
    S2_4 -->|Card Tap / FAB| S2_5["[2.5] Sub-Recipe Tech Card"]
    S2_5 -->|Raw ingredients| S3_1
    S2_5 -->|Cascading update| S2_2
    
    %% Calculator Connections
    S2_2 -->|Hands-Free Mode| S5_1
    S2_2 -->|Create Quote| S5_2["[5.2] Max Quote Generator"]
    S2_2 -->|Scale Pan| S5_3
    S2_2 -->|Book Order| S4_2
    S2_2 -->|Sub-recipes| S2_4
    
    %% Pantry Connections
    S3_1 -->|Item Card| S3_2["[3.2] Ingredient Details"]
    S3_1 -->|Receipt Button| S3_3
    S3_2 -->|Cascading repricing| S2_2
    S3_3 -->|Mass repricing| S2_1
    
    %% Orders Hub
    S4_1["[4.1] Orders Ledger"] -->|Order Tap / FAB| S4_2
    S4_1 -->|Client Call/Chat| S6_2["[6.2] Customer Profile"]
    S4_1 -->|Send Quote| S5_2
    S4_2 -->|Select Dessert| S2_1
    S4_2 -->|Select Client| S6_1["[6.1] Client CRM"]
    S4_2 -->|New Client| S6_3["[6.3] Edit Client Contact"]
    S4_2 -->|Send Estimate| S5_2
    
    %% Tools Hub
    S5_1 -->|STT: Add Ingredient| S3_1
    S5_1 -->|STT: Scale Form| S5_3
    S5_1 -->|STT: Quote| S5_2
    S5_1 -->|STT: Save Order| S4_2
    S5_3 -->|Apply Scaled Weights| S2_2
    
    %% CRM Hub
    S6_1 -->|Client Card| S6_2
    S6_1 -->|FAB Add Client| S6_3
    S6_2 -->|Edit Contact| S6_3
    S6_2 -->|New Order| S4_2
    S6_2 -->|Send Quote| S5_2
    
    %% Settings & Monetization
    S7_1 -->|Rates & Bundles| S2_2
    S7_1 -->|Voice Options| S5_1
    S7_1 -->|Cloud Backup| S7_2["[7.2] S3 Backup"]
    S7_1 -->|Upgrade PRO| S7_3["[7.3] Paywall"]
    
    %% Paywall triggers
    S2_1 -.->|Limit >5| S7_3
    S3_1 -.->|Limit >20| S7_3
    S5_2 -.->|No Watermark| S7_3
    S7_2 -.->|Cloud Sync| S7_3
```

---

## 3. Scope Decisions Matrix

| Feature / Screen | Decision | Implementation in MVP |
|---|---|---|
| **Daily Operations Dashboard** | **INCLUDED IN MVP** | Implemented as Tab 1: active deadline orders for today/tomorrow, quick action shortcuts, and raw material inflation alerts. |
| **Pan Dimension Scaler (16 ➔ 22 cm)** | **INCLUDED IN MVP** | Standalone utility screen `app/tools/pan-scaler.tsx` accessible from Dashboard to scale third-party recipes on the fly. |
| **Client CRM Directory** | **INCLUDED IN MVP** | Dedicated module `app/clients/` tracking client profiles, order history, LTV, family birthdays, and allergy notes. |
| **Financial Analytics & Graphs** | **DEFERRED (V2)** | Excluded from MVP to avoid clutter: essential margins, costs, and revenues are displayed inside order cards and dessert calculators. |
| **Kitchen Baking Timers** | **FLOATING WIDGET** | No standalone screen required: timers are rendered as a floating overlay widget with local push notifications in «Hands-Free Kitchen». |

---

## 4. Master Screen Registry & Functional Names

* **Functional Name (System / Architecture Name):** Technical role in product requirements and developer task tracking.
* **UI Header:** Text label visible in the top navigation bar of the mobile app.
* **Navigation / Button Label:** Short label on tab bars and action buttons.
* **Expo Router Path:** File system route for the screen component.
* **Connected Screens:** Direct inter-screen navigation links.

| № | Functional Name | UI Header | Tab / Button Label | Expo Router Path | Screen Type | Connected Screens |
|:---:|---|---|---|---|:---:|---|
| **0.1** | **First Launch & Setup Wizard**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen-en.md)) | *Welcome to BakeCost* | Start | `app/(onboarding)/index.tsx` | Fullscreen Wizard | [0.2](#screen-02-quick-feature-highlights-tour), [1.1](#screen-11-daily-operations-dashboard), [3.1](#screen-31-raw-materials--packaging-catalog), [5.1](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant), [7.1](#screen-71-bakery-settings--baker-profile) |
| **0.2** | **Quick Feature Highlights Tour**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-tour-screen-en.md)) | *Features Overview* | Feature Tour | `app/(onboarding)/tour.tsx` | Interactive Carousel | [0.1](#screen-01-onboarding--initial-setup-wizard), [1.1](#screen-11-daily-operations-dashboard), [2.2](#screen-22-dessert-costing-calculator-core-engine), [7.1](#screen-71-bakery-settings--baker-profile) |
| **0.3** | **Feature Help Hub & Interactive Guides**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/feature-help-hub-screen-en.md)) | *Help & Interactive Guides* | Guides & Help | `app/guide/index.tsx` | Knowledge Hub | [0.2](#screen-02-quick-feature-highlights-tour), [1.1](#screen-11-daily-operations-dashboard), [2.2](#screen-22-dessert-costing-calculator-core-engine), [7.1](#screen-71-bakery-settings--baker-profile) |

| **1.1** | **Daily Operations & Orders Dashboard**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md)) | *Daily Briefing* | **Home** | `app/(tabs)/index.tsx` | Tab (Tab 1) | [2.2](#screen-22-dessert-costing-calculator-core-engine), [3.1](#screen-31-raw-materials--packaging-catalog), [3.3](#screen-33-quick-batch-price-update-store-receipt), [4.2](#screen-42-order-details--setup-form), [5.1](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant), [5.3](#screen-53-pan-dimension-scaling-calculator-16--22-cm), [7.3](#screen-73-bakecost-pro-subscription-paywall) |
| **2.1** | **Finished Desserts & Showcase**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md)) | *Desserts Catalog* | **Desserts** | `app/(tabs)/desserts.tsx` | Tab (Tab 2) | [2.2](#screen-22-dessert-costing-calculator-core-engine), [2.3](#screen-23-create--edit-dessert-profile), [2.4](#screen-24-sub-recipes-catalog), [2.5](#screen-25-sub-recipe-tech-card-with-technological-losses), [7.3](#screen-73-bakecost-pro-subscription-paywall) |
| **2.2** | **Dessert Costing & Margin Calculator**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)) | *Costing & Assembly* | Calculate | `app/(modals)/dessert-calculator.tsx` | Modal Window | [2.1](#screen-21-desserts--batches-catalog), [2.3](#screen-23-create--edit-dessert-profile), [2.4](#screen-24-sub-recipes-catalog), [2.5](#screen-25-sub-recipe-tech-card-with-technological-losses), [3.1](#screen-31-raw-materials--packaging-catalog), [4.2](#screen-42-order-details--setup-form), [5.1](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant), [5.2](#screen-52-screen-max-client-quote-generator), [5.3](#screen-53-pan-dimension-scaling-calculator-16--22-cm), [7.1](#screen-71-bakery-settings--baker-profile), [7.3](#screen-73-bakecost-pro-subscription-paywall) |
| **2.3** | **Create / Edit Dessert Profile**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen-en.md)) | *Dessert Profile* | Edit | `app/(modals)/dessert-edit.tsx` | Modal Window | [2.1](#screen-21-desserts--batches-catalog), [2.2](#screen-22-dessert-costing-calculator-core-engine) |
| **2.4** | **Sub-Recipes & Batches Directory**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen-en.md)) | *Sub-Recipes & Creams* | Batches | `app/(tabs)/desserts.tsx?tab=subrecipes` | Tab / Segment | [2.1](#screen-21-desserts--batches-catalog), [2.2](#screen-22-dessert-costing-calculator-core-engine), [2.5](#screen-25-sub-recipe-tech-card-with-technological-losses) |
| **2.5** | **Sub-Recipe Tech Card (with Shrinkage)**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md)) | *Sub-Recipe Formulation*| Add Batch | `app/(modals)/sub-recipe-edit.tsx` | Modal Window | [2.1](#screen-21-desserts--batches-catalog), [2.2](#screen-22-dessert-costing-calculator-core-engine), [2.4](#screen-24-sub-recipes-catalog), [3.1](#screen-31-raw-materials--packaging-catalog) |
| **3.1** | **Pantry Inventory & Price Tracker**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)) | *Pantry & Prices* | **Pantry** | `app/(tabs)/pantry.tsx` | Tab (Tab 3) | [1.1](#screen-11-daily-operations-dashboard), [2.1](#screen-21-desserts--batches-catalog), [2.2](#screen-22-dessert-costing-calculator-core-engine), [2.5](#screen-25-sub-recipe-tech-card-with-technological-losses), [3.2](#screen-32-ingredient-card--price-history), [3.3](#screen-33-quick-batch-price-update-store-receipt), [7.3](#screen-73-bakecost-pro-subscription-paywall) |
| **3.2** | **Ingredient Card & Price History**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen-en.md)) | *Ingredient Details* | Open Item | `app/(modals)/ingredient-edit.tsx` | Modal Window | [1.1](#screen-11-daily-operations-dashboard), [2.2](#screen-22-dessert-costing-calculator-core-engine), [2.5](#screen-25-sub-recipe-tech-card-with-technological-losses), [3.1](#screen-31-raw-materials--packaging-catalog) |
| **3.3** | **Batch Price Update (Store Receipt)**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen-en.md)) | *Update from Receipt* | Store Receipt | `app/(modals)/quick-price-update.tsx` | Modal Window | [1.1](#screen-11-daily-operations-dashboard), [2.1](#screen-21-desserts--batches-catalog), [2.2](#screen-22-dessert-costing-calculator-core-engine), [3.1](#screen-31-raw-materials--packaging-catalog) |
| **4.1** | **Production Calendar & Orders Ledger**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen-en.md)) | *Orders Ledger* | **Orders** | `app/(tabs)/orders.tsx` | Tab (Tab 4) | [1.1](#screen-11-daily-operations-dashboard), [4.2](#screen-42-order-details--setup-form), [5.2](#screen-52-screen-max-client-quote-generator), [6.2](#screen-62-customer-profile-preferences--order-history) |
| **4.2** | **Client Order Details & Setup**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)) | *Order Setup* | New Order | `app/(modals)/order-edit.tsx` | Modal Window | [1.1](#screen-11-daily-operations-dashboard), [2.1](#screen-21-desserts--batches-catalog), [2.2](#screen-22-dessert-costing-calculator-core-engine), [4.1](#screen-41-orders-ledger--calendar), [5.1](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant), [5.2](#screen-52-screen-max-client-quote-generator), [6.1](#screen-61-client-crm-directory), [6.2](#screen-62-customer-profile-preferences--order-history), [6.3](#screen-63-create--edit-client-contact) |
| **5.1** | **Voice Kitchen Terminal («Hands-Free»)**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md)) | *Kitchen Mode: Listening...* | Kitchen Mode 🎙 | `app/kitchen-mode/index.tsx` | Fullscreen Terminal | [1.1](#screen-11-daily-operations-dashboard), [2.2](#screen-22-dessert-costing-calculator-core-engine), [3.1](#screen-31-raw-materials--packaging-catalog), [4.2](#screen-42-order-details--setup-form), [5.2](#screen-52-screen-max-client-quote-generator), [5.3](#screen-53-pan-dimension-scaling-calculator-16--22-cm), [7.1](#screen-71-bakery-settings--baker-profile), [7.3](#screen-73-bakecost-pro-subscription-paywall) |
| **5.2** | **Max Quote Generator (Client Card)**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)) | *Quote in Max* | Send to Max | `app/(modals)/quote-preview.tsx` | Modal with Export | [2.2](#screen-22-dessert-costing-calculator-core-engine), [4.1](#screen-41-orders-ledger--calendar), [4.2](#screen-42-order-details--setup-form), [5.1](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant), [6.2](#screen-62-customer-profile-preferences--order-history), [7.3](#screen-73-bakecost-pro-subscription-paywall) |
| **5.3** | **Pan Dimension Scaling (16 ➔ 22 cm)**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen-en.md)) | *Pan Scaling* | Pan Scaler | `app/tools/pan-scaler.tsx` | Utility Screen | [1.1](#screen-11-daily-operations-dashboard), [2.2](#screen-22-dessert-costing-calculator-core-engine), [5.1](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant) |
| **6.1** | **Client CRM Directory**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen-en.md)) | *My Clients* | Clients | `app/clients/index.tsx` | Stack Screen | [4.2](#screen-42-order-details--setup-form), [6.2](#screen-62-customer-profile-preferences--order-history), [6.3](#screen-63-create--edit-client-contact) |
| **6.2** | **Customer Dossier, Notes & History**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen-en.md)) | *Client Profile* | View Profile | `app/clients/[id].tsx` | Stack Screen | [4.1](#screen-41-orders-ledger--calendar), [4.2](#screen-42-order-details--setup-form), [5.2](#screen-52-screen-max-client-quote-generator), [6.1](#screen-61-client-crm-directory), [6.3](#screen-63-create--edit-client-contact) |
| **6.3** | **Create / Edit Client Form**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen-en.md)) | *New Client* | Add Contact | `app/clients/edit.tsx` | Stack Screen | [4.2](#screen-42-order-details--setup-form), [6.1](#screen-61-client-crm-directory), [6.2](#screen-62-customer-profile-preferences--order-history) |
| **7.1** | **Bakery Configuration & Profile Hub**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)) | *Settings & Profile* | **Settings** | `app/(tabs)/settings.tsx` | Tab (Tab 5) | [0.1](#screen-01-onboarding--initial-setup-wizard), [2.2](#screen-22-dessert-costing-calculator-core-engine), [5.1](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant), [7.2](#screen-72-cloud-s3-backup--restore), [7.3](#screen-73-bakecost-pro-subscription-paywall) |
| **7.2** | **Cloud S3 Backup & Sync Manager**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen-en.md)) | *S3 Cloud Backup* | Backup DB | `app/backup/index.tsx` | Stack Screen | [7.1](#screen-71-bakery-settings--baker-profile), [7.3](#screen-73-bakecost-pro-subscription-paywall) |
| **7.3** | **BakeCost PRO Subscription Paywall**<br/>([Spec & ASCII Wireframe](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen-en.md)) | *Unlock BakeCost PRO* | Upgrade to PRO ⭐ | `app/(modals)/paywall.tsx` | Modal Paywall | [1.1](#screen-11-daily-operations-dashboard), [2.1](#screen-21-desserts--batches-catalog), [2.2](#screen-22-dessert-costing-calculator-core-engine), [3.1](#screen-31-raw-materials--packaging-catalog), [5.1](#screen-51-fullscreen-hands-free-kitchen-terminal-voice-assistant), [5.2](#screen-52-screen-max-client-quote-generator), [7.1](#screen-71-bakery-settings--baker-profile), [7.2](#screen-72-cloud-s3-backup--restore) |
