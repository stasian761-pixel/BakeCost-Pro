# [F-041] «Экспресс-связь с клиентом в 1 тап и координация логистики вручения» (One-Tap Customer Communications & Handover Logistics Dispatcher)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 4.1 (Orders Ledger & Production Calendar)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 6.2 (Customer Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [Screen 5.2 (Max Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md), [Screen 4.2 (Order Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)

---

## Intent
Enables pastry chefs to initiate direct phone calls to customers/couriers or launch pre-populated chat conversations in Max / WhatsApp with dynamic order completion status, SBP balance reminders, and safe car transportation instructions directly from the order card in 1 tap.

---

## Flow

**Trigger:** The baker taps the quick call button `[ 📞 ]`, the messenger trigger `[ 💬 Max ]`, or taps the logistics block on any order card.

**Happy Path (Self-Pickup Ready Notification):**
1. **User:** finishes decorating Anna Smirnova's cake and taps `[ 💬 Max ]` on the order card.
2. **System:** evaluates current order metadata (`status: 'ready'`, `handoverMethod: 'pickup'`, `remainingBalanceRub: 2400.00`, bakery address from settings).
3. **System:** constructs an actionable personalized notification message:  
   *«Hello Anna! 🎂 Your "Mango Passion Cake" (2.2 kg) is finished and boxed. You can pick it up today at 14:00 at 15 Sadovaya St. Outstanding balance due upon pickup: 2,400 ₽ (cash or SBP transfer). 🚗 Essential: please transport the cake flat on the vehicle floor with the air conditioner on, avoiding tilted seats!»*.
4. **System:** activates the deep link for Max (or WhatsApp if Max is unavailable) via `Linking.openURL(...)` and opens the chat interface with pre-filled text.
5. **User:** taps "Send" in the messaging client.
6. **System:** upon returning to the app, presents a brief toast confirmation: *«Сообщение клиенту сформировано»*.

**Happy Path (Urgent Courier Phone Call):**
1. **User:** notes that courier dispatch for Mikhail Gordeev's cupcakes is due in 20 minutes and taps `[ 📞 ]` on the card.
2. **System:** immediately fires the native OS phone dialer (`tel:+79991234567`) with the phone number filled in, eliminating clipboard copy-paste friction.
3. **User:** dials the courier in 1 tap.

