# [F-066] «Быстрые омниканальные коммуникации в 1 тап и интеграция мессенджера Max» (One-Tap Communications & Max Messenger Deep Linking)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 6.1 (Client CRM Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 6.2 (Customer Profile & History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [Screen 4.2 (Order Details Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 5.2 (Customer Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)

---

## Intent
Enables pastry chefs to initiate direct communications with clients in a single tap straight from directory cards via native phone calls or direct chat threads in Max Messenger, enforcing strict touch event isolation and oversized hitboxes ($\ge 48 \times 48$ dp) to prevent accidental dossier navigation during kitchen cooking sessions.

---

## Flow

**Trigger:** Tapping `[ 📞 Позвонить ]` or `[ 💬 Чат в Max ]` inside the quick actions block of a client directory card on [Screen 6.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md).

**Happy Path 1 (Direct phone call):**
1. **User:** taps `[ 📞 Позвонить ]` on the customer card.
2. **System:** triggers a light haptic sensation `Haptics.impactAsync(Light)` and calls `stopPropagation()`, preventing card navigation into the customer profile.
3. **System:** strips non-digit characters from the phone string (`+79991234567`) and invokes OS phone dialer `Linking.openURL('tel:+79991234567')`.
4. **System:** OS displays system dialer with pre-filled number ready for dialing.

**Happy Path 2 (Open direct conversation in Max Messenger):**
1. **User:** taps `[ 💬 Чат в Max ]`.
2. **System:** constructs deep link `max://chat?phone=79991234567` (or utilizes saved `maxChatUrl`).
3. **System:** verifies `Linking.canOpenURL()`. With Max installed, System launches direct chat in $<300$ ms.

**Error Paths:**
- Max Messenger is not installed on device → System: falls back to web portal (`https://max.ru/chat/...`) or opens OS Share Sheet to pick alternative messengers (WhatsApp, Telegram, SMS).
- Customer record lacks phone number (e.g. handle only) → System: renders `[ 📞 Позвонить ]` disabled (`opacity-40`); tapping displays ephemeral toast: *«Телефон не указан в карточке»*.
- Screen opened in picker mode (`?mode=picker`) → System: completely hides direct communication buttons to ensure unambiguous single-tap customer selection into the active order form.

**Post-conditions:**
- Phone call or messenger thread initiated without resetting search state, scroll position, or filter query in the CRM directory.

---

## Preconditions
- Client card contains valid phone number or Max Messenger identifier.

---

## Acceptance Criteria
- [ ] **AC-1 (Touch Event Isolation):** Tapping call or chat buttons never triggers navigation into [Screen 6.2 (Customer Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md).
- [ ] **AC-2 (Kitchen UI Sizing):** Touch targets for both communication actions meet or exceed $48 \times 48$ dp.
- [ ] **AC-3 (Safe URL Scheme):** Phone calls leverage standard `tel:` scheme, requiring no invasive `android.permission.CALL_PHONE` grant.
- [ ] **AC-4 (Max Messenger Fallback):** When native Max client is absent, navigation transitions gracefully to web or system share picker without runtime exception.
- [ ] **AC-5 (Picker Mode Visibility Suppression):** Under `?mode=picker`, quick communication actions are unrendered.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/clients-registry-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)
- Actions Container:
  `flex-row items-center gap-3 pt-3 mt-2 border-t border-neutral-100 dark:border-neutral-800`.
- Phone Call Button:
  `flex-1 h-12 flex-row items-center justify-center gap-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 active:scale-95`.
  - Icon `Phone` (`w-4 h-4 text-neutral-800 dark:text-neutral-200`).
  - Label: *«Call»* (`text-sm font-semibold text-neutral-800 dark:text-neutral-200`).
- Max Chat Button:
  `flex-1 h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary-50 dark:bg-primary-950/30 border border-primary-300 dark:border-primary-700 active:scale-95`.
  - Icon `MessageSquare` (`w-4 h-4 text-primary-600 dark:text-primary-400`).
  - Label: *«Max Chat»* (`text-sm font-semibold text-primary-700 dark:text-primary-300`).

---

## Data Contract

```typescript
export interface ClientContactActionPayload {
  clientId: string;
  phoneNumber?: string;
  maxChatUrl?: string;
  telegramUsername?: string;
  action: 'call' | 'max_chat';
}

export interface ClientContactActionResult {
  success: boolean;
  openedScheme: string;              // "tel:+79991234567" | "max://chat?phone=..."
  fallbackTriggered: boolean;
  error?: string;
}
```

---

## Out of Scope
- Built-in VoIP SIP calling engine.
- Call recording or background telephony hooks.

---

## Technical Notes
- Event bubbling in React Native is arrested with:
  ```tsx
  const handleCall = (e: GestureResponderEvent) => {
    e.stopPropagation();
    Linking.openURL(`tel:${cleanPhone}`);
  };
  ```
- Android 11+ package visibility declared inside `AndroidManifest.xml` via `<queries>` block for scheme `tel` and package `max.messenger`.

---

## Related
- [`[F-041] One-Tap Client Communications & Handover Logistics`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-041-one-tap-client-comms-logistics.md)
- [`[F-043] In-Order Quick Client Picker & Allergen Safety Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md)
- [`[F-063] Smart Client Search, Segment Chips & Multi-Criteria Sorting Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-063-clients-smart-search-filter-sorting.md)
- [clients-registry-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)
