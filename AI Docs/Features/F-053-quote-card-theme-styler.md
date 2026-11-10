# [F-053] «Визуальные стили оформления и быстрое конфигурирование карточки сметы» (Quote Card Visual Themes & Custom Styler Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.2 (Max Messenger PNG Client Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 4.2 (Order Details & Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 2.2 (Dessert Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)

---

## Intent
Enables confectioners to instantly switch curated visual design themes (Powder Rose, Minimalist, Craft Warm) in 1 tap and tailor visibility of individual quote sections (decor breakdown, weight buffer disclaimer, SBP bank credentials) to match specific customer preferences and celebration types.

---

## Flow

**Trigger:** Baker taps any theme segment chip (`[✨ Powder Rose]`, `[ Минимал ]`, `[Craft]`) or taps the quick settings icon `[ ⚙️ Стиль ]` in the modal header of [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md).

**Happy Path (Switching Themes and Configuring Blocks):**
1. **User:** opens the quote generator modal for wedding cake order ORD-089 and views the default "Powder Rose" theme.
2. **User:** taps the `[ Минимал ]` chip in the top theme switcher bar.
3. **System:** instantly (<16 ms, 60 fps) swaps CSS/theme tokens on the quote canvas: background switches to clean high-contrast monochrome, dividers become graphite gray, and typography updates to modern geometric sans-serif (Inter).
4. **User:** taps the `[ ⚙️ Стиль ]` gear icon in the top-right corner of the modal header.
5. **System:** smoothly presents a bottom sheet (`BottomSheetStyler`) featuring modular switches:
   - *"Show decor and candle breakdown"* (enabled);
   - *"Show handmade weight variance buffer (±150 g)"* (enabled);
   - *"Show text SBP credentials below QR code"* (enabled);
   - *"Color accent"* (palette of 4 high-contrast accessible presets).
6. **User:** toggles off *"Show decor and candle breakdown"*, intending to present the client with a unified final cake price without disclosing individual decor item costs.
7. **System:** dynamically collapses the decor line item on the canvas, merging its cost into the base price row and smoothly recalculating the vertical flex grid layout.
8. **User:** swipes down to dismiss the bottom sheet; the system persists the active styling configuration for the active sharing session.

**Error Paths:**
- Custom font loading glitch (e.g. offline cold boot) → System: gracefully falls back to local system typography (`serif` for Powder Rose, `sans-serif` for Minimal) with zero layout disruption.
- Missing optional data in order (e.g. no decor or delivery address) → System: disables corresponding toggles in the style sheet with caption *"Not specified in order"* and automatically hides empty blocks from the canvas.
- Attempt to hide mandatory transit safety disclaimer → System: disables the toggle with locked state, protecting the baker from transport liability disputes.

**Post-conditions:**
- Quote canvas layout and typography are updated and ready for high-resolution PNG compilation.
- Active theme preferences (`activeTheme`, `stylerFlags`) are retained in the modal screen state.

---

## Preconditions
- Screen [quote-preview.tsx](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md) is mounted with a valid `QuoteCardModel` payload.

---

## Acceptance Criteria
- [ ] **AC-1 (Theme Switch Latency):** Switching between `powder_rose`, `minimalist_dark`, `minimalist_light`, and `craft_warm` executes without UI stutter or flickering ($\le 16$ ms).
- [ ] **AC-2 (Visual Palette Isolation):** Each theme adheres strictly to its design tokens:
  - `powder_rose`: soft pastel pink hues (`#FFF5F5` / `#FED7E2`), warm gold dividers (`#D69E2E`), serif typography (Cormorant/Playfair);
  - `minimalist_dark / minimalist_light`: stark monochrome palette (`#171923` / `#FFFFFF`), 1px contrast borders, geometric Inter typography;
  - `craft_warm`: artisanal craft paper shades (`#F7FAFC` / `#ED8936`), espresso chocolate accents (`#7B341E`).
- [ ] **AC-3 (Dynamic Decor Itemization Toggle):** When the decor toggle is disabled, the decor breakdown row is hidden from the canvas while `totalPriceRub` remains constant.
- [ ] **AC-4 (Weight Buffer Toggle):** Toggling off the weight tolerance note hides `(1.85 - 2.15 kg buffer)` and preserves the nominal `2.0 kg` display.
- [ ] **AC-5 (Ergonomic Touch Targets):** All switches and color swatches inside the style sheet feature touch target sizes $\ge 48 \times 48$ dp.
- [ ] **AC-6 (Empty State Handling):** If an order has zero decor (`decorPriceRub === 0`), the decor row is omitted regardless of switch status.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
- Top theme switcher segment bar:
  `flex-row items-center px-4 py-2 gap-2 bg-neutral-100 dark:bg-neutral-800 border-b border-neutral-200 dark:border-neutral-700`.
  - Filter chips: `[✨ Powder Rose]`, `[ Минимал ]`, `[Craft]` with 2px active border accent and checkmark icon.
- Style configuration trigger:
  `w-11 h-11 rounded-full items-center justify-center bg-white dark:bg-neutral-800 active:bg-neutral-200 shadow-sm`.
- Style Bottom Sheet (`BottomSheetStyler`):
  - Backdrop overlay `bg-black/40 backdrop-blur-sm`;
  - Sheet container `rounded-t-3xl p-5 bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-800`;
  - Title: *"Quote Display Preferences"*;
  - List of toggles accompanied by explanatory subtitles.

---

## Data Contract

```typescript
export type QuoteThemeType = 'powder_rose' | 'minimalist_dark' | 'minimalist_light' | 'craft_warm';

export interface QuoteStylerOptions {
  theme: QuoteThemeType;
  includeDecorBreakdown: boolean;
  includeWeightBufferNotice: boolean;
  includeSbpDetails: boolean;
  accentColorHex?: string;
}

export interface UpdateThemeRequest {
  targetTheme: QuoteThemeType;
}

export interface UpdateStylerOptionsRequest {
  options: Partial<QuoteStylerOptions>;
}

export interface QuoteStylerStateResponse {
  currentTheme: QuoteThemeType;
  activeOptions: QuoteStylerOptions;
  isCustomized: boolean;
}
```

---

## Out of Scope
- Free-form drag-and-drop canvas layout editor — deliberately excluded to preserve rapid 1-tap quote generation.
- Importing arbitrary external user fonts (TTF/OTF) from device filesystem — constrained to 3 optimized, pre-bundled typography families.

---

## Technical Notes
- Fonts are bundled directly within application assets (`assets/fonts/`), guaranteeing offline rendering reliability without internet connectivity.
- Component visibility toggles utilize conditional React rendering while preserving fixed aspect ratio canvas bounds (4:5).

---

## Related
- [`[F-007] Dual Pricing & Weight Tolerance Breakdown`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md)
- [`[F-047] Instant One-Tap Order-to-Max Estimate Compiler & Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-047-order-to-max-quote-compiler-bridge.md)
- [`[F-054] High-Res On-Device PNG ViewShot Renderer & Max Share Sheet`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-054-quote-viewshot-png-max-share.md)
- [quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