**Error Paths:**
- Max messenger is not installed on user's device → System automatically attempts fallback to WhatsApp; if neither exists, the text copies to device clipboard with SnackBar: *«Текст сообщения скопирован в буфер обмена»*.
- Missing client phone number → System highlights the customer field and prompts navigation to [Screen 6.2 (Customer Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md) to complete contact details.
- Device lacking cellular telephony (tablet without SIM) → tapping `[ 📞 ]` displays: *«Телефонные вызовы не поддерживаются данным устройством»*.

**Post-conditions:**
- The client receives accurate status updates and payment instructions without typos.
- Risk of cake collapse during vehicle transit is minimized by automated inclusion of transport warnings.

---

## Preconditions
- The order includes client name and a valid phone number.
- Supported communication apps or phone dialer present on the device.

---

## Acceptance Criteria
- [ ] **AC-1 (1-Tap Native Phone Call):** Tapping `[ 📞 ]` fires `Linking.openURL('tel:...')` in under 200 ms without interstitial dialogs.
- [ ] **AC-2 (Context-Aware Message Formatting):** The `[ 💬 Max ]` action generates personalized text reflecting current production status, dessert title, target weight, remaining payment balance, and handover mode.
- [ ] **AC-3 (Safe Vehicle Transit Guidelines):** For `pickup` orders, message text automatically includes instructions to transport tiered cakes flat on vehicle floors with air conditioning.
- [ ] **AC-4 (Courier Address Display):** For `yandex_delivery` orders, full street address is displayed with a 1-tap copy button for easy pasting into courier apps.
- [ ] **AC-5 (Graceful Messenger Fallback):** When target messenger deep links fail, message text falls back smoothly to clipboard copy (`Clipboard.setStringAsync`) with user feedback.
- [ ] **AC-6 (Kitchen Ergonomics $\ge 48$ dp):** Phone dialer and messenger trigger buttons guarantee touch surface bounds $\ge 48 \times 48$ dp to support greasy/gloved hands.
- [ ] **AC-7 (Customer Profile Routing):** Tapping client name navigates directly to [Screen 6.2: Customer Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md) viewing order history and severe allergens.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/orders-calendar-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- Customer communications bar:
  `flex-row items-center justify-between py-2 border-b border-neutral-100 dark:border-neutral-800`.
  - Client name: `text-sm font-semibold text-neutral-800 dark:text-neutral-200 underline decoration-dotted`.
  - Dial button: `w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center active:bg-neutral-200`.
  - Chat button: `h-10 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/60 flex-row items-center gap-1.5`.
- Logistics strip:
  `flex-row items-center gap-2 mt-1`.
  - Self-pickup tag: `bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs px-2 py-0.5 rounded-md font-medium`.
  - Courier delivery tag: `bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs px-2 py-0.5 rounded-md font-medium`.

---

## Data Contract

```typescript
export type HandoverMethod = 'pickup' | 'yandex_delivery' | 'personal_delivery';

export interface HandoverLogisticsInfo {
  orderId: string;
  method: HandoverMethod;
  deliveryAddress?: string;           // "42 Lenin St, Apt 15"
  courierTrackingUrl?: string;
  carTransportWarningRequired: boolean; // true for delicate tiered cakes
}

export interface ClientCommunicationPayload {
  clientId: string;
  clientName: string;                 // "Anna Smirnova"
  clientPhone: string;                // "+79991234567"
  orderNumber: string;                // "ORD-2026-089"
  generatedMessageText: string;
  messengerTarget: 'max' | 'whatsapp' | 'telegram';
}
```

---

## Out of Scope
- Automated direct API integration with courier dispatch dispatchers to book drivers with pre-charged baker credit cards (MVP relies on manual dispatch in Yandex Go).
- Built-in VoIP internet calling engine inside the mobile app.

---

## Technical Notes
- Notification generator algorithm:
  ```typescript
  function buildHandoverMessage(order: OrderLedgerItem, bakeryAddress: string): string {
    const greeting = `Hello ${order.clientName}! 🎂\n`;
    const details = `Your order «${order.dessertName}» (${order.targetWeightKg} kg) is ready for pickup!\n`;
    const finance = order.isFullyPaid 
      ? `Order is fully paid [✓].\n` 
      : `Balance due upon handover: ${order.remainingBalanceRub.toLocaleString('ru-RU')} ₽ (SBP / cash).\n`;
    
    let logistics = '';
    if (order.handoverMethod === 'pickup') {
      logistics = `📍 Pickup address: ${bakeryAddress}\n🚗 Crucial: transport cake flat on vehicle floor with A/C active!`;
    } else {
      logistics = `🛵 Courier delivery to: ${order.deliveryAddress}`;
    }

    return `${greeting}${details}${finance}${logistics}`;
  }
  ```
- Messenger deep link scheme:
  `max://chat?phone=${cleanPhone}&text=${encodeURIComponent(text)}` falling back to `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(text)}`.

---

## Related
- `[Screen 4.1] Orders Ledger & Production Calendar`: [orders-calendar-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- `[Screen 6.2] Customer Profile`: [client-profile-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)
- `[Screen 5.2] Max Quote Generator`: [quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
- `[F-009] Delivery & Logistics Engine`: [F-009-delivery-logistics-engine.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine.md)
- `[F-042] SBP Deposit Tracking & Handover Balance Cash Settlement`: [F-042-sbp-deposit-handover-settlement.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-042-sbp-deposit-handover-settlement.md)
