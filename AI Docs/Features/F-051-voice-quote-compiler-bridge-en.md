# [F-051] Voice-to-Quote Compiler & Max Handoff Bridge (Kitchen-to-Quote Bridge)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.1 (Fullscreen «Hands-Free Kitchen» Terminal)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 5.2 (Max Client Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md), [Screen 4.2 (Order Edit Screen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md), [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)

---

## Intent
Enables a confectioner to instantly compile active recipe ingredients, raw batch food costs, scaled cake pan dimensions, and retail pricing into a visual client estimate with dynamic SBP QR code payment credentials via voice command (*«Generate quote»*, *«Create quote»*) or a single oversized touch tap `[ 💬 GENERATE QUOTE ]`, transitioning directly into [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md) for 1-tap messaging handoff to Max without manual data re-entry.

---

## Flow

**Trigger:** Confectioner speaks a quote generation command (*«Create quote»*, *«Generate quote»*, *«Send to client»*) or taps the prominent `[ 💬 GENERATE QUOTE ]` button in the emergency touch bar of [Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md).

**Happy Path (Voice quote compilation for customer):**
1. **User:** finishes adding mascarpone, heavy cream, powdered sugar, and passion fruit purée (food cost $682.50$ ₽, selling price $1\,850$ ₽) and says: *«Create quote»*.
2. **System:** speech recognition parser detects the `GENERATE_QUOTE` intent.
3. **System:** verifies session validity (at least one ingredient row present with non-zero subtotal).
4. **System:** atomically commits active session data to SQLite `kitchen_sessions` draft table, assigning an entity ID.
5. **System:** packages the `KitchenToQuotePayload` bridge object:
   - Dessert title: *«Mango-Passion Cake»* (or *«Artisan Dessert»* in free calculator mode);
   - Pan diameter: $22$ cm (reflecting voice pan scaling if applied via [F-048](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-048-voice-pan-scaler-resizing-en.md));
   - Batch weight: $1.42$ kg (with standard pastry tolerance buffer $\pm 150$ g);
   - Recommended retail price: $2\,755$ ₽;
   - SBP deposit amount (50%): $1\,380$ ₽;
   - Dynamic SBP QR code generated using baker phone number from [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md);
   - Standard logistical safety disclaimer on flat-floor car transit.
6. **System:** rather than immediately redirecting away from the terminal, synthesizes a concise voice summary and requests explicit confirmation:
   *«Cake 1.4 kg, food cost 1,019 rubles, selling price 2,755 rubles. Open estimate card?»*.
   An interactive confirmation card surfaces on screen with two oversized buttons: `[ 👍 Yes, open quote ]` and `[ ✕ No, stay in kitchen ]`.
7. **User:** speaks verbal confirmation: *«Yes»*, *«Open it»*, *«Confirmed»* (or taps `[ 👍 Yes, open quote ]`).
8. **System:** navigates smoothly to modal quote generator:
   `app/(modals)/quote-preview.tsx?from=kitchen&sessionId=[UUID]`.
9. **System:** on [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md), renders a high-resolution export PNG ($1080 \times 1350$ px, $300$ DPI) in under $300$ ms with an immediate Max sharing trigger.
10. **User:** taps `[ 💬 Send to Client in Max ]`, delivers graphic card to client, and closes preview modal via `[ ✕ Close ]`, returning to kitchen terminal with full session context intact.

**Error Paths:**
- User speaks *«No»* / *«Cancel»* to quote prompt → system aborts transition, confirms via voice: *«Staying in kitchen»*, and keeps the session active for additional ingredients or undo actions.
- Ingredient list is empty → navigation rejected, voice announces: *«Quote is empty. Please add at least one ingredient first»*.
- Baker profile ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)) lacks SBP phone number → quote is compiled without QR code, and a reminder banner appears on the preview screen.
- Low battery warning ($\le 5\%$) → session draft is committed to SQLite and baker is warned to connect a charger before app switching.

**Post-conditions:**
- Baker explicitly verified batch weight, raw food costs, and selling price before exporting client-facing documents.
- Kitchen assembly data converted to polished commercial estimate without friction.
- Session persistently saved to SQLite for instant resumption.

