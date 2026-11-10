# Screen 5.1. Fullscreen «Hands-Free Kitchen» Terminal (Voice Assistant)

> **Status:** Approved (Specification & UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens (Section 5: Specialized Kitchen Tools)  
> **Expo Router Route:** `app/kitchen-mode/index.tsx` (Fullscreen Terminal)  
> **URL Parameters:** `?recipeId=[id]` (binding to sub-recipe batch), `?dessertId=[id]` (binding to dessert costing session), or empty (standalone kitchen counter scratchpad)  
> **Purpose:** Dedicated fullscreen voice terminal designed for uninterrupted kitchen counter operation during baking, dough mixing, and dessert assembly. Enables pastry chefs to add ingredients, scale cake pan dimensions (16 ➔ 22 cm), run countdown timers, verify live ingredient costs, and generate client quotes without touching the smartphone with floury, buttery, or gloved hands.

---

## 1. Problem Statement & Business Value

* **The «Dirty Hands in the Kitchen» Dilemma:** During sponge whipping, cream aeration, or chocolate tempering, a baker's hands are coated with flour, grease, sticky syrup, or encased in disposable nitrile gloves. Interacting with a phone screen requires either washing and drying hands or peeling off gloves, breaking the pastry chef's workflow rhythm and smudging the display.
* **Core Product Technological Differentiator (USP):** No competing confectionery costing app in the CIS market provides a dedicated voice-controlled kitchen terminal. «Hands-Free Kitchen» transforms the smartphone on a counter stand (at 0.5–1.5 meters distance) into an autonomous digital sous-chef.
* **Seamless Integration with Costing Engine & Pantry:**
  - The voice command *«Add mascarpone 400 grams»* instantly queries purchase prices in the Pantry Inventory ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)), computes batch cost, and updates the Dessert Calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)).
  - The command *«Scale to 22 centimeter pan»* triggers the Pan Scaling engine ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-53-pan-dimension-scaling-calculator-16--22-cm)) and multiplies all ingredient weights by the geometric area ratio.
  - The command *«Generate quote»* immediately launches the Max Messenger graphical card compiler ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-52-screen-max-client-quote-generator)).

---

## 2. Kitchen UI Ergonomics & Operating Environment

