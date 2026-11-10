# [F-076] «Профиль гастрономических предпочтений, вкусовых табу и персональных пожеланий по десертам» (Gastronomic Preferences, Taste Dislikes & Custom Confectionery Notes)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 6.2 (Client Detailed Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [Screen 4.2 (Order Checkout Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 2.2 (Dessert Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)

---

## Intent
Enables the confectioner to document the customer's favorite cake fillings, berry layers, and culinary taboos (sweetness level preferences, fondant dislikes, desire for fresh botanical decor) to deliver personalized client care, streamline recipe discussions during order intake, and stimulate repeat orders.

---

## Flow

**Trigger:** Baker selects filling chips or types culinary notes in Section 4 "❤️ Taste Preferences" on [Screen 6.3].

**Happy Path (Capturing Taste Preferences):**
1. **User:** taps chips for signature fillings: `[ ✓ Мусс манго ]` and `[ ✓ Малина ]`.
2. **System:** tints chips in primary accent color and updates `favoriteDesserts` state.
3. **User:** types into the "Sweetness & Decor Notes" field: *"Less sugar, no fondant, prefers fresh berries and rosemary"*.
4. **User:** taps `[ 💾 Сохранить ]`.
5. **System:** writes records into SQLite. When opening [Screen 6.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md) or picking this customer on [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), the confectioner is presented with bespoke flavor suggestions.

**Error Paths:**
- Note text exceeds 500 characters $\rightarrow$ System: halts typing with counter feedback `500/500`.
- Clearing all chips $\rightarrow$ System: saves an empty preferences array gracefully.

**Post-conditions:**
- Gastronomic profile is updated in local SQLite storage.
- Customer receives tailored offerings without having to reiterate past culinary dislikes.

---

## Preconditions
- Screen 6.3 is mounted.

---

## Acceptance Criteria
- [ ] **AC-1 (Quick Filling Chips):** Preset chips: `Mango Mousse`, `Raspberry`, `Chocolate`, `Caramel`, `Pistachio` with touch zones $\ge 48 \times 48$ dp.
- [ ] **AC-2 (Decor & Taboo Notes Field):** Multiline text field supporting up to 500 characters.
- [ ] **AC-3 (Client Dossier Sync):** Preserved preferences appear in the gastronomic section of [Screen 6.2] ([F-069]).
- [ ] **AC-4 (Order Form Hints):** Tastes and dietary desires display in the customer preview card during order checkout on [Screen 4.2].

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
- Section 4 "Taste Preferences":
  `mt-4 p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800`.
  - Header: `text-xs font-bold text-neutral-500 uppercase tracking-wider`.
  - Filling chips: `flex-row flex-wrap gap-2 mt-2`.
    - Inactive: `h-11 px-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-sm font-medium`.
    - Active: `bg-primary-600 text-white font-bold border-primary-700`.
  - Decor notes: `min-h-[72px] p-2.5 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 mt-2 text-sm`.

---

## Data Contract

```typescript
export interface ClientGastronomicPreferencesDTO {
  clientId?: string;
  favoriteDesserts: string[];         // ["Mango Mousse", "Raspberry"]
  tasteDislikes: string;              // "Less sugar, no fondant"
}
```

---

## Out of Scope
- Read-only gastronomic dossier presentation card — covered in [F-069].
- Automated catalog recipe filtering by taste tags — covered in [F-044].

---

## Technical Notes
- Stored in SQLite `clients` table columns: `favorite_desserts_json TEXT`, `taste_dislikes_notes TEXT`.

---

## Related
- [`[F-069] Gastronomic Taste Preferences Dossier & Confectionery Notes`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-069-gastronomic-taste-preferences-dossier.md)
- [`[F-044] In-Order Dessert Selector, Recipe Sync & Guest Portion Sizer`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-044-in-order-dessert-selector-portion-calc.md)
- [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
