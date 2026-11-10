# [F-050] «Экстренная кухонная сенсорная панель и тактильная отмена Haptic Undo» (Emergency Kitchen Touch Bar & Multi-Level Haptic Undo (Kitchen Emergency Bar))

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.1 (Fullscreen «Hands-Free Кухня» Terminal)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)

---

## Intent
Provides a confectioner with an ergonomic, oversized physical bottom bar ($\ge 56$ dp touch targets) for instant single-tap undo of speech recognition mistakes using a knuckle, wrist, or gloved hand with heavy haptic feedback, temporary microphone muting, and safe termination of kitchen terminal sessions without data loss.

---

## Flow

**Trigger:** The baker mispronounces an item, speech recognition errs due to oven background noise, or an urgent phone call arrives. User speaks *«Отмени последнее»* / *«Go back»* or taps buttons `[ ↩️ ОТМЕНИТЬ ПОСЛЕДНЕЕ ]`, `[ ⏸ Пауза ]`, or `[ 🛑 ЗАВЕРШИТЬ РЕЖИМ КУХНИ (СТОП) ]` on [Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md).

**Happy Path (Emergency undo of mistakenly added ingredient):**
1. **User:** accidentally speaks *«Добавь шоколад 500 грамм»* instead of $50$ grams.
2. **System:** appends «Шоколад темный 54% 500 г — 450.00 ₽», drastically inflating production cost.
3. **User:** noticing the error on the HUD billboard ([F-049](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-049-kitchen-billboard-cost-monitor.md)), strikes the oversized `[ ↩️ ОТМЕНИТЬ ПОСЛЕДНЕЕ ]` button with a knuckle without drying messy hands (or utters *«Отмени последнее»*).
4. **System:** pops the most recent mutation from the session's LIFO `undoStack`.
5. **System:** removes the incorrect chocolate row from the session registry.
6. **System:** reactively subtracts $500$ g from total weight and $450.00$ ₽ from raw cost and retail price on the billboard.
7. **System:** fires a heavy hardware haptic pulse (`Haptics.impactAsync(ImpactFeedbackStyle.Heavy)`) and speaks concise audio feedback ($\le 1.5$ sec):
   *«Chocolate removed. Minus 450 rubles»*.
8. **System:** temporarily displays a $4$-second floating `[ ↪️ Вернуть (Redo) ]` chip in case the tap was inadvertent.
9. **User:** speaks corrected command: *«Добавь шоколад 50 грамм»*.

**Happy Path (Temporary microphone pause and clean exit):**
1. **User:** receives incoming phone call → taps `[ ⏸ Пауза ]` in top status bar or says *«Пауза»*.
2. **System:** mutes audio input, status switches to *«ПАУЗА (МИКРОФОН ВЫКЛ)»*, keep-awake preserves screen illumination.
3. **User:** finishes phone call and taps `[ ▶️ Слушать ]` → terminal resumes speech listening with pleasant audio chime.
4. **User:** completes cake assembly and taps `[ 🛑 ЗАВЕРШИТЬ РЕЖИМ КУХНИ (СТОП) ]`.
5. **System:** tears down STT listener, releases `expo-keep-awake`, atomically commits recipe state to SQLite, and returns to the calling screen ([Dashboard 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md) or [Calculator 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)).

**Error Paths:**
- Pressing `[ ↩️ ОТМЕНИТЬ ПОСЛЕДНЕЕ ]` with zero ingredients added → button remains disabled (`opacity-40`), emitting a soft warning haptic buzz `NotificationFeedbackType.Warning` and toast *«Список пуст. Нечего отменять»*.
- Rapid double-tap bounce (flour-covered finger or gloved hand tremor) → Kitchen Tap Guard ($400$ ms hardware debounce) activates a visual cooldown lock (`pointer-events: none`, `opacity-60`), strictly preventing accidental purging of 2–3 ingredient rows consecutively.
- High-frequency successive taps ($> 2$ taps/sec) → system emits warning audio click and throttles deletion, keeping the floating `[ ↪️ Вернуть (Redo) ]` recovery button available for 5 seconds.
- Hardware haptic motor failure → undo executes cleanly with graphic transition and voice feedback intact.

**Post-conditions:**
- Erroneous data popped from memory strictly one single item per deliberate tap.
- Commercial costs on billboard refreshed.
- Total baker control maintained even with gloved or flour-coated hands.

---

## Preconditions
- «Hands-Free Кухня» terminal is active.
- At least one recorded operation exists in `undoStack`.

---

