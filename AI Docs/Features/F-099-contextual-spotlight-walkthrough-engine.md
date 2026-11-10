# [F-099] «Контекстный пошаговый Spotlight-тур и обучающие подсказки» (Contextual Spotlight Walkthrough Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 3.3 (Receipt Price Update)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quick-price-update-screen.md), [Screen 5.2 (Max Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 0.3 (Help Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/feature-help-hub-screen.md), [Screen 1.1 (Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Delivers lightweight interactive learning-by-doing directly within production screens using a soft spotlight overlay, cut-out bounding box, and contextual tooltips that can be dismissed at any moment with a single tap.

---

## Flow

**Trigger:** Launching an interactive guide from Screen 0.3 or first visit to a complex screen with tooltips enabled.

**Happy Path:**
1. **User:** launches the interactive costing walkthrough.
2. **System:** dims the background with `rgba(0, 0, 0, 0.65)` and focuses a cut-out on the "+ Add Sub-Recipe" button.
3. **System:** displays a tooltip: *"Step 1: Add a sponge or cream. Baking shrinkage and waste are calculated automatically!"*.
4. **User:** taps `[ Далее ➔ ]`.
5. **System:** smoothly transitions the spotlight cut-out to the packaging selector.
6. **User:** taps `[ Далее ➔ ]`.
7. **System:** highlights the sticky footer profit slider: *"Step 3: Adjust the target margin slider to see net baker take-home pay"*.
8. **User:** taps `[ Завершить обучение 🎉 ]`.
9. **System:** records the completion in `MMKV` and unlocks regular workspace interaction.

**Error Paths:**
- Tap outside tooltip $\rightarrow$ System: closes walkthrough gracefully.
- Screen resize / rotation $\rightarrow$ System: recalculates element layout coordinates via `.measureInWindow()`.

**Post-conditions:**
- Walkthrough state recorded to prevent repetitive unprompted overlays.

---

## Preconditions
- The target screen is mounted and coordinates are measured.

---

## Acceptance Criteria
- [ ] **AC-1 (Non-blocking Target):** Highlighted target element remains clickable.
- [ ] **AC-2 (1-Tap Dismissal):** Tapping outside or the skip button closes the overlay in $<150$ ms.
- [ ] **AC-3 (Auto-scroll):** Smooth auto-scrolls down to elements located below the fold before highlighting.
- [ ] **AC-4 (Morphing Transition):** Smooth cut-out animation between tour steps.
- [ ] **AC-5 (Settings Guard):** Disabled when `showContextualTooltips = false`.

---

## UI / UX Behavior
Screen: `ai_docs/screens/dessert-calculator-screen.md`
- Cut-out frame: `border-2 border-amber-400 animate-pulse` with rounded corners.
- Tooltip card: high-contrast dark graphite card `bg-neutral-900 border border-amber-500/30`.

---

## Data Contract

```typescript
export interface SpotlightStepDefinition {
  targetElementKey: string;
  stepNumber: number;
  totalSteps: number;
  title: string;
  instructionText: string;
  placement: 'top' | 'bottom' | 'center';
  actionLabel?: string;
}
```

---

## Out of Scope
- Forcing users to complete all steps without a cancel option.
- Voice readout of tooltip content.

---

## Technical Notes
- Implemented via `react-native-reanimated` canvas clip rect or `react-native-walkthrough-tooltip`.

---

## Related
- `ai_docs/screens/feature-help-hub-screen.md`
- `ai_docs/screens/dessert-calculator-screen.md`
- `[F-098] Tutorial Replay & On-Demand Help Hub`
- `[F-100] Interactive Sandbox Demo Dessert Walkthrough`
