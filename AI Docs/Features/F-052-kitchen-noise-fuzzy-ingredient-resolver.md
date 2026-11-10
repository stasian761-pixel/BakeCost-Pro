# [F-052] «Шумоустойчивое нечеткое распознавание сырья и разрешение коллизий базы» (Kitchen Noise-Resistant STT Fuzzy Matcher & Ambiguity Resolver (Acoustic Pantry Resolver))

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.1 (Fullscreen «Hands-Free Кухня» Terminal)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 3.1 (Pantry Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md), [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)

---

## Intent
Ensures high spoken command recognition accuracy under aggressive bakery workshop acoustic interference (planetary mixer whir, range hood roar, oven fans) via audio bandpass noise suppression, on-device SQLite fuzzy item matching (similarity score $\ge 75\%$), and a touch-free voice clarification dialogue for unlisted or ambiguous ingredients without requiring keyboard typing.

---

## Flow

**Trigger:** The confectioner utters an ingredient addition command (*«Add mascarpone 400 grams»*, *«Cream 33 percent 250»*, *«Pectin NH 12 grams»*) on [Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md) amidst active kitchen machinery noise or with colloquial phrasing.

**Happy Path (Noise-resistant fuzzy pantry matching):**
1. **User:** with kitchen exhaust running ($65$ dB background drone), speaks: *«Сыр маскарпоне четыреста грамм»*.
2. **System:** native audio pipeline channels input through a human vocal bandpass filter ($300$–$3\,400$ Hz), attenuating low-frequency exhaust hum, and routes samples to the offline on-device STT module.
3. **System:** STT yields raw text: *«сыр маскарпоне 400 г»*.
4. **System:** fuzzy string comparison (Trigram & Levenshtein Distance) matches phrase against SQLite `ingredients` table:
   - Identifies candidate: `«Mascarpone 82% Bonfesto»` ($\text{Similarity} = 0.88 \ge 0.75$).
5. **System:** binds unit purchasing cost ($0.84$ ₽/g) and computes item portion cost ($336.00$ ₽).
6. **System:** appends row to active session, increments HUD billboard ([F-049](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-049-kitchen-billboard-cost-monitor.md)), and provides audio confirmation ($\le 1.8$ sec):
   *«Добавила Маскарпоне 400 г. Плюс 336 рублей»*.

**Alternate Path (Unlisted ingredient voice resolution):**
1. **User:** speaks rare ingredient: *«Добавь бобы тонка 10 грамм»*.
2. **System:** finds no match in pantry table ($\text{Similarity} < 0.60$).
3. **System:** maintains kitchen terminal flow without keyboard prompts, asking concise voice question:
   *«Item "Tonka beans" not found in pantry. Add without price?»*.
4. **User:** answers verbally: *«Да»* (or taps large on-screen pill `[ 👍 Да, добавить без цены ]`).
5. **System:** records provisional entry: `«Бобы тонка — 10 г (Цена не указана)»` with cost $0.00$ ₽ and amber warning chip `[ ⚠️ Без цены ]`.
6. **System:** flags `hasUnpricedItems = true` in `KitchenSessionState`, alerting the baker on the billboard to incomplete cost calculation.
7. **System:** confirms via TTS: *«Добавила бобы тонка 10 г без цены»*.

**Alternate Path (Disambiguation of similar items):**
1. **User:** speaks: *«Шоколад белый 200 грамм»*.
2. **System:** discovers two close matches in Pantry: `«Шоколад белый 28% Velvet»` and `«Шоколад белый 34% Zephyr»` with comparable similarity scores.
3. **System:** voice engine asks briefly: *«Шоколад 28 или 34 процента?»*, displaying two oversized selector cards on screen.
4. **User:** says: *«Двадцать восемь»* (or taps first card).
5. **System:** commits 28% item with precise catalog pricing.

