# [F-046] «Жизненный цикл коммерческого заказа: сохранение черновика, валидация и атомарная фиксация брони» (Commercial Order Draft Lifecycle, Form Validation & Atomic Booking Commit)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 4.2 (Order Details & Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 4.1 (Orders Ledger & Calendar)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Guarantees a robust commercial order lifecycle for the bakery: auto-saving form drafts against accidental dismissal or incoming call interruptions, enforcing rigorous validation on mandatory fields (customer, cake recipe, handover slot, courier address), and atomically committing transactions to SQLite with real-time calendar slot bookings and dashboard KPI refreshes.

---

## Flow

**Trigger:** The baker taps `[ 💾 Сохранить заказ ]` or `[ Отмена ]` in the header or sticky footer of the order setup form.

**Happy Path (Successful order commit):**
1. **User:** completes cake details and taps `[ 💾 Сохранить заказ ]`.
2. **System:** runs the synchronous validation schema `validateOrderForm(draft)`.
3. **System:** confirms all required attributes:
   - Customer selected (`clientId !== null`);
   - Cake selected (`dessertId !== null`);
   - Handover date provided (`dueDate`);
   - Delivery address completed if `yandex_delivery`;
   - Allergen conflict explicitly acknowledged.
4. **System:** opens an atomic SQLite transaction `db.withTransactionAsync(...)`:
   - Assigns formatted order identifier `ORD-2026-089` (on new record);
   - Inserts or updates the record in SQLite `orders` table;
   - Purges the active local draft `@order_active_draft`;
   - Recalculates workshop capacity counters for the target date in [Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md);
   - Updates projected revenue and profit metrics on [Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md).
5. **System:** triggers haptic confirmation `Haptics.notificationAsync(Success)`.
6. **System:** displays confirmation toast: *«Заказ ORD-2026-089 успешно сохранен»*.
7. **System:** smoothly dismisses the modal and returns the user to the orders calendar focused on the updated order card.

**Happy Path (Draft recovery after telephone interruption):**
1. **User:** enters order details when an incoming phone call interrupts, sending the app into background.
2. **System:** intercepts `AppState` change and flushes form state JSON into `AsyncStorage.setItem('@order_active_draft', JSON.stringify(formState))`.
3. **User:** resumes the app 10 minutes later and taps «Новый заказ».
4. **System:** discovers the cached draft and prompts:  
   *«Found an unsaved order draft for Anna Smirnova. Would you like to restore it?»* with options `[ Восстановить ]` and `[ Start Fresh ]`.
5. **User:** selects `[ Восстановить ]`, reinstating all input fields with $100\%$ fidelity.

**Error Paths:**
- Missing customer or dessert → auto-scrolls to the first invalid field, highlighting with red border and tooltip: *«Обязательное поле для оформления заказа»*.
- Courier delivery chosen without an address → focus shifts to address input: *«Для вызова курьера Яндекса требуется адрес доставки»*.
- Tapping `[ Отмена ]` with unsaved modifications (`isDirty === true`) → displays modal alert: *«Закрыть без сохранения? Внесенные изменения будут утеряны»* with buttons `[ Keep Editing ]` and `[ Discard ]`.
- Storage full / SQLite I/O fault → rolls back transaction, stores data in an emergency buffer, and alerts: *«Ошибка сохранения в базу данных. Данные сохранены локально в черновике»*.

**Post-conditions:**
- Order record is securely committed to local SQLite `orders` table.
- Production calendar reflects updated refrigerator capacity.
- Local draft is cleaned.

---

## Preconditions
- The baker is on the order creation or editing screen.

---

## Acceptance Criteria
- [ ] **AC-1 (SQLite Atomic Commitment):** Saving order data and updating calendar allocations execute in a single database transaction in $<50$ ms.
- [ ] **AC-2 (Formatted Order Numbering):** Automatically assigns human-readable sequential identifiers in format `ORD-YYYY-NNN`.
- [ ] **AC-3 (Draft Loss Protection):** The form draft automatically persists to local key-value storage every 3 seconds and upon background transition events.
- [ ] **AC-4 (Unsaved Changes Guard):** Tapping `[ Отмена ]` when `isDirty === true` opens a confirmation modal dialog.
- [ ] **AC-5 (Courier Address Validation):** Selecting `yandex_delivery` turns address fields into mandatory inputs.
- [ ] **AC-6 (Cross-Screen Cache Invalidation):** Successful commit refreshes daily briefing revenue on Dashboard ([Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)) and calendar workload ([Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)).

---

## UI / UX Behavior
Screen: [AI Docs/Screens/order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- Modal Header:
  `flex-row items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900`.
  - Cancel button: `text-sm font-medium text-neutral-500 active:text-neutral-900`.
  - Header title: `text-base font-bold text-neutral-900 dark:text-neutral-100`.
  - Save button: `bg-primary-600 active:bg-primary-700 text-white font-bold px-4 py-2 rounded-xl text-sm`.
- Validation errors:
  - Input outline: `border-red-500 bg-red-50/20`.
  - Error label: `text-xs text-red-600 mt-1 font-medium`.
- Recovery dialog:
  `bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-neutral-100 dark:border-neutral-800`.

---

## Data Contract

```typescript
export interface OrderSavePayload {
  id?: string;                        // UUID (empty on create)
  orderNumber?: string;               // "ORD-2026-089"
  clientId: string;
  dessertId: string;
  basePricePerKgRub: number;
  targetWeightKg: number;
  decorPriceRub: number;
  cakeInscription?: string;
  colorPalette?: string;
  depositPercentage: number;
  depositPaid: boolean;
  depositPaymentMethod: 'sbp' | 'card' | 'cash';
  dueDate: string;                    // "2026-09-22"
  dueTime: string;                    // "14:00"
  handoverMethod: 'pickup' | 'yandex_delivery' | 'personal_delivery';
  deliveryAddress?: string;
  allergenSafetyAcknowledged: boolean;
  status: 'new' | 'baking' | 'decorating' | 'ready';
}

export interface OrderSaveResult {
  success: boolean;
  orderId: string;
  orderNumber: string;
  committedAt: string;                // ISO 8601
  validationErrors?: Record<string, string>;
}
```

---

## Out of Scope
- Two-way enterprise synchronization with cloud ERPs (1C, MoiSklad) during MVP phase.
- Automated 54-FZ fiscal receipt dispatching through hardware online cash registers.

---

## Technical Notes
- Atomic execution via `expo-sqlite/next` method `db.withTransactionAsync(async () => { ... })` guarantees transaction rollback and zero state corruption even during device power failures.
- Storage key: `@bakecost_order_active_draft_v1`.

---

## Related
- [`[F-038] Dual-Mode Orders Production Calendar`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-038-orders-dual-calendar-workload.md)
- [`[F-039] Multi-Stage Order Status Stepper`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-039-multi-stage-order-status-stepper.md)
- `[Screen 4.2] Order Details Form`: [order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- `[Screen 4.1] Orders Calendar`: [orders-calendar-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
