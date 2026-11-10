# [F-068] «Медицинский аллерго-паспорт заказчика и превентивный контроль пищевой безопасности» (Medical Allergen Safety Passport & Culinary Cross-Contamination Guard)

> **Status:** ✅ MVP  
> **Date:** September 2026 (Updated: Preventive allergen blocker & hazard badge in dessert menu selector)  
> **Section:** Features  
> **Target Screen:** [Screen 6.2 (Customer Profile & History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 4.2 (Order Details Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 2.3 (Dessert Edit / Tech Card)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md), [Screen 5.1 (Hands-Free Kitchen Voice Terminal)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md), [Screen 5.2 (Customer Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)

---

## Intent
Prevents severe anaphylactic episodes and accidental cross-contamination of pastry utensils by highlighting verified medical restrictions (peanuts, dairy, gluten, berries) directly inside customer dossiers, automatically passing safety constraints into active order creation and enforcing proactive hazard badging and selection blocks in the dessert selector.

---

## Flow

**Trigger:** Opening a customer record on [Screen 6.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md) or initiating a new order for a customer with documented health limitations.

**Happy Path 1 (Viewing Allergen Passport in Dossier):**
1. **User:** views customer dossier for «Анна Смирнова».
2. **System:** checks client attributes and finds `hasAllergies = true` with active array `allergensList = [ "Арахис", "Фундук" ]`.
3. **System:** renders the prominent *«ЗДОРОВЬЕ И АЛЛЕРГИИ (КРИТИЧЕСКИ ВАЖНО)»* card with an amber-red border and pulsing `AlertTriangle` icon.
4. **System:** displays distinct allergen chips alongside pastry handling guidelines: *«Строго без орехов и следов на инвентаре!»*.

**Happy Path 2 (Preventive Dessert Blocker in Order Form Screen 4.2):**
1. **User:** taps `[ 🎂 Оформить новый заказ ]` in the sticky footer.
2. **System:** passes `allergensList` into [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md).
3. **User:** opens catalog dessert selector.
4. **System:** compares client allergens with recipe ingredient allergens.
5. **System:** dessert options containing conflicting ingredients (e.g. «Фундучный раф», «Сникерс») are highlighted with red borders and flagged with a bold badge:  
   `⛔ Hazardous Client Allergen! Contains: Hazelnuts`.
6. **User:** taps hazardous recipe $\rightarrow$ System: blocks direct insertion and presents a confirmation modal:  
   *«⚠️ Warning! Customer has a documented severe allergy to Hazelnuts. Are you sure you wish to include this item (e.g. ordered for other event guests)?»*.
7. **User:** taps `[ Отмена ]` $\rightarrow$ System: returns to catalog without adding the unsafe dessert.

**Error Paths:**
- Client record has no recorded allergies (`hasAllergies = false` or empty array) $\rightarrow$ System: renders a muted green compact badge: *«Ограничений по здоровью не зафиксировано»*, avoiding visual clutter.
- Pastry chef attempts to delete/modify allergen flags while active orders are pending $\rightarrow$ System: triggers a safety confirmation modal requiring explicit acknowledgment.
- Unrecognized allergen string entered by user $\rightarrow$ System: captures it safely into `allergyDetailedNotes` free-text field ensuring no safety instruction is silently dropped.

**Post-conditions:**
- Pastry chef is explicitly guarded against utilizing prohibited bakery goods; hazardous options remain locked behind affirmative confirmation.

---

## Preconditions
- Customer dossier has stored values in `hasAllergies`, `allergensList`, or `allergyDetailedNotes`.

---

## Acceptance Criteria
- [ ] **AC-1 (High-Contrast Amber/Red Styling):** Active allergens trigger an `amber-500` / `red-500` bordered card with a minimum contrast ratio of 4.5:1 (WCAG AA).
- [ ] **AC-2 (Preventive Dessert Picker Flagging):** Catalog items containing client allergens receive a red hazard badge `⛔ Hazardous Client Allergen! Contains: [allergen]`.
- [ ] **AC-3 (Affirmative Double Confirmation):** Overriding a flagged dessert requires confirmation via modal with `[ Отмена ]` and `[ Добавить под мою ответственность ]` with `Heavy` haptics.
- [ ] **AC-4 (Workshop Handling Notes):** Content in `allergyDetailedNotes` is rendered beneath allergen chips in italicized font tagged *«Bakery Workshop Precautions»*.
- [ ] **AC-5 (Non-Alarming Empty State):** When no allergens are present, a calm slate-green label states *«Ограничений по здоровью не зафиксировано»*.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-profile-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)
- Safety Card Container:
  `p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-500/80 dark:border-amber-500/60 shadow-sm`.
- Section Header:
  `text-xs font-bold tracking-wider text-amber-900 dark:text-amber-300 uppercase flex items-center gap-1.5` (*«⚠️ HEALTH & ALLERGENS (SAFETY CRITICAL)»*).
- Allergen Chips List:
  `flex-row flex-wrap gap-1.5 mt-2`.
  - Chip: `px-2 py-0.5 rounded-lg bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-200 text-xs font-semibold border border-red-200 dark:border-red-800`.
- Handling Notes Box:
  `text-xs font-medium text-amber-950 dark:text-amber-100 mt-2 bg-amber-100/60 dark:bg-amber-900/40 p-2 rounded-xl border border-amber-300/40` (*«Строго без орехов и следов на инвентаре!»*).

Screen: [AI Docs/Screens/order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md) (Dessert Selector):
- Hazardous Card Badge:
  `mt-2 py-1 px-2 rounded-lg bg-red-600 text-white font-bold text-xs flex items-center gap-1`.

---

## Data Contract

```typescript
export interface ClientAllergenPassportModel {
  clientId: string;
  hasAllergies: boolean;
  allergensList: string[]; // ["Peanuts", "Hazelnuts", "Gluten", "Dairy", "Strawberries", ...]
  allergyDetailedNotes?: string;
  lastVerifiedAt?: string; // ISO 8601
  severityLevel: 'mild' | 'moderate' | 'severe_anaphylaxis';
}

export interface DessertAllergenAudit {
  dessertId: string;
  dessertName: string;
  isHazardous: boolean;
  matchedAllergens: string[];
}
```

---

## Out of Scope
- Chemical lab testing of finished confectionery goods for micro-traces of allergens.
- Storing confidential governmental health records.

---

## Technical Notes
- Set intersection logic in memory:
  ```typescript
  const matched = dessert.allergens.filter(a => clientAllergens.includes(a));
  const isHazardous = matched.length > 0;
  ```
- To avoid accidental taps, card touch is guarded: `disabled={isHazardous}`, presenting `Alert.alert(...)` for manual override.

---

## Related
- [`[F-017] Allergen Safety Tagging & Shelf-Life Manager`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-017-allergen-safety-shelflife-manager.md)
- [`[F-043] In-Order Quick Client Picker & Allergen Safety Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md)
- [`[F-065] Client LTV Ledger, Loyalty Tier Badging & Allergen Warning Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-065-client-ltv-loyalty-tier-allergen-guard.md)
- [client-profile-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)
