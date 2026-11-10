# Task 10: Hands-Free Voice Culinary Assistant & Kitchen HUD Terminal

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Implement the flagship USP feature «Hands-Free Кухня»: on-device Russian speech recognition and synthesis, noisy kitchen intent parser (mixer noise 75–85 dB with fuzzy ingredient matching), 1.5-meter billboard HUD in True OLED Dark Mode, knuckle-tap emergency Undo bar, and 1-phrase voice quote compilation.  
> **Related Documents:**  
> * 📄 [Screen Specification (Screen 5.1): Screens/hands-free-kitchen-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)  
> * 📄 [PRD Feature Specification: Features/voice-kitchen-assistant.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/voice-kitchen-assistant.md)  
> * 📄 [PRD F-049 (Kitchen Billboard Cost Monitor): Features/F-049-kitchen-billboard-cost-monitor.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-049-kitchen-billboard-cost-monitor.md)  
> * 📄 [PRD F-050 (Emergency Touch-Bar Undo): Features/F-050-kitchen-emergency-touch-bar-undo.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-050-kitchen-emergency-touch-bar-undo.md)  
> * 📄 [PRD F-051 (Voice Quote Compiler Bridge): Features/F-051-voice-quote-compiler-bridge.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-051-voice-quote-compiler-bridge.md)  
> * 📄 [PRD F-052 (Kitchen Noise Fuzzy Ingredient Resolver): Features/F-052-kitchen-noise-fuzzy-ingredient-resolver.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-052-kitchen-noise-fuzzy-ingredient-resolver.md)  
> * 📄 [PRD F-081 (Voice Audio Calibration Settings): Features/F-081-voice-terminal-audio-calibration-settings.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-081-voice-terminal-audio-calibration-settings.md)  

---

## 1. Goal & Business Context

During actual baking and assembling, a pastry chef's hands are continually covered with flour, melted chocolate, whipped cream, or food-grade silicone gloves. Reaching out to tap a smartphone screen carries multiple negative consequences:
- Smudging expensive touchscreen devices with fat and butter;
- Tearing sanitary gloves and requiring constant re-washing;
- Losing momentum while holding a heavy piping bag or mixer whisk.

Furthermore, commercial kitchen environments present severe acoustic challenges: planetary mixers, food processors, and ventilation hoods generate continuous acoustic ambient noise levels of **75 to 85 dB**. Standard voice assistants (Siri, Google Assistant) either mishear culinary jargon or fail entirely without an internet connection.

The mission of Task 10 is to build **«Hands-Free Кухня»** (Screen 5.1: `app/kitchen-mode/index.tsx`):
1. **100% Autonomous On-Device Speech:** Native offline Russian Speech-to-Text (`expo-speech-recognition`) and voice responses (`expo-speech`) with zero cloud latency and zero API bills;
2. **Kitchen Noise & Jargon Parser (F-052):** Bandpass audio pre-processing combined with `fuse.js` fuzzy matching for garbled culinary transcriptions (*«сливы 33»* $\rightarrow$ *«Сливки 33%»*, *«маскарпоне двести»* $\rightarrow$ *«Сыр Маскарпоне 200 г»*);
3. **Billboard HUD (1.5-Meter Legibility, F-049):** High-contrast True OLED Dark Mode with massive typography ($\ge 44$ pt), readable from across the prep table;
4. **Knuckle-Tap Emergency Undo Bar (F-050):** Full-width 72 dp bottom bar triggerable by a dirty knuckle or elbow with heavy haptic feedback;
5. **1-Phrase Quote Compilation (F-051):** Dictating complete quotes (*«Смета на торт Наполеон два килограмма для Елены»*) directly compiling into Screen 5.2.

---

## 2. Architectural Solution & Technical Specification