* **Always-On Display (Keep-Awake):** Native integration with `expo-keep-awake` ensures the screen stays active during hands-on pastry assembly.
* **True OLED Black Mode (#000000) & 1.5-Meter HUD Billboard:**
  - Pure black background `#000000` (True OLED Black Mode): only active numeric pixels emit light, reducing battery drain by 65% during keep-awake and preventing smartphone thermal throttling near hot ovens;
  - Ultra-large monospaced typography for costs and weights ($32$ to $44$ sp font sizes);
  - Distinct color-coding: raw cost in amber/white, margin/profit in neon green, active timers in vivid blue/orange.
* **Dual Feedback Loop (STT Echo + Fast TTS):**
  - Instant on-screen text transcription highlighting extracted entities (ingredient name, weight, monetary impact);
  - Concise Text-to-Speech confirmation ($\le 2$ seconds): *«Added mascarpone 400 g. Plus 336 rubles»*.
* **Bakery Workshop Acoustic Noise Resilience (Mixers & Blenders 75–85 dB):**
  - Noise Guard Mode: when ambient roar reaches $\ge 72$ dB, continuous background listening throttles to avoid hallucinated additions from planetary mixer blade vibration;
  - Contactless Proximity Wave: waving a flour-dusted hand or wrist $5$–$10$ cm above the screen opens a 3-second motor-filtered voice capture window;
  - Critical Weight Anomaly Verification: spoken quantities exceeding typical recipe norms by $5 \times$ trigger a vocal confirmation question (*«[Weight] grams? Please confirm: yes or no»*);
  - Fuzzy matching in SQLite database resolves phonetic variations (*"mascarpone"*, *"mascarpone cheese"*, *"cheese mascarpone"*).
* **Emergency Kitchen Touch Targets ($\ge 56 \times 56$ dp with 400ms Debounce):**
  - Jumbo `[ ↩️ UNDO LAST ACTION ]` button positioned at screen bottom with a 400ms Kitchen Tap Guard cooldown lock and heavy haptic pulse;
  - High-visibility `[ 🛑 STOP KITCHEN MODE ]` exit bar.


---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ [ ✕ Exit ]     🎙 KITCHEN MODE: LISTENING... [ ⏸ ]│
├──────────────────────────────────────────────────┤
│ 🎂 Recipe: "Mango-Passionfruit" Cake • Pan: 18cm │
├──────────────────────────────────────────────────┤
│ 🗣 YOU SAID (STT RECOGNITION ECHO):               │
│ ┌──────────────────────────────────────────────┐ │
│ │ "Add mascarpone 400 grams"                   │ │
│ └──────────────────────────────────────────────┘ │
│ 🤖 ASSISTANT RESPONSE:                            │
│ «Added Mascarpone 400 g. Plus 336.00 ₽»          │
├──────────────────────────────────────────────────┤
│ 📋 CURRENT INGREDIENT LIST (RECENT ENTRIES):     │
│ • Mascarpone 82%        400 g       336.00 ₽ [✕] │
│ • Heavy Cream 33%       250 g       112.50 ₽ [✕] │
│ • Powdered Sugar        100 g        14.00 ₽ [✕] │
│ • Mango-Passion Puree   200 g       220.00 ₽ [✕] │
│ ──────────────────────────────────────────────── │
│ Total items: 4     •     Total weight: 950 g     │
├──────────────────────────────────────────────────┤
│ 💰 COST & RETAIL PRICE (READABLE FROM 1.5M):     │
│ ┌──────────────────────────────────────────────┐ │
│ │  RAW COST:                682.50 ₽           │ │
│ │  RETAIL PRICE (63%):    1,850.00 ₽           │ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ ⏱ ACTIVE BAKING COUNTDOWN TIMERS                 │
│ [ ⏱ Sponge (oven 175°): 18:42 ]    [ +5m ] [Stop]│
│ [ ⏱ Gelatin (bloom):    04:15 ]    [ +1m ] [Stop]│
├──────────────────────────────────────────────────┤
│ 💡 QUICK VOICE COMMAND PROMPTS:                  │
│ [ "Pan 22 cm" ]   [ "What's cost?" ]   [ "Quote" ]│
├──────────────────────────────────────────────────┤
│ ══════════════ KITCHEN BUTTONS (>=56dp) ════════ │
│ [ ↩️ UNDO LAST ACTION ]    [ 💬 GENERATE QUOTE ] │
│ [ 🛑 STOP KITCHEN MODE (EXIT) ]                  │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component & Section Specification

### 4.1. Top Terminal Status Bar
* **`[ ✕ Exit ]`:** Closes the fullscreen terminal, deactivates the microphone, disables Keep-Awake, and returns the baker to the originating screen (Dashboard [1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md) or Calculator [2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)).
* **Central Mic Activity Indicator:** Pulsing microphone icon with live audio level visualization (green equalizer bars while speech is detected; subtle pulse in standby). Status readout: *«KITCHEN MODE: LISTENING...»*, *«PROCESSING...»*, or *«PAUSED»*.
* **`[ ⏸ Pause ]` / `[ ▶️ Resume ]`:** Temporarily silences listening during kitchen chatter or phone calls.

### 4.2. Recipe Context Header
* Displays active target object: *«"Mango-Passionfruit" Cake • Pan: 18cm»*.
* When opened without an active project: displays *«Freehand Kitchen Scratchpad»*.

### 4.3. Speech Recognition Echo & TTS Response Card
* **«You Said» Echo Banner:** High-contrast card streaming real-time transcription (e.g., *«Add mascarpone 400 grams»*).
* **«Assistant Response» Area:** Text mirror of spoken audio feedback (e.g., *«Added Mascarpone 400 g. Plus 336.00 ₽»*). If an item is missing from the pantry, the text turns amber: *«Item "Tonka beans" not found in pantry»*.

### 4.4. Active Ingredients Live Feed
* High-contrast rows showing the most recent $4–5$ added components:
  - Ingredient title and fat percentage/grade;
  - Input quantity (`400 g`);
  - Computed raw cost (`336.00 ₽`);
  - Quick manual delete icon `[✕]` for one-tap corrections.
* Summary strip: *«Total items: 4 • Total raw weight: 950 g»*.

### 4.5. Large Live Costing Billboard (1.5m Viewport)
* Prominent counter billboard:
  - **RAW INGREDIENT COST:** `682.50 ₽` (dynamically computed on each utterance);
  - **RECOMMENDED RETAIL PRICE:** `1,850.00 ₽` factoring in target margin (`63%`).

### 4.6. Kitchen Baking Timers Overlay
* Compact cards tracking running timers:
  - Phase label: *«Sponge (oven 175°)»*, time remaining: `18:42`;
  - `[ +5m ]` button for fast baking time extension;
  - `[ Stop ]` button;
  - Voice trigger: *«Timer for 20 minutes»* or *«Sponge timer 35 minutes»*. Issues audible chime and local push notification on zero.

### 4.7. Bottom Emergency Touch Bar
Oversized controls ($\ge 56$ dp height) for effortless activation using knuckles or elbows:
* **`[ ↩️ UNDO LAST ACTION ]`:** Instantly pops the latest entry, recalculates totals, and fires an impact haptic pulse (`Haptics.impactAsync`).
* **`[ 💬 GENERATE QUOTE ]`:** Finalizes the voice session and opens the Max quote preview modal ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-52-screen-max-client-quote-generator)).
* **`[ 🛑 STOP KITCHEN MODE ]`:** Full shutdown of voice recognition and Keep-Awake.