**Alternate Path (Critical Weight Anomaly Warning):**
1. **User:** mispronounces quantity or STT misinterprets digits: *«Добавь маскарпоне четыре тысячи грамм»* (instead of 400 g) or *«Соль 500 грамм»*.
2. **System:** detects an anomaly exceeding typical confectionery recipes by $\ge 5 \times$ or dangerous salt/pectin excess.
3. **System:** pauses addition, triggers a two-tone warning chime, and pulses the input field in amber-rose.
4. **System:** voice assistant asks confirmation:
   *«Four thousand grams? Please confirm: yes or no»*, showing two large buttons: `[ 👍 Да, подтвердить ]` and `[ ✕ Нет, исправить ]`.
5. **User:** answers verbally: *«Нет, четыреста грамм»* (or taps `[ ✕ Нет, исправить ]`).
6. **System:** accepts corrected weight ($400$ g), updates totals, and confirms: *«Добавила Маскарпоне 400 г. Плюс 336 рублей»*.

**Alternate Path (Extreme Mixer Noise 75–85 dB & Proximity Wave):**
1. **User:** whips meringue or egg whites at maximum speed on a planetary mixer (acoustic noise $75$–$85$ dB).
2. **System:** onboard ambient decibel meter detects noise $\ge 72$ dB and auto-engages «Защита от кухонного шума», preventing continuous microphone capture from generating hallucinated ingredients.
3. **User:** without having to shout over the mixer, performs either of two touch-free actions:
   - **Option A (Proximity Wave Gesture):** waves a flour-coated hand or wrist $5$–$10$ cm above the smartphone screen (triggering hardware Proximity Sensor);
   - **Option B (Fast Tap):** taps an oversized quick product button directly on the screen.
4. **System:** on proximity wave, emits a crisp chime and opens a dedicated $3$-second speech capture window with motor hum suppression.
5. **User:** speaks command close to phone: *«Сахар 200 грамм»*.
6. **System:** commits entry and instantly re-enters protected standby.

**Error Paths:**
- Sustained extreme ambient noise without pause → system blocks phantom additions, plays a soft low tone, and displays clear guidance: *«Слишком шумно. Повторите команду громче, взмахните над экраном или нажмите кнопку быстрого выбора»*.
- User answers *«Нет»* to unpriced item query → system drops addition, speaks *«Отменено»*, and resumes listening.
- Non-numeric or missing weight (*«Добавь сахар много»*) → TTS responds: *«Назовите вес сахара в граммах»*.

**Post-conditions:**
- Ingested items accurately bound to warehouse nomenclature.
- Unlisted goods flagged for subsequent pricing entry during next supplier invoice review.
- Confectioner protected against accidental recipe corruption caused by deafening kitchen machinery.

---

## Preconditions
- «Hands-Free Кухня» terminal is active.
- SQLite `ingredients` table contains baseline stock items (seeded via [F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)).

---

## Acceptance Criteria
- [ ] **AC-1 (Fuzzy Similarity Threshold):** Word-matching algorithm scores confidence $\ge 0.75$ as a valid match, ignoring grammatical declensions and plural forms.
- [ ] **AC-2 (Acoustic Noise Filtering):** Audio capture configures `MediaRecorder.AudioSource.VOICE_RECOGNITION` on Android and `AVAudioSessionModeMeasurement` on iOS alongside a $300$–$3\,400$ Hz bandpass filter to suppress low-frequency planetary mixer and exhaust motor roar.
- [ ] **AC-3 (Touch-Free Fallback Dialogue):** Unlisted ingredients prompt voice question *«Add without price?»*, resolving *«Да» / «Нет»* answers hands-free.
- [ ] **AC-4 (Incomplete Cost Alerting):** When items with `cost = 0` exist, the cost billboard ([F-049](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-049-kitchen-billboard-cost-monitor.md)) prominently flags warning chip `[ ⚠️ +N unpriced items ]`.
- [ ] **AC-5 (Fuzzy Lookup Latency):** In-memory SQLite search across $500$ ingredients completes in under **$12$ ms**.
- [ ] **AC-6 (Disambiguation Speed):** When two items match within $10\%$ similarity delta, disambiguation audio query completes in $\le 2$ seconds.
- [ ] **AC-7 (Weight Anomaly Verification):** Spoken quantities exceeding $5 \times$ standard norms (or salt/stabilizer $> 50$ g) trigger voice verification: *«[Weight] grams? Please confirm: yes or no»*.
- [ ] **AC-8 (Mixer Noise Guard & Proximity Wave):** When ambient noise hits $\ge 72$ dB, continuous STT throttles into Noise Guard, enabling a $3$-second listening window via contactless hand wave over device proximity sensor.

