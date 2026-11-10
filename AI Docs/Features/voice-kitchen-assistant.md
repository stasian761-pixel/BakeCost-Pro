# Feature Specification: «Hands-Free Кухня» (Baker Voice Kitchen Assistant)

> **Status:** Approved  
> **Date:** September 2026  
> **Target Module:** Recipe Costing Calculator / Recipe Assembly Screen  
> **Platforms:** Android / iOS  
> **Priority:** High (Core Product USP)

---

## 1. Concept and Business Value

During pastry preparation and cake assembly, the baker's hands are frequently covered with flour, butter, melted chocolate, or enclosed in disposable nitrile gloves. Having to repeatedly wash hands or peel off gloves just to interact with a smartphone disrupts the workflow and dirties the device screen.

The **«Hands-Free Кухня»** feature enables the pastry chef to operate the calculator, populate ingredients, scale cake pan dimensions, and calculate real-time production costs exclusively via voice commands, without touching the device screen.

---

## 2. User Story

> **As a** home baker or craft bakery pastry chef with hands covered in flour/butter,  
> **I want to** add ingredients, adjust pan diameters, and query cost breakdowns using voice commands,  
> **So that** I do not touch my phone screen with messy hands, maintain my baking rhythm, and save valuable production time.

---

## 3. End-to-End User Flow

```
[Step 1] Activation ➔ [Step 2] Spoken Command ➔ [Step 3] STT + Entity Parsing
                                                                 │
[Step 6] Exit       ◄─ [Step 5] Edge Cases    ◄─ [Step 4] Dual Feedback (Voice + UI)
```

### Step 1: Mode Activation («Кухонный режим»)
1. On the recipe assembly or costing screen, the baker taps the prominent **«Режим кухни»** button (microphone icon) once.
2. **System Actions:**
   * Activates screen wake-lock (`expo-keep-awake`) — the display remains awake throughout the entire active cooking session.
   * Microphone switches to active listening mode (STT).
   * Plays a subtle, gentle audio chime indicating readiness for voice input.
   * Renders a pulsating visual voice activity indicator on screen.

### Step 2: Spoken Voice Command
Standing 0.5–1.5 meters away from the smartphone, the baker speaks a natural Russian voice command:
* *«Добавь маскарпоне 400 грамм»*
* *«Сахарная пудра 150 грамм»*
* *«Форма 22 сантиметра»*

### Step 3: Local Speech Recognition & Entity Parsing
1. The **Speech-to-Text** module converts the incoming audio stream into text.
2. The local entity parser extracts 3 key attributes:
   * **Intent:** `ADD_INGREDIENT` / `SCALE_FORM` / `GET_COST` / `UNDO` / `SET_TIMER`.
   * **Entity:** Ingredient name (e.g., *"маскарпоне"*).
   * **Value & Unit:** Numeric amount (`400`) and measurement unit (`грамм` / `кг` / `мл` / `шт`).
3. The system performs a fuzzy search across the local SQLite pantry inventory (`expo-sqlite`):
   * Matches record: `Сыр Маскарпоне 500г = 420 ₽` ($0.84$ ₽/g).
   * Calculates ingredient cost: $400 \times 0.84 = 336$ ₽.

### Step 4: Dual Feedback (UI + Voice TTS)
1. **Visual Reaction (UI):**
   * A new row smoothly slides into the ingredient table: *«Маскарпоне — 400 г (336 ₽)»*.
   * The prime cost total and recommended retail price immediately recalculate with a subtle green pulse animation.
2. **Audio Reaction (TTS):**
   * The speech synthesizer delivers a concise, low-latency audio confirmation:  
     > *— «Добавила маскарпоне, 400 грамм. Плюс 336 рублей».*

### Step 5: Correction Workflows & Edge Cases
* **Ingredient Not Found in Pantry:**  
  *Assistant Prompt:* *«Ингредиент "Бобы тонка" не найден в кладовой. Добавить без цены?»*  
  *Baker Response:* *«Да»* → creates a temporary item for subsequent price entry.
* **Error Correction (Undo):**  
  *Baker Command:* *«Отмени последнее»* or *«Удали маскарпоне»*.  
  *Assistant Prompt:* *«Маскарпоне удален. Себестоимость уменьшилась на 336 рублей».*
