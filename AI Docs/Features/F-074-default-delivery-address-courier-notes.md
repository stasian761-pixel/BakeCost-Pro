# [F-074] «Профиль адреса доставки по умолчанию и инструкции для курьера Яндекс Доставки» (Default Delivery Logistics Profile & Courier Notes)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 4.2 (Order Checkout Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 5.2 (Customer Estimate Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md), [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)

---

## Intent
Delivers structured entry of the customer's permanent delivery address (street, building, entrance, floor, apartment) and courier navigational notes (intercom code, barrier gate, building layout instructions) for seamless dispatch to Yandex Delivery (TF-1) and automated populating of order forms.

---

## Flow

**Trigger:** Baker enters or edits details in Section 2 "📍 Default Delivery Address" on [Screen 6.3].

**Happy Path (Address & Courier Notes Entry):**
1. **User:** enters street and building ("Mira St., bld. 12, Moscow").
2. **User:** enters building specifics: entrance ("2"), floor ("5"), apartment/office ("45").
3. **User:** specifies handover notes ("Intercom #4521, barrier gate is open, 2nd floor").
4. **System:** normalizes input into a unified address string and saves attributes in SQLite `clients` table.
5. **System:** during subsequent order checkout on [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md) with delivery selected, automatically fills the address and courier notes in 1 tap.

**Error Paths:**
- Note exceeds maximum limit ($> 250$ chars) $\rightarrow$ System: halts typing at 250 characters with active counter indicator `250/250`.
- Empty address fields $\rightarrow$ System: saves form gracefully as delivery address is optional (client may favor self-pickup).

**Post-conditions:**
- Structured address parameters and courier notes are bound to the client record in SQLite.
- Order checkouts and messenger quotes can populate the delivery destination with zero manual typing.

---

## Preconditions
- Screen 6.3 is mounted.

---

## Acceptance Criteria
- [ ] **AC-1 (Structured Input Grid):** Fields are organized into "Street & Building" (full-width) and a 3-column row: "Entrance", "Floor", "Apt/Office".
- [ ] **AC-2 (TF-1 Courier Notes):** Multiline input supporting up to 250 characters for barrier codes and gate instructions.
- [ ] **AC-3 (Normalized Address String):** Compiles fields into standard representation: `Mira St., bld. 12, ent. 2, fl. 5, apt. 45` for fast copy-pasting to taxi/courier apps.
- [ ] **AC-4 (Auto-Population in Orders):** Selecting this client for a courier-delivery order on [Screen 4.2] pre-fills the address and courier notes automatically.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
- Section 2 "Default Delivery Address (Yandex TF-1)":
  `mt-4 p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800`.
  - Section header: `text-xs font-bold text-neutral-500 uppercase tracking-wider`.
  - Street input: `h-12 px-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 mt-1`.
  - Building details grid: `flex-row gap-2 mt-2`, each field `flex-1 h-12 text-center rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700`.
  - Courier note input: `min-h-[72px] p-2.5 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 mt-2 text-sm`.

---

## Data Contract

```typescript
export interface ClientAddressDTO {
  clientId?: string;
  defaultAddressStreet: string;       // "Mira St., bld. 12, Moscow"
  defaultAddressEntrance?: string;    // "2"
  defaultAddressFloor?: string;       // "5"
  defaultAddressApartment?: string;   // "45"
  defaultAddressCourierNotes?: string;// "Code #4521, open barrier"
}
```

---

## Out of Scope
- Courier delivery tariff calculation and distance matrix — covered in [F-009].
- Real-time GPS courier tracking on live map — handled by native delivery apps.

---

## Technical Notes
- Persisted in SQLite `clients` table columns: `address_street`, `address_entrance`, `address_floor`, `address_apartment`, `courier_notes`.

---

## Related
- [`[F-009] Dessert Delivery & Handover Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine.md)
- [`[F-041] One-Tap Customer Communications & Handover Logistics Dispatcher`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-041-one-tap-client-comms-logistics.md)
- [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
