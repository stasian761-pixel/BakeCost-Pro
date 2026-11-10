# Task 21: System Evolution Patches v0.2–v0.5 (VKP & TRIZ IFR Methodology)

> **Status:** 🛠️ Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Target Platform:** React Native (Expo SDK 52+) / TypeScript / Expo SQLite / Cloudflare Workers / PostgreSQL  
> **Methodological Foundation:** VKP 2.0 System Model, TRIZ Ideal Final Result (IFR), 4 Value Creation Filters  
> **Related Specifications:**  
> * [advanced-vkp-features-patch-plan.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Task%20new%20patch/advanced-vkp-features-patch-plan.md)  
> * [pantry-and-costing-alternatives-patch.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Task%20new%20patch/pantry-and-costing-alternatives-patch.md)  
> * [fns-ofd-receipt-sync-patch.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Task%20new%20patch/fns-ofd-receipt-sync-patch.md)  
> * [Table 02: bakery_settings](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/02-bakery-settings.md)  
> * [Table 15: orders](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/15-orders.md)  
> **Purpose:** Detailed architectural specification for evolutionary release roadmap v0.2 through v0.5, implementing effective hourly rate heuristics («Анти-заказ»), financial sub-ledger envelopes, order-driven pull procurement, holiday yield management pricing, FNS receipt synchronization, Community Tech Cards, and retailer-subsidized PRO tiers.

---

## 1. Executive Summary & Objective

According to the **VKP (Venture-Product Paradigm) 2.0** and **TRIZ IFR (Ideal Final Result)** principles: *the ideal system performs the required function without existing as physical overhead*. BakeCost Pro evolves from an isolated on-device confectionery calculator into a margin protector, automated procurement hub, and collaborative confectionery ecosystem.

```mermaid
flowchart LR
    V01["v0.1: MVP Core<br/>Calculator & Offline DB"] --> V02["v0.2: Financial Shield<br/>Anti-Order & Envelopes"]
    V02 --> V03["v0.3: Smart Automation<br/>Yield Pricing & FNS Ingestion"]
    V03 --> V04["v0.4: Network Effect<br/>Community Cards & Price Index"]
    V04 --> V05["v0.5: Ecosystem & Arcs<br/>Group Buys & Subsidized PRO"]
```

---

## 2. Release v0.2: Financial Shield & Smart Procurement

### 2.1. Patch 2.1: «Анти-заказ» Heuristic Engine (Effective Hourly Rate Protector)

#### Problem & Intent
Solo craft bakers routinely accept complex decorative commissions (sugar flowers, handmade figures) requiring 6–8 hours of painstaking work, oblivious to the fact that after deducting ingredients, packaging, and taxes, their effective wage plummets below $50..100\text{ \ru/hour}$.

#### Mathematical Formulation
$$\text{Effective Hourly Rate} = \frac{\text{Agreed Price} - (\text{Food Cost} + \text{Packaging} + \text{Taxes})}{\text{Baking Hours} + \text{Decor Hours}}$$

If $\text{Effective Hourly Rate} < \text{Target Hourly Wage}$ (default floor: $350\text{ \ru/hour}$ configured in settings), the order is classified as **Toxic**.