* **Pan Dimension Scaling:**  
  *Baker Command:* *«Пересчитай на форму 22 сантиметра»*.  
  *Assistant Prompt:* *«Форма 22 см. Коэффициент один и девять. Рецепт пересчитан».*

### Step 6: Completion & Export
When cake assembly is completed:
* *Command:* *«Какая итоговая цена?»*
* *Assistant Prompt:* *«Себестоимость — 1 420 рублей. Рекомендуемая цена продажи — 3 600 рублей при наценке 45%».*
* *Command:* *«Создай смету»*
* *System Action:* Generates an HD PNG client estimate for the **MAX** messenger and opens the system Share Sheet.
* *Exit:* A tap on the display or the command *«Стоп режим»* deactivates the microphone and releases the screen keep-awake lock.

---

## 4. Spoken Voice Intent Map

| Intent | Spoken Russian Patterns (Examples) | System Action | TTS Spoken Feedback (Voice) |
| :--- | :--- | :--- | :--- |
| `ADD_INGREDIENT` | *«Добавь [продукт] [кол-во] [ед.изм]»*, *«[продукт] [кол-во] [ед.изм]»* | Adds ingredient row to active recipe, recalculates totals | *«Добавила [продукт], [кол-во]. Плюс [Х] рублей»* |
| `SCALE_FORM` | *«Пересчитай на [диаметр] см»*, *«Форма [диаметр]»* | Calculates ratio $K = D_2^2 / D_1^2$, scales all component grammages | *«Форма [Х] см. Коэффициент [К]. Рецепт пересчитан»* |
| `GET_TOTAL_COST` | *«Сколько стоит торт?»*, *«Какая себестоимость?»* | Reads out active cost and retail price metrics | *«Себестоимость [Х] рублей. Цена продажи [Y] рублей»* |
| `REMOVE_LAST` | *«Отмени последнее»*, *«Удали [продукт]»* | Removes latest/specified ingredient row from table | *«[Продукт] удален. Себестоимость уменьшилась на [Х] рублей»* |
| `SET_TIMER` | *«Таймер бисквита [Х] минут»*, *«Таймер на [Х] минут»* | Launches local kitchen timer with local push notifications | *«Таймер на [Х] минут запущен»* |
| `GENERATE_QUOTE`| *«Создай смету»*, *«Отправь клиенту»* | Renders PNG estimate for MAX and invokes Share Sheet | *«Смета сформирована. Открываю отправку»* |
| `STOP_MODE` | *«Стоп режим»*, *«Закончить готовку»* | Deactivates microphone, releases Keep-Awake lock | *«Режим кухни отключен»* |

---

## 5. Architectural & Technical Implementation

1. **Speech-to-Text (STT):**
   * Library: `expo-speech-recognition` (or `@react-native-voice/voice`).
   * Recognition Language: `ru-RU`.
   * Leverages on-device Android SpeechRecognizer and iOS SFSpeechRecognizer engines (no expensive cloud API subscriptions).
2. **Text-to-Speech (TTS):**
   * Library: `expo-speech`.
   * Synthesizes short, prompt audio confirmations using the local Russian TTS voice.
3. **Display & Sensory Management:**
   * `expo-keep-awake`: Prevents device from sleeping during active kitchen preparation sessions.
   * `expo-haptics`: Delivers short haptic confirmation on successful command recognition.
4. **Entity Parsing:**
   * Local text normalization: noise stripping, digit mapping (*«двести пятьдесят»* $\rightarrow$ `250`).
   * Fuzzy Match Engine: Matches spoken ingredient strings against local SQLite database tables even with inflected Russian endings (*«маскарпоне»*, *«маскарпоне сыр»*, *«сыром маскарпоне»*).

---

## 6. Acceptance Criteria

* [ ] **AC-1:** Activating the mode prevents the mobile display from dimming or sleeping until explicitly dismissed.
* [ ] **AC-2:** Commands matching *«[Продукт] [Количество] [Единица]»* are recognized with $\ge 90\%$ accuracy from up to 1.5 meters away under moderate kitchen noise conditions (operating refrigerator, oven fan).
* [ ] **AC-3:** Latency from the end of speech to UI table update and start of TTS response must not exceed **800 ms**.
* [ ] **AC-4:** TTS audio confirmations are concise and last **no more than 2–3 seconds** (no verbose chit-chat).
* [ ] **AC-5:** When offline, the module functions uninterrupted if an on-device offline Russian language recognition model is installed on the user device.
