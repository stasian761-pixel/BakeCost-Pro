# Task 15: Production Calendar and Order Lifecycle Engine

> **Status:** 🛠️ Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Target Platform:** React Native (Expo SDK 52+) / TypeScript / Expo SQLite / Drizzle ORM  
> **Target Screens:** [Screen 4.1: Production Calendar](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md), [Screen 4.2: Order Setup Form](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)  
> **Related Specifications:**  
> * [F-038: Dual-Mode Production Calendar and Workload Control](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-038-orders-dual-calendar-workload.md)  
> * [F-039: Multi-Stage Pastry Lifecycle Tracker and Status Stepper](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-039-multi-stage-order-status-stepper.md)  
> * [F-040: Dynamic Handover Deadline Alerts and Countdown](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-040-handover-deadline-urgency-alerts.md)  
> * [F-041: One-Tap Omnichannel Client Comms & Logistics](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-041-one-tap-client-comms-logistics.md)  
> * [F-043: In-Order Quick Client Picker and Personal Allergen Guard](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md)  
> * [F-044: In-Order Dessert Selector & Portion Calculator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-044-in-order-dessert-selector-portion-calc.md)  
> * [F-045: Custom Decor, Inscription, and Extras Configurator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-045-custom-decor-inscription-configurator.md)  
> * [F-046: Order Draft Lifecycle, Validation, and Atomic Booking Commit](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-046-order-draft-validation-atomic-commit.md)  
> * [F-047: Order to Max Quote Compiler Bridge](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-047-order-to-max-quote-compiler-bridge.md)  
> * [Table 15: orders](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/15-orders.md)  
> * [Table 16: order_items](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/16-order-items.md)  
> **Purpose:** Detailed engineering implementation of the confectionery production schedule, dual-mode timeline/month calendar, 8-stage lifecycle stepper, deadline urgency timers, in-order client and dessert selection, allergen validation guard, and atomic transaction booking engine.

---

## 1. Executive Summary & Objective

The confectionery workflow possesses physical constraints absent in generic task managers: cakes require sponge maturation ($D-2$, 12–24h), chemical and textural stabilization in refrigeration ($D-1$, 8–16h), delicate assembly and decorating ($D-0$, 2–4h), and temperature-controlled handover. Violating these cycles results in structural collapses, melting cream, and financial loss.

**Core Objectives of Task 15:**
1. **Dual-Mode Calendar UI ([Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)):**
   - **Mode A (Timeline):** Chronological deadline feed grouped by day with countdown badges and status pills.
   - **Mode B (Month Grid 7x5):** Visual month overview with color-coded daily workload dots representing kitchen & refrigerator shelf capacity ($0..100\%$, threshold overload warning).
2. **8-Stage Confectionery Lifecycle Stepper ([F-039](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-039-multi-stage-order-status-stepper.md)):**
   - Discrete status flow: `inquiry` ➔ `confirmed` ➔ `baking` ($D-2$) ➔ `stabilization` ($D-1$) ➔ `decorating` ($D-0$) ➔ `ready` ➔ `delivered` (or `cancelled`).
3. **Deadline Urgency Engine ([F-040](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-040-handover-deadline-urgency-alerts.md)):**
   - Real-time countdown timer to customer handover. Triggering warning badge when deadline is $< 2$ hours away.
4. **1-Tap Omnichannel Comms ([F-041](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-041-one-tap-client-comms-logistics.md)):**
   - Immediate phone dialer call, deep link to Max messenger profile, and WhatsApp fallback directly from the order card.
5. **In-Order Client & Dessert Configurator ([F-043](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md), [F-044](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-044-in-order-dessert-selector-portion-calc.md), [F-045](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-045-custom-decor-inscription-configurator.md)):**
   - Quick client picker with real-time allergen collision matching between client medical profile and recipe ingredient list.
   - Portion calculator ($150..200\text{ g/guest}$) with dynamic recommended total cake weight.
   - 40-character cake inscription validator, decor add-ons checklist (candles, cake toppers, sparklers).
