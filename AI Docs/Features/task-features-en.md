# Feature Implementation Roadmap: Task Features Backlog

> **Status:** Approved for Backlog Planning  
> **Date:** September 2026  
> **Section:** Features  
> **Target Modules:** [Screen 4.2: Order Details Form](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-42-order-details--setup-form), [Screen 5.2: Max / WhatsApp Quote Generator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-52-screen-max-client-quote-generator), [Screen 7.1: Bakery Settings & Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-71-bakery-settings--baker-profile)  
> **Purpose:** Backlog roadmap and technical implementation plan for customer experience features identified during ergonomics and market analysis (delivery options, SBP instant deposits, dual pricing per unit and per kg).

---

## 1. Context & Origin of Tasks

During ergonomic and competitor analysis of the core application screens (**Dashboard 1.1**, **Catalog 2.1**, **Costing Calculator 2.2**), three consumer habits of the custom bakery market (B2C segment in Russia & CIS) were identified:

1. **Cake Handover & Logistics Risk:** Delivery is a high-stress touchpoint. Bakers and clients frequently dispute courier fees, damage accountability, and climate control in hot weather (air-conditioned vehicles, non-slip floor mats).
2. **Instant SBP Transfers by Phone Number:** Standardizing payment requests prevents friction. Clients expect immediate bank details without back-and-forth messaging, while bakers need secured advance deposits (30–50%).
3. **Dual Pricing Psychology (Price per 1 kg vs Total Cake Price):** Clients benchmark custom cakes by rate per kg (e.g. *«2,000 ₽/kg»*), yet handmade artisan cakes cannot be baked to exact gram precision. Lacking transparent cost itemization and a declared weight tolerance buffer sparks disputes upon pickup.

Below is the structured roadmap and implementation breakdown for these capabilities.

---

## 2. Feature Registry & System Integration

```mermaid
flowchart TD
    subgraph BACKLOG ["Customer Experience Backlog (Task Features)"]
        TF1["TF-1: Cake Delivery & Logistics Engine<br/>(Self-Pickup / Courier / Climate Rules)"]
        TF2["TF-2: SBP Direct Payments & Deposits<br/>(Bank Details, QR Payload, Auto-Ledger)"]
        TF3["TF-3: Dual Pricing & Weight Tolerance<br/>(Rate per kg, Decor Subtotal, ±150g Buffer)"]
    end

    subgraph INTEGRATION ["App Screen Integration Points"]
        S71["Screen 7.1: Profile & Settings<br/>(Pickup Address, SBP Banks)"]
        S42["Screen 4.2: Order Setup Form<br/>(Deposit Status, Handover Mode)"]
        S52["Screen 5.2: Max / WhatsApp Quote<br/>(Branded PNG Card + Text Payload)"]
    end

    TF1 --> S71
    TF1 --> S42
    TF1 --> S52

    TF2 --> S71
    TF2 --> S42
    TF2 --> S52

    TF3 --> S42
    TF3 --> S52
```

---

## 3. Detailed Feature Breakdown & Scope

### Feature TF-1: Delivery & Logistics Engine

* **Business Objective:** Eliminate courier dispute risks and automate delivery conditions in client communication.
* **User Story:**
  > **As a** home baker or pastry chef,  
  > **I want to** select handover modes (*«Self-Pickup»*, *«Yandex Delivery»*, *«Baker Delivery»*) with automated climate handling notices,  
  > **So that** clients clearly understand logistics costs and share mutual responsibility for safe transit.
* **Core Capabilities:**
  1. **Self-Pickup Flow:**
     - Inherits workshop/home address, intercom, and parking landmarks from [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-71-bakery-settings--baker-profile).
     - Configurable pickup time slot (e.g., *«Sept 15, 11:00 AM – 1:00 PM»*).
     - Free handover label.
  2. **Courier Delivery (Yandex / Dostavista):**
     - Option 1: *«Paid by client directly via delivery app upon dispatch»* (predominant market pattern).
     - Option 2: *«Fixed delivery fee»* (e.g., 500 ₽, bundled into total order invoice).
     - Automatic quote disclaimer: *«Courier requirements: Air-conditioned passenger car only, transported flat on passenger floor with non-slip mat (never in trunk or held in hands)»*.
