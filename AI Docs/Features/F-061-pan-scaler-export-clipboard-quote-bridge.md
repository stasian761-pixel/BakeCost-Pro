# [F-061] «Экспорт пересчитанного рецепта в буфер обмена и передача веса в смету Max» (Scratchpad Clipboard Formatter & Max Quote Export Bridge)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.3 (Pan Dimension Scaling Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 5.2 (Max Messenger PNG Client Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Enables bakers to rapidly share converted ingredient yields via a clean, structured emoji-formatted text clipboard for instant pasting into messaging apps or culinary notes, while also providing a direct 1-tap handoff of scaled cake weight and dimensions into the Max client quote generator [Screen 5.2].

---

## Flow

**Trigger:** Tapping `[ 📋 Скопировать список ]` or `[ 💬 В смету Max ]` in the action bar on [Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md).

**Happy Path 1 (Copying Formatted List to OS Clipboard):**
1. **User:** completes scratchpad rescaling ($16 \rightarrow 22$ cm, $K = 1.8906$) and taps `[ 📋 Скопировать список ]`.
2. **System:** compiles a clean formatted message with emoji bullet points:
   ```text
   🎂 Pan Scaling: 16 cm ➔ 22 cm (×1.89)
   • Wheat Flour: 225 g
   • Granulated Sugar: 285 g
   • Eggs: 5.7 pcs (≈ 5 large C0 or 285g melange)
   • Butter 82%: 190 g
   • Baking Powder: 9.5 g
   ---
   Total Base Yield: ~995 g
   Crafted with BakeCost Pro
   ```
3. **System:** copies the compiled text string into the native system clipboard using `Clipboard.setStringAsync()`.
4. **System:** triggers `Haptics.notificationAsync(Success)` tactile feedback and renders a floating toast overlay: *«📋 Список пересчитанных ингредиентов скопирован»*.
5. **User:** switches to Telegram, WhatsApp, or Notes and pastes the structured recipe in 1 tap.

**Happy Path 2 (Exporting Scaled Base to Max Quote Generator):**
1. **User:** taps `[ 💬 В смету Max ]`.
2. **System:** extracts computed total base weight (995g) and target pan diameter (22 cm).
3. **System:** initiates router transition to [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md) passing query params: `app/quotes/preview?baseWeight=995&panDiameter=22`.
4. **System:** automatically populates the quote card canvas on Screen 5.2 with the adjusted cake weight.

**Error Paths:**
- Scratchpad table is empty when copy is pressed → System: blocks clipboard write, triggers warning haptics `Haptics.notificationAsync(Warning)`, and displays toast: *«Table is empty. Add at least one ingredient»*.
- Native OS clipboard is restricted by security sandbox → System: opens a fallback modal dialog containing text and a "Select All" button for manual user copying.

**Post-conditions:**
- Formatted recipe text resides in device clipboard, or the baker is transitioned to quote preview with populated cake weight parameters.

---

## Preconditions
- At least one ingredient row with non-zero weight exists in the scratchpad table [F-059](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-059-pan-scratchpad-smart-egg-converter.md).

---

## Acceptance Criteria
- [ ] **AC-1 (Clipboard Text Structure):** Clipboard payload contains header with pan sizes, multiplier $K$, bulleted items with quantities and units, egg guidance notes, and aggregate base weight.
- [ ] **AC-2 (Native Clipboard Dispatch):** Copying integrates with official Expo Clipboard API without UI freeze.
- [ ] **AC-3 (Haptic & Toast Feedback):** Successful copy fires `Success` vibration and renders a dismissible toast with a 2.5-second timeout.
- [ ] **AC-4 (Router Handoff to Screen 5.2):** Tapping `[ 💬 В смету Max ]` navigates to client quote preview passing scaled cake weight and dimensions in route params.
- [ ] **AC-5 (Empty State Safeguard):** Copy and quote buttons trigger user-friendly warning toasts if the table contains zero items.
- [ ] **AC-6 (Kitchen Touch Ergonomics):** Export action buttons maintain height $\ge 48$ dp and support active press scale effects `active:scale-[0.98]`.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/pan-scaler-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)
- Action Row Container:
  `flex-row gap-3 mt-1`.
  - Button "Copy Scaled List":
    `flex-1 py-3.5 px-4 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex-row items-center justify-center gap-2 active:bg-neutral-200`.
    - Text: `text-neutral-800 dark:text-neutral-200 font-bold text-sm`.
  - Button "To Max Quote":
    `flex-1 py-3.5 px-4 rounded-xl bg-orange-500/10 border border-orange-500/30 flex-row items-center justify-center gap-2 active:bg-orange-500/20`.
    - Text: `text-orange-600 dark:text-orange-400 font-bold text-sm`.

---

## Data Contract

```typescript
export interface ScaledListExportPayload {
  sourcePanDescription: string;       // "Circle 16 cm"
  targetPanDescription: string;       // "Circle 22 cm"
  scaleRatio: number;                 // 1.8906
  rows: Array<{
    name: string;
    scaledAmount: number;
    unit: string;
    eggNote?: string;
  }>;
  totalTargetWeightGrams: number;
}

export interface MaxQuoteHandoffParams {
  baseWeightGrams: number;
  panDiameterCm: number;
  sourceScreen: 'pan_scaler_5_3';
}
```

---

## Out of Scope
- Direct PDF export or thermal kitchen receipt printing — tool focuses on rapid clipboard messaging and graphic quote cards.
- Web deep link creation for online recipe viewer — sharing remains strictly local via structured text and card graphics.

---

## Technical Notes
- Text formatter handles locale-specific decimal separators and safely avoids markdown parser corruption across messaging apps.
- Native clipboard operation does not require internet connectivity, functioning 100% offline in kitchen environments.

---

## Related
- [`[F-054] High-Res On-Device PNG ViewShot Renderer & Max Share Sheet`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-054-quote-viewshot-png-max-share.md)
- [`[F-055] Structured Emojified Messenger Text Clipboard Generator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-055-quote-structured-text-clipboard.md)
- [`[F-059] Instant Ingredient Scratchpad & Smart Egg Grade Converter`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-059-pan-scratchpad-smart-egg-converter.md)
- [quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
- [pan-scaler-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)
