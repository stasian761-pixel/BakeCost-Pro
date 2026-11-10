# Screen 6.3. Create / Edit Client Contact Form

> **Status:** Approved (Specification & UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens (Section 6: Client CRM Directory)  
> **Expo Router Route:** `app/clients/edit.tsx` (Stack Screen / Modal)  
> **URL Parameters:** `id=[client_id]` (when editing an existing contact profile) or `returnTo=order-edit` (when quick-registering a client from the order setup form)  
> **Purpose:** Input and maintenance form for client profile details: contact channels and messenger handles (Max, Telegram), default courier delivery address for Yandex Delivery (TF-1), critical medical allergy filter, sugar and decoration preferences, personal discount rates, and a dynamic family milestone register for proactive repeat sales.

---

## 1. Business Context & Problem Statement

* **Rapid Entry Without Kitchen Distraction:** Bakers frequently capture client inquiries on the fly during phone calls or chat exchanges in **Max Messenger**. The form is engineered for one-handed operation within 30–45 seconds through prominent input fields, phone number auto-masking, and quick-tap tag chips.
* **Allergy Zero-Risk Enforcement:** Pastry products frequently contain severe allergens (tree nuts, peanuts, strawberries, gluten, dairy/lactose). Mistakenly incorporating hazelnuts into a cake for an allergic child presents a life-threatening hazard. Screen 6.3 isolates the allergy block into a high-contrast safety zone with predefined chips and explicit sanitization instructions.
* **Foundation for Proactive LTV Marketing:** Cake buyers celebrate identical occasions annually (children's birthdays, spouse birthdays, wedding anniversaries). Capturing family milestone dates enables the application on the [Daily Operations Dashboard 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md) and [Client Profile 6.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md) to proactively generate discount offers via Max Messenger 10–14 days in advance.
* **Seamless Context Return:** When opened via «+ Новый клиент» from [Screen 4.2 (Order Details Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), pressing `[ 💾 Сохранить ]` instantly commits the new record to SQLite and routes back to the order with the client pre-selected, pre-populating delivery address and allergen alerts.

---

## 2. Kitchen UI Ergonomics & Validation Rules

* **Touch Targets $\ge 48 \times 48$ dp:** All status toggles (`Новый`, `Постоянный`, `VIP`), allergen filter chips, and milestone creation controls are easily operable with flour-dusted or wet fingers.
* **Adaptive CIS & Global Phone Masking:** Intelligent parser auto-detecting country calling codes (Russia/Kazakhstan `+7`, Belarus `+375`, Armenia `+374`, Uzbekistan `+998`, Global `+...`), rendering country emoji flags, dynamically formatting input masks, and persisting canonical E.164 strings into SQLite.
* **Unsaved Changes Safeguard:** Tapping `[ ✕ Отмена ]` or triggering the OS back navigation with modified form fields activates a native confirmation modal: *«Сбросить несохраненные изменения?»*.
* **Mandatory Field Validation:** The save button remains disabled until a valid name and complete phone number matching country digit requirements are entered.

---

## 3. ASCII-схема интерфейса (Wireframe)

```
┌──────────────────────────────────────────────────┐
│ [ ✕ Отмена ]     Карточка клиента    [ 💾 Сохранить]│
├──────────────────────────────────────────────────┤
│ 👤 ОСНОВНЫЕ ДАННЫЕ И КОНТАКТЫ                    │
│ Имя и фамилия:*                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Анна Смирнова                              ✕ │ │
│ └──────────────────────────────────────────────┘ │
│ Телефон:*                                        │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🇷🇺 +7 (999) 123-45-67                      ✕ │ │
│ └──────────────────────────────────────────────┘ │
│ Аккаунт Max Messenger (ник или ID):              │
│ ┌──────────────────────────────────────────────┐ │
│ │ @anna_bakes                                  │ │
│ └──────────────────────────────────────────────┘ │
│ Telegram / WhatsApp (опционально):               │
│ ┌──────────────────────────────────────────────┐ │
│ │ @anna_cakes_tg                               │ │
│ └──────────────────────────────────────────────┘ │
│ Статус:  ( ) Новый  ( ) Постоянный  (●) ⭐ VIP   │
│ Скидка:  [ 0% ]  [ 3% ]  [● 5% ]  [ 10% ] [Своя] │
├──────────────────────────────────────────────────┤
│ 📍 АДРЕС ДОСТАВКИ ПО УМОЛЧАНИЮ (ЯНДЕКС TF-1)     │
│ Улица и дом:                                     │
│ ┌──────────────────────────────────────────────┐ │
│ │ г. Москва, ул. Мира, д. 12                   │ │
│ └──────────────────────────────────────────────┘ │
│ Подъезд: [ 2 ] Этаж: [ 5 ] Кв/офис: [ 45 ]       │
│ Код домофона и заметка курьеру:                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Код #4521, шлагбаум открыт, 2-й этаж         │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ⚠️ АЛЛЕРГИИ И ПИЩЕВАЯ БЕЗОПАСНОСТЬ (КРИТИЧНО)    │
│ Быстрый выбор аллергенов (мультиселект):         │
│ [✓ Арахис]  [✓ Орехи]   [ Лактоза ] [ Глютен ]   │
│ [ Яйца ]    [ Клубника ] [ Мед ]    [ Шоколад ]  │
│ Индивидуальные требования безопасности:          │
│ ┌──────────────────────────────────────────────┐ │
│ │ Строго без орехов и следов на инвентаре!     │ │
│ └──────────────────────────────────────────────┘ │
│ [✓] Подсвечивать предупреждение в каждом заказе  │
├──────────────────────────────────────────────────┤
│ ❤️ ВКУСОВЫЕ ПРЕДПОЧТЕНИЯ                         │
│ Любимые начинки и десерты:                       │
│ [✓ Мусс манго ] [✓ Малина ] [ Шоколад ] [ Карамель]│
│ Пожелания по сладости и декору:                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Меньше сахара, не любит мастику              │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ 📅 ВАЖНЫЕ ДАТЫ И ПРАЗДНИКИ СЕМЬИ (ДЛЯ ПОВТОРОВ)  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Событие 1: [ Ребенок ▼ ]                     │ │
│ │ Имя: [ Артем         ] Дата: [ 27 ] [ Сент ▼]│ │
│ │ Год: [ 2016 ] ➔ Расчет возраста: 10 лет      │ │
│ │ Заметка: Любит супергероев и синий цвет      │ │
│ │                                  [ 🗑 Удалить]│ │
│ └──────────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────────┐ │
│ │ Событие 2: [ Супруг ▼ ]                      │ │
│ │ Имя: [ Алексей       ] Дата: [ 14 ] [ Янв  ▼]│ │
│ │ Заметка: Любит классический Наполеон         │ │
│ │                                  [ 🗑 Удалить]│ │
│ └──────────────────────────────────────────────┘ │
│ [ ➕ Добавить памятную дату семьи ]              │
├──────────────────────────────────────────────────┤
│ 🗑 [ Удалить карточку клиента ]                  │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component & Section Specifications

### 4.1. Navigation Header
* **`[ ✕ Отмена ]`:** Dismisses the editor. If modifications exist (`isDirty === true`), triggers an unsaved data confirmation dialog.
* **Screen Header:**
  - When creating: *«New Client»*;
  - When modifying: *«Client Contact»*.
* **`[ 💾 Сохранить ]`:** High-contrast primary CTA button. Disabled (`disabled`) when mandatory inputs (Name, valid phone format) are incomplete.

### 4.2. Section 1: Core Identity & Contact Channels
* **Full Name (Required):** Text input with an inline clear button `✕`. Supports full name or customer label (e.g. *«Anna Smirnova»* or *«Mark's Mother (School)»*).
* **Phone Number (Required):** Native `phone-pad` input with interactive recognized country emoji flag and adaptive mask (RU/KZ `+7 (XXX) XXX-XX-XX`, BY `+375 (XX) XXX-XX-XX`, AM `+374 (XX) XXX-XXX`, UZ `+998 (XX) XXX-XX-XX`). Canonical E.164 strings (e.g. `+79991234567`, `+375291234567`) are stored in the local SQLite database for dialer and messenger deep-linking.
* **Max Messenger Handle:** Username or ID within **Max Messenger**, utilized as the deep-link destination for the quote generator ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)).
* **Telegram / WhatsApp (Optional):** Alternative quick messaging channels.
* **Loyalty Segment (Segmented Control):**
  - `[ New ]` — initial assignment for first-time orders;
  - `[ Regular ]` — returning client with repeat purchases;
  - `[ ⭐ VIP ]` — high-LTV patron receiving priority booking and tailored perks;
  - `[ Corporate ]` — B2B entity requiring formal invoices and tax receipts.
* **Personal Discount:**
  - Rapid presets: `[ 0% ]`, `[ 3% ]`, `[ 5% ]`, `[ 10% ]`;
  - Custom input field `[ Custom: __ % ]`. Automatically factored into order billing calculations in [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md).

### 4.3. Section 2: Default Delivery Logistics (Yandex Delivery TF-1)
* **Street & Building:** Primary street address line. Auto-populated into new delivery bookings.
* **Premise Details:** Entrance number, floor level, apartment or office suite number.
* **Intercom Code & Courier Notes:** Special delivery instructions (e.g. *«Intercom code #4521, open barrier gate, 2nd floor»*).

### 4.4. Section 3: Allergies & Food Safety (Critical Protective Area)
* Prominent card styling with amber/red cautionary border and indicator.
* **Quick Allergy Chips:** Multi-select toggles for common allergens:
  - `[ Peanuts ]`, `[ Tree Nuts ]`, `[ Lactose ]`, `[ Gluten ]`, `[ Eggs ]`, `[ Strawberry ]`, `[ Honey ]`, `[ Chocolate ]`.
* **Custom Safety Instructions:** Multi-line text field for medical specifics (e.g. *«Severe anaphylaxis to cashews! Zero nut contact on silicone mats»*).
* **Checkbox `[✓] Highlight allergy warning on every order`:** When checked, every order created for this client in [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md) displays an immutable safety banner.

### 4.5. Section 4: Taste Profile & Preferences
* **Favorite Fillings & Combinations:** Chips representing customer favorites (`Mango Mousse`, `Raspberry`, `Caramel`, `Chocolate`, `Pistachio`) with custom tag input.
* **Sweetness & Decoration Notes:** Freeform notes (e.g. *«Low sugar, dislikes heavy buttercream, prefers fresh berries over fondant»*).

### 4.6. Section 5: Family Milestones & Anniversaries (Repeat Sales Engine)
Dynamic repeatable cards with an `[ ➕ Добавить семейное событие ]` button:
* **Relationship Type (Picker):** `Child`, `Spouse`, `Personal Birthday`, `Anniversary`, `Parents`, `Other`.
* **Person Name:** e.g. *«Artem»*, *«Alexey»*.
* **Event Date:** Day (1–31) and Month (Jan–Dec) selectors.
* **Birth Year (Optional):** Automatically calculates age (e.g. *2016 ➔ 10 yrs old*) to suggest age-appropriate cake themes.
* **Celebration Notes:** Thematic interests (e.g. *«Loves dinosaurs and blue colors»*).
* **Remove Row Button:** `[ 🗑 Удалить ]` immediately removes the entry from the list.

### 4.7. Section 6: Danger Zone
* Visible **only when modifying** an existing client (`id != null`).
* **Button `[ 🗑 Удалить профиль клиента ]`:**
  - Validates relational database integrity: if the client has active orders in SQLite with status `new`, `in_progress`, or `ready`, deletion is prevented with an alert: *«Cannot delete client with active orders. Please complete or cancel pending orders first»*.
  - When no active orders exist, prompts for double confirmation before archiving the client record and navigating back to [Screen 6.1 (Client CRM Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md).

---

## 5. TypeScript Data Model (`ClientEditFormState`)

```typescript
export interface ClientMilestoneEditItem {
  id: string;                         // Transient or database UUID
  relationship: 'child' | 'spouse' | 'parent' | 'self' | 'anniversary' | 'other';
  personName: string;                 // "Artem"
  eventMonth: number;                 // 1-12
  eventDay: number;                   // 1-31
  birthYear?: number;                 // 2016
  notes?: string;                     // "Loves superheroes and blue colors"
}

export interface ClientEditFormState {
  id?: string;                        // undefined when creating, UUID when editing
  fullName: string;                   // "Anna Smirnova"
  phone: string;                      // "+7 (999) 123-45-67"
  maxMessengerHandle?: string;        // "@anna_bakes"
  telegramHandle?: string;            // "@anna_cakes_tg"
  loyaltySegment: 'new' | 'regular' | 'vip' | 'corporate';
  personalDiscountPercent: number;    // 0, 3, 5, 10, or custom value
  
  // Logistics (TF-1 Yandex Delivery)
  defaultAddressStreet: string;       // "12 Mira Street, Moscow"
  defaultAddressEntrance?: string;    // "2"
  defaultAddressFloor?: string;       // "5"
  defaultAddressApartment?: string;   // "45"
  defaultAddressCourierNotes?: string;// "Code #4521, barrier gate open"
  
  // Allergies & Food Safety
  selectedAllergens: string[];        // ["Peanuts", "Tree Nuts"]
  allergyDetailedNotes: string;       // "Strict no nuts policy! Wash utensils twice"
  highlightAllergyInOrders: boolean;  // true
  
  // Preferences
  favoriteDesserts: string[];         // ["Mango Mousse", "Raspberry"]
  tasteDislikes: string;              // "Low sugar, dislikes fondant icing"
  
  // Family Milestones
  milestones: ClientMilestoneEditItem[];
  
  // Form Meta
  isDirty: boolean;                   // Modified fields flag
  isValid: boolean;                   // Required validation flag
}
```

---

## 6. Inter-Screen Routing Map (Expo Router)

```mermaid
flowchart TD
    CLIENT_EDIT["[6.3] Client Edit Form<br/>(app/clients/edit.tsx)"]
    
    %% Incoming Triggers
    CLIENTS_LIST["[6.1] Client CRM Directory<br/>(FAB + Create)"] --> CLIENT_EDIT
    CLIENT_PROFILE["[6.2] Client Profile<br/>('Edit' Button)"] --> CLIENT_EDIT
    ORDER_EDIT["[4.2] Order Details Setup<br/>(+ New Client)"] -->|returnTo=order-edit| CLIENT_EDIT
    
    %% Outgoing Transitions
    CLIENT_EDIT -->|Save (from Registry 6.1)| CLIENTS_LIST
    CLIENT_EDIT -->|Save (from Profile 6.2)| CLIENT_PROFILE
    CLIENT_EDIT -->|Save (from Order 4.2)| ORDER_EDIT_RETURN["[4.2] Order Details Setup<br/>(Client Auto-Selected)"]
    CLIENT_EDIT -->|Cancel without changes| PREVIOUS_SCREEN["Previous Screen"]
    CLIENT_EDIT -->|Delete Client| CLIENTS_LIST
```

---

## 7. Acceptance Criteria

* **AC-1 (Mandatory Field Validation & Adaptive Phone Mask):** The `[ 💾 Сохранить ]` button activates only when the «Full Name» field contains $\ge 2$ non-whitespace characters and the «Phone» field contains a complete canonical E.164 phone number satisfying the digit length rules of the detected country (11 digits for RU/KZ/AM, 12 digits for BY/UZ).
* **AC-2 (Seamless Order Setup Return):** When launched with query parameter `returnTo=order-edit`, saving persists the client in SQLite and navigates directly back to [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), auto-selecting the newly created record and pre-populating delivery address and allergy warnings.
* **AC-3 (Multi-Select Allergen Chips):** Allergen toggle chips dynamically mutate the `selectedAllergens` array. Selecting any allergen automatically activates the `highlightAllergyInOrders` toggle.
* **AC-4 (Dynamic Family Milestone Management):** Bakers can append unlimited family milestones via `[ ➕ Добавить семейное событие ]` and remove obsolete entries via `[ 🗑 Удалить ]`. Specifying a birth year dynamically computes the person's age.
* **AC-5 (Unsaved Changes Safeguard):** If fields have been modified (`isDirty === true`) and the user taps Cancel or triggers a device back gesture, an alert dialog warns: *«Сбросить несохраненные изменения?»*.
* **AC-6 (Safe Client Deletion):** Deletion from the Danger Zone performs a foreign-key check against active orders. If any order is in `new`, `in_progress`, or `ready` status, deletion is blocked.
* **AC-7 (Kitchen UI Ergonomics):** All clickable components (allergy chips, milestone management buttons, loyalty segment controls) provide touch targets of at least $48 \times 48$ dp.

---

## Features

- [`[F-043] In-Order Quick Client Picker & Allergen Safety Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md) — Seamless context return via `returnTo=order-edit` when registering clients on the fly and automated allergen safety warnings.
- [`[F-072] Client Contact Form: Adaptive CIS Phone Parser (E.164), Messenger Handles & Unsaved Changes Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-072-client-contact-form-unsaved-guard.md) — Adaptive CIS phone parser (RU/KZ `+7`, BY `+375`, AM `+374`, UZ `+998`), canonical E.164 format, Max and Telegram accounts, back-press interception, and unsaved changes confirmation modal.
- [`[F-073] Client Loyalty Segment & Custom Discount Configurator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-073-client-loyalty-discount-configurator.md) — 4 loyalty tiers, preset discount chips 0%, 3%, 5%, 10%, custom discount input, and auto-discounting in order estimates.
- [`[F-074] Default Delivery Logistics Profile & Courier Notes`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-074-default-delivery-address-courier-notes.md) — Structured address grid (street, entrance, floor, apartment), TF-1 courier barrier/gate instructions, and 1-tap prefill in orders.
- [`[F-075] Medical Allergen Guard, Cross-Contamination Protocols & Order Alert Configurator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-075-medical-allergen-guard-order-alert-configurator.md) — High-contrast 8-allergen picker, bespoke equipment sanitation guidelines, and automatic order alert banners.
- [`[F-076] Gastronomic Preferences, Taste Dislikes & Custom Confectionery Notes`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-076-gastronomic-preferences-taste-dislikes-profile.md) — Signature filling chips, bespoke sweetness and decor preferences for tailored flavor recommendations and recurring sales.
- [`[F-077] Family Milestones Dynamic Builder, Reactive Age Engine & Re-engagement Prep`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-077-family-milestones-dynamic-builder-age-engine.md) — Dynamic milestone list, kinship selector, real-time age computation, and 14-day lookahead integration with morning push radar.
- [`[F-078] Client Deletion Safety Guard, Active Orders Integrity Check & Soft Deletion`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-078-client-deletion-active-orders-integrity-guard.md) — Active order status checks (`new`, `in_progress`, `ready`), modal error blocker, double confirmation dialog, and non-destructive SQLite soft delete.