#### Architecture & Implementation
```typescript
// src/features/financial-shield/services/AntiOrderHeuristicService.ts
export interface AntiOrderAnalysis {
  effectiveHourlyRateRub: number;
  isToxic: boolean;
  wageDeficitRub: number;
  recommendedPriceSurchargeRub: number;
  warningTitle: string;
  warningExplanation: string;
  politeRejectionSnippet: string;
}

export class AntiOrderHeuristicService {
  static evaluate(params: {
    clientPriceRub: number;
    foodCostRub: number;
    packagingCostRub: number;
    taxRatePct: number; // e.g. 4 for NPD
    laborHours: number; // e.g. 7.5 hours
    targetMinHourlyWageRub?: number; // default 350 ₽/h
  }): AntiOrderAnalysis {
    const minRate = params.targetMinHourlyWageRub ?? 350;
    const taxesRub = params.clientPriceRub * (params.taxRatePct / 100);
    const netTakeHome = params.clientPriceRub - (params.foodCostRub + params.packagingCostRub + taxesRub);
    const effectiveRate = params.laborHours > 0 ? Math.round(netTakeHome / params.laborHours) : 0;
    const isToxic = effectiveRate < minRate;

    const targetTakeHome = minRate * params.laborHours;
    const deficit = Math.max(0, targetTakeHome - netTakeHome);
    // Add tax markup to compensate deficit cleanly
    const recommendedSurcharge = Math.ceil(deficit / (1 - params.taxRatePct / 100));

    return {
      effectiveHourlyRateRub: effectiveRate,
      isToxic,
      wageDeficitRub: deficit,
      recommendedPriceSurchargeRub: recommendedSurcharge,
      warningTitle: '🛑 Внимание: Токсичный заказ!',
      warningExplanation: `Ваш чистый заработок составит всего ${effectiveRate} ₽ в час (${netTakeHome} ₽ за ${params.laborHours}ч труда при целевой ставке ${minRate} ₽/ч).`,
      politeRejectionSnippet: `Здравствуйте! К сожалению, на эту дату все слоты для сложного ручного декора уже заполнены. Могу предложить альтернативный дизайн со свежими ягодами или минималистичной надписью.`,
    };
  }
}
```

### 2.2. Patch 2.2: Financial Safety Envelopes («Конверты кондитера»)

#### Problem & Intent
Bakers treat incoming customer advance payments as disposable cash, spending deposits on personal groceries and facing liquidity deficits when purchasing mascarpone, vanilla, and chocolate before delivery.

#### Sub-Ledger SQLite Schema
```sql
-- Migration: Add envelopes allocation ledger to orders
ALTER TABLE orders ADD COLUMN envelope_food_reserve_rub REAL NOT NULL DEFAULT 0.0;
ALTER TABLE orders ADD COLUMN envelope_tax_reserve_rub REAL NOT NULL DEFAULT 0.0;
ALTER TABLE orders ADD COLUMN envelope_personal_profit_rub REAL NOT NULL DEFAULT 0.0;
```

#### Automatic Envelope Split Logic
When an order deposit or full payment is confirmed on [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md):
1. **Raw Materials Reserve (Сырьевой фонд):** Locked strictly to $\text{cost\_price\_snapshot\_rub} + \text{packaging\_cost}$.
2. **Tax Reserve (Налоговый конверт):** Locked to $\text{agreed\_price\_rub} \times 0.04$ (or $0.06$).
3. **Baker's Net Compensation («В карман мастера»):** The remaining balance.

The Operations Dashboard ([Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)) surfaces a dedicated envelope balance card:
> 💼 **Конверты кондитера**  
> • Свободно к снятию («Зарплата»): **24 500 ₽**  
> • Сырьевой фонд (в магазины): **16 800 ₽**  
> • Налог НПД (резерв в ФНС): **2 100 ₽**

### 2.3. Patch 2.3: Order-Driven Pulling Procurement (Shopping List from Calendar)

#### Problem & Intent
Auditing kitchen flour and sugar cabinets is tedious. Bakers need an aggregated shopping list derived from scheduled production orders for upcoming weekends.

