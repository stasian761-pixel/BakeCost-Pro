# [F-075] «Конфигуратор аллергической безопасности, санитарных требований и превентивного контроля в заказах» (Medical Allergen Guard, Cross-Contamination Protocols & Order Alert Configurator)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 6.2 (Client Detailed Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [Screen 4.2 (Order Checkout Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 2.3 (Dessert Edit & Specification Screen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)

---

## Intent
Mitigates health hazards and severe anaphylaxis risks for allergic consumers through high-contrast allergen tracking (quick chips), custom sanitation instructions for bakery tools, and automatic activation of non-dismissible safety alert banners across all customer order checkouts.

---

## Flow

**Trigger:** Baker selects allergen chips or fills special requirements in Section 3 "⚠️ Allergies & Food Safety" on [Screen 6.3].

**Happy Path 1 (Selecting Allergens & Auto-Activating Order Alerts):**
1. **User:** taps allergen chips: `[ ✓ Арахис ]` and `[ ✓ Орехи ]`.
2. **System:** tints chips in high-contrast amber-red and triggers `Haptics.impactAsync(Medium)`.
3. **System:** automatically switches on `[✓] Highlight warning in every order` (`highlightAllergyInOrders = true`).
4. **User:** enters safety protocol notes: *"Severe Quincke's edema to hazelnuts and cashews! Thoroughly sanitize whisks and spatulas"*.
5. **User:** taps `[ 💾 Сохранить ]`.
6. **System:** persists allergen profile into SQLite. When selecting this client on [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), a safety warning banner mounts and blocks conflicting desserts ([F-043]).

**Happy Path 2 (Clearing Allergen Status):**
1. **User:** deselects all allergen chips and clears the protocol text field.
2. **System:** resets allergy status and automatically unchecks `highlightAllergyInOrders = false`.

**Error Paths:**
- User selects an allergen but tries to uncheck the order warning toggle manually $\rightarrow$ System: shows confirmation prompt: *"Caution: dangerous allergens are tagged for this client. Are you sure you want to disable safety warnings during order entry?"*.
- Notes exceed 500 characters $\rightarrow$ System: halts typing at 500 characters with counter indicator `500/500`.

**Post-conditions:**
- Allergen profile and cross-contamination guidelines are recorded in SQLite.
- Order creation forms and quote generators implement strict preventative allergen guards.

---

## Preconditions
- Screen 6.3 is mounted.

---

## Acceptance Criteria
- [ ] **AC-1 (8 Core Allergen Chips):** Direct toggle chips for: `Peanuts`, `Tree Nuts`, `Lactose`, `Gluten`, `Eggs`, `Strawberries`, `Honey`, `Chocolate` with touch zones $\ge 48 \times 48$ dp.
- [ ] **AC-2 (Automatic Order Guard Activation):** Selecting any allergen chip auto-activates `highlightAllergyInOrders = true`.
- [ ] **AC-3 (Sanitation Protocols):** Text field supports up to 500 characters for equipment sterilization and cross-contact instructions.
- [ ] **AC-4 (Kitchen Safety UI Styling):** Section is outlined in amber-red (`border-amber-500/40 bg-amber-500/5`) for instant visual prominence in bakery workshops.
- [ ] **AC-5 (Order Picker Interlock):** Selected allergens cross-check against recipe components on [Screen 4.2] per [F-043].

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
- Section 3 "Allergies & Food Safety":
  `mt-4 p-3.5 rounded-2xl bg-amber-500/5 dark:bg-amber-950/20 border-2 border-amber-500/40 dark:border-amber-500/30`.
  - Header: `text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex-row items-center gap-1.5`.
  - Chips layout: `flex-row flex-wrap gap-2 mt-2`.
    - Inactive chip: `h-11 px-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 text-sm font-medium`.
    - Active chip: `bg-rose-500 text-white font-bold border-rose-600 shadow-sm`.
  - Protocol notes: `min-h-[80px] p-2.5 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 mt-2 text-sm`.
  - Safety checkbox: `flex-row items-center gap-2 mt-3 min-h-[48px]`.

---

## Data Contract

```typescript
export interface ClientAllergenConfigDTO {
  clientId?: string;
  selectedAllergens: string[];        // ["Peanuts", "Tree Nuts"]
  allergyDetailedNotes: string;       // "Severe edema to hazelnuts!"
  highlightAllergyInOrders: boolean;  // true
}
```

---

## Out of Scope
- Automated recipe cross-verification logic during order entry — covered in [F-043].
- Allergen passport read-only presentation card in client profile — covered in [F-068].

---

## Technical Notes
- Stored in SQLite `clients` table under: `allergens_json TEXT`, `allergy_notes TEXT`, `highlight_allergy_in_orders INTEGER`.

---

## Related
- [`[F-043] In-Order Quick Client Picker & Allergen Safety Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md)
- [`[F-068] Medical Allergen Safety Passport & Culinary Cross-Contamination Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-068-medical-allergen-safety-passport.md)
- [`[F-017] Allergen Safety Tagging & Shelf-Life Manager`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-017-allergen-safety-shelflife-manager.md)
- [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
