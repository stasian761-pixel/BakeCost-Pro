# [F-009] Dessert Delivery & Handover Engine

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Order Editor ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)), Max Quote Generator ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)), Bakery Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md))  
> **Platforms:** Android / iOS  
> **Priority:** High (Prevents transit dispute damage and coordinates cake handovers)

---

## Intent
Enables pastry chefs to configure and negotiate cake delivery methods ("Self-Pickup", "Aggregator Courier Service", "Direct Handover") with automatic transport fee calculations and air-conditioned vehicle passenger-floor transit disclaimers.

---

## Flow

**Trigger:** Baker selects delivery method in commercial order editor ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)) or compiles a quote in [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md).

**Happy Path (Self-Pickup vs Courier Handover):**
1. **User:** taps "Handover & Logistics" in the order editor and picks: `[● Self-Pickup ]` or `[ Courier Aggregator (Yandex/Dostavista) ]`.
2. **System:**
   - For "Self-Pickup", pulls bakery address and navigation landmarks from Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)), applies `0.00 ₽` fee, and prompts for pickup time window.
   - For "Courier", presents payment options: *"Client pays taxi meter on dispatch"* (standard in Russia) or *"Fixed courier fee (e.g. 500 ₽)"*.
3. **User:** specifies fixed courier surcharge if applicable (added to order bill).
4. **System:** embeds transit instructions into quote:  
   *«🚗 Vehicle transit rules: air-conditioned passenger car only, positioned flat on the floor in front of the front seat on non-slip matting (never in trunk or held on lap)»*.
5. **User:** taps "Generate Max Quote" ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)) — client receives finalized quote card with clear terms.

**Error Paths:**
- Self-pickup selected but bakery profile address empty → prompt: *«Please configure pickup address in Settings»* linking to [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md).
- Negative delivery cost entered → input resets to zero.

**Post-conditions:**
- Order card stores: `delivery_type`, `delivery_cost`, `pickup_address`, `delivery_window`.
- Customer quote explicitly details handover responsibilities.

---

## Preconditions
- Bakery profile address configured in Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)).

---

## Acceptance Criteria
- [ ] **AC-1:** Supports 3 handover methods: `pickup`, `courier_client_paid`, `courier_fixed`.
- [ ] **AC-2:** Self-pickup address auto-populates from user profile in [Screen 7.1].
- [ ] **AC-3:** Ready-time selection provides quick preset chips (*"10:00–12:00"*, *"14:00–16:00"*) and custom time inputs.
- [ ] **AC-4:** Automatically injects non-slip passenger car floor transport disclaimers into customer quotes.
- [ ] **AC-5:** Fixed delivery surcharge appends to order balance and reflects in deposit calculation [[F-009]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow-en.md).

---

## UI / UX Behavior
Screen: [AI Docs/Screens/order-edit-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)
- Segmented picker for handover methods with icons (`🏠 Self-Pickup`, `🚕 Courier`).
- Interactive time-window picker sheet.
- Safety warning banner with temperature icon.

---

## Data Contract

```typescript
export type DeliveryType = 'pickup' | 'courier_client_paid' | 'courier_fixed';

export interface DeliveryDetails {
  type: DeliveryType;
  costRub: number;                    // 0.00 or fixed fee
  pickupAddress?: string;             // From Screen 7.1 settings
  deliveryAddress?: string;           // Client destination
  timeWindow: string;                 // "15:00 - 17:00"
  transportDisclaimer: string;
}
```

---

## Out of Scope
- Direct API integration for summoning Yandex Go / Dostavista couriers (orders are dispatched via native delivery apps).
- Real-time live courier GPS map tracking.

---

## Technical Notes
- Pickup address persisted in SQLite `settings` table as `bakery_pickup_address`.
- Transit disclaimers formatted locally offline without remote dependencies.

---

## Related
- [`[F-009] SBP Direct Payment & Deposit Flow`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow-en.md)
- [`[F-010] Production Cost Presets & Baker Labor Rates`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets-en.md)
- [Screen 4.2: Commercial Order Editor](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md)
- [Screen 5.2: Max Quote Generator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)
- [Screen 7.1: Bakery Settings Hub](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)