## Acceptance Criteria
- [ ] **AC-1 (Kitchen Touch Target Dimensions):** All primary touch buttons (`[ ↩️ ОТМЕНИТЬ ПОСЛЕДНЕЕ ]`, `[ 💬 GENERATE QUOTE ]`, `[ 🛑 ЗАВЕРШИТЬ РЕЖИМ КУХНИ (СТОП) ]`) feature minimum vertical heights of **$56$ dp** and widths of **$120$ dp**.
- [ ] **AC-2 (Undo Stack Capacity):** The `undoStack` preserves up to **$10$ consecutive session actions** (ingredient addition, pan rescaling, manual row deletion).
- [ ] **AC-3 (Hardware Haptic Confirmation):** Every undo tap fires a `Heavy Impact` vibration pulse ($\sim 40$ ms), providing visceral feedback without requiring visual confirmation.
- [ ] **AC-4 (Hardware Kitchen Tap Guard 400ms):** Undo action incorporates a rigorous debounce lock: upon first tap, the button enters a $400$ ms cooldown (`pointer-events: none`, dimmed state), preventing inadvertent double-deletions from accidental contact bounces.
- [ ] **AC-5 (Voice & Touch Parity):** Spoken phrase *«Отмени последнее»* and physical button tap execute the identical deterministic Zustand state mutation `popLastSessionItem()`.
- [ ] **AC-6 (Safe Exit Persistence):** Tapping `[ 🛑 ЗАВЕРШИТЬ РЕЖИМ КУХНИ (СТОП) ]` saves all session items and timers to local SQLite storage before teardown, preventing data loss.
- [ ] **AC-7 (Instant Redo Recovery Window):** Whenever an undo occurs, a floating `[ ↪️ Вернуть (Redo) ]` pill remains visible for $5$ seconds to restore the removed item in 1 tap if triggered by mistake.


---

## UI / UX Behavior
Screen: [hands-free-kitchen-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)
- Bottom Emergency Touch Bar:
  `w-full bg-neutral-900 border-t border-neutral-800 p-4 pb-6 flex-col gap-3 shadow-2xl`.
  - Top Button Row:
    - Undo Button:
      `flex-1 h-14 bg-amber-500/20 active:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold rounded-2xl flex-row items-center justify-center gap-2 active:scale-95`.
      - Label: `[ ↩️ ОТМЕНИТЬ ПОСЛЕДНЕЕ ]`.
    - Generate Quote Button:
      `flex-1 h-14 bg-emerald-600 active:bg-emerald-700 text-white font-bold rounded-2xl flex-row items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 active:scale-95`.
      - Label: `[ 💬 GENERATE QUOTE ]`.
  - Bottom Full-Width Stop Button:
    `w-full h-14 bg-neutral-800 active:bg-rose-950/40 border border-neutral-700 active:border-rose-600 text-neutral-300 active:text-rose-400 font-bold rounded-2xl flex-row items-center justify-center gap-2 active:scale-[0.98]`.
    - Label: `[ 🛑 ЗАВЕРШИТЬ РЕЖИМ КУХНИ (СТОП) ]`.

---

## Data Contract

```typescript
export type KitchenUndoActionType = 
  | 'add_ingredient'
  | 'remove_ingredient'
  | 'scale_pan'
  | 'clear_all';

export interface KitchenUndoEntry {
  id: string;                         // UUID
  actionType: KitchenUndoActionType;
  payload: any;                       // snapshot of previous state
  timestamp: number;
}

export interface KitchenEmergencyBarState {
  canUndo: boolean;                   // true if undoStack.length > 0
  canRedo: boolean;                   // true if redoStack.length > 0
  isMicrophonePaused: boolean;        // true when mic is muted
  activeTimersCount: number;
}

export interface UndoOperationResult {
  success: boolean;
  revertedItemName?: string;
  revertedCostRub?: number;
  newRawCostRub: number;
  spokenTtsMessage: string;
}
```

---

## Out of Scope
- Infinite undo history exceeding 10 steps (unnecessary for live kitchen sessions).
- Fullscreen revision diff modal (handled in [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)).

---

## Technical Notes
- Haptic implementation:
  ```typescript
  import * as Haptics from 'expo-haptics';
  
  export const triggerKitchenUndoHaptic = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  };
  ```
- Debounce implementation:
  ```typescript
  const handleUndoPress = useKitchenDebounce(() => {
    executeUndoAction();
  }, 400);
  ```

---

## Related
- [`[F-010] Hands-Free Kitchen: Pastry Voice Assistant`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md)
- [`[F-049] High-Contrast 1.5m Kitchen Cost & Margin Billboard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-049-kitchen-billboard-cost-monitor.md)
- [`[F-051] Voice-to-Quote Compiler & Max Handoff Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-051-voice-quote-compiler-bridge.md)
- [Screen 5.1: Hands-Free Kitchen](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)
