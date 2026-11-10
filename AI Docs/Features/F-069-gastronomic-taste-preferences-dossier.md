# [F-069] «Гастрономический профиль вкусовых предпочтений и персональных кондитерских заметок» (Gastronomic Taste Preferences Dossier & Confectionery Notes)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 6.2 (Customer Profile & History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 4.2 (Order Details Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 2.2 (Dessert Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 6.3 (Create / Edit Client Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-63-create--edit-customer-card)

---

## Intent
Enables pastry chefs to maintain a structured gastronomic dossier for each client, preserving favorite cake fillings, berry compotes, texture desires, and culinary taboos (dislikes fondant, requests reduced sugar, artificial-dye-free) to formulate captivating personalized offers and foster supreme brand loyalty.

---

## Flow

**Trigger:** Reviewing the *«Flavor Preferences & Notes»* section on [Screen 6.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md) during an incoming phone inquiry or messenger consultation.

**Happy Path (Consulting and Applying Gastronomic Preferences):**
1. **User:** opens client dossier to discuss an upcoming cake order.
2. **System:** reads `favoriteDesserts` array and `tasteDislikes` string from SQLite.
3. **System:** presents the *«❤️ ВКУСОВЫЕ ПРЕДПОЧТЕНИЯ»* card with favorite fillings itemized as clean badges (*«Мусс манго-маракуйя»*, *«Малина»*).
4. **System:** renders specific confectionery preferences (*«Пожелания: Меньше сахара, не любит мастику»*).
5. **User:** effortlessly pitches dessert options aligned with client taste profiles, creating immediate delight.
6. **User:** taps `[ 🎂 Оформить новый заказ ]` $\rightarrow$ System: automatically populates taste notes into the design and recipe commentary block on [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md).

**Error Paths:**
- Client record has empty preferences $\rightarrow$ System: presents an unobtrusive invitation: *«Вкусовые предпочтения пока не указаны. Добавьте любимые начинки клиента через кнопку «Изменить»*.
- Abnormally long list of favorite items ($>5$ items) $\rightarrow$ System: wraps them into a clean multi-line flex container without disrupting screen vertical hierarchy.
- Text note contains Unicode emojis or special punctuation $\rightarrow$ System: renders all characters flawlessly without encoding distortion.

**Post-conditions:**
- The baker retains full gastronomic context without having to search through fragmented chat histories.

---

## Preconditions
- Customer profile opened on [Screen 6.2].

---

## Acceptance Criteria
- [ ] **AC-1 (Favorite Flavors Itemization):** Items in `favoriteDesserts` render as distinct badge tags prefixed with a heart or pastry icon.
- [ ] **AC-2 (Clear Likes vs Taboos Distinction):** Favorites and taboos (dislikes) are visually segregated on distinct lines with prominent labels (`Favorite Fillings:` and `Specific Requests:`).
- [ ] **AC-3 (Kitchen UI Typography):** Font sizes across preferences remain at least 14 sp for comfortable reading on kitchen tablet stands.
- [ ] **AC-4 (Order Form Propagation):** Tapping order creation makes taste preferences available in the order commentary area for baker guidance during kitchen assembly.
- [ ] **AC-5 (Graceful Empty State):** When no preferences exist, a discrete placeholder preserves layout stability.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-profile-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)
- Section Container:
  `p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800`.
- Section Header:
  `text-xs font-bold tracking-wider text-neutral-500 uppercase flex items-center gap-1.5` (*«❤️ ВКУСОВЫЕ ПРЕДПОЧТЕНИЯ»*).
- Favorite Flavors Row:
  `text-sm font-semibold text-neutral-800 dark:text-neutral-200 mt-2 flex items-center gap-1` (*«• Favorite Fillings: Mango-passion mousse, raspberry»*).
- Taboos & Notes Row:
  `text-sm text-neutral-600 dark:text-neutral-400 mt-1 flex items-center gap-1` (*«• Specific Requests: Less sugar, dislikes fondant»*).

---

## Data Contract

```typescript
export interface ClientTastePreferencesModel {
  clientId: string;
  favoriteDesserts: string[];       // [«Мусс манго-маракуйя», «Малина», "Red Velvet"]
  tasteDislikes?: string;           // "Less sugar, dislikes fondant, cream-cheese only"
  texturePreferences?: string;      // "Airy mousse, crunchy praline layer"
  decorPreferences?: string;        // "Minimalist, fresh flowers, no artificial food colorings"
  updatedAt: string;                // ISO 8601
}
```

---

## Out of Scope
- Inline direct editing on Screen 6.2 in read mode (modifications take place in form [Screen 6.3]).
- Automated AI computer vision flavor generation from user food photos.

---

## Technical Notes
- Stored in SQLite `clients` table under `favorite_desserts_json TEXT` and `taste_dislikes TEXT`.
- 100% offline, zero network roundtrips required.

---

## Related
- [`[F-015] Hybrid Flavor Copy & Taste Storyteller`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-015-hybrid-flavor-copy-generator.md)
- [`[F-044] In-Order Dessert Selector, Recipe Sync & Guest Portion Sizer`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-044-in-order-dessert-selector-portion-calc.md)
- [client-profile-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)