* **Implementation Target:** Formalized in PRD: [`[F-009] delivery-logistics-engine-en.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine-en.md).

---

### Feature TF-2: SBP Direct Payments & Instant Deposit Flow

* **Business Objective:** Reduce deal closure time from 3 hours to 2 minutes by enabling single-tap bank transfers and preventing unconfirmed production dates.
* **User Story:**
  > **As a** pastry chef,  
  > **I want to** append Fast Payment System (SBP) bank details and required deposit amount (e.g. 50%) to quotes in 1 tap,  
  > **So that** clients can instantly transfer deposits without errors in card or recipient numbers.
* **Core Capabilities:**
  1. **Baker Payment Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-71-bakery-settings--baker-profile)):**
     - Phone number for SBP transfers;
     - Designated receiving bank (T-Bank, Sber, Alfa-Bank, VTB);
     - Recipient cardholder name for client verification (e.g., *Anna M.*);
     - Default deposit ratio (30%, 50%, or fixed RUB).
  2. **Messenger Text Payload Generation:**
     - Formatted string optimized for quick copying:
       > *💳 To confirm your booking, please transfer 1,500 ₽ deposit via SBP:*  
       > *• Phone: +7 (999) 000-00-00*  
       > *• Bank: T-Bank*  
       > *• Recipient: Anna M.*  
       > *Please reply with a screenshot of the receipt!*
  3. **Static SBP QR Code on PNG Quote Card:**
     - Generates standard SBP payment QR code on the branded quote image ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-52-screen-max-client-quote-generator)) for direct scanning.
  4. **Production Schedule Synchronization ([Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-41-orders-production-schedule--kanban-board)):**
     - Initial order status: `Awaiting Deposit (Yellow)`.
     - 1-tap confirmation: `[ Deposit 1,500 ₽ Received ]` ➔ moves order to `Confirmed / In Production (Blue)`.
* **Implementation Target:** Formalized in PRD: [`[F-011] sbp-deposit-flow-en.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow-en.md).

---

### Feature TF-3: Dual Pricing Breakdown & Weight Tolerance Buffer

* **Business Objective:** Safeguard baker profitability against overweight complaints while maintaining familiar "per kg" customer benchmarks.
* **User Story:**
  > **As a** cake client,  
  > **I want to** understand base price per 1 kg alongside individual custom decor lines,  
  > **And as a** baker,  
  > **I want to** formalize a natural artisanal weight variance buffer ($\pm 100$–$150$ g),  
  > **So that** unexpected weight deviations do not cause friction or financial loss.
* **Core Capabilities:**
  1. **Dual Price Metric in Quotes & Catalog:**
     - Base rate per 1 kg with standard frosting (e.g., `1,800 ₽/kg`);
     - Target calculated cake weight (e.g., `2.20 kg` = `3,960 ₽`);
     - Itemized custom decor line (e.g., *«Fresh blueberries + acrylic topper: 450 ₽»*);
     - Packaging kit: *«Included complimentary»*.
     - **Estimated Total Price:** `4,410 ₽`.
  2. **Artisanal Tolerance Disclaimer:**
     - Standard legal disclaimer on client quotes:
       > *⚖️ Note: Handcrafted custom cakes carry a natural technological tolerance of ±100–150g. Final balance due is calculated according to the actual scale weight prior to handover.*
  3. **Live Handover Weight Reconciliation ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-42-order-details--setup-form)):**
     - Entering final scale weight (`2,280 g` instead of planned `2,200 g`) instantly updates the remaining balance due after deducting the recorded deposit.
* **Implementation Target:** Formalized in PRD: [`[F-007] dual-pricing-breakdown-en.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md).

---

## 4. Execution Roadmap

| Phase | Milestone & Objectives | Target Documents | Cross-Screen Links |
| :---: | :--- | :--- | :--- |
| **Phase 1 (Completed)** | Complete core MVP screen UI & wireframes | `AI Docs/Screens/*.md` | All screens 0.1–7.3 |
| **Phase 2 (Completed)** | Formalize PRD for TF-1 (Delivery & Logistics) | [`[F-009] delivery-logistics-engine-en.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine-en.md) | Screens 4.2, 5.2, 7.1 |
| **Phase 3 (Completed)** | Formalize PRD for TF-2 (SBP Deposits & QR) | [`[F-011] sbp-deposit-flow-en.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow-en.md) | Screens 4.1, 4.2, 5.2, 7.1 |
| **Phase 4 (Completed)** | Formalize PRD for TF-3 (Dual Pricing & Weight Buffer) | [`[F-007] dual-pricing-breakdown-en.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown-en.md) | Screens 2.1, 2.2, 4.2, 5.2 |
| **Phase 5** | Database Schema for Logistics & Payments | `AI Docs/Develop/Architecture/database-schema.md` | Tables `orders`, `clients`, `settings` |

---

## 5. Definition of Done (DoD)

Before moving any task feature into active development:
- [ ] Dedicated PRD file drafted in `AI Docs/Features/` according to standard (1 feature = 1 file);
- [ ] All 4 sections covered: User Story, User Flow, Edge Cases, Acceptance Criteria (AC-1..AC-N);
- [ ] Direct linking established with UI wireframes in `AI Docs/Screens/`;
- [ ] Regional regulatory and financial standards accounted for (Russian self-employed NPD, SBP P2P transfers);
- [ ] Bilingual pair created (`[name].md` and `[name]-en.md`).