```mermaid
flowchart TD
    subgraph AUDIO_INPUT ["Acoustic Input & Filtering"]
        MIC["Microphone Capture<br/>(Noise: 75-85 dB)"]
        STT["expo-speech-recognition<br/>(Local On-Device Russian STT)"]
    end

    subgraph PARSER ["Kitchen Intent Parser & Resolver"]
        REGEX["Regex Gram & Action Tokenizer"]
        FUSE["fuse.js Fuzzy Matcher<br/>(Threshold 0.4, Pantry Vocabulary)"]
        INTENTS["Intent Dispatcher<br/>(ADD_GRAMS, SCALE_PAN, QUERY_COST, SET_TIMER, MAKE_QUOTE)"]
    end

    subgraph HUD ["Billboard HUD & Ergonomics"]
        KEEP["expo-keep-awake<br/>(No Screen Dimming)"]
        OLED["True OLED Dark View<br/>(44+ pt typography, 1.5m visibility)"]
        UNDO["Knuckle Touch-Bar (F-050)<br/>(Heavy Haptics, 10s Window)"]
    end

    subgraph OUTPUT ["Feedback & Actions"]
        TTS["expo-speech<br/>(Audible Spoken Confirmation)"]
        STATE["useDessertCalculatorStore / Timers"]
        QUOTE["Max Quote Compiler (F-051)"]
    end

    MIC --> STT
    STT --> REGEX
    REGEX --> FUSE
    FUSE --> INTENTS
    INTENTS --> STATE
    INTENTS --> TTS
    INTENTS --> QUOTE
    STATE --> OLED
    UNDO --> STATE
    KEEP --> OLED
```

---

### 2.1. Kitchen Voice Command Parser & Fuzzy Resolver