---

## 5. Voice Command Grammar & Lexicon

| Intent | Voice Command Patterns | System Action | TTS Audio Response |
| :--- | :--- | :--- | :--- |
| `ADD_INGREDIENT` | *«Add [item] [weight]»*, *«[item] [weight]»* (e.g., *«Heavy cream 250 grams»*) | Fuzzy search in Pantry ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md)), compute cost, add row | *«Added [item], [weight]. Plus [X] rubles»* |
| `SCALE_FORM` | *«Scale to pan [diameter] cm»*, *«Pan [diameter]»* (e.g., *«Pan 22 cm»*) | Calls Pan Scaler ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-53-pan-dimension-scaling-calculator-16--22-cm)), sets $K=(D_2/D_1)^2$, updates all weights | *«Pan [X] cm. Scale factor [K]. Recipe recomputed»* |
| `GET_TOTAL_COST` | *«What's the cost?»*, *«Total price»*, *«How much?»* | Reads aggregated figures from session state | *«Raw cost is [X] rubles. Retail price [Y] rubles»* |
| `UNDO_LAST` | *«Undo last»*, *«Delete [item]»*, *«Go back»* | Removes latest entry, subtracts cost from totals | *«[Item] removed. Cost reduced by [X] rubles»* |
| `SET_TIMER` | *«Timer [label] [minutes] minutes»*, *«Timer for [X] minutes»* | Starts local countdown timer with alert push | *«Timer for [X] minutes started»* |
| `GENERATE_QUOTE`| *«Generate quote»*, *«Create estimate»*, *«Send to client»* | Recites economic summary, prompts for baker confirmation ("Yes"/"No"), commits draft, and opens [Screen 5.2](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md) | *«Cake [Weight] kg, food cost [X] ₽, price [Y] ₽. Open quote card?»* |

| `STOP_MODE` | *«Stop mode»*, *«Finish baking»*, *«Exit»* | Halts audio capture, releases keep-awake, navigates back | *«Kitchen mode stopped»* |

---

## 6. TypeScript Data Model (`KitchenSessionState`)

```typescript
export interface KitchenIngredientItem {
  id: string;                         // Session item UUID
  ingredientId: string;               // Pantry inventory UUID
  name: string;                       // "Mascarpone 82%"
  amountGrams: number;                // 400
  costPerGramRub: number;             // 0.84
  subtotalCostRub: number;            // 336.00
  timestamp: string;                  // ISO 8601
}

export interface KitchenTimerItem {
  id: string;                         // Timer UUID
  label: string;                      // "Sponge (oven 175°)"
  totalSeconds: number;               // 1800 (30 min)
  remainingSeconds: number;           // 1122 (18m 42s)
  status: 'running' | 'paused' | 'completed';
  startedAt: string;                  // ISO 8601
}

export interface KitchenSessionState {
  isActive: boolean;                  // true while terminal is open
  isPaused: boolean;                  // true when mic is temporarily muted
  keepAwakeEnabled: boolean;          // true (prevents screen sleep)
  
  // Context
  contextType: 'dessert' | 'subrecipe' | 'free_calculator';
  targetEntityId?: string;            // dessertId or subRecipeId
  targetEntityName?: string;          // "Mango-Passionfruit Cake"
  baseFormDiameterCm: number;         // 18
  currentFormDiameterCm: number;      // 22
  scaleRatio: number;                 // 1.49
  
  // Speech Recognition
  sttLastRecognizedText: string;      // "Add mascarpone 400 grams"
  ttsLastSpokenResponse: string;      // "Added Mascarpone 400 g. Plus 336.00 ₽"
  isListening: boolean;               // true during speech capture
  isProcessing: boolean;              // true during entity parsing
  
  // Recipe contents & calculations
  items: KitchenIngredientItem[];
  totalWeightGrams: number;           // 950
  rawCostRub: number;                 // 682.50
  recommendedPriceRub: number;        // 1850.00
  targetMarginPercent: number;        // 63
  
  // Timers
  timers: KitchenTimerItem[];
}
```

