# [F-071] «Хронологическая интерактивная лента заказов, свайп-повтор и быстрый запуск заказа в 1 клик» (Interactive Order History Feed, Swipe-to-Repeat & 1-Tap Order Dispatcher)

> **Status:** ✅ MVP  
> **Date:** September 2026 (Updated: Swipe-to-repeat gesture and express due date modal)  
> **Section:** Features  
> **Target Screen:** [Screen 6.2 (Customer Profile & History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 4.2 (Order Details Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 4.1 (Orders Calendar & Production Milestones)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md), [Screen 6.1 (Client CRM Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)

---

## Intent
Equips pastry chefs with a comprehensive interactive ledger of all historical and current client orders (order numbers, dates, weights, fillings, totals, statuses), supporting a swipe-left gesture to instantaneously clone a historical order for a new date, and 1-tap fresh order dispatching from the sticky action footer.

---

## Flow

**Trigger 1:** Tapping `[ 🎂 Оформить новый заказ ]` in the sticky footer.

**Trigger 2 (Swipe-to-Repeat):** Swiping left on an order card in the history feed.

**Trigger 3 (View Details):** Single tap on an order card in the history feed.

**Happy Path 1 (Fresh Order Dispatch from Scratch):**
1. **User:** taps oversized `[ 🎂 Оформить новый заказ ]` button in the sticky action footer.
2. **System:** initiates navigation transition to [Screen 4.2 (Order Details Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md) passing query parameter `?clientId=[id]`.
3. **System:** pre-populates form with client full name, phone number, saved delivery address, personal loyalty discount (e.g., 5%), and primes active allergen warnings.
4. **User:** selects a dessert from catalog or designs a bespoke cake without re-typing client data.

**Happy Path 2 (Express Repeat Order via Swipe Left):**
1. **User:** finds order card `ORD-054` (Red Velvet Cake, 2.5 kg) and swipes the card left.
2. **System:** reveals an 80 dp wide blue action button `[ 🔄 Повторить ]` with `Medium` haptic confirmation.
3. **User:** taps `[ 🔄 Повторить ]`.
4. **System:** presents an express modal dialog *«Повторить заказ ORD-054»*:
   - Clones recipe («Red Velvet Cake»), target weight (2.5 kg), decor notes, packaging kit, and customer VIP discount (5%).
   - Prompts for the new due date and time (default: current date $+3$ days).
5. **User:** selects target date and taps `[ Подтвердить и открыть заказ ]`.
6. **System:** persists new order draft in SQLite and navigates to [ Экран 4.2 ] for final booking.

**Happy Path 3 (Inspect Historical Order Details):**
1. **User:** performs standard tap on order row `ORD-089`.
2. **System:** opens [ Экран 4.2 ](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md) in read-only review mode (`?id=ORD-089&mode=view`).

**Error Paths:**
- Customer has zero order history $\rightarrow$ System: presents an encouraging empty state: *«Заказов пока нет. Оформите первый десерт для клиента»* with an active creation CTA.
- Repeated order references updated or archived ingredients $\rightarrow$ System: presents a non-blocking notification in the modal: *«Цены на некоторые ингредиенты изменились с момента прошлого заказа. Себестоимость пересчитана автоматически»*.
- Navigation disrupted by sudden app backgrounding or low battery $\rightarrow$ System: persists order draft state inside `useOrderDraftStore`.

**Post-conditions:**
- Order repeated or created in 1–2 taps without manual recipe re-construction.

---

## Preconditions
- Client dossier opened on [Screen 6.2].

---

## Acceptance Criteria
- [ ] **AC-1 (Dual Action Tap vs Swipe):** Standard tap navigates to order details; swiping left reveals the hidden `[ 🔄 Повторить ]` action button ($\ge 64$ dp) without accidental navigation.
- [ ] **AC-2 (Chronological Descending Sorting):** Order items are strictly ordered by fulfillment date (`dueDate DESC`) from newest to oldest.
- [ ] **AC-3 (Express Repeat Modal):** Tapping `[ 🔄 Повторить ]` triggers a focused due date selection dialog preserving recipe parameters, weight, and decor notes.
- [ ] **AC-4 (Sticky Footer Accessibility):** The `[ 🎂 Оформить новый заказ ]` button remains pinned to the bottom of the viewport with hit target $\ge 48$ dp.
- [ ] **AC-5 (Attribute Handoff Integrity):** Navigating to order creation pre-fills client name, phone, delivery address, personal discount, and allergen restrictions.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-profile-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)
- History Section:
  `p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800`.
- Swipe Container (`Swipeable`):
  - Hidden Right Button: `w-20 bg-primary-600 flex items-center justify-center rounded-r-xl`.
  - Icon and Label: `RotateCcw` icon with text *«Repeat»* (`text-white text-xs font-semibold`).
- Order Card:
  `p-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 active:scale-[0.99] mt-2`.
  - Top Row: `ORD-089 • Sep 22, 2026` (`text-xs text-neutral-500`) and status `[In Progress]` (`text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md`).
  - Bottom Row: `Cake «Mango-Passionfruit» (2.0 kg)` (`text-sm font-medium text-neutral-900 dark:text-neutral-100`) and total `4 800.00 ₽` (`text-sm font-bold text-neutral-900 dark:text-neutral-50`).
- Sticky Footer:
  `fixed bottom-0 left-0 right-0 p-3 bg-white/95 dark:bg-neutral-900/95 border-t border-neutral-200 dark:border-neutral-800 flex-row gap-2`.
  - Order Button: `flex-1 h-12 rounded-xl bg-primary-600 active:bg-primary-700 text-white font-semibold text-sm flex items-center justify-center`.

---

## Data Contract

```typescript
export interface ClientPastOrderItem {
  orderId: string;
  orderNumber: string;
  dueDate: string; // ISO 8601 YYYY-MM-DD
  dessertName: string;
  targetWeightKg: number;
  totalPriceRub: number;
  status: 'new' | 'in_progress' | 'ready' | 'completed' | 'cancelled';
}

export interface RepeatOrderModalConfig {
  sourceOrderId: string;
  dessertName: string;
  targetWeightKg: number;
  originalPriceRub: number;
  suggestedDueDate: string; // YYYY-MM-DD
  personalDiscountPercent: number;
}
```

---

## Out of Scope
- Real-time courier vehicle telemetry on live map.
- In-dossier direct credit card POS processing.

---

## Technical Notes
- Swipe implementation via `react-native-gesture-handler`:
  ```tsx
  <Swipeable
    renderRightActions={(progress, dragX) => (
      <TouchableOpacity onPress={() => openRepeatModal(item)} style={styles.repeatButton}>
        <RotateCcw size={18} color="#fff" />
        <Text style={styles.repeatText}>Repeat</Text>
      </TouchableOpacity>
    )}
  >
    <OrderHistoryCard item={item} onPress={() => navigateToOrder(item.orderId)} />
  </Swipeable>
  ```

---

## Related
- [`[F-039] Multi-Stage Pastry Production Lifecycle & Rapid Status Stepper`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-039-multi-stage-order-status-stepper.md)
- [`[F-043] In-Order Quick Client Picker & Allergen Safety Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md)
- [`[F-067] Client Lifetime Value (LTV) Ledger & Tailored Loyalty Tier Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-067-client-ltv-loyalty-engine.md)
- [client-profile-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)