```typescript
// src/services/voice/kitchenVoiceParser.ts
import Fuse from 'fuse.js';

export type KitchenIntentType =
  | 'ADD_INGREDIENT_GRAMS'
  | 'SCALE_PAN_DIAMETER'
  | 'QUERY_CURRENT_COST'
  | 'SET_BAKING_TIMER'
  | 'COMPILE_MAX_QUOTE'
  | 'UNDO_LAST_ACTION'
  | 'UNKNOWN';

export interface ParsedKitchenCommand {
  intent: KitchenIntentType;
  rawTranscript: string;
  confidence: number;
  params: {
    ingredientName?: string;
    matchedIngredientId?: string;
    quantityGrams?: number;
    targetDiameterCm?: number;
    timerMinutes?: number;
    timerLabel?: string;
    clientName?: string;
    cakeWeightKg?: number;
  };
}

export interface InventoryPantryItem {
  id: string;
  name: string;
  aliases: string[];
}

export class KitchenVoiceParser {
  private fuse: Fuse<InventoryPantryItem>;

  constructor(pantryItems: InventoryPantryItem[]) {
    this.fuse = new Fuse(pantryItems, {
      keys: ['name', 'aliases'],
      threshold: 0.45, // Lenient threshold for mixer noise garbles
      includeScore: true,
      minMatchCharLength: 3,
    });
  }

  parse(transcript: string): ParsedKitchenCommand {
    const clean = transcript.toLowerCase().trim();

    // 1. Undo Command
    if (/^(отмени|отмена|назад|верни|ой)$/i.test(clean)) {
      return { intent: 'UNDO_LAST_ACTION', rawTranscript: clean, confidence: 1.0, params: {} };
    }

    // 2. Query Current Cost / Selling Price
    if (/(сколько стоит|какая цена|посчитай себестоимость|итог|сколько вышло)/i.test(clean)) {
      return { intent: 'QUERY_CURRENT_COST', rawTranscript: clean, confidence: 0.95, params: {} };
    }

    // 3. Pan Scaling Command (e.g. "форма 20 сантиметров", "пересчитай на 22 круг")
    const panMatch = clean.match(/(?:форма|диаметр|круг|пересчитай на)\s+(\d{2})\s*(?:см|сантиметр)?/i);
    if (panMatch) {
      return {
        intent: 'SCALE_PAN_DIAMETER',
        rawTranscript: clean,
        confidence: 0.9,
        params: { targetDiameterCm: parseInt(panMatch[1], 10) },
      };
    }

    // 4. Timer Command (e.g. "таймер бисквит 35 минут", "поставь таймер 40 минут")
    const timerMatch = clean.match(/таймер(?:\s+на)?(?:\s+([а-яa-z\s]+))?\s+(\d+)\s*(?:мин|минут)/i);
    if (timerMatch) {
      return {
        intent: 'SET_BAKING_TIMER',
        rawTranscript: clean,
        confidence: 0.92,
        params: {
          timerLabel: timerMatch[1]?.trim() || 'Выпечка в духовке',
          timerMinutes: parseInt(timerMatch[2], 10),
        },
      };
    }

    // 5. Compile Max Quote in 1 phrase (e.g. "смета на торт сникерс два килограмма для марии")
    const quoteMatch = clean.match(/смета(?: на торт)?\s+([а-яa-z\s]+?)\s+(\d+(?:[.,]\d+)?)\s*(?:кг|килограмм).*?для\s+([а-яa-z]+)/i);
    if (quoteMatch) {
      return {
        intent: 'COMPILE_MAX_QUOTE',
        rawTranscript: clean,
        confidence: 0.88,
        params: {
          ingredientName: quoteMatch[1].trim(),
          cakeWeightKg: parseFloat(quoteMatch[2].replace(',', '.')),
          clientName: quoteMatch[3].trim(),
        },
      };
    }

    // 6. Add Ingredient Grams (e.g. "добавь муку 250 грамм", "сахар 180", "сливки тридцать три 400 грамм")
    const weightMatch = clean.match(/(?:добавь|плюс|положи)?\s*(.+?)\s+(\d+)\s*(?:г|гр|грамм|грэм)?$/i);
    if (weightMatch) {
      const candidateRawName = weightMatch[1].replace(/^(добавь|плюс|положи)\s+/i, '').trim();
      const grams = parseInt(weightMatch[2], 10);

      // Perform Fuzzy Lookup against Pantry
      const fuzzyResults = this.fuse.search(candidateRawName);
      if (fuzzyResults.length > 0 && (fuzzyResults[0].score ?? 1) <= 0.45) {
        const best = fuzzyResults[0].item;
        return {
          intent: 'ADD_INGREDIENT_GRAMS',
          rawTranscript: clean,
          confidence: 1 - (fuzzyResults[0].score ?? 0),
          params: {
            ingredientName: best.name,
            matchedIngredientId: best.id,
            quantityGrams: grams,
          },
        };
      }
    }

    return { intent: 'UNKNOWN', rawTranscript: clean, confidence: 0.1, params: {} };
  }
}
```

---

### 2.2. Audio Feedback Synthesizer (`expo-speech`)

```typescript
// src/services/voice/kitchenSpeechFeedback.ts
import * as Speech from 'expo-speech';

export class KitchenSpeechFeedback {
  static speakConfirmation(message: string): void {
    Speech.stop(); // Stop any pending utterances
    Speech.speak(message, {
      language: 'ru-RU',
      pitch: 1.0,
      rate: 1.05, // Crisp, natural cadence
      quality: Speech.VoiceQuality.Enhanced,
    });
  }

  static announceCost(costRub: number, sellingPriceRub: number): void {
    const msg = `Себестоимость ${Math.round(costRub)} рублей. Рекомендуемая розничная цена ${Math.round(
      sellingPriceRub
    )} рублей.`;
    this.speakConfirmation(msg);
  }

  static announceTimerSet(label: string, minutes: number): void {
    const msg = `Таймер ${label} на ${minutes} минут запущен.`;
    this.speakConfirmation(msg);
  }
}
```

---

### 2.3. Billboard HUD & Knuckle Undo Terminal (`kitchen-mode/index.tsx`)