---

## 7. Routing Map

```mermaid
flowchart TD
    KITCHEN["[5.1] «Hands-Free Kitchen» Terminal<br/>(app/kitchen-mode/index.tsx)"]
    
    %% Incoming entry points
    DASHBOARD["[1.1] Operations Dashboard<br/>(Mic Icon in Header)"] -->|Tap 'Hands-Free Kitchen'| KITCHEN
    DESSERT_CALC["[2.2] Dessert Calculator<br/>('Kitchen Mode')"] -->|Contextual launch with recipe| KITCHEN
    ONBOARDING["[0.1] Onboarding Wizard<br/>(Voice Test)"] -->|Demo session| KITCHEN
    
    %% Outgoing integrations
    KITCHEN -->|Command 'Add [item]'| PANTRY_LOOKUP["[3.1] Pantry Database (Fuzzy Match)"]
    KITCHEN -->|Command 'Pan [diameter]'| PAN_SCALER["[5.3] Pan Dimension Scaler (16➔22)"]
    KITCHEN -->|Command 'Generate quote'| QUOTE_GEN["[5.2] Max/WhatsApp Quote Generator"]
    KITCHEN -->|Command 'Stop mode' / [✕]| RETURN_DEST["Return to caller screen ([1.1] or [2.2])"]
```

---

## 8. Acceptance Criteria (AC)

* **AC-1 (Continuous Screen Illumination):** Entering the terminal automatically activates `expo-keep-awake`. The screen never dims or sleeps until explicitly closed via `[ ✕ Exit ]` or the *«Stop mode»* voice command.
* **AC-2 (Kitchen Noise Recognition Accuracy):** Spoken phrases matching *«[Item] [Weight/Amount]»* are parsed by the local STT pipeline with $\ge 90\%$ accuracy at a 0.5–1.5 meter distance under moderate kitchen ambient noise (convection oven fan, range hood on low).
* **AC-3 (Sub-Second Feedback Latency):** The latency from the end of user utterance to live text echo display and TTS audio start is strictly under **$800$ ms**.
* **AC-4 (Laconic Speech Synthesis):** TTS confirmation adheres strictly to the formula *«Added [item], [amount]. Plus [X] rubles»* with playback duration under **$2.5$ seconds**, never talking over the baker.
* **AC-5 (Instant Undo Support):** Triggering *«Undo last»* or tapping `[ ↩️ UNDO LAST ACTION ]` pops the most recent item, reactively decrements SQLite totals, and triggers an impact haptic pulse (`Haptics`).
* **AC-6 (Kitchen Ergonomics Touch Targets):** All emergency action buttons (`[ ↩️ UNDO LAST ACTION ]`, `[ 💬 GENERATE QUOTE ]`, `[ 🛑 STOP KITCHEN MODE ]`) feature vertical heights of at least **$56$ dp** for effortless activation with knuckles or wrists.

---

## Features

- [`[F-010] Hands-Free Kitchen: Pastry Voice Assistant`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md) — Fullscreen hands-free voice terminal for adding ingredients, scaling cake pans, and inspecting food costs without touchscreen contact.
- [`[F-048] Voice-Driven Pan Geometry Rescaling`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-048-voice-pan-scaler-resizing-en.md) — Voice-activated recipe weight, yield, and food cost rescaling to target pan dimensions using surface area ratio K=(D2/D1)^2.
- [`[F-049] High-Contrast 1.5m Kitchen Cost & Margin Billboard`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-049-kitchen-billboard-cost-monitor-en.md) — Real-time high-visibility HUD monitoring of food cost, retail selling price, and target margin from 1.5 meters away in True OLED Dark Mode.
- [`[F-050] Emergency Kitchen Touch Bar & Multi-Level Haptic Undo`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-050-kitchen-emergency-touch-bar-undo-en.md) — Oversized physical buttons (>=56dp) for single-tap knuckle undo with heavy haptics, listening pause, and safe terminal shutdown.
- [`[F-051] Voice-to-Quote Compiler & Max Handoff Bridge`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-051-voice-quote-compiler-bridge-en.md) — Instant voice or single-tap compilation of active batch yields into a visual Max customer estimate with dynamic SBP QR code and Screen 5.2 handoff.
- [`[F-052] Kitchen Noise-Resistant STT Fuzzy Matcher & Ambiguity Resolver`](file:///J:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-052-kitchen-noise-fuzzy-ingredient-resolver-en.md) — Audio bandpass noise suppression for bakery workshop gear, SQLite fuzzy ingredient matching, and touch-free unlisted item resolution dialogue.



