# [F-017] «Маркировка аллергенов и условий хранения» (Allergen Safety Tagging & Shelf-Life Manager)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Dessert Passport ([Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)), Quote Preview Generator ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)), Kitchen Production Board ([Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md))  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Priority:** High (Food safety, customer health warnings, and legal protection)

---

## Intent
Automates the tracking of critical confectionery food allergens (tree nuts, gluten, dairy/lactose, eggs, berries, honey) and certified food storage shelf-life conditions (temperatures $+2\dots+6^\circ\text{C}$, shelf life 48h / 72h / deep freeze) through rapid tap pills, shielding customer health while embedding regulatory safety disclaimers directly into client messaging quotes and kitchen order tickets.

---

## Flow

**Trigger:** The pastry chef taps allergen pills or selects a storage shelf-life preset within Sections «4. Allergen Warning Tags» and «5. Shelf Life & Storage Temperature» on [Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md).

**Happy Path (Tagging Allergens & Storage Rules):**
1. **User:** taps allergen chips `[ [🥜 Орехи ] ]`, `[ [🌾 Глютен ] ]`, and `[ [🥛 Лактоза ] ]`.
2. **System:** highlights selected pills with an amber warning accent, fires `selectionAsync()` haptic vibration, and adds allergen codes to the active state.
3. **User:** selects preset `[ [72 часа при +2...+6°C ] ]` under storage conditions.
4. **System:** sets `shelfLifeHours = 72`, `storageTempMin = 2`, `storageTempMax = 6`.
5. **User:** taps `[ Сохранить ]`.
6. **System:** persists data into SQLite. When generating client quote cards ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)), the app automatically injects:
   *«⚠️ Food Safety Disclaimer: Contains tree nuts, gluten, dairy. Keep refrigerated at +2...+6°C, consume within 72 hours.»*
7. **System:** on the kitchen kanban order card ([Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)), highlights an amber `🥜 Nuts` pill to eliminate cross-contamination during active bake prep.

**Error Paths:**
- Entering a custom shelf-life value of zero or negative hours → resets to the minimum regulatory floor of $24$ hours.
- Setting storage temperature higher than room temperature ($>+25^\circ\text{C}$) for perishable cream cakes → displays an advisory prompt: *«Кремовые десерты требуют хранения в холодильнике (+2...+6°C)»*.

**Post-conditions:**
- Allergens saved in SQLite `desserts` table column `allergens_json`.
- Client messaging quotes include clear food safety warnings.

---

## Preconditions
- [Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md) is open in create or edit mode.

---

## Acceptance Criteria
- [ ] Multi-selector supports 8 core food allergen categories: Tree Nuts, Gluten/Wheat, Dairy/Lactose, Eggs, Berries, Cocoa/Chocolate, Honey, plus `Vegan/Plant-based`.
- [ ] Tapping any allergen tag activates it with tactile haptic feedback and high-contrast color highlighting.
- [ ] Pre-configured standard confectionery storage presets:
  - `72h at +2...+6°C` (standard for cream cheese and buttercream cakes);
  - `48h at +2...+6°C` (custard creams and fresh uncut berries);
  - `120h at -18°C` (mousse entremets in deep freeze);
  - `Custom...` (manual hours and temperature range input).
- [ ] Active allergens and storage details populate the messaging quote generator ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)).
- [ ] If a customer CRM record has a recorded nut allergy, attaching a dessert tagged with `🥜 Tree Nuts` displays an immediate warning toast: *«Warning: Client has recorded nut allergy!»*.

---

## UI / UX Behavior
Screen: [Screen 2.3 Dessert Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)
- Section labeled `⚠️ Allergen Warning Tags (Included in Quote)`.
- Responsive chip grid with $44 \times 38$ dp touch targets:
  `[ [🥜 Орехи ] ] [ [🌾 Глютен ] ] [ [🥛 Лактоза ] ] [ [🥚 Eggs] ]`
  `[ 🍓 Berries  ]   [ 🍫 Cocoa ]    [ 🍯 Honey ]   [ 🌱 Vegan ]`
- Unselected pills display neutral slate styling; selected tags feature bold dark/amber fills with checkmark icons.

---

## Data Contract

```typescript
export type AllergenTag = 
  | 'nuts' 
  | 'gluten' 
  | 'lactose' 
  | 'eggs' 
  | 'berries' 
  | 'cocoa' 
  | 'honey' 
  | 'vegan';

export interface AllergenStorageConfig {
  allergens: AllergenTag[];
  shelfLifeHours: number;           // 72
  storageTempMin: number;           // 2
  storageTempMax: number;           // 6
  customStorageNote?: string;
}

export function formatSafetyDisclaimer(config: AllergenStorageConfig): string {
  const allergenLabels: Record<AllergenTag, string> = {
    nuts: 'tree nuts',
    gluten: 'gluten',
    lactose: 'dairy/lactose',
    eggs: 'eggs',
    berries: 'berries',
    cocoa: 'chocolate/cocoa',
    honey: 'honey',
    vegan: 'vegan formula'
  };
  
  const tagsStr = config.allergens.map(a => allergenLabels[a]).join(', ');
  return `⚠️ Contains: ${tagsStr || 'no major allergens'}. Keep refrigerated at +${config.storageTempMin}... +${config.storageTempMax}°C up to ${config.shelfLifeHours}h.`;
}
```

---

## Out of Scope
- Certified laboratory HACCP microbiology risk models.
- Automated sensor detection of airborne cross-contamination (baker remains responsible for accurate tagging).

---

## Technical Notes
- Allergen selections are stored in SQLite column `allergens_json` as serialized JSON `["nuts", "gluten", "lactose"]` for seamless forward-compatibility with future dietary additions.

---

## Related
- [Screen 2.3 Dessert Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)
- [Screen 5.2 Client Quote](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
- [Screen 4.1 Production Kanban](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- [F-007 Dual Pricing Breakdown & Weight Buffer](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md)
