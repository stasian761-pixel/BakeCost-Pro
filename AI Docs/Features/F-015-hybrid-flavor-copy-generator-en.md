# [F-015] Hybrid Flavor Copy & Taste Storyteller

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Dessert Passport ([Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen-en.md)), Recipe Calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)), Quote Preview Generator ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md))  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Priority:** High (Compelling customer-facing taste description for messenger quotes)

---

## Intent
Enables pastry chefs to assemble an appetizing and sales-driven flavor profile description in 1 tap directly from linked recipe batch titles, quickly enrich it with single-tap culinary vocabulary chips ("Moist chiffon sponge", "Silky cream cheese frosting"), or dictate hands-free via speech-to-text for seamless inclusion in customer messaging quotes.

---

## Flow

**Trigger:** The pastry chef taps `[ ✨ Generate Description from Sub-Recipes ]`, taps the microphone icon `[ 🎙 ]`, or taps culinary suggestion chips located above the virtual keyboard on [Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen-en.md).

**Happy Path (Auto-Composition & Vocabulary Tagging):**
1. **User:** taps `[ ✨ Generate Description from Sub-Recipes ]`.
2. **System:** reads sub-recipe titles assigned to this dessert profile from [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) (e.g., *«Chocolate Chiffon Sponge»*, *«Cream Cheese Frosting 33%»*, *«Salted Caramel Filling»*, *«Roasted Peanuts»*).
3. **System:** formats them into a grammatically capitalized, flowing sentence:
   *«Chocolate chiffon sponge, cream cheese frosting 33%, salted caramel filling, and roasted peanuts.»*
4. **User:** taps suggestion chips `[ + Moist ]` and `[ + Crunchy Layer ]`.
5. **System:** inserts the chosen culinary descriptors at cursor position with automated whitespace and comma placement.
6. **User:** taps `[ 🎙 ]` and dictates: *«Infused with genuine Bourbon vanilla beans»*.
7. **System:** transcribes the speech via the offline STT engine [[F-010]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md) and appends it cleanly to the text block.
8. **User:** taps `[ Save ]`.
9. **System:** stores the flavor copy in `descriptionTaste`, rendering it in subsequent customer-facing quote summaries ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)).

**Error Paths:**
- Dessert has no sub-recipes linked yet in the calculator → `[ ✨ Generate Description from Sub-Recipes ]` triggers an informative tooltip: *«No sub-recipe batches linked yet. Configure recipe components in Screen 2.2 first»*, manual editing remains fully functional.
- Voice dictation fails due to mixer or kitchen background noise → mic icon pulses red, toast: *«Could not transcribe audio. Please speak closer to the microphone»*.
- Text length exceeds 500 characters → character counter turns amber, preventing oversized message blocks in messaging quotes.

**Post-conditions:**
- Text is saved in SQLite table `desserts` column `descriptionTaste`.
- When generating client quotes ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)), this description populates the «Layers & Flavors» section.

---

## Preconditions
- [Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen-en.md) is open in create or edit mode.

---

## Acceptance Criteria
- [ ] Tapping `[ ✨ Generate Description from Sub-Recipes ]` generates a grammatical description from recipe layers in $< 50$ ms.
- [ ] If $\ge 1$ sub-recipe exists in the calculator, auto-generate button is active; if 0 sub-recipes exist, button is disabled with an explanatory tooltip.
- [ ] TextArea supports multiline input up to 500 characters with a live countdown counter in the lower-right corner.
- [ ] Culinary chip toolbar includes essential descriptor tags: `[ + Moist ]`, `[ + Airy ]`, `[ + Silky Cream ]`, `[ + Crunchy Layer ]`, `[ + Berry Zing ]`, `[ + Spiced ]`.
- [ ] Tapping any chip injects text at the current cursor position with appropriate punctuation.
- [ ] Microphone button `[ 🎙 ]` starts speech transcription without dismissing the software keyboard.
- [ ] Persisted flavor copy synchronizes bidirectionally with the messenger quote generator ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)).

---

## UI / UX Behavior
Screen: [Screen 2.3 Dessert Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen-en.md)
- Grouped inside a card with the `🍓 Flavor Profile & Taste Copy for Quote` header.
- A circular $40 \times 40$ dp microphone button `[ 🎙 ]` sits in the upper-right corner.
- The `[ ✨ Generate Description from Sub-Recipes ]` button is placed directly below the text area.
- Below the button runs a horizontally scrolling chip ribbon styled with 16 dp border radiuses.

---

## Data Contract

```typescript
export interface CompileFlavorCopyParams {
  dessertId: string;
  subRecipeNames: string[];        // ['Chocolate Chiffon Sponge', 'Silky Cream Cheese', 'Salted Caramel']
  existingText?: string;
}

export interface CompileFlavorCopyResult {
  compiledText: string;            // 'Chocolate Chiffon Sponge, silky cream cheese, and salted caramel.'
  characterCount: number;
  subRecipesIncludedCount: number;
}
```

---

## Out of Scope
- Integrating paid third-party cloud LLM text generation APIs (sentence compilation is handled locally and deterministically for 100% offline autonomy).
- Cloud spell-checking APIs.

---

## Technical Notes
- Natural language joining is implemented using a lightweight, deterministic TypeScript string builder supporting Oxford commas and localized conjunctions (*«and»* / *«и»*).
- Voice dictation delegates to the offline on-device STT pipeline defined in [[F-010]](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md).

---

## Related
- [Screen 2.3 Dessert Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen-en.md)
- [Screen 2.2 Costing Calculator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)
- [Screen 5.2 Client Quote](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md)
- [F-010 Hands-Free Kitchen Voice Assistant](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md)
- [F-005 Composite Dessert Costing Engine](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine-en.md)