#### Implementation
```typescript
// src/features/procurement/services/OrderProcurementAggregator.ts
import { db } from '@/shared/db';
import { orders, orderItems, ingredients } from '@/shared/db/schema';
import { and, gte, lte, eq, isNull, inArray } from 'drizzle-orm';

export interface ProcurementItem {
  ingredientId: string;
  name: string;
  category: string;
  requiredGrams: number;
  packageSizeGrams: number;
  packagePriceRub: number;
  packagesToBuy: number;
  estimatedCostRub: number;
}

export class OrderProcurementAggregator {
  static async compileWeekendShoppingList(startDate: string, endDate: string): Promise<ProcurementItem[]> {
    // 1. Fetch confirmed orders within window
    const targetOrders = await db
      .select({ id: orders.id })
      .from(orders)
      .where(
        and(
          gte(orders.dueDate, startDate),
          lte(orders.dueDate, endDate),
          isNull(orders.deletedAt),
          inArray(orders.status, ['confirmed', 'baking', 'stabilization'])
        )
      );

    // 2. Aggregate demand across recipe components into retail packages (CEIL)
    // 1-tap clipboard format: "Сливочное масло 82.5% — 3 пачки по 180г (1 050 ₽)"
    return []; // Populated via SQL aggregation join
  }
}
```

---

## 3. Release v0.3: Smart Automation & Workshop Yield Management

### 3.1. Patch 3.1: Workshop Capacity Yield Pricing Engine

#### Problem & Intent
During confectionery peak seasons (Mother's Day, Valentine's Day, March 8th, New Year), demand exceeds capacity by $300\%$. Bakers burn out at standard prices instead of capturing peak holiday margins.

#### Dynamic Capacity Tiers
| Kitchen Utilization | Trigger Condition | System Action & UI Behavior |
| :--- | :--- | :--- |
| **0% – 50%** | Standard slots open | Base menu catalog price applied. |
| **75% – 90%** | 1 slot remaining | Prompt banner: *«Остался 1 слот на дату. Рекомендуем поднять маржу на +10%»*. |
| **$\ge$ 100%** | Capacity exhausted | Auto-locks standard booking or offers «Срочный тариф» ($+25\%$ surcharge for overnight overtime). |

### 3.2. Patch 3.2: Background Fiscal Receipt Ingestion via FNS/OFD («Мои чеки онлайн»)

#### Architecture & Data Flow
1. Baker registers their phone number with the Russian Federal Tax Service (*«Мои Чеки Онлайн»* / FNS API).
2. When the baker buys supplies at retail chains (*Metro Cash&Carry, Ашан, ВкусВилл, кондитерские магазины*), the fiscal receipt JSON (FFD 1.2 format) is ingested via background worker.
3. Matching algorithm performs fuzzy string similarity ($> 85\%$ threshold) to map raw receipt lines (*«МАСЛО СЛИВ 82.5% 180Г ТМ ЭКО»*) to local pantry catalog records (*«Сливочное масло 82.5%»*), updating purchase costs automatically.

---

## 4. Release v0.4: Network Effect & Community Intelligence

### 4.1. Patch 4.1: Open Tech Cards Library («Community Tech Cards»)

#### Problem & Intent
Formulating reliable sponge and ganache recipes requires weeks of kitchen trials with significant raw ingredient waste.

#### Technical Architecture
- Peer-to-peer cloud recipe library hosted in BakeCost Cloud.
- Verified recipe cards contain immutable physical constants:
  - Baking shrinkage coefficient ($\kappa_{\text{bake}} = 11.5\%$);
  - Trimming leveling loss ($\kappa_{\text{trim}} = 13.0\%$);
  - Mousse stabilization index.
- **TRIZ IFR Import Flow:** When a baker imports a Community Recipe, the app maps ingredients to the baker's local pantry, **instantly recalculating the prime cost at the local baker's current purchase prices**.

### 4.2. Patch 4.2: Crowdsourced Regional Raw Material Price Index

#### Architecture & Anonymized Aggregation
- Anonymized price telemetry submitted during receipt scans or pantry updates.
- Geo-clustering by metropolitan hubs (Moscow, SPb, Novosibirsk, Ekaterinburg, Krasnodar, etc.).
- Displays competitive purchase price corridor in Pantry ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)):
  > 🧈 **Сливочное масло 82.5% (180 г)**  
  > Ваша закупка: **235 ₽** | Средняя по городу: **212 ₽** | Лучшая цена: **189 ₽ (Metro)**