6. **Atomic Transaction Draft Commit ([F-046](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-046-order-draft-validation-atomic-commit.md)) & Max Quote Bridge ([F-047](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-047-order-to-max-quote-compiler-bridge.md)):**
   - Multi-table transaction saving order, order items, frozen price snapshots, and generating shareable estimate cards.

---

## 2. Architecture & State Design

### 2.1. Domain State Model & Lifecycle Enum

```mermaid
stateDiagram-v2
    [*] --> inquiry: Заявка (Лид)
    inquiry --> confirmed: Внесение задатка 50%
    confirmed --> baking: D-2: Выпечка бисквитов
    baking --> stabilization: D-1: Пропитка и сборка
    stabilization --> decorating: D-0: Финишное декорирование
    decorating --> ready: Готов к выдаче (фото в бокс)
    ready --> delivered: Передан клиенту / Полная оплата
    inquiry --> cancelled: Отмена клиентом
    confirmed --> cancelled: Форс-мажор / Возврат
    delivered --> [*]
    cancelled --> [*]
```

### 2.2. Drizzle Database Schema Integration

Connecting with [15-orders.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/15-orders.md) and [16-order-items.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/16-order-items.md):

```typescript
// src/shared/db/schema/orders.ts
import { sqliteTable, text, real, integer, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { clients } from './clients';
import { desserts } from './desserts';

export const ORDER_STATUSES = [
  'inquiry',        // Новый запрос / черновик
  'confirmed',      // Забронирован (задаток получен)
  'baking',         // Д-2: выпечка коржей / конфи
  'stabilization',  // Д-1: сборка, стабилизация крема
  'decorating',     // Д-0: финишное покрытие, велюр, декор
  'ready',          // Готов в холодильнике к выдаче
  'delivered',      // Передан заказчику / курьеру
  'cancelled',      // Отменен
] as const;

export type OrderStatus = typeof ORDER_STATUSES[number];

export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  orderNumber: text('order_number').notNull(),
  clientId: text('client_id').notNull().references(() => clients.id),
  clientName: text('client_name'),
  clientPhone: text('client_phone'),
  dessertId: text('dessert_id').references(() => desserts.id),
  dessertTitleSnapshot: text('dessert_title_snapshot'),
  dueDate: text('due_date').notNull(), // ISO-8601 UTC
  status: text('status', { enum: ORDER_STATUSES }).notNull().default('inquiry'),
  agreedPriceRub: real('agreed_price_rub').notNull(),
  costPriceSnapshotRub: real('cost_price_snapshot_rub').notNull(),
  calculatedMarginRub: real('calculated_margin_rub').notNull(),
  cakeWeightKg: real('cake_weight_kg'),
  weightBufferG: real('weight_buffer_g').notNull().default(150.0),
  customDecorCostRub: real('custom_decor_cost_rub').notNull().default(0.0),
  inscriptionText: text('inscription_text'),
  decorNotes: text('decor_notes'),
  deliveryType: text('delivery_type').notNull().default('pickup'), // 'pickup' | 'courier'
  deliveryCostRub: real('delivery_cost_rub').notNull().default(0.0),
  deliveryAddressText: text('delivery_address_text'),
  depositRequiredRub: real('deposit_required_rub').notNull(),
  depositPaidRub: real('deposit_paid_rub').notNull().default(0.0),
  isDepositPaid: integer('is_deposit_paid', { mode: 'boolean' }).notNull().default(false),
  depositPaidAt: text('deposit_paid_at'),
  finalPaymentRub: real('final_payment_rub').notNull().default(0.0),
  isFullyPaid: integer('is_fully_paid', { mode: 'boolean' }).notNull().default(false),
  settledAt: text('settled_at'),
  paymentMethod: text('payment_method').notNull().default('sbp'),
  quoteImageUri: text('quote_image_uri'),
  cancellationReason: text('cancellation_reason'),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  deletedAt: text('deleted_at'),
}, (table) => ({
  dueDateIdx: index('idx_orders_due_date').on(table.dueDate),
  statusIdx: index('idx_orders_status').on(table.status),
  clientIdx: index('idx_orders_client_id').on(table.clientId),
}));
```