---

## Preconditions
- «Hands-Free Kitchen» terminal is active.
- At least one ingredient row with valid cost exists in session.

---

## Acceptance Criteria
- [ ] **AC-1 (Mandatory Voice Verification Prior to Export):** Upon *«Generate quote»*, the system recites the economic summary (*«Cake [Weight] kg, food cost [Cost] rubles, selling price [Price] rubles. Open estimate card?»*) and navigates to [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md) strictly after affirmative speech (*«Yes»* / *«Open it»*) or touch confirmation. Modal transition latency after confirmation is $< 300$ ms.
- [ ] **AC-2 (Weight Buffer Inclusion):** Estimate card includes batch weight accompanied by the standard handcrafted tolerance disclaimer ($Weight \pm 150$ g) to eliminate delivery disputes.

- [ ] **AC-3 (50% SBP Deposit Computation):** Deposit amount is calculated strictly as $50\%$ of retail price, rounded upward to the nearest 10 rubles.
- [ ] **AC-4 (Non-Destructive Navigation):** Exiting quote preview (`router.back()`) restores active ingredient lists, running timers, and microphone state without re-initialization.
- [ ] **AC-5 (Pan Scaling Reflection):** If pan scaling was triggered via [F-048](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-048-voice-pan-scaler-resizing-en.md), the resulting diameter ($22$ cm) is explicitly printed on the customer estimate.
- [ ] **AC-6 (Transit Guidance Integration):** Exported card includes official vehicle transport rules (level passenger floorboard, AC running, no trunk transit).

---

## UI / UX Behavior
Screen: [hands-free-kitchen-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md)
- Quote Action Button:
  `h-14 bg-emerald-600 active:bg-emerald-700 text-white font-bold rounded-2xl flex-row items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 active:scale-95`.
  - Icon & text: `[ 💬 GENERATE QUOTE ]`.
- Voice Assistant Feedback Area:
  - Success message: `text-emerald-400 font-semibold text-base`.
  - Text: `«Quote compiled. Opening estimate card»`.

---

## Data Contract

```typescript
export interface KitchenToQuotePayload {
  sessionId: string;
  sourceContext: 'kitchen_terminal';
  dessertTitle: string;               // "Mango-Passion Cake"
  panDiameterCm: number;              // 22
  totalWeightGrams: number;           // 1420
  weightToleranceGrams: number;       // 150 (buffer ±150 g)
  foodCostRub: number;                // 1019.50
  sellingPriceRub: number;            // 2755.00
  depositRub: number;                 // 1380.00
  balanceDueRub: number;              // 1375.00
  ingredientsSummary: string[];       // ["Mascarpone 598g", "Cream 373g"...]
  sbpQrPayload?: string;              // dynamic SBP payload
}

export interface KitchenQuoteBridgeResponse {
  success: boolean;
  navigatedToModal: boolean;
  snapshotId: string;
}
```

---

## Out of Scope
- Direct fiscal cash register integration from kitchen terminal (payments handled via SBP bank transfer and registered in My Tax).
- Customizing quote card typography or theme colors from kitchen terminal (configured via profile [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)).

---

## Technical Notes
- Session persistence prior to navigation:
  ```typescript
  const snapshotId = await saveKitchenSessionSnapshot(sessionState);
  router.push({
    pathname: '/(modals)/quote-preview',
    params: { from: 'kitchen', sessionId: snapshotId },
  });
  ```
- Uses Expo Router modal presentation `(modals)/quote-preview.tsx` with transparent backdrop overlay for instant, memory-safe round-trip navigation.

---

## Related
- [`[F-010] Hands-Free Kitchen: Pastry Voice Assistant`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md)
- [`[F-011] SBP Payment Gateway and Deposits Flow`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow-en.md)
- [`[F-047] Instant One-Tap Order-to-Max Estimate Compiler & Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-047-order-to-max-quote-compiler-bridge-en.md)
- [`[F-048] Voice-Driven Pan Geometry Rescaling`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-048-voice-pan-scaler-resizing-en.md)
- [Screen 5.1: Hands-Free Kitchen](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen-en.md)
- [Screen 5.2: Max Client Quote Generator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)