---

## 5. Release v0.5: Ecosystem & B2B Value Arcs

### 5.1. Patch 5.1: Localized Group Buying Pools (Group Buys)

#### Problem & Intent
Solo bakers pay $30..40\%$ premiums for chocolate and packaging due to retail markups on 1kg bars and individual boxes.

#### Implementation
- Geolocation radius: $5..10\text{ km}$.
- Group order coordinator pool:
  *«Формируется совместная закупка: Бельгийский шоколад Callebaut 54% (мешок 10 кг со скидкой 25%). Свободно 4 кг по 1 200 ₽/кг. Присоединиться?»*
- Reduces raw ingredient expenditures by $3\,000..8\,000\text{ \ru/month}$ per baker.

### 5.2. Patch 5.2: Retailer-Subsidized PRO Tier (B2B Value Arc)

#### TRIZ IFR Business Model
Eliminate paywall friction completely:
1. Confectionery retail suppliers (*«Тортомастер», «Синьор Антонио Петти», региональные оптовики*) integrate their catalogs into BakeCost Pro.
2. Bakers forward compiled shopping lists directly to partner stores with exclusive $5..7\%$ promo discounts.
3. **Subsidized Software:** When a baker makes purchases exceeding $5\,000\text{ \ru/month}$ through partner stores, **the BakeCost PRO subscription is 100% subsidized by the retailer** out of their trade margin.
4. **Triple-Win:**
   - Baker gets free professional software + discounted groceries;
   - Supplier secures high-frequency recurring B2B orders;
   - BakeCost Pro achieves predictable B2B affiliate platform monetization.

---

## 6. Implementation Roadmap Matrix

| Release | Focus Area | Key Architectural Deliverables | Complexity | Backend Dependency |
| :---: | :--- | :--- | :---: | :---: |
| **v0.2** | **Financial Shield** | Anti-Order hourly rate engine, 3-envelope sub-ledger, pull shopping list | Low | 100% Offline (SQLite) |
| **v0.3** | **Smart Automation** | Dynamic yield management pricing, FNS/OFD fiscal receipt background sync | Medium | Serverless Gateway |
| **v0.4** | **Network Effect** | Community Tech Cards with local costing, Regional crowdsourced price index | Med-High | PostgreSQL / Supabase |
| **v0.5** | **Ecosystem & Arcs** | Local group buying pools, Retailer-subsidized PRO tier API | High | B2B Partner Integrations |

---

## 7. Acceptance Criteria & Definition of Done (DoD)

### Acceptance Criteria
- [ ] **AC-21.1:** «Анти-заказ» accurately computes effective hourly wage and triggers toxic order warnings when wage $< 350\text{ \ru/h}$.
- [ ] **AC-21.2:** Financial envelopes automatically divide customer deposits into Raw Materials, Tax (4%/6%), and Net Profit sub-ledgers.
- [ ] **AC-21.3:** Calendar shopping list generates consolidated grocery requirements with packaging unit rounding (`CEIL`).
- [ ] **AC-21.4:** Yield pricing rules automatically suggest $+10\%$ margin at $75\%$ kitchen load and $+25\%$ overtime surcharge at $100\%$ load.
- [ ] **AC-21.5:** Community tech cards import cleanly and recalculate cost prices using local pantry inventory rates.
- [ ] **AC-21.6:** Crowdsourced regional raw material index displays valid median price corridors without exposing user identities.
- [ ] **AC-21.7:** Subsidized PRO activation unlocks full professional features upon partner checkout verification.

### Definition of Done (DoD)
- Architectural designs adhere to VKP 2.0 system methodology and documentation rules.
- Formulas and algorithms unit-tested with $> 95\%$ test coverage.
- Backward compatibility preserved with v0.1 SQLite database schemas.
- Full type safety guaranteed in TypeScript strict mode.