### 2.3. Calendar Workload & Refrigerator Limit Aggregator

Pastry kitchens have hard physical limits on refrigeration shelves (typically 3–5 large tiered cake boxes per day). Exceeding this causes quality failure.

```typescript
// src/features/orders/services/CalendarWorkloadService.ts
import { db } from '@/shared/db';
import { orders } from '@/shared/db/schema';
import { and, gte, lte, isNull, sql } from 'drizzle-orm';
import dayjs from 'dayjs';

export interface DayWorkloadSummary {
  date: string; // YYYY-MM-DD
  orderCount: number;
  totalWeightKg: number;
  capacityLimit: number; // e.g. 4 cakes or 10 kg
  utilizationPct: number;
  isOverloaded: boolean;
  statuses: Record<string, number>;
}

export class CalendarWorkloadService {
  static async getMonthWorkload(
    yearMonth: string, // '2026-10'
    kitchenDailyMaxCakes: number = 4
  ): Promise<Map<string, DayWorkloadSummary>> {
    const startOfMonth = dayjs(yearMonth).startOf('month').toISOString();
    const endOfMonth = dayjs(yearMonth).endOf('month').toISOString();

    const monthOrders = await db
      .select({
        id: orders.id,
        dueDate: orders.dueDate,
        status: orders.status,
        cakeWeightKg: orders.cakeWeightKg,
      })
      .from(orders)
      .where(
        and(
          gte(orders.dueDate, startOfMonth),
          lte(orders.dueDate, endOfMonth),
          isNull(orders.deletedAt),
          sql`${orders.status} != 'cancelled'`
        )
      );

    const workloadMap = new Map<string, DayWorkloadSummary>();

    monthOrders.forEach((o) => {
      const dayKey = dayjs(o.dueDate).format('YYYY-MM-DD');
      const existing = workloadMap.get(dayKey) || {
        date: dayKey,
        orderCount: 0,
        totalWeightKg: 0,
        capacityLimit: kitchenDailyMaxCakes,
        utilizationPct: 0,
        isOverloaded: false,
        statuses: {},
      };

      existing.orderCount += 1;
      existing.totalWeightKg += o.cakeWeightKg ?? 2.0;
      existing.statuses[o.status] = (existing.statuses[o.status] || 0) + 1;
      existing.utilizationPct = Math.round((existing.orderCount / kitchenDailyMaxCakes) * 100);
      existing.isOverloaded = existing.orderCount > kitchenDailyMaxCakes;

      workloadMap.set(dayKey, existing);
    });

    return workloadMap;
  }
}
```

### 2.4. Allergen Collision Detection Engine ([F-043](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md))

```typescript
// src/features/orders/services/AllergenGuardService.ts
export interface AllergenCollision {
  hasCollision: boolean;
  matchedAllergens: string[];
  severity: 'warning' | 'critical';
  detailsMessage: string;
}

export class AllergenGuardService {
  static checkCollision(
    clientAllergensJson: string | null,
    recipeIngredients: Array<{ name: string; category?: string }>
  ): AllergenCollision {
    if (!clientAllergensJson) {
      return { hasCollision: false, matchedAllergens: [], severity: 'warning', detailsMessage: '' };
    }

    let clientAllergens: string[] = [];
    try {
      clientAllergens = JSON.parse(clientAllergensJson);
    } catch {
      return { hasCollision: false, matchedAllergens: [], severity: 'warning', detailsMessage: '' };
    }

    if (!Array.isArray(clientAllergens) || clientAllergens.length === 0) {
      return { hasCollision: false, matchedAllergens: [], severity: 'warning', detailsMessage: '' };
    }

    const detected: string[] = [];
    const normalizedRecipeIngredients = recipeIngredients.map(i => i.name.toLowerCase().trim());

    for (const allergen of clientAllergens) {
      const needle = allergen.toLowerCase().trim();
      const match = normalizedRecipeIngredients.some(ing => ing.includes(needle));
      if (match) {
        detected.push(allergen);
      }
    }

    if (detected.length > 0) {
      return {
        hasCollision: true,
        matchedAllergens: detected,
        severity: 'critical',
        detailsMessage: `⚠️ КРИТИЧЕСКИЙ АЛЛЕРГЕН! В рецепте обнаружены аллергены клиента: [${detected.join(', ')}]. Требуется замена ингредиентов или подтверждение заказчика!`,
      };
    }

    return { hasCollision: false, matchedAllergens: [], severity: 'warning', detailsMessage: '' };
  }
}
```

