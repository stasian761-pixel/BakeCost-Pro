# [F-049] «Высококонтрастный кухонный биллборд себестоимости и маржинальности 1.5м» (High-Contrast 1.5m Kitchen Cost & Margin Billboard (Kitchen HUD))

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.1 (Fullscreen «Hands-Free Кухня» Terminal)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 2.2 (Dessert Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)

---

## Intent
Provides a confectioner with constant, effortless visual control over active batch food cost, projected retail selling price, and target profit margin from a distance of up to 1.5 meters under bright bakery workshop lighting and kitchen steam through an ultra-high-contrast HUD billboard (32–44sp fonts, True OLED Dark Mode) without needing to touch or squint at the smartphone during active baking.

---

## Flow

**Trigger:** Any change in active batch composition on [Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md) (voice ingredient addition via [F-010](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md), touch or voice undo via [F-050](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-050-kitchen-emergency-touch-bar-undo.md), pan geometry scaling via [F-048](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-048-voice-pan-scaler-resizing.md), or asking *«How much does it cost?»*).

**Happy Path (Live cost monitoring during cake assembly):**
1. **User:** speaks command: *«Добавь маскарпоне 400 грамм»*.
2. **System:** computes item cost ($400\text{ g} \times 0.84\text{ ₽/g} = 336.00\text{ ₽}$) and commits it to the active session list.
3. **System:** reactively calculates cumulative production cost:
   $$Cost_{new} = Cost_{prev} + 336.00\text{ ₽} = 682.50\text{ ₽}$$
4. **System:** computes recommended retail selling price based on the bakery's target profit margin ($M = 63\%$, configured in [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)):
   $$Price_{rec} = \frac{Cost_{new}}{1 - M} = \frac{682.50}{1 - 0.63} \approx 1\,844.59\text{ ₽} \xrightarrow{\text{rounded}} 1\,850.00\text{ ₽}$$
5. **System:** updates high-visibility billboard numbers with a smooth animated odometer roll:
   - **FOOD COST:** `682.50 ₽` (amber-white $34$ sp monospaced typography);
   - **SELLING PRICE (63%):** `1 850.00 ₽` (neon emerald $42$ sp typography);
   - Physical summary: `Total: 4 items • 950 g`.
6. **User:** standing 1.5 meters away next to the planetary mixer, glances at the smartphone stand and instantly grasps accurate commercial numbers with zero touchscreen contact.

**Error Paths:**
- Ingredient added with unknown or zero price in Pantry → billboard renders totals with warning pill `[ ⚠️ +1 unpriced item ]` and audio warning *«Себестоимость неполная»*.
- Cost exceeds configured threshold or selling price drops below $30\%$ margin → indicator switches to coral warning hue `text-rose-400` accompanied by a brief haptic pulse.
- Large numeric values (wedding cakes over $100\,000$ ₽) → auto-scales font size down (from $42$ sp to $32$ sp) ensuring text remains on a single line without clipping.

**Post-conditions:**
- Commercial metrics are consistently synchronized with the mixing bowl contents.
- The baker avoids underpricing or working at a loss during fast-paced kitchen shifts.

---

## Preconditions
- «Hands-Free Кухня» terminal is active.
- Display keep-awake (`expo-keep-awake`) is engaged.

---

## Acceptance Criteria
- [ ] **AC-1 (1.5-Meter Legibility):** Selling price typography is rendered at $\ge 40$ sp and production cost at $\ge 32$ sp with monospaced tabular figures (`font-mono font-black`), eliminating horizontal layout shifts as numbers tick.
- [ ] **AC-2 (True OLED Contrast):** In dark mode, background color is pure black (`#000000`), ensuring maximum WCAG AAA contrast ratio ($\ge 7:1$) and battery conservation during prolonged keep-awake operation.
- [ ] **AC-3 (Reactive Repaint Latency):** Metric updates following any ingredient addition or deletion occur in under **$16$ ms** (60 FPS).
- [ ] **AC-4 (Profit Margin Formula Compliance):** Retail pricing is computed strictly via commercial pastry formula $Price = Cost / (1 - Margin\%)$, rather than cost-plus markup ($Cost \times (1 + Markup)$), preventing inadvertent margin dilution.
- [ ] **AC-5 (Batch Yield Metrics):** Billboard consistently shows secondary information including total batch weight in grams and total item count.
- [ ] **AC-6 (Voice Cost Inquiries):** Spoken phrases *«How much is it?»* or *«What is the total cost?»* trigger immediate voice feedback: *«Food cost is [X] rubles. Selling price is [Y] rubles at [M]% margin»*.

---

## UI / UX Behavior
Screen: [hands-free-kitchen-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)
- Billboard Widget:
  `w-full bg-neutral-950 border border-neutral-800 rounded-3xl p-5 my-2 flex-col items-center justify-center shadow-2xl`.
  - Cost Row:
    `text-neutral-400 text-sm font-semibold uppercase tracking-widest`.
    - Value: `text-white text-3xl font-black font-mono tracking-tight`.
  - Divider with margin chip:
    `w-full h-px bg-neutral-800 my-2`.
  - Price Row:
    `text-emerald-400 text-sm font-bold uppercase tracking-wider`.
    - Value: `text-emerald-400 text-4xl sm:text-5xl font-black font-mono tracking-tight drop-shadow-[0_0_12px_rgba(52,211,153,0.3)]`.

---

## Data Contract

```typescript
export interface KitchenBillboardState {
  rawCostRub: number;                 // 682.50
  targetMarginPercent: number;        // 63
  recommendedPriceRub: number;        // 1850.00
  totalWeightGrams: number;           // 950
  itemsCount: number;                 // 4
  hasUnpricedItems: boolean;          // false
  unpricedItemsCount: number;         // 0
  marginAlertLevel: 'optimal' | 'warning_low' | 'exceeded_cost';
}

export interface VoiceGetCostResponse {
  spokenSummary: string;              // "Food cost is 682 rubles. Selling price is 1850 rubles"
  rawCostRub: number;
  recommendedPriceRub: number;
  targetMarginPercent: number;
}
```

---

## Out of Scope
- Editing bakery overhead rates, labor wages, or taxes directly from the kitchen terminal (configured via profile [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)).
- Displaying historical multi-month expense charts on the kitchen billboard HUD (available in full calculator [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)).

---

## Technical Notes
- OLED Burn-In & Overheating Protection: While the display is continuously active, a subtle pixel-shift mechanism offsets layout coordinates by $1$–$2$ px every 5 minutes.
- Tabular numeric formatting utilizes OpenType feature `font-variant-numeric: tabular-nums` to ensure stable digit widths during live ticker animations.

---

## Related
- [`[F-006] Margin, Tax and Net Profit Simulator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-006-margin-tax-profit-simulator.md)
- [`[F-010] Hands-Free Kitchen: Pastry Voice Assistant`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md)
- [`[F-048] Voice-Driven Pan Geometry Rescaling`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-048-voice-pan-scaler-resizing.md)
- [Screen 5.1: Hands-Free Kitchen](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)
- [Screen 2.2: Dessert Calculator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)
