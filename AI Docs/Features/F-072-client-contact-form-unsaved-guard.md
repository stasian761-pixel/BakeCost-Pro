# [F-072] «Форма ввода контактов клиента, адаптивная телефонная маска СНГ (E.164) и защита от потери несохраненных данных» (Client Contact Form: Adaptive CIS Phone Parser (E.164), Messenger Handles & Unsaved Changes Guard)

> **Status:** ✅ MVP  
> **Date:** September 2026 (Updated: Adaptive CIS Phone Number Parsing & E.164 Standard)  
> **Section:** Features  
> **Target Screen:** [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 6.1 (Clients Registry / Mini-CRM)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md), [Screen 6.2 (Client Detailed Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [Screen 4.2 (Order Checkout Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)

---

## Intent
Provides the baker with an ergonomic form for rapid input and editing of client primary contact details (full name or alias, phone number with adaptive country code prefix detection across CIS countries — Russia/Kazakhstan `+7`, Belarus `+375`, Armenia `+374`, Uzbekistan `+998`, Max Messenger and Telegram handles), normalizes phone records to the canonical E.164 format in SQLite, executes real-time field validation, and protects against accidental data loss when exiting or performing system back gestures.

---

## Flow

**Trigger 1:** Tapping the floating `[ + Create ]` FAB on [Screen 6.1 (Clients Registry)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md).  
**Trigger 2:** Tapping `[ ✏️ Изменить ]` in the profile header on [Screen 6.2 (Client Detailed Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md).  
**Trigger 3:** Tapping `[ + New Client ]` in the order client picker on [ Экран 4.2 ](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md) (with query parameter `?returnTo=order-edit`).

**Happy Path 1 (Creation / Editing with Adaptive Phone Parser):**
1. **User:** opens [ Экрана 6.3 ], types the client's name ("Anna Smirnova"), and starts entering digits of the phone number.
2. **System (Adaptive Phone Parser):**
   - User types `999...`, `8999...`, or `+7999...` $\rightarrow$ System: mounts flag 🇷🇺/🇰🇿 and applies mask `+7 (XXX) XXX-XX-XX` (requiring 11 digits).
   - User types `+375...` or `375...` $\rightarrow$ System: instantly switches to Belarus flag 🇧🇾 and applies mask `+375 (XX) XXX-XX-XX` (requiring 12 digits).
   - User types `+374...` $\rightarrow$ System: switches to Armenia flag 🇦🇲 with mask `+374 (XX) XXX-XXX` (11 digits).
   - User types `+998...` $\rightarrow$ System: switches to Uzbekistan flag 🇺🇿 with mask `+998 (XX) XXX-XX-XX` (12 digits).
   - Other international prefixes $\rightarrow$ System: renders global flag 🌐 and supports open international format `+[code] [number]`.
3. **User:** enters Max Messenger handle (`@anna_bakes`) and Telegram username (`@anna_cakes_tg`).
4. **System:** validates phone length matching the detected country rule, normalizes the number into E.164 (e.g., `+375291234567` or `+79991234567`), and enables the `[ 💾 Сохранить ]` button.
5. **User:** taps `[ 💾 Сохранить ]`.
6. **System:** executes an atomic write into SQLite `clients` table, assigns a UUID (or updates existing record), emits haptic feedback `Haptics.notificationAsync(Success)`, and routes the user back to the previous screen (Registry 6.1 or Profile 6.2). When `returnTo=order-edit` is present, returns focus to [ Экран 4.2 ] with the newly created client auto-selected.

**Happy Path 2 (Unsaved Changes Guard Interception):**
1. **User:** modifies the name or phone field, then accidentally taps `[ ✕ Отмена ]` in the navigation header or triggers an OS back swipe.
2. **System:** registers `isDirty === true` and halts immediate dismissal.
3. **System:** displays a native confirmation alert dialog:
   *"Discard unsaved changes? Any edits will be lost"* with buttons `[ Keep Editing ]` (Primary) and `[ Сбросить изменения ]` (Destructive).
4. **User:** taps `[ Сбросить изменения ]`.
5. **System:** resets the form state and dismisses the modal without altering SQLite records.

**Error Paths:**
- Name is blank or whitespace only $\rightarrow$ System: outlines the name field with a red border and helper text *"Name is required (at least 2 characters)"*; `[ 💾 Сохранить ]` button remains disabled.
- Phone number is incomplete for the detected country (e.g. 10 digits entered instead of 12 for Belarus) $\rightarrow$ System: displays yellow warning indicator *"Enter complete phone number for [Flag]"*.
- Duplicate phone number conflict (matched against E.164) $\rightarrow$ System: displays alert modal: *"A client with this phone number already exists: [Full Name]"* with choices `[ Open Existing Profile ]` and `[ Изменить номер ]`.
- SQLite write failure or out-of-disk error $\rightarrow$ System: triggers toast *"Database write error. Please try again"*; form remains open with preserved field inputs.

**Post-conditions:**
- Phone numbers are stored in SQLite in canonical E.164 representation (`+XXXXXXXXXXX`).
- Native dialer and deep-links launch calls and chats without formatting errors.
- Navigation history is synchronized properly without losing unsaved order drafts.

---

## Preconditions
- User is authenticated (or running in guest mode).
- Screen 6.3 is mounted in the Expo Router navigation hierarchy.

---

## Acceptance Criteria
- [ ] **AC-1 (Adaptive CIS & Global Phone Parser):** Automatic on-the-fly recognition of country dial codes upon keyboard entry or clipboard paste. Instant dynamic mask switching and emoji flag display:
  - Russia & Kazakhstan (`+7` / `8` / `7`): mask `+7 (XXX) XXX-XX-XX` (11 digits), flag 🇷🇺 / 🇰🇿;
  - Belarus (`+375` / `375`): mask `+375 (XX) XXX-XX-XX` (12 digits), flag 🇧🇾;
  - Armenia (`+374` / `374`): mask `+374 (XX) XXX-XXX` (11 digits), flag 🇦🇲;
  - Uzbekistan (`+998` / `998`): mask `+998 (XX) XXX-XX-XX` (12 digits), flag 🇺🇿;
  - Other countries: mask `+[code] [number]` (up to 15 digits), flag 🌐.
- [ ] **AC-2 (Canonical E.164 Storage Standard):** Database persistence (`clients.phone`) exclusively stores E.164 formatted strings (e.g., `+79991234567`, `+375291234567`), guaranteeing flawless compatibility with `Linking.openURL('tel:...')` and messenger deep-links.
- [ ] **AC-3 (Dynamic Save Button Validation):** The `[ 💾 Сохранить ]` button is strictly disabled (`opacity-50`, non-interactive) until the name contains $\ge 2$ characters and the phone contains the required number of digits according to the detected country format.
- [ ] **AC-4 (Unsaved Changes Guard):** When `isDirty === true`, tapping `[ ✕ Отмена ]`, Android hardware back button, or iOS swipe-back is intercepted by a native confirmation prompt.
- [ ] **AC-5 (1-Tap Fast Field Clear):** Name and phone fields feature an explicit clear icon `✕` with touch targets $\ge 48 \times 48$ dp.
- [ ] **AC-6 (Kitchen UI Ergonomics):** Input fields maintain a minimum vertical height of 52 dp with font sizes $\ge 16$ sp meeting WCAG AAA contrast for hands coated in flour or wearing gloves.
- [ ] **AC-7 (Seamless Context Return):** Query parameter `returnTo=order-edit` guarantees that on save, the newly created client ID is automatically bound to the active order draft on [ Экран 4.2 ](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md) without resetting selected cake layers.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
- Navigation Header:
  `h-14 px-4 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 flex-row items-center justify-between`.
  - `[ ✕ Отмена ]`: `text-neutral-600 dark:text-neutral-400 text-base font-medium min-h-[48px] min-w-[48px] flex items-center justify-center`.
  - Title: `text-lg font-bold text-neutral-900 dark:text-white` ("New Client" when `id == null`, "Client Profile" when editing).
  - `[ 💾 Сохранить ]`: `bg-primary-600 disabled:bg-neutral-300 dark:disabled:bg-neutral-800 px-4 py-2.5 rounded-xl text-white font-semibold text-sm min-h-[48px]`.
- Section 1 "Primary Details & Contacts":
  - Phone field with adaptive country flag badge:
    `h-13 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 flex-row items-center mt-1`.
    - Flag badge: `text-lg mr-2 select-none` (e.g., `🇷🇺`, `🇧🇾`, `🇰🇿`, `🇦🇲`, `🇺🇿` or `🌐`).
    - Number input: `flex-1 text-base text-neutral-900 dark:text-white font-medium`.
    - Clear icon button: `p-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400`.
  - Native keyboard configuration: `default` for name, `phone-pad` for telephone, `ascii-capable` for messenger usernames.

---

## Data Contract

```typescript
export type SupportedCountryCode = 'RU' | 'BY' | 'KZ' | 'AM' | 'UZ' | 'OTHER';

export interface ClientContactInputDTO {
  id?: string;                        // undefined on create, UUID on edit
  fullName: string;                   // Mandatory, min 2 chars
  phoneRaw: string;                   // Formatted display string: "+375 (29) 123-45-67"
  phoneE164: string;                  // Canonical persistent format: "+375291234567"
  countryCode: SupportedCountryCode;  // "RU" | "BY" | "KZ" | "AM" | "UZ" | "OTHER"
  maxMessengerHandle?: string;        // Optional, "@anna_bakes"
  telegramHandle?: string;            // Optional, "@anna_cakes_tg"
  returnTo?: 'order-edit' | 'clients-list' | 'client-profile';
}

export interface ClientContactSaveResponse {
  success: boolean;
  clientId: string;
  fullName: string;
  phoneE164: string;
  isNewRecord: boolean;
}
```

---

## Out of Scope
- Loyalty tier grading and personal discounts configuration — covered in [F-073].
- Default courier delivery address profile — covered in [F-074].
- Medical allergen safety passport — covered in [F-075].
- Client deletion and integrity guards — covered in [F-078].

---

## Technical Notes
- Form state is managed via `useClientEditStore` (Zustand) with automatic `isDirty` state computation.
- Adaptive parsing algorithm:
  ```typescript
  export function parseAdaptivePhoneNumber(rawInput: string): {
    phoneE164: string;
    formatted: string;
    countryCode: SupportedCountryCode;
    isValid: boolean;
  }
  ```
- Prefix mapping:
  - `+375` (Belarus) $\rightarrow$ mask `+375 (99) 999-99-99`, length 12 digits;
  - `+7` or `8` (Russia/Kazakhstan) $\rightarrow$ mask `+7 (999) 999-99-99`, length 11 digits;
  - `+374` (Armenia) $\rightarrow$ mask `+374 (99) 999-999`, length 11 digits;
  - `+998` (Uzbekistan) $\rightarrow$ mask `+998 (99) 999-99-99`, length 12 digits;
  - Others: international stripping with `+` prefix up to 15 digits per ITU-T E.164.
- Hardware back press events on Android are hooked via `BackHandler.addEventListener('hardwareBackPress', onBackPress)`.

---

## Related
- [`[F-043] In-Order Quick Client Picker & Allergen Safety Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md)
- [`[F-063] Smart Client Search, Segment Chips & Multi-Criteria Sorting Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-063-clients-smart-search-filter-sorting.md)
- [`[F-073] Client Loyalty Segment & Custom Discount Configurator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-073-client-loyalty-discount-configurator.md)
- [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
