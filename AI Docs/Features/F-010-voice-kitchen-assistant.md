# [F-010] «Hands-Free Кухня: Голосовой ассистент кондитера» (Hands-Free Kitchen: Pastry Voice Assistant)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Hands-Free Terminal ([Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)), Onboarding Setup ([Screen 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)), Bakery Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md))  
> **Platforms:** Android / iOS  
> **Priority:** High (Core technological differentiator of the product)

---

## Intent
Enables pastry chefs to control recipe calculations, add ingredients, run timers, and scale pans purely by voice from up to 1.5 meters away, keeping touchscreen glass pristine and flour-free during active baking.

---

## Flow

**Trigger:** Baker taps the microphone icon on Dashboard ([Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)), in Dessert Calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)), or tests voice during the Onboarding Wizard ([F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)).

**Happy Path:**
1. **System:** activates `expo-keep-awake`, initializes STT, plays a soft audio chime, and displays *«Слушаю...»*.
2. **User:** speaks a command (e.g., *«Добавь маскарпоне 400 грамм»*).
3. **System:** transcribes audio stream, identifies intent (`ADD_INGREDIENT`), entity (*«маскарпоне»*), and weight (`400 g`).
4. **System:** runs fuzzy matching against local SQLite `ingredients` table and calculates unit food cost.
5. **System:** appends row to active recipe, updates total display, and confirms via TTS ($\le 2$ sec): *«Добавила маскарпоне, 400 грамм. Плюс 336 рублей»*.
6. **User:** speaks exit command: *«Стоп режим»* (or taps `[ 🛑 СТОП РЕЖИМ ]`).
7. **System:** turns off microphone, deactivates Keep-Awake, and returns to standard recipe calculator view.

**Error Paths:**
- Ingredient not found in Pantry → assistant queries: *«Tonka beans not found in pantry. Add with zero cost?»* (creates temporary line if confirmed).
- High ambient mixer noise prevents recognition → error chime + prompt: *«Could not hear clearly. Please repeat»*, session stays alive.
- Erroneous item added → baker commands *«Undo last»* → system removes the prior row and speaks updated total.
- Network unavailable → falls back to on-device offline STT engine.

**Post-conditions:**
- Spoken items and recalculated weights committed to open dessert card.
- Keep-Awake released upon mode exit.

---

## Preconditions
- Microphone access permission granted (`RECORD_AUDIO`).
- Device positioned within 0.5–1.5 meters from preparation counter.

---

## Acceptance Criteria
- [ ] **AC-1:** Screen remains illuminated (Keep-Awake active) until explicit mode dismissal.
- [ ] **AC-2:** Supports core voice intents: `ADD_INGREDIENT`, `SCALE_FORM`, `GET_TOTAL_COST`, `REMOVE_LAST`, `SET_TIMER`, `STOP_MODE`.
- [ ] **AC-3:** Command recognition accuracy for format "[Item] [Weight] [Unit]" is $\ge 90\%$ in moderately noisy kitchens with `noisy_kitchen` filter enabled.
- [ ] **AC-4:** End-of-speech to visual update and TTS start latency does not exceed $800$ ms.
- [ ] **AC-5:** Confirmation TTS spoken feedback is concise ($\le 2$–$3$ seconds).
- [ ] **AC-6:** Persistent oversized undo button `[ ↩️ UNDO LAST ]` ($\ge 56 \times 56$ dp) accessible at bottom of screen.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/hands-free-kitchen-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)
- High-contrast Dark Billboard UI readable from 1.5 meters.
- Dynamic waveform audio activity visualizer.
- Text echo banner highlighting parsed keywords.

---

## Data Contract

```typescript
export type VoiceIntentType = 
  | 'ADD_INGREDIENT'
  | 'SCALE_FORM'
  | 'GET_TOTAL_COST'
  | 'REMOVE_LAST'
  | 'SET_TIMER'
  | 'STOP_MODE';

export interface ParsedVoiceCommand {
  rawTranscript: string;
  intent: VoiceIntentType;
  entityName?: string;
  numericValue?: number;
  unit?: 'g' | 'kg' | 'ml' | 'l' | 'pcs' | 'cm' | 'min';
  confidence: number;
}
```

---

## Out of Scope
- Conversational chit-chat, jokes, or non-culinary queries.
- Paid cloud STT APIs (relies purely on native on-device capabilities).
- Camera shutter control by voice.

---

## Technical Notes
- STT engine: `expo-speech-recognition` using native system packages.
- TTS engine: `expo-speech` configured via preferences set on [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md).
- Keep-Awake: `expo-keep-awake`.

---

## Related
- [`[F-002] Bakery Setup Calibration Wizard & Seed Pantry`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)
- [`[F-010] Production Cost Presets & Baker Labor Rates`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets.md)
- [Screen 5.1: Hands-Free Kitchen Terminal](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)
- [Screen 7.1: Bakery Settings Hub](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