### 2.5. Atomic Order Draft Commit Service ([F-046](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-046-order-draft-validation-atomic-commit.md))

```typescript
// src/features/orders/services/OrderDraftCommitService.ts
import { db } from '@/shared/db';
import { orders, orderItems, clients } from '@/shared/db/schema';
import { eq, sql } from 'drizzle-orm';
import * as Crypto from 'expo-crypto';

export interface OrderDraftInput {
  clientId: string;
  clientName: string;
  clientPhone: string;
  dessertId?: string;
  dessertTitle: string;
  dueDate: string; // ISO-8601
  agreedPriceRub: number;
  costPriceRub: number;
  cakeWeightKg?: number;
  weightBufferG: number;
  customDecorCostRub: number;
  inscriptionText?: string;
  decorNotes?: string;
  deliveryType: 'pickup' | 'courier';
  deliveryCostRub: number;
  deliveryAddressText?: string;
  depositRequiredRub: number;
  isDepositPaid: boolean;
  paymentMethod: 'sbp' | 'cash' | 'card_transfer';
  lineItems: Array<{
    title: string;
    quantity: number;
    unit: string;
    unitPriceRub: number;
    totalPriceRub: number;
    costPriceRub: number;
  }>;
}

export class OrderDraftCommitService {
  static async commitOrderDraft(input: OrderDraftInput, userId: string): Promise<string> {
    const orderId = Crypto.randomUUID();
    const orderNumber = `#${Math.floor(1000 + Math.random() * 9000)}`;
    const marginRub = Math.max(0, input.agreedPriceRub - input.costPriceRub);

    // Atomic transaction ensures orders + line items + client metrics stay strictly consistent
    await db.transaction(async (tx) => {
      // 1. Insert Master Order Record
      await tx.insert(orders).values({
        id: orderId,
        userId,
        orderNumber,
        clientId: input.clientId,
        clientName: input.clientName,
        clientPhone: input.clientPhone,
        dessertId: input.dessertId,
        dessertTitleSnapshot: input.dessertTitle,
        dueDate: input.dueDate,
        status: input.isDepositPaid ? 'confirmed' : 'inquiry',
        agreedPriceRub: input.agreedPriceRub,
        costPriceSnapshotRub: input.costPriceRub,
        calculatedMarginRub: marginRub,
        cakeWeightKg: input.cakeWeightKg,
        weightBufferG: input.weightBufferG,
        customDecorCostRub: input.customDecorCostRub,
        inscriptionText: input.inscriptionText?.trim().slice(0, 40),
        decorNotes: input.decorNotes,
        deliveryType: input.deliveryType,
        deliveryCostRub: input.deliveryCostRub,
        deliveryAddressText: input.deliveryAddressText,
        depositRequiredRub: input.depositRequiredRub,
        depositPaidRub: input.isDepositPaid ? input.depositRequiredRub : 0,
        isDepositPaid: input.isDepositPaid,
        depositPaidAt: input.isDepositPaid ? new Date().toISOString() : null,
        finalPaymentRub: 0,
        isFullyPaid: false,
        paymentMethod: input.paymentMethod,
      });

      // 2. Insert Order Line Items
      if (input.lineItems.length > 0) {
        for (let i = 0; i < input.lineItems.length; i++) {
          const item = input.lineItems[i];
          await tx.insert(orderItems).values({
            id: Crypto.randomUUID(),
            orderId,
            positionIndex: i + 1,
            itemType: 'dessert',
            itemTitleSnapshot: item.title,
            quantity: item.quantity,
            unit: item.unit,
            unitPriceRub: item.unitPriceRub,
            totalPriceRub: item.totalPriceRub,
            unitCostPriceRub: item.costPriceRub,
            totalCostPriceRub: item.costPriceRub * item.quantity,
          });
        }
      }

      // 3. Increment Client Order Counter in CRM
      await tx
        .update(clients)
        .set({
          totalOrdersCount: sql`${clients.totalOrdersCount} + 1`,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(clients.id, input.clientId));
    });

    return orderId;
  }
}
```

---

## 3. Step-by-Step Implementation Guide

### Step 1: Production Calendar UI & Workload Grid ([Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md))
1. Create `src/features/orders/screens/ProductionCalendarScreen.tsx` with segmented mode toggle: `[ 📅 Лента дедлайнов ]` | `[ 🗓️ Месяц 7x5 ]`.
2. In **Timeline View**:
   - Render sections grouped by `dayjs(dueDate).format('DD MMMM, dddd')`.
   - Card items display: Order number, customer avatar/name, cake title, weight badge (`2.5 кг ±150 г`), status stepper chip, and countdown badge (`Через 4ч 30м`).
3. In **Month Grid View (7x5)**:
   - Days display dot badges:
     - 🟢 Green dot: $1..2$ orders ($< 50\%$ capacity);
     - 🟡 Amber dot: $3..4$ orders ($75..100\%$ capacity);
     - 🔴 Red pulsing dot: $> 4$ orders (Capacity exceeded).
   - Tapping any date filters the detail list below the grid.

### Step 2: 8-Stage Lifecycle Stepper Component ([F-039](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-039-multi-stage-order-status-stepper.md))
1. Build `src/features/orders/components/OrderStatusStepper.tsx`.
2. Implement linear status progression with single-tap next action:
   - `[ Забронировать (50% СБП) ]` ➔ `[ Начать выпечку (Д-2) ]` ➔ `[ Поставить на стабилизацию (Д-1) ]` ➔ `[ Начать декор (Д-0) ]` ➔ `[ Готов к выдаче ]` ➔ `[ Заказ выдан и оплачен ]`.
3. Support direct status override via long-press bottom sheet modal for edge cases (e.g. quick delivery bypass).
4. Integrate `expo-haptics` impact feedback on each status transition.

### Step 3: Countdown Urgency Timer & Alerts ([F-040](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-040-handover-deadline-urgency-alerts.md))
1. Implement `useOrderCountdown(dueDate: string)` hook recalculating every 60 seconds:
   - Difference in hours and minutes: `diff = dueDate - now`.
   - If `diff <= 0`: badge displays `⚠️ ПРОСРОЧЕНО на {X}м` in high-contrast red.
   - If `0 < diff <= 2h`: badge displays `⚡ Срочно! Осталось {H}ч {M}м` with yellow flashing indicator.
   - If `diff > 2h`: normal countdown `Через {H}ч {M}м`.
2. Schedule local notification via `expo-notifications` for $T-2\text{ hours}$ and $T-30\text{ minutes}$ before deadline.

### Step 4: 1-Tap Omnichannel Quick Communication ([F-041](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-041-one-tap-client-comms-logistics.md))
1. Implement quick communication bar on the order card:
   - `[ 📞 Позвонить ]`: opens `Linking.openURL('tel:${phone}')`.
   - `[ 💬 Написать в Max ]`: opens `Linking.openURL('max://chat?user_id=${maxId}')`.
   - `[ 🟢 WhatsApp ]`: opens `Linking.openURL('https://wa.me/${sanitizedPhone}')`.
2. Add courier dispatch button for orders with `deliveryType === 'courier'`: triggers bottom sheet with delivery address and courier notes to copy.

### Step 5: In-Order Client Picker & Allergen Guard ([F-043](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md))
1. Embed searchable client selector into [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md).
2. When a client is picked, run `AllergenGuardService.checkCollision()`.
3. If an allergen collision is detected:
   - Display a modal dialogue with red border and vibration: *«Внимание: У клиента аллергия на [орехи]! Выбранный торт содержит фундучное пралине.»*
   - Require active checkbox confirmation: `[X] Я подтверждаю замену начинки / согласование с клиентом` before proceeding.

### Step 6: Dessert Selector, Inscription & Accessories ([F-044](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-044-in-order-dessert-selector-portion-calc.md), [F-045](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-045-custom-decor-inscription-configurator.md))
1. Implement guest count portion calculator:
   $$\text{Weight} = \text{Guests} \times 0.175\text{ kg}$$
2. Render inscription input with strict 40-character limiter:
   - Preview of inscription font layout.
   - Text validation preventing prohibited characters or overflow.
3. Add extras checklist: Candles (50 ₽), Acrylic Topper (350 ₽), Bengal Sparklers (150 ₽), Box Ribbon (100 ₽).

### Step 7: Atomic Transaction Commit & Max Quote Bridge ([F-046](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-046-order-draft-validation-atomic-commit.md), [F-047](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-047-order-to-max-quote-compiler-bridge.md))
1. Validate draft form fields: Client required, Due Date $\ge$ now, Agreed Price $> 0$.
2. Commit via `OrderDraftCommitService.commitOrderDraft()`.
3. Upon commit success, offer instant action: `[ 📤 Отправить смету клиенту в Max ]` transitioning to [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md).

---

## 4. Edge Cases & Resilience

1. **Past Deadline Drift:** If device was offline during deadline expiry, order status doesn't auto-cancel; it stays in current stage with overdue alert badge, allowing baker to complete handover.
2. **Catalog Recipe Deletion:** Deleting a recipe from catalog does not corrupt active or historical orders due to `dessertTitleSnapshot` and frozen cost snapshots stored directly in `orders`.
3. **Double Click Booking Prevention:** Atomic transaction lock + disabled submit button prevents duplicate order creation on rapid taps.
4. **Timezone Transitions:** All timestamps stored strictly in ISO-8601 UTC; displayed in local device timezone.

---

## 5. Acceptance Criteria & Definition of Done (DoD)

### Acceptance Criteria
- [ ] **AC-15.1:** Calendar timeline correctly renders orders grouped by day with deadline countdowns and status indicators.
- [ ] **AC-15.2:** 7x5 month view accurately displays workload dot indicators based on daily kitchen cake capacity limit.
- [ ] **AC-15.3:** 8-stage confectionery stepper successfully progresses from `inquiry` to `delivered` with haptic feedback.
- [ ] **AC-15.4:** Orders with $< 2$ hours remaining display dynamic urgency alerts.
- [ ] **AC-15.5:** Allergen collisions trigger modal blocking warning before order confirmation.
- [ ] **AC-15.6:** Inscription field enforces 40-character maximum and accessories automatically update order total.
- [ ] **AC-15.7:** Atomic draft commit executes in SQLite without orphan records in `order_items`.

### Definition of Done (DoD)
- Unit tests cover `AllergenGuardService` and `CalendarWorkloadService` with $> 95\%$ code coverage.
- Component tests verify order creation lifecycle and stepper state transitions.
- Offline performance benchmark confirms $< 16\text{ ms}$ render speed on 60 FPS devices with 500+ orders in database.
- Code conforms to TypeScript strict mode and documentation guidelines.