---

## UI / UX Behavior
Screen: [hands-free-kitchen-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)
- Clarification Banner:
  `w-full bg-amber-950/40 border border-amber-500/50 rounded-2xl p-3 my-2 flex-col gap-2`.
  - Question label: `text-amber-200 text-sm font-medium`.
  - Action buttons (48dp height):
    `[ 👍 Да, добавить без цены ]` (emerald) and `[ ✕ Отмена ]` (neutral).
- Weight Anomaly Banner:
  `w-full bg-rose-950/40 border border-rose-500/50 rounded-2xl p-3 my-2 flex-col gap-2`.
  - Text: `text-rose-200 text-sm font-bold`.
  - Action buttons: `[ 👍 Да, подтвердить ]` and `[ ✕ Нет, исправить ]`.
- Unpriced row badge:
  `bg-amber-500/20 text-amber-300 text-xs px-2 py-0.5 rounded-full font-semibold border border-amber-500/30`.

---

## Data Contract

```typescript
export interface FuzzyIngredientMatchResult {
  rawSpokenQuery: string;             // "mascarpone"
  matchedIngredientId?: string;       // UUID in SQLite
  matchedName?: string;               // "Mascarpone 82%"
  confidence: number;                 // 0.88
  status: 'exact_match' | 'fuzzy_match' | 'ambiguous' | 'anomaly_weight' | 'not_found';
  anomalyWeightDetected?: boolean;    // true when > 5x norm
  ambiguousCandidates?: Array<{ id: string; name: string; costPerGram: number }>;
}

export interface ResolveMissingIngredientRequest {
  sessionId: string;
  customName: string;                 // "Tonka beans"
  amountGrams: number;                // 10
  action: 'add_unpriced' | 'discard';
}

export interface ResolveMissingIngredientResponse {
  itemId: string;
  isUnpriced: boolean;                // true
  newItemsCount: number;
}
```

---

## Out of Scope
- General conversational voice assistant capabilities (trivia, weather, music playback).
- Live web-scraping of retail grocery prices for unlisted items during baking (strictly offline-first application).

---

## Technical Notes
- Similarity logic combines Levenshtein distance with Russian pastry stemmer:
  ```typescript
  export const computeLevenshteinSimilarity = (s1: string, s2: string): number => {
    const longer = s1.length > s2.length ? s1 : s2;
    const shorter = s1.length > s2.length ? s2 : s1;
    if (longer.length === 0) return 1.0;
    return (longer.length - editDistance(longer, shorter)) / parseFloat(longer.length);
  };
  ```
- Android audio capture configuration:
  - `AndroidAudioSource.VOICE_RECOGNITION` activates hardware DSP noise suppression algorithms.

---

## Related
- [`[F-010] Hands-Free Kitchen: Pastry Voice Assistant`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md)
- [`[F-023] Raw Ingredients and Packaging Unit Cost Catalog`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-023-pantry-unit-cost-catalog.md)
- [`[F-049] High-Contrast 1.5m Kitchen Cost & Margin Billboard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-049-kitchen-billboard-cost-monitor.md)
- [`[F-050] Emergency Kitchen Touch Bar & Multi-Level Haptic Undo`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-050-kitchen-emergency-touch-bar-undo.md)
- [Screen 5.1: Hands-Free Kitchen](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)
- [Screen 3.1: Pantry Catalog](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen.md)
