# [F-045] «Конструктор индивидуального декора, надписи на торте и кондитерских допов» (Custom Cake Inscription, Decorative Themes & Accessories Configurator)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 4.2 (Order Details & Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Linked Screens:** [Screen 5.2 (Max Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md), [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)

---

## Intent
Enables the baker to capture explicit customer cake personalization requirements (chocolate plaque inscription with character limits, color styling palette) and add confectionery accessories (candles, acrylic toppers, chocolate spheres, fresh berries) in one tap with automatic cost inclusion into the order total and customer quote.

---

## Flow

**Trigger:** The baker taps the «🎨 Custom Decor & Requests» section, enters the cake inscription text, or selects decor accessory chips.

**Happy Path (Configuring greeting message and adding candles with topper):**
1. **User:** taps the «Надпись на шоколаде» field on [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md).
2. **System:** opens native keyboard and activates the character counter `[ 0 / 40 ]`.
3. **User:** types: *«С днем рождения, София!»*.
4. **System:** validates string length (23 characters), turns counter to gentle green, and highlights spelling.
5. **User:** selects color theme chips: `[ 🌸 Пастельно-розовый ]` and `[ ✨ Золотые брызги ]`.
6. **User:** taps accessory chips in the decor catalog:
   - `[ + Acrylic Topper (350 ₽) ]`;
   - `[ + Candle Set (150 ₽) ]`.
7. **System:** toggles chips into active contrast state, tallies accessory costs ($350 + 150 = 500.00$ ₽), and triggers a haptic click.
8. **User:** fills in complex handmade decor field: *«Hand-sculpted chocolate bear — 800 ₽»*.
9. **System:** updates total decor line to «Стоимость декора: 1 300.00 ₽», adds it to base cake cost ($4,000.00$ ₽), and updates order grand total to **`5,300.00 ₽`** with automatic 50% deposit recalculation ($2,650.00$ ₽).

**Error Paths:**
- Inscription exceeds 40 characters → text entry is clamped, counter flashes amber with tip: *«Максимум 40 символов для стандартной шоколадной таблички 7–9 см»*.
- Negative decor price input → input sanitizer resets value to 0.
- Blank inscription field → inscription remains optional; omits inscription line from the client quote preview [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md).

**Post-conditions:**
- `OrderDetail` model persists `cakeInscription`, `colorPalette`, `decorPriceRub`, and `decorItems`.
- Selected decor items serialize seamlessly for graphic quote rendering in Max ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)).

---

## Preconditions
- Order editor is open in create or edit mode.

---

## Acceptance Criteria
- [ ] **AC-1 (Inscription Length Validation):** Chocolate plaque inscription field strictly restricts input to $40$ characters with a visual counter.
- [ ] **AC-2 (Interactive Accessory Chips):** Tapping accessory chips (`topper`, `candles`, `spheres`, `berry wreath`) adds their unit price to the order total in real time ($<5$ ms).
- [ ] **AC-3 (Edit State Preservation):** Re-opening a previously saved order correctly re-activates all selected accessory chips with their respective unit prices.
- [ ] **AC-4 (Custom Handcraft Decor Input):** Baker can provide free-form text descriptions for bespoke modeling/isomalt work and manually assign custom pricing.
- [ ] **AC-5 (Color Palette Presets):** Provides one-tap color theme chips (`Pastel`, `Chocolate`, `Gold`, `Vibrant`) alongside custom text color notes.
- [ ] **AC-6 (Kitchen Ergonomics):** All accessory chips and switches maintain minimum touch targets of $44$ dp height and $\ge 48$ dp width.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- Custom Decor & Add-ons Box:
  `bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 mt-3`.
  - Accessory chips (unselected):
    `bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 px-3 py-2 rounded-xl text-xs font-medium text-neutral-700 dark:text-neutral-300 active:scale-95`.
  - Accessory chips (selected):
    `bg-primary-50 dark:bg-primary-950/40 border border-primary-500 text-primary-700 dark:text-primary-300 font-bold`.
- Inscription & Wishes Section:
  `mt-3 flex-col gap-2`.
  - Text input: `h-12 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl px-3 text-sm`.
  - Counter label: `text-xs text-right text-neutral-400 font-mono`.

---

## Data Contract

```typescript
export interface DecorAddonItem {
  id: string;                         // 'topper_acrylic' | 'candles_set' | 'choco_spheres' | 'custom'
  title: string;                      // "Acrylic Topper"
  priceRub: number;                   // 350.00
  isSelected: boolean;
}

export interface CakePersonalizationDetails {
  cakeInscription?: string;           // «С днем рождения, София!»
  colorPalette?: string;              // "Pastel Pink, Gold"
  specialWishesComment?: string;      // "No peanuts or hazelnuts!"
  selectedAddons: DecorAddonItem[];
  customDecorPriceRub: number;        // 800.00
  totalDecorPriceRub: number;         // 1300.00
}
```

---

## Out of Scope
- 3D font text manipulation or mesh curvature rendering.
- Direct Bluetooth printing to edible wafer paper printers.

---

## Technical Notes
- The 40-character limitation accommodates standard pastry chocolate plaque dimensions ($70$–$90$ mm diameter or $40 \times 80$ mm rectangle) piped with fine royal icing or cocoa butter cornet.

---

## Related
- [`[F-007] Dual Pricing & Weight Tolerance`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md)
- [`[F-013] Packaging Bundle Presets Manager`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets.md)
- `[Screen 4.2] Order Details Form`: [order-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)
- `[Screen 5.2] Max Quote Generator`: [quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