Screen 5.1 provides **True OLED Dark Mode** (#000000 background) with $44+$ pt fonts for effortless visibility from $1.5$ meters away while working beside the oven or mixing station:

```tsx
// app/kitchen-mode/index.tsx
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { Mic, MicOff, RotateCcw, Volume2, ShieldAlert } from 'lucide-react-native';
import { useDessertCalculatorStore } from '@/store/useDessertCalculatorStore';
import { KitchenVoiceParser, ParsedKitchenCommand } from '@/services/voice/kitchenVoiceParser';
import { KitchenSpeechFeedback } from '@/services/voice/kitchenSpeechFeedback';

export default function KitchenVoiceTerminalScreen() {
  useKeepAwake(); // Enforce continuous screen wake lock beside oven

  const store = useDessertCalculatorStore();
  const [isListening, setIsListening] = useState(false);
  const [recognizedText, setRecognizedText] = useState('Слушаю вас...');
  const [historyLog, setHistoryLog] = useState<string[]>([]);
  const [lastUndoSnapshot, setLastUndoSnapshot] = useState<any | null>(null);
  const [undoActive, setUndoActive] = useState(false);
  const undoTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const parser = useRef(
    new KitchenVoiceParser([
      { id: '1', name: 'Мука пшеничная в/с', aliases: ['мука', 'муку'] },
      { id: '2', name: 'Сахар белый', aliases: ['сахар'] },
      { id: '3', name: 'Сливочное масло 82.5%', aliases: ['масло', 'сливочное'] },
      { id: '4', name: 'Сливки 33% животные', aliases: ['сливки', 'сливы', 'жирные сливки'] },
      { id: '5', name: 'Сыр Маскарпоне', aliases: ['маскарпоне', 'сыр маскарпоне'] },
      { id: '6', name: 'Шоколад темный 54%', aliases: ['шоколад', 'темный шоколад', 'каллебаут'] },
    ])
  ).current;

  const handleCommandExecution = (command: ParsedKitchenCommand) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    switch (command.intent) {
      case 'ADD_INGREDIENT_GRAMS':
        if (command.params.matchedIngredientId && command.params.quantityGrams) {
          // Save snapshot for Knuckle Undo
          setLastUndoSnapshot([...store.components]);
          setUndoActive(true);
          if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
          undoTimeoutRef.current = setTimeout(() => setUndoActive(false), 10000);

          store.addComponent({
            id: crypto.randomUUID(),
            componentType: 'ingredient',
            ingredientId: command.params.matchedIngredientId,
            name: command.params.ingredientName || 'Ингредиент',
            quantityGOrUnits: command.params.quantityGrams,
            weightG: command.params.quantityGrams,
            unitCostPerGramOrUnit: 0.65,
            computedCostRub: Math.round(command.params.quantityGrams * 0.65 * 100) / 100,
            allergens: ['глютен'],
          });

          KitchenSpeechFeedback.speakConfirmation(
            `Добавлено: ${command.params.ingredientName}, ${command.params.quantityGrams} грамм.`
          );
          setHistoryLog((prev) => [`+ ${command.params.ingredientName} (${command.params.quantityGrams}г)`, ...prev]);
        }
        break;

      case 'QUERY_CURRENT_COST':
        KitchenSpeechFeedback.announceCost(
          store.computed.calculatedCostPriceRub,
          store.computed.recommendedSellingPriceRub
        );
        break;

      case 'UNDO_LAST_ACTION':
        triggerKnuckleUndo();
        break;

      default:
        KitchenSpeechFeedback.speakConfirmation('Команда не распознана. Повторите.');
    }
  };

  const triggerKnuckleUndo = () => {
    if (lastUndoSnapshot) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      // Restore previous components
      store.initialize({ components: lastUndoSnapshot });
      setLastUndoSnapshot(null);
      setUndoActive(false);
      KitchenSpeechFeedback.speakConfirmation('Действие успешно отменено.');
      setHistoryLog((prev) => ['↩️ Отмена последнего действия', ...prev]);
    }
  };

  return (
    <View className="flex-1 bg-black px-5 pt-12 pb-6 justify-between">
      {/* 1.5-Meter Billboard HUD Header */}
      <View>
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-xs font-black tracking-widest text-neutral-500 uppercase">
            KITCHEN HUD BILLBOARD • OLED
          </Text>
          <View className="flex-row items-center bg-neutral-900 px-3 py-1.5 rounded-full border border-neutral-800">
            <View className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-2 animate-pulse" />
            <Text className="text-xs font-bold text-neutral-300">MIC: 78 dB NOISE FILTER</Text>
          </View>
        </View>

        {/* Massive 48pt Figures */}
        <View className="bg-neutral-950 border border-neutral-800 rounded-3xl p-6 my-2 shadow-2xl">
          <Text className="text-sm font-semibold text-neutral-400 mb-1">ИТОГОВАЯ СТОИМОСТЬ</Text>
          <Text className="text-6xl font-black text-amber-400 tracking-tight">
            {store.computed.recommendedSellingPriceRub} ₽
          </Text>
          <View className="flex-row justify-between mt-3 pt-3 border-t border-neutral-900">
            <Text className="text-lg text-neutral-400 font-medium">
              Себестоимость: <Text className="text-white font-bold">{store.computed.calculatedCostPriceRub} ₽</Text>
            </Text>
            <Text className="text-lg text-emerald-400 font-bold">
              В карман: {store.computed.pocketIncomeRub} ₽
            </Text>
          </View>
        </View>

        {/* Live Recognized Transcription */}
        <View className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4 my-2">
          <Text className="text-xs text-neutral-500 uppercase font-bold mb-1">РАСПОЗНАННЫЙ ГОЛОС</Text>
          <Text className="text-2xl font-bold text-white">{recognizedText}</Text>
        </View>
      </View>

      {/* Recent Action Feed */}
      <View className="flex-1 my-3 bg-neutral-950/80 rounded-2xl p-4 border border-neutral-900">
        <Text className="text-xs text-neutral-500 uppercase font-bold mb-2">ПОСЛЕДНИЕ ОПЕРАЦИИ</Text>
        <ScrollView>
          {historyLog.slice(0, 5).map((log, i) => (
            <Text key={i} className="text-base text-neutral-300 font-medium py-1">
              • {log}
            </Text>
          ))}
        </ScrollView>
      </View>

      {/* Ergonomic Knuckle Emergency Undo Bar (F-050) */}
      {undoActive && (
        <TouchableOpacity
          onPress={triggerKnuckleUndo}
          className="w-full h-18 bg-red-600 rounded-2xl items-center justify-center flex-row mb-3 shadow-lg"
          accessibilityLabel="Аварийная отмена костяшкой"
        >
          <RotateCcw size={28} color="#FFFFFF" className="mr-2" />
          <Text className="text-xl font-black text-white uppercase tracking-wider">
            ОТМЕНИТЬ (КОСТЯШКОЙ)
          </Text>
        </TouchableOpacity>
      )}

      {/* Huge Mic Toggle Button */}
      <TouchableOpacity
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          setIsListening(!isListening);
          if (!isListening) {
            setRecognizedText('«Сливки 400 грамм»...');
            // Simulate voice parser hit
            handleCommandExecution(parser.parse('добавь сливки 400 грамм'));
          }
        }}
        className={`w-full h-20 rounded-3xl items-center justify-center flex-row border ${
          isListening ? 'bg-amber-500 border-amber-400' : 'bg-neutral-800 border-neutral-700'
        }`}
      >
        {isListening ? <Mic size={32} color="#000000" /> : <MicOff size={32} color="#FFFFFF" />}
        <Text
          className={`text-2xl font-black ml-3 uppercase ${
            isListening ? 'text-black' : 'text-white'
          }`}
        >
          {isListening ? 'СЛУШАЮ КУХНЮ...' : 'ВКЛЮЧИТЬ МИКРОФОН'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
```

---

## 3. Step-by-Step Implementation Steps

1. **Step 1: On-Device STT/TTS Integration**
   - Configure `expo-speech-recognition` for Russian language model (`ru-RU`).
   - Implement `KitchenSpeechFeedback` using `expo-speech` with configured speed and pitch.

2. **Step 2: Fuzzy Culinary Grammar Parser**
   - Initialize `KitchenVoiceParser` with `fuse.js` indexing Pantry vocabulary, synonyms, and phonetic approximations.
   - Test against noisy speech transcriptions (*«сливы тридцать три 500 грамм»* $\rightarrow$ *«Сливки 33%»*).

3. **Step 3: Billboard HUD Screen 5.1**
   - Create `app/kitchen-mode/index.tsx` in True OLED Dark Mode (`#000000`).
   - Integrate `expo-keep-awake` to prevent phone lock while actively baking.
   - Enforce minimum font sizes: primary numbers $\ge 48$ pt, secondary labels $\ge 18$ pt.

4. **Step 4: Knuckle Emergency Undo Bar (F-050)**
   - Implement 10-second rollback buffer upon every voice modification.
   - Deliver heavy tactile vibration feedback via `expo-haptics` (`ImpactFeedbackStyle.Heavy`).

5. **Step 5: Voice-to-Quote Compiler Bridge (F-051)**
   - Parse composite quotes (*«Смета на торт Наполеон два килограмма для Елены»*) and navigate to Screen 5.2 pre-populating fields.

---

## 4. Edge Cases & Error Handling

1. **Continuous Mixer Noise Saturation (85 dB):**
   - *Condition:* High-frequency whine of hand mixer triggers false speech starts.
   - *Handling:* Audio calibration threshold (F-081) sets root-mean-square (RMS) speech power threshold above ambient baseline; parser rejects utterances with confidence score $< 0.5$.
2. **Grammar Ambiguity (e.g. «сливы» vs «сливки»):**
   - *Condition:* Noisy phonetic transcription matches both fresh plums (*«сливы»*) and whipping cream (*«сливки»*).
   - *Handling:* Context-aware ranking: in cake recipes, dairy creams have higher usage weight than fresh plums.
3. **Accidental Knuckle Double-Tap:**
   - *Condition:* Chef hits Undo bar twice rapidly.
   - *Handling:* Debounce timer (800 ms) prevents multiple cascading undo triggers.
4. **Offline No-Internet Kitchen Basements:**
   - *Condition:* App operates in a reinforced concrete basement with no cellular signal.
   - *Handling:* Native on-device speech recognizer runs 100% locally with zero cloud API reliance.

---

## 5. Acceptance Criteria (AC)

- **AC-1:** Spoken commands like *«Добавь муку 250 грамм»* parse and update recipe state in under 350 ms.
- **AC-2:** Audio feedback audibly recites confirmation via `expo-speech` in Russian within 500 ms of command completion.
- **AC-3:** Screen 5.1 Billboard HUD remains continuously readable from a distance of 1.5 meters under varied lighting.
- **AC-4:** `expo-keep-awake` prevents display dimming and locking as long as Screen 5.1 is active.
- **AC-5:** Knuckle-tap Undo bar provides heavy haptic response and reverts the previous state within 10 seconds.
- **AC-6:** 1-phrase quote dictation seamlessly populates Screen 5.2 quote generator.

---

## 6. Definition of Done (DoD)

- [ ] Unit tests for `KitchenVoiceParser` pass across 30 common Russian kitchen voice patterns.
- [ ] No memory leaks or audio session collisions between `expo-speech-recognition` and `expo-speech`.
- [ ] Verified on physical Android and iOS devices inside a kitchen with active mixer noise (75–85 dB).
- [ ] Keep-Awake tested over 45 minutes of continuous baking without screen sleep.
- [ ] Technical documentation aligned with `Features/voice-kitchen-assistant.md` and `Screens/hands-free-kitchen-screen.md`.
