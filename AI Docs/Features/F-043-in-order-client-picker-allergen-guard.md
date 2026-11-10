# [F-043] «Быстрый выбор/создание клиента и контроль персональных аллергий в заказе» (In-Order Quick Client Picker & Allergen Safety Guard)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 4.2 (Order Details & Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 6.1 (Clients Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md), [Screen 6.2 (Customer Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [Screen 6.3 (Create/Edit Client)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)

---

## Intent
Enables the baker to select an existing customer from CRM or quick-register a new contact directly within the order setup form without losing unsaved cake parameters, while automatically cross-checking the client's recorded allergens against the dessert composition to prevent severe allergic incidents.

---

## Flow

**Trigger:** The baker taps `[ 🔍 Найти ]` or `[ + Новый клиент ]` in the «👤 Customer» block of the order editor.

**Happy Path (Selecting a client with allergen verification):**
1. **User:** taps `[ 🔍 Найти ]` in the customer block on [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md).
2. **System:** launches the client directory in modal picker mode (`app/(tabs)/clients.tsx?mode=picker`), caching the current order draft in memory.
3. **User:** types «Анна Смирнова» into search and selects the returned entry.
4. **System:** closes the picker and returns the customer object to the order form:
   - Fills in name `Anna Smirnova` and phone `+7 999 123-45-67`;
   - Displays historical LTV summary: *«3 orders (12,400 ₽)»*;
   - Auto-populates default saved delivery address;
   - Retrieves customer allergen flags: `['nuts', 'peanuts']`.
5. **System:** computes the intersection of customer allergens with ingredients in the selected cake (e.g. «Манго-Маракуйя» contains hazelnut praline).
6. **System:** triggers a warning vibration `Haptics.notificationAsync(Warning)` and displays a high-contrast amber-red badge:  
   *`⚠️ ALLERGEN WARNING: Customer is allergic to nuts! Cake recipe contains hazelnuts`*.
7. **User:** clarifies details with the customer and taps the badge to choose: `[ Убрать орехи из рецептуры заказа ]` or checks `[✓] Approved by customer (substituted with crispy wafers)`.
8. **System:** records safety confirmation and unlocks the primary order save button.

**Happy Path (In-line quick client registration):**
1. **User:** takes an order from a first-time client and taps `[ + Новый клиент ]`.
2. **System:** opens the compact client creation form [Screen 6.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md) with parameter `returnTo=order-edit`.
3. **User:** inputs name «Дмитрий», phone `+7 916 555-44-33`, selects allergy chip `[ ⚠️ Аллергия: Клубника ]`, and taps `[ 💾 Сохранить ]`.
4. **System:** atomically creates the record in SQLite `clients` table and returns focus to the order form with Dmitry selected and the allergy badge active.

**Error Paths:**
- CRM directory is empty → displays Empty State: *«Нет сохраненных клиентов. Создайте первого заказчика»* with button `[ + Create Contact ]`.
- Attempting to submit order without selecting a customer → customer block flashes red with error: *«Выберите или создайте клиента для фиксации заказа»*.
- Attempting to submit order with unresolved allergen conflict → displays modal alert: *«Опасность для здоровья клиента! Подтвердите замену аллергена перед сохранением»*.
- Invalid phone format on quick creation → input mask validation blocks submission with tooltip: *«Введите корректный номер: +7 (9XX) XXX-XX-XX»*.
- Network disconnect / offline mode → operates 100% offline; reads and writes execute against local SQLite.

**Post-conditions:**
- Order record links foreign key `order.clientId = client.id`.
- Contacts and delivery address are populated.
- Safety check is logged in `allergenSafetyAcknowledged = true`.

---

## Preconditions
- Order editor is open in create or edit mode.
- Selected dessert has active allergen tags recorded in catalog (F-017).

---

