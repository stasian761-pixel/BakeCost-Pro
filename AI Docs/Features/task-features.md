# Feature Implementation Roadmap: Task Features Backlog

> **Status:** Approved for Backlog Planning  
> **Date:** September 2026  
> **Section:** Features  
> **Target Modules:** [Screen 4.2: Order Details Form](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 5.2: Max / WhatsApp Quote Generator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md), [Screen 7.1: Bakery Settings & Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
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

### Feature TF-1: Delivery & Logistics Engine (TF-1)

* **Business Objective:** Eliminate courier dispute risks and automate delivery conditions in client communication.
* **User Story:**
  > **As a** home baker or pastry chef,  
  > **I want to** select handover modes (*«Самовывоз»*, *«Яндекс Доставка»*, *«Личная доставка»*) with automated climate handling notices,  
  > **So that** clients clearly understand the final logistics costs and share responsibility for cake integrity.
* **Key Capabilities:**
  1. **Self-Pickup Mode (*«Самовывоз»*):**
     - Automatically pulls home studio/kitchen pickup address and navigation cues (entrance, intercom, parking) from profile settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)).
     - Selection of pickup timeframe window (e.g. *«15 сентября с 11:00 до 13:00»*).
     - Declared as free handover.
  2. **Courier Delivery (*«Яндекс Доставка»* / Dostavista):**
     - Option 1: *«Оплата клиентом по факту вызова курьера по тарифу агрегатора»* (direct client payment to courier).
     - Option 2: *«Фиксированная стоимость доставки»* (e.g., 500 ₽ flat rate added to order balance).
     - Automated estimate notice: *«Требования к курьеру: только на автомобиле с кондиционером, перевозка на полу пассажирского сиденья на противоскользящем коврике (не в багажнике и не на руках)»*.
* **Implementation PRD:** [`[F-009] delivery-logistics-engine.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine.md).

---

### Feature TF-2: SBP Direct Payments & Deposit Flow (TF-2)

* **Business Objective:** Reduce deal closing time from 3 hours to 2 minutes via 1-click payment dispatch and prevent unpaid calendar slot hoarding.
* **User Story:**
  > **As a** baker,  
  > **I want to** attach Russian Fast Payment System (СБП) details to the customer estimate in one tap with exact advance amounts (typically 50%),  
  > **So that** clients can instantly pay their deposit directly from banking apps without input errors.
* **Key Capabilities:**
  1. **Baker Payment Profile ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)):**
     - Mobile phone number linked to SBP (with masking support);
     - Destination bank (T-Bank, Sber, VTB, Alfa-Bank);
     - Beneficiary name (e.g., *Анна Сергеевна М.*);
     - Standard deposit ratio (30%, 50%, or fixed amount e.g. 1,500 ₽).
  2. **Messenger Text Payload:**
     - Pre-formatted mobile snippet:
       > *💳 Для подтверждения бронирования переведите задаток 1 500 ₽ по СБП:*  
       > *• Телефон: +7 (999) 000-00-00*  
       > *• Банк: Т-Банк (Тинькофф)*  
       > *• Получатель: Анна Сергеевна М.*  
       > *Пожалуйста, пришлите скриншот чека в ответном сообщении!*
  3. **Static SBP QR Code on Export Image:**
     - Generates compliant NSPK/SBP payment QR code on the final PNG quote card ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)) for client banking scan.
  4. **Calendar Integration ([Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)):**
     - Order is initialized as `Ожидает задаток (Желтый)`.
     - 1-tap confirmation: `[ Задаток 1 500 ₽ получен ]` ➔ transitions to `Забронировано / В плане (Синий)`.
* **Implementation PRD:** [`[F-011] sbp-deposit-flow.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow.md).

---

### Feature TF-3: Dual Pricing & Weight Tolerance (TF-3)

* **Business Objective:** Protect pastry chefs against customer complaints regarding small weight overages while maintaining standard price-per-kg customer expectations.
* **User Story:**
  > **As a** cake customer,  
  > **I want to** clearly see the base rate per 1 kg and standalone costs for custom handcrafted decor,  
  > **And as a** pastry chef — declare a technological weight tolerance buffer ($\pm 100$–$150$ g),  
  > **So that** disputes are eliminated and small overages are handled fairly.
* **Key Capabilities:**
  1. **Dual Price Breakdown in Estimates and Catalog:**
     - Base price per 1 kg of finished cake (e.g., `1 800 ₽/кг`);
     - Target cake weight (e.g., `2.20 кг` = `3 960 ₽`);
     - Dedicated line item for custom decor (e.g., *«Свежая голубика + акриловый топпер: 450 ₽»*);
     - Packaging: *«Включена в стоимость»* (builds customer loyalty).
     - **Total Calculated Price:** `4 410 ₽`.
  2. **Technological Weight Buffer Disclaimer:**
     - Automated estimate notice:
       > *⚖️ Обратите внимание: кондитерские изделия ручной работы имеют допустимое технологическое отклонение по весу ±100–150 грамм. Финальный перерасчет стоимости производится по фактическому весу готового торта на весах перед передачей.*
  3. **Live Weight Adjustment upon Handover ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)):**
     - "Actual Weight" field: entering `2 280 г` instead of `2 200 г` recalculates balance due taking the paid deposit into account.
* **Implementation PRD:** [`[F-007] dual-pricing-breakdown.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md).

---

## 4. Execution Roadmap

Roadmap for transitioning from screen architecture to feature specifications:

| Stage | Milestones & Deliverables | Target Documents | Connected Screens |
| :---: | :--- | :--- | :--- |
| **Stage 1 (Completed)** | MVP Screen Specifications & Registry | `AI Docs/Screens/*.md` | All Screens 0.1–7.3 |
| **Stage 2 (Completed)** | PRD TF-1 (Delivery & Logistics Engine) | [`[F-009] delivery-logistics-engine.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine.md) | Screens 4.2, 5.2, 7.1 |
| **Stage 3 (Completed)** | PRD TF-2 (SBP Deposit & QR Flow) | [`[F-011] sbp-deposit-flow.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow.md) | Screens 4.1, 4.2, 5.2, 7.1 |
| **Stage 4 (Completed)** | PRD TF-3 (Dual Pricing & Weight Buffer) | [`[F-007] dual-pricing-breakdown.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md) | Screens 2.1, 2.2, 4.2, 5.2 |
| **Stage 5** | Drizzle ORM Data Models for Logistics & Payments | `AI Docs/Develop/Architecture/database-schema.md` | Tables `orders`, `clients`, `settings` |

---

## 5. Definition of Done (DoD)

Before moving any backlog feature into active development, the following criteria must be met:
- [ ] Individual atomic PRD created in `AI Docs/Features/` (1 feature = 1 file);
- [ ] Comprehensive coverage of User Story, User Flow, Edge Cases, Acceptance Criteria (AC-1..AC-N);
- [ ] Traceability verified with UI components in `AI Docs/Screens/`;
- [ ] Compliance with Russian tax & banking regulations (Self-Employed NPD, SBP transfers);
- [ ] Standard documentation consistency preserved.