## Acceptance Criteria
- [ ] **AC-1 (Picker Mode Integration):** Tapping `[ 🔍 Найти ]` opens [Screen 6.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md) with `?mode=picker`; picking a customer returns data to the order form in $<100$ ms without reloading.
- [ ] **AC-2 (Auto-fill Contacts & LTV):** Selecting a customer immediately displays name, dialable phone, past order count, lifetime value (LTV), and saved delivery address.
- [ ] **AC-3 (Automated Allergen Conflict Detection):** System calculates `client.allergens ∩ dessert.allergens`. A non-empty intersection displays a prominent warning badge listing conflicting ingredients.
- [ ] **AC-4 (Allergy Safety Lock):** Order saving is blocked until the baker explicitly acknowledges the allergy risk via `[✓] Customer approved substitution`.
- [ ] **AC-5 (Seamless Quick Create Return):** Creating a customer via `[ + Новый клиент ]` ([Screen 6.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md) with `returnTo=order-edit`) stores the record in SQLite and navigates back with customer pre-selected without losing drafted cake attributes.
- [ ] **AC-6 (Kitchen Ergonomics):** All customer picker buttons, creation triggers, and allergy checkboxes maintain touch targets $\ge 48 \times 48$ dp.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- State: Customer Empty:
  `border border-dashed border-neutral-300 dark:border-neutral-700 rounded-2xl p-4 flex-row items-center justify-between`.
  - Placeholder: `«Select client from CRM directory or create a new one»`.
  - Actions: `[ 🔍 Найти ]` and `[ + New ]`.
- State: Customer Selected:
  `bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4`.
  - Name: `text-base font-bold text-neutral-900 dark:text-neutral-100`.
  - Subtitle: `text-xs text-neutral-500` (*«3 orders • 12,400 ₽ LTV»*).
  - Quick actions: `[ 📞 ]` (native dialer) and `[ 💬 ]` (Max messenger chat).
- State: Allergen Warning Alert:
  `bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-xl p-3 mt-2 flex-col gap-2`.
  - Title: `⚠️ Allergy Warning: Nuts (recipe contains hazelnuts)`.
  - Checkbox: `[✓] Ingredient substitution confirmed with client`.

---

## Data Contract

```typescript
export type AllergenType = 
  | 'nuts' 
  | 'peanuts' 
  | 'dairy' 
  | 'gluten' 
  | 'eggs' 
  | 'strawberries' 
  | 'honey' 
  | 'citrus';

export interface InOrderClientSummary {
  clientId: string;
  fullName: string;
  phone: string;
  totalOrdersCount: number;
  lifetimeValueRub: number;
  allergens: AllergenType[];
  allergyFreeTextNote?: string;
  defaultDeliveryAddress?: string;
}

export interface AllergenConflictCheckResult {
  hasConflict: boolean;
  conflictingAllergens: AllergenType[];
  cakeIngredientsWithAllergen: string[];
  requiresBakerConfirmation: boolean;
}

export interface InOrderClientSelectionRequest {
  orderDraftId: string;
  clientId: string;
  allergenAcknowledged: boolean;
  customAllergenNote?: string;
}

export interface InOrderClientSelectionResponse {
  success: boolean;
  orderDraftId: string;
  updatedClientId: string;
  conflictResolved: boolean;
}
```

---

## Out of Scope
- Direct synchronization with device contacts address book (data entered manually or fetched from local CRM).
- Electronic Health Record (EHR) integration.

---

## Technical Notes
- Schema constraint: `orders.client_id REFERENCES clients(id) ON DELETE RESTRICT` protects against orphaned order histories.
- In-memory order drafts prevent state loss during Expo Router navigation transitions to `client-edit`.

---

## Related
- [`[F-017] Allergen Safety Tagging & Shelf-Life Manager`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-017-allergen-safety-shelflife-manager.md)
- [`[F-041] One-Tap Customer Communications & Handover Logistics`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-041-one-tap-client-comms-logistics.md)
- `[Screen 4.2] Order Details Form`: [order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- `[Screen 6.1] Clients Directory`: [clients-registry-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)
