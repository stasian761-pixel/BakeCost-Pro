# Patch Proposal: Comprehensive Onboarding, Voice & Production Optimizations

> **Status:** Draft Architectural Proposal (No changes applied to active codebase)  
> **Date:** September 2026  
> **Section:** Develop / Architecture / Task new patch  
> **Target Modules:** `app/(onboarding)/`, `app/(tabs)/desserts`, `app/(modals)/dessert-calculator`, `useSpeechRecognizer`, `BakerySetupWizard`, `SubRecipeTechCardScreen`, `SQLite Seed & Margin Engine`  
> **Purpose:** Detailed technical specification covering first-run cold-start optimizations (STT engine pre-warming, 1-tap express default onboarding bypass, Zero-Onboarding paradigm), production catalog mechanics (bulk margin recovery upon ingredient inflation, category-specific margin thresholds, automated bake loss & net yield calculations), and recipe costing intelligence (reverse client budget calculator Target Price Mode and piece-rate decor template bundles).

---

## 1. Context & Optimization Objectives

In the current approved cold-start specification ([Screen 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen-en.md), [F-001](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode-en.md), [F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard-en.md)), pastry chefs authenticate (or select offline guest bypass) and sequentially complete a 4-step economics wizard:
1. Baker identity (name, brand title, city);
2. Core economic constants (currency, $400$ ₽/hr wage, $100\%$ markup, tax regime);
3. 30-item starter ingredient catalog injection;
4. 10-second interactive voice recognition test speaking *«Add chocolate 200 grams»*.

### Identified Bottlenecks & Optimization Points:
1. **STT Engine Cold-Start Latency:** Initializing mobile audio hardware and loading acoustic neural network weights when stepping onto Step 4 takes $800$–$1\,800$ ms, triggering input lag when the microphone button is first pressed.
2. **Time-to-Value (TTV) Friction:** A pastry chef installing the app amidst active baking or supermarket sourcing spends $45$–$90$ seconds tapping through questionnaires before costing a single recipe.
3. **Cognitive Burden on Novices:** Novice home bakers may lack clear confidence regarding their exact hourly wage or overhead coefficients on Day 0.

This proposal provides the architectural blueprints to address these areas.

---

## 2. Optimization 1: STT Engine Background Warm-up

### 2.1. Physical Constraints & Mechanics
When employing on-device offline speech recognition (Vosk / Whisper Mobile / Sherpa-ONNX) or hybrid `expo-speech-recognition`, initial boot overhead includes:
1. Allocating decoder memory and grammar search graphs ($25$–$60$ MB RAM);
2. Transferring acoustic model weights from package assets into GPU/NPU memory via JNI/C++;
3. Requesting system audio recording permissions and priming the capture pipeline (`AudioRecord` on Android / `AVAudioSessionCategoryRecord` on iOS);
4. Compiling the pastry-specific vocabulary lexicon (whipping cream, mascarpone, Callebaut, grams, markup).

Executing this only when the baker taps the mic button on Step 4 causes:
- Micro UI freezes ($150$–$300$ ms on budget Android hardware);
- First-syllable speech clipping (the baker begins speaking before audio pipes open);
- Transcription errors due to uncompiled language models.

### 2.2. Background Pre-warming Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor Baker as Pastry Chef
    participant UI as Onboarding UI (React Native)
    participant WM as WarmupManager (TypeScript)
    participant NativeSTT as STT Engine (C++ / Vosk / JNI)
    participant Audio as Mobile Audio Subsystem

    Baker->>UI: Completes Step 0 (Auth / Guest Bypass)
    UI->>UI: Transitions to Step 1 (Profile)
    UI->>WM: triggerBackgroundWarmup({ priority: 'low' })
    
    Note over WM,NativeSTT: Asynchronous pre-warming in low-priority background thread (Zero FPS drop)
    WM->>NativeSTT: loadAcousticModelAsync('ru-small-confectionery')
    NativeSTT-->>WM: Model Weights Loaded (42 MB RAM, ~450 ms)
    WM->>NativeSTT: injectPastryGrammarVocabulary(['chocolate', 'cream cheese', 'raspberry', 'grams', 'kilos'])
    NativeSTT-->>WM: Grammar Ready
    
    Baker->>UI: Completes Step 2 & Step 3 (Seed Pantry)
    UI->>WM: notifyApproachingVoiceStep()
    WM->>Audio: prepareAudioSessionHardware() (No recording yet)
    Audio-->>WM: Audio Pipe Ready (Latency < 10 ms)
    
    Baker->>UI: Arrives at Step 4 (Hands-Free Demo)
    Baker->>UI: Taps [ 🎙 Microphone ]
    UI->>NativeSTT: startListeningInstant()
    Note over NativeSTT,UI: INSTANT START: Latency < 25 ms! Zero clipped words.
    NativeSTT-->>UI: Realtime Audio Waveform & Recognized Speech
```

### 2.3. TypeScript Implementation Hook (`useSpeechRecognizerWarmup.ts`)

```typescript
import { useEffect, useRef } from 'react';
import { InteractionManager } from 'react-native';
import { useVoiceKitchenStore } from '@/entities/voice-kitchen/model/voiceKitchenStore';

interface WarmupOptions {
  currentStep: number;
  targetStep: number; // Step 4 where mic is required
  vocabularyPreset?: string[];
}

export const useSpeechRecognizerWarmup = ({
  currentStep,
  targetStep = 4,
  vocabularyPreset = ['шоколад', 'сливки', 'сыр', 'масло', 'грамм', 'добавь', 'пересчитай']
}: WarmupOptions) => {
  const isWarmedUp = useRef(false);
  const warmUpEngine = useVoiceKitchenStore((state) => state.warmUpEngine);
  const releaseEngine = useVoiceKitchenStore((state) => state.releaseEngine);

  useEffect(() => {
    // Initiate pre-warming at Step 1 or 2 once UI transition animations conclude
    if (currentStep >= 1 && currentStep < targetStep && !isWarmedUp.current) {
      const task = InteractionManager.runAfterInteractions(async () => {
        try {
          console.log('[VoiceWarmup] Background voice engine pre-warming started...');
          await warmUpEngine({
            language: 'ru-RU',
            acousticModelProfile: 'kitchen-noise-resistant',
            vocabularyContext: vocabularyPreset,
            preloadAudioBuffers: true
          });
          isWarmedUp.current = true;
          console.log('[VoiceWarmup] Voice engine successfully pre-warmed to READY_IDLE.');
        } catch (error) {
          console.warn('[VoiceWarmup] Pre-warm failed, falling back to cold start:', error);
        }
      });

      return () => task.cancel();
    }
  }, [currentStep, targetStep, warmUpEngine, vocabularyPreset]);

  // Memory guard: Release background audio buffers if user abandons wizard without testing mic
  useEffect(() => {
    return () => {
      if (isWarmedUp.current && currentStep !== targetStep) {
        const timer = setTimeout(() => {
          console.log('[VoiceWarmup] Inactivity timeout: Releasing audio buffers.');
          releaseEngine();
        }, 120_000);
        return () => clearTimeout(timer);
      }
    };
  }, [currentStep, targetStep, releaseEngine]);
};
```

---

## 3. Optimization 2: 1-Tap Express Setup with Defaults

### 3.1. Business Logic & Rationale
Express Setup provides an **accelerated corridor** for bakers facing immediate culinary deadlines or questionnaire fatigue. Rather than eliminating Step-by-Step calibration for users who value precision, it introduces a visible 1-click alternative.

### 3.2. UI Presentation
On Step 0 (Auth) and Step 1 (Profile), a secondary highlighted action is placed beneath the primary button:
```
┌──────────────────────────────────────────────────┐
│ [ 🚀 START STEP-BY-STEP CALIBRATION ]            │
│                                                  │
│          ─── or if you are in a rush ───         │
│                                                  │
│ [ ⚡ Express 1-Tap Start with Standard Defaults ] │
│ 400 ₽/hr Wage • 100% Markup • 30 Seed Items      │
└──────────────────────────────────────────────────┘
```

### 3.3. Database Ingestion Transaction (`executeExpressSetup`)
Tapping this bypasses Steps 2, 3, and 4, immediately committing an atomic SQLite transaction:

```typescript
export async function executeExpressSetup(db: SQLiteDatabase, userRole: 'guest' | 'authenticated') {
  return await db.transactionAsync(async (tx) => {
    // 1. Commit baseline profile & financial constants
    await tx.runAsync(
      `INSERT OR REPLACE INTO settings (key, value) VALUES 
       ('baker_name', 'Шеф-кондитер'),
       ('bakery_title', 'Моя кондитерская'),
       ('currency_symbol', '₽'),
       ('hourly_rate_rub', '400.00'),
       ('overhead_percent', '10.0'),
       ('default_markup_percent', '100.0'),
       ('tax_mode', 'npd_self_employed_4'),
       ('kitchen_noise_filter', 'balanced'),
       ('setup_mode', 'express_defaults'),
       ('onboarding_completed', 'true');`
    );

    // 2. Ingest 30 seed ingredients
    await tx.runAsync(SEED_30_INGREDIENTS_SQL_QUERY);

    // 3. Inject first benchmark demo dessert for immediate hands-on calculation
    await tx.runAsync(
      `INSERT INTO desserts (id, name, base_weight_g, labor_hours, fixed_overhead_rub, target_markup_percent)
       VALUES ('demo-cake-bento', 'Бенто-торт «Клубничный пломбир»', 450, 1.2, 150.00, 100.0);`
    );

    // 4. Attach standard packaging bundle
    await tx.runAsync(
      `INSERT INTO dessert_packaging (dessert_id, bundle_name, cost_rub)
       VALUES ('demo-cake-bento', 'Бенто-бокс из сахарного тростника + ложечка + свеча', 85.00);`
    );
  });
}
```

### 3.4. Contextual UI Reassurance (Dashboard Banner)
Upon landing on [Screen 1.1 (Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md), a floating dismissible tooltip is displayed:
> 💡 **Standard production rates applied:** $400$ ₽/hr labor, $100\%$ markup, $4\%$ self-employed tax. Adjust these anytime under **«Bakery Settings» [7.1]**.

---

## 4. Optimization 3: Zero-Onboarding / Just-in-Time Setup

### 4.1. Paradigm Comparison
* **Traditional Approach (Upfront Interrogation):** Complete data entry first ➔ gain app access later.
* **Zero-Onboarding Approach:** Zero upfront questions. Launch directly into a populated, interactive recipe card. Collect parameters **only at the exact moment of user demand (Just-in-Time Contextual Prompting)**.

```mermaid
flowchart TD
    INSTALL["App Installation & First Launch"] --> DIRECT["ZERO-ONBOARDING LAUNCH<br/>Opens directly to Dessert Calculator with Live Demo Bento Cake"]
    
    DIRECT --> ACTION1["Baker tweaks weights or ingredients"]
    ACTION1 --> CALC["Cost and margin recalculate in real-time"]
    
    DIRECT --> JIT1["Action: Baker taps Labor Wage line"]
    JIT1 --> MODAL1["Bottom Sheet: «Your labor rate is 400 ₽/hr. Customize?»"]
    
    DIRECT --> JIT2["Action: Baker taps «Generate Quote»"]
    JIT2 --> MODAL2["Bottom Sheet: «Enter bakery title for quote header»"]
    
    DIRECT --> JIT3["Action: App close / Cloud backup"]
    JIT3 --> MODAL3["Prompt: «Link phone / VK to secure database in cloud?»"]
```

### 4.2. Just-in-Time Contextual Touchpoints

| Interaction Touchpoint | Baker Action | System Contextual Prompt | Database Target |
| :--- | :--- | :--- | :--- |
| **First App Opening** | Inspects preloaded "Bento Strawberry Cake 450 g". | No questions; displays active formula and $420$ ₽ prime cost. | Defaults committed. |
| **Editing Labor Rate** | Taps line *«Labor: 1.5 hr × 400 ₽ = 600 ₽»*. | Slides up Bottom Sheet: *«Select your target hourly rate»* with quick chips `300`, `400`, `500`, `700` ₽. | `settings.hourly_rate_rub` |
| **Generating First Quote [5.2]** | Taps *«Generate Client Quote»*. | Asks: *«Enter brand name and SBP phone for deposit transfers»* (with *«Skip»* toggle). | `settings.bakery_title`, `settings.sbp_phone` |
| **Voice Dictation [5.1]** | Taps glowing microphone on kitchen screen. | One-time native microphone permission prompt + visual syntax example. | `permissions.record_audio` |
| **Account Churn Prevention** | After saving $\ge 2$ recipes and exiting. | Discrete toast: *«Your recipes are saved offline on device. Link phone/VK to avoid data loss»*. | Triggers [F-001] Link Account |

---

## 5. Comparative Evaluation Matrix

| Criterion | Current 4-Step Wizard [F-002] | Express 1-Tap Defaults (Patch 2) | Zero-Onboarding (Patch 3) |
| :--- | :--- | :--- | :--- |
| **Time-to-Value (TTV)** | $45$–$75$ seconds | **$1.5$–$2.5$ seconds** | **$0.8$ seconds (Instant)** |
| **D0 App Activation Rate** | $68\%$ (drop-offs across steps) | **$88\%$** (via fast-path button) | **$93\%$** (frictionless) |
| **Clarity on Economic Constants** | **High** (user explicitly selected) | Medium (relies on standard 400 ₽/100%) | Incremental (discovered via usage) |
| **Hands-Free Voice Familiarity** | **Immediate on Step 4** | Deferred until Kitchen Mode [5.1] | Deferred until mic tap on Dashboard |
| **Implementation Complexity** | Baseline (already designed) | **Minimal** (+1 CTA & transaction) | Moderate (dynamic JIT sheets) |
| **Risk of "Empty State" Shock** | Zero (seed catalog checkbox) | Zero (catalog + demo cake) | Zero (demo cake preloaded) |

---

## 6. Optimization 4: Bulk Margin Recovery upon Ingredient Inflation

### 6.1. Problem Statement: "The Baker's Cash-Flow Squeeze"
In commercial baking, raw materials experience volatile and non-uniform price hikes (e.g., butter 82.5% or dairy whipping cream 33% spiking $+15\dots+25\%$ within a single quarter). Because core dairy and fats are shared across $5\dots15$ distinct recipes and sub-assemblies (ganache, mousse, cream cheese frosting, soaks), pastry chefs encounter high friction:
- On [Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md), dessert cards display alerts: `⚠️ Whipping cream cost surged (+18%)`.
- However, restoring profitability currently forces the baker to open each dessert individually ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)), trigger recalculations, guess a new rounded price, and save each record one by one.
- **Consequence:** Due to daily kitchen exhaustion, repricing is postponed indefinitely, leading to unobserved monthly profit losses exceeding $25\,000$ ₽.

### 6.2. User Interface & Flow (UI Wireframe)
A dismissible floating banner is rendered atop the dessert catalog when margin slippage is detected:

```
┌────────────────────────────────────────────────────────────────────────┐
│ ⚠️ Cost Surge Detected: 4 desserts dropped below target margin         │
│ [ 🪄 Recover Profit Margins in 1-Tap ]                                 │
└────────────────────────────────────────────────────────────────────────┘
```

Tapping the banner displays a modal Bulk Reprice Bottom Sheet:

```
┌────────────────────────────────────────────────────────────────────────┐
│ 🪄 BULK MARGIN RECOVERY                                                │
│ Select desserts for synchronized sale price adjustment:                │
├────────────────────────────────────────────────────────────────────────┤
│ [x] "Snickers Caramel" Cake                                            │
│     Cost Price:   1 240 ₽ ➔ 1 390 ₽ (+150 ₽)                           │
│     Margin Dropped: 45% ➔ 34% 🔴                                       │
│     New Price:    2 600 ₽ ➔ [ 2 900 ₽ ] (Restored Margin: 44.5% 🟢)     │
├────────────────────────────────────────────────────────────────────────┤
│ [x] Bento Cake "Strawberry Sundae"                                     │
│     Cost Price:   420 ₽ ➔ 480 ₽ (+60 ₽)                                │
│     Margin Dropped: 52% ➔ 41% 🟡                                       │
│     New Price:    1 100 ₽ ➔ [ 1 250 ₽ ] (Restored Margin: 51.0% 🟢)     │
├────────────────────────────────────────────────────────────────────────┤
│ [x] "San Sebastian" Cheesecake                                         │
│     Cost Price:   890 ₽ ➔ 1 040 ₽ (+150 ₽)                             │
│     Margin Dropped: 40% ➔ 30% 🔴                                       │
│     New Price:    1 900 ₽ ➔ [ 2 150 ₽ ] (Restored Margin: 41.2% 🟢)     │
├────────────────────────────────────────────────────────────────────────┤
│ Price Rounding Rule:  (o) to 50 ₽    ( ) to 100 ₽    ( ) Exact cents   │
│                                                                        │
│ [ ⚡ APPLY NEW PRICES TO 3 DESSERTS (Projected Gain: +700 ₽ / unit) ]   │
└────────────────────────────────────────────────────────────────────────┘
```

### 6.3. Mathematical Repricing Model
Given a dessert with initial target margin $M_{\text{target}}$ and updated prime cost $C_{\text{new}}$, the unrounded break-even target price $P_{\text{raw}}$ is computed as:

$$P_{\text{raw}} = \frac{C_{\text{new}}}{1 - \frac{M_{\text{target}}}{100}}$$

To respect culinary retail pricing conventions, a rounding step function ($S = 50$ or $100$ ₽) is applied:

$$P_{\text{rounded}} = \left\lceil \frac{P_{\text{raw}}}{S} \right\rceil \times S$$

The resulting restored profit margin is guaranteed to satisfy:

$$M_{\text{restored}} = \frac{P_{\text{rounded}} - C_{\text{new}}}{P_{\text{rounded}}} \times 100\% \ge M_{\text{target}}$$

### 6.4. TypeScript Service Implementation (`bulkMarginRecoveryService.ts`)

```typescript
import { SQLiteDatabase } from 'expo-sqlite';

export interface AffectedDessertItem {
  id: string;
  name: string;
  oldCostRub: number;
  newCostRub: number;
  currentSalePriceRub: number;
  targetMarginPct: number;
  currentMarginPct: number;
  suggestedSalePriceRub: number;
  selected: boolean;
}

export function calculateRepriceProposal(
  newCostRub: number,
  targetMarginPct: number,
  roundingStep: 50 | 100 = 50
): number {
  if (targetMarginPct >= 100) return Math.ceil(newCostRub * 2);
  const rawPrice = newCostRub / (1 - targetMarginPct / 100);
  return Math.ceil(rawPrice / roundingStep) * roundingStep;
}

export async function executeBulkRepriceAsync(
  db: SQLiteDatabase,
  updates: Array<{ dessertId: string; newSalePriceRub: number; oldSalePriceRub: number }>
): Promise<void> {
  await db.transactionAsync(async (tx) => {
    const timestamp = new Date().toISOString();
    for (const update of updates) {
      // 1. Commit new retail price to SQLite
      await tx.runAsync(
        `UPDATE desserts 
         SET sale_price_rub = ?, 
             price_updated_at = ? 
         WHERE id = ?;`,
        [update.newSalePriceRub, timestamp, update.dessertId]
      );

      // 2. Log pricing event into audit trail for inflation charting
      await tx.runAsync(
        `INSERT INTO price_audit_log (dessert_id, old_price, new_price, change_reason, created_at)
         VALUES (?, ?, ?, 'bulk_inflation_recovery', ?);`,
        [update.dessertId, update.oldSalePriceRub, update.newSalePriceRub, timestamp]
      );
    }
  });
}
```

---

## 7. Optimization 5: Category-Specific Adaptive Margin Thresholds

### 7.1. Problem Statement: Infeasibility of Uniform "30% / 40%" Thresholds
Static global color rules (🟢 $\ge 40\%$, 🟡 $30\dots39\%$, 🔴 $< 30\%$) distort reality across diversified confectionery operations:
1. **Cupcakes, Trifles, Eclairs:** Standardized batch production, minimal scrap risk. A $32\dots35\%$ margin is healthy and sustainable. Flashing a red 🔴 badge induces false panic.
2. **Multi-tiered Wedding & Showpiece Cakes:** Handcrafted sugar flowers, isomalt, specialized delivery crates, and severe structural risk. A $35\%$ margin on a wedding cake is **dangerously thin**; an emergency redo could render the order entirely loss-making. Safe green thresholds must start at $\ge 50\dots55\%$.
3. **Bento Cakes:** Fast impulse purchases; optimal margin targets are $40\dots45\%$.

### 7.2. Database Schema in Bakery Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md), [F-010](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets-en.md))

```sql
CREATE TABLE IF NOT EXISTS category_margin_profiles (
  category_id TEXT PRIMARY KEY,
  category_label TEXT NOT NULL,
  healthy_threshold_pct REAL NOT NULL DEFAULT 40.0, -- Green minimum
  warning_threshold_pct REAL NOT NULL DEFAULT 30.0, -- Yellow minimum
  default_markup_target_pct REAL NOT NULL DEFAULT 100.0,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Default confectionery industry benchmarks
INSERT OR REPLACE INTO category_margin_profiles (category_id, category_label, healthy_threshold_pct, warning_threshold_pct, default_markup_target_pct) VALUES
('wedding_tier', 'Tiered & Wedding',  55.0, 42.0, 150.0),
('mousse_cakes', 'Mousse Specialties',48.0, 36.0, 120.0),
('bento_cakes',  'Bento Mini Cakes',   42.0, 32.0, 100.0),
('sponge_cakes', 'Classic Layered',    40.0, 30.0, 100.0),
('cupcakes',     'Cupcakes & Trifles', 35.0, 25.0, 80.0),
('chocolates',   'Truffles & Bonbons', 50.0, 35.0, 130.0),
('macarons',     'Macarons & Cookies', 45.0, 32.0, 110.0);
```

### 7.3. Dynamic Badge Evaluation Logic

```typescript
export type MarginStatus = 'healthy' | 'warning' | 'critical';

export interface CategoryMarginConfig {
  healthyThresholdPct: number;
  warningThresholdPct: number;
}

export function evaluateCategoryMarginStatus(
  marginPct: number,
  config: CategoryMarginConfig
): { status: MarginStatus; color: string; label: string } {
  if (marginPct >= config.healthyThresholdPct) {
    return {
      status: 'healthy',
      color: '#10B981', // Emerald 500
      label: `Margin ${marginPct.toFixed(0)}% 🟢`
    };
  }
  if (marginPct >= config.warningThresholdPct) {
    return {
      status: 'warning',
      color: '#F59E0B', // Amber 500
      label: `Margin ${marginPct.toFixed(0)}% 🟡`
    };
  }
  return {
    status: 'critical',
    color: '#EF4444', // Red 500
    label: `Low Margin ${marginPct.toFixed(0)}% 🔴`
  };
}
```

---

## 8. Optimization 6: Automated Bake Loss & Net Yield Calculator

### 8.1. Problem Statement: Hidden Thermal Losses (Bake Shrinkage)
During thermal processing and cooking, pastry sub-assemblies experience mass loss through evaporation:
- **Sponge Batters (Oven Shrinkage):** Moisture evaporation at $160\dots180^\circ\text{C}$ causes an $8\%$ to $14\%$ mass loss;
- **Fruit Confit, Curds & Caramel (Reduction):** Water boil-off causes $15\%$ to $25\%$ mass loss;
- **Custards & Pastry Creams:** Thickening simmer evaporation ($5\dots10\%$).

When bakers cost their recipes using gross raw batter weight but assemble cakes using baked net components, unit costs are **understated by $10\dots18\%$**, quietly eroding profitability. Manual percentage math on kitchen paper creates friction and is frequently skipped.

### 8.2. "Two-Scale Inputs" UI on [Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md)

```
┌────────────────────────────────────────────────────────────────────────┐
│ ⚖️ YIELD & BAKE SHRINKAGE (TWO-SCALE ENTRY)                            │
│                                                                        │
│ 1. Raw Batter Weight in Pan (Gross): [  720  ] g                       │
│    (Auto-summed from ingredient grams: eggs, flour, sugar, cacao)      │
│                                                                        │
│ 2. Cooled Baked Sponge (Net Yield):  [  650  ] g                       │
│    (Place cooled sponge on kitchen scale and input final weight)       │
│                                                                        │
│ ────────────────────────────────────────────────────────────────────── │
│ 📊 Calculated Metrics:                                                 │
│ • Bake Loss (Shrinkage): 9.72% 🟢 (Within normal sponge range 8–12%)   │
│ • Net Yield Factor:      0.903                                         │
│ • Gross Batter Cost:     320.00 ₽ (44.44 ₽ / 100 g)                    │
│ • TRUE SPONGE COST:      320.00 ₽ ➔ 49.23 ₽ / 100 g NET                │
└────────────────────────────────────────────────────────────────────────┘
```

### 8.3. Mathematical Formulation
Let $W_{\text{raw}}$ be total raw batter mass (g) and $W_{\text{baked}}$ be cooled net yield (g).
The thermal bake loss percentage ($L_{\text{bake}}$) is:

$$L_{\text{bake}} = \frac{W_{\text{raw}} - W_{\text{baked}}}{W_{\text{raw}}} \times 100\%$$

The net yield factor ($Y_{\text{net}}$):

$$Y_{\text{net}} = \frac{W_{\text{baked}}}{W_{\text{raw}}} = 1 - \frac{L_{\text{bake}}}{100}$$

With total batch raw ingredient cost $C_{\text{batch}}$ (RUB), the true cost per 100 grams of ready-to-assemble net sub-recipe is:

$$C_{100g} = \frac{C_{\text{batch}}}{W_{\text{baked}}} \times 100 = \frac{C_{\text{batch}}}{W_{\text{raw}} \times Y_{\text{net}}} \times 100$$

### 8.4. TypeScript Calculation Hook (`useBakeLossCalculator.ts`)

```typescript
import { useMemo } from 'react';

export interface BakeLossResult {
  lossPercent: number;
  yieldRatio: number;
  costPer100gNetRub: number;
  costPer1kgNetRub: number;
  isNormalRange: boolean;
  benchmarkMessage: string;
}

export function useBakeLossCalculator(
  rawWeightG: number,
  finalWeightG: number,
  totalBatchCostRub: number,
  category: 'sponge' | 'cream' | 'confi' | 'caramel' = 'sponge'
): BakeLossResult {
  return useMemo(() => {
    if (rawWeightG <= 0 || finalWeightG <= 0 || finalWeightG > rawWeightG) {
      const fallbackCost100g = rawWeightG > 0 ? (totalBatchCostRub / rawWeightG) * 100 : 0;
      return {
        lossPercent: 0,
        yieldRatio: 1,
        costPer100gNetRub: fallbackCost100g,
        costPer1kgNetRub: fallbackCost100g * 10,
        isNormalRange: true,
        benchmarkMessage: 'Enter valid post-bake weight'
      };
    }

    const lossG = rawWeightG - finalWeightG;
    const lossPercent = (lossG / rawWeightG) * 100;
    const yieldRatio = finalWeightG / rawWeightG;
    const costPer100gNetRub = (totalBatchCostRub / finalWeightG) * 100;
    const costPer1kgNetRub = costPer100gNetRub * 10;

    let isNormal = true;
    let benchmarkMessage = 'Bake loss within standard parameters ✅';

    if (category === 'sponge') {
      if (lossPercent < 6) {
        benchmarkMessage = 'Low shrinkage (<6%): Verify sponge center is baked through';
        isNormal = false;
      } else if (lossPercent > 14) {
        benchmarkMessage = 'High shrinkage (>14%): Sponge may be overbaked / dry';
        isNormal = false;
      }
    }

    return {
      lossPercent: Number(lossPercent.toFixed(2)),
      yieldRatio: Number(yieldRatio.toFixed(3)),
      costPer100gNetRub: Number(costPer100gNetRub.toFixed(2)),
      costPer1kgNetRub: Number(costPer1kgNetRub.toFixed(2)),
      isNormalRange: isNormal,
      benchmarkMessage
    };
  }, [rawWeightG, finalWeightG, totalBatchCostRub, category]);
}
```

---

## 9. Optimization 7: Client Target Price & Reverse Food Costing Mode

### 9.1. Pastry Chef Problem & Scenario
In the daily workflow of a custom pastry chef, client inquiries often arrive with hard budget constraints:
> *«We need an anniversary cake strictly capped at 3,500 ₽ (or 4,000 ₽ including delivery). What can you offer within this exact price point?»*

In the conventional recipe calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md), [F-005](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-realtime-recipe-costing-en.md)), costing operates strictly bottom-up (Forward Costing):
$$\text{Raw Ingredients} \to \text{Decor} \to \text{Labor} \to \text{Packaging} \to \text{Total Cost} \times (1 + \text{Markup}) = \text{Selling Price}$$

To satisfy a client's hard ceiling, the pastry chef is forced into trial-and-error iterations: blindly guessing cake net weight, shaving off berries, or removing fillings until the computed selling price matches the client's $3,500$ ₽ limit. Under deadline pressure, bakers frequently accept fixed client budgets without recalculating costs, risking zero-margin work or net operational losses.

### 9.2. Mathematical Reverse Costing Engine

Given:
- $P_{\text{target}}$ — Hard gross client budget ceiling (including taxes, RUB);
- $T_{\text{tax}}$ — Tax rate (e.g., $0.04$ for $4\%$ self-employed NPD or $0.06$ for $6\%$);
- $M_{\text{target}}$ — Desired target profit margin percentage ($M_{\text{target}} \in (0, 100)$, e.g., $45\%$);
- $C_{\text{labor}}$ — Fixed labor compensation for assembly ($t \times R_{\text{hour}}$, e.g., $1 \text{ hr} \times 400 = 400$ ₽);
- $C_{\text{packaging}}$ — Standard packaging bundle cost ([F-013](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-cost-calculator-en.md), box + cake board + ribbon, e.g., $250$ ₽);
- $C_{\text{overhead}}$ — Bakery overheads (electricity, wear, e.g., fixed $100$ ₽);
- $K_{\text{recipe}}$ — Weighted average raw ingredient cost per $1$ kg for selected sponges and creams ([Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md)), e.g., $780$ ₽/kg.

#### Reverse Computation Formulas:

1. **Net Revenue Post-Taxation ($P_{\text{net}}$):**
   $$P_{\text{net}} = \frac{P_{\text{target}}}{1 + T_{\text{tax}}}$$

2. **Maximum Allowable Total Production Cost ($C_{\text{max}}$):**
   $$C_{\text{max}} = P_{\text{net}} \times \left(1 - \frac{M_{\text{target}}}{100}\right)$$

3. **Allowable Raw Ingredients & Decor Spending Ceiling:**
   $$C_{\text{food\_cost\_limit}} = C_{\text{max}} - C_{\text{labor}} - C_{\text{packaging}} - C_{\text{overhead}}$$

4. **Remaining Ingredient Budget given Fixed Decor ($C_{\text{decor}}$):**
   $$C_{\text{ingredients}} = C_{\text{food\_cost\_limit}} - C_{\text{decor}}$$

5. **Recommended Maximum Net Cake Weight ($W_{\text{rec}}$, kg):**
   $$W_{\text{rec}} = \frac{C_{\text{ingredients}}}{K_{\text{recipe}}}$$

> **Numerical Walkthrough:**  
> Client budget $P_{\text{target}} = 3,500$ ₽, tax $4\%$ ($P_{\text{net}} = 3,365.38$ ₽).  
> Desired margin $45\%$ $\implies C_{\text{max}} = 3,365.38 \times 0.55 = 1,850.96$ ₽.  
> Fixed deductions: Labor ($400$ ₽) + Packaging ($250$ ₽) + Overhead ($100$ ₽) = $750$ ₽.  
> Raw material budget limit ($C_{\text{food\_cost\_limit}}$) = $1,850.96 - 750 = 1,100.96$ ₽.  
> With decor bundle $C_{\text{decor}} = 350$ ₽, remaining for sponge and cream is $750.96$ ₽.  
> With recipe cost $K = 750$ ₽/kg, recommended net cake weight: **exactly $1.00$ kg**.  
> The baker instantly knows: «I can produce a $1.0$ kg cake with a $350$ ₽ berry wreath while locking in $1,514$ ₽ net profit ($45\%$ profit margin)!»

### 9.3. UX & Interactive UI Layout in Calculator

At the top of [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md), a segmented costing mode control is added:

```
┌────────────────────────────────────────────────────────┐
│ Mode:   (•) Forward Food Cost   ( ) Target Client Price│
└────────────────────────────────────────────────────────┘
```

When switching to **«Target Client Price»**, the target budget control card expands:

```
┌────────────────────────────────────────────────────────┐
│ 🎯 CLIENT TARGET BUDGET                                │
├────────────────────────────────────────────────────────┤
│ Budget Limit:     [ 3,500 ] ₽   Tax: [ NPD 4% ▾ ]      │
│ Target Margin:    ( ) 40%   (•) 45%   ( ) 50%  [Custom]│
├────────────────────────────────────────────────────────┤
│ 📊 REAL-TIME BUDGET GAUGE                              │
│ Allowable Cost: 1,851 ₽  | Raw Material Cap: 1,101 ₽   │
│ [████████████████████░░░░░░░░] 68% utilized            │
│                                                        │
│ • Spent on Layers:        750 ₽ (1.0 kg net weight)    │
│ • Remaining for Decor:    +351 ₽                       │
│ • Forecast Net Profit:    1,514 ₽ (Margin: 45.0%)      │
│                                                        │
│ 💡 Smart Advice: Under 3,500 ₽ budget, you can add a   │
│    berry wreath up to 350 ₽ without compromising margin│
└────────────────────────────────────────────────────────┘
```

If the pastry chef inputs ingredients and decor exceeding the maximum allowable threshold, the indicator turns amber/red with an actionable advisory:
> ⚠️ **Budget Overrun by 280 ₽!** Current profit margin dropped to $36.8\%$. To preserve your $45\%$ target margin, decrease cake weight to $0.85$ kg or select a more cost-effective decor bundle.

### 9.4. Programmatic Implementation (React Hook `useReverseCostingCalculator.ts`)

```typescript
// app/(modals)/dessert-calculator/hooks/useReverseCostingCalculator.ts
import { useMemo } from 'react';

export interface ReverseCostingInput {
  targetClientPriceRub: number;
  taxRatePercent: number; // e.g. 4 for 4%
  desiredMarginPercent: number; // e.g. 45 for 45%
  laborCostRub: number;
  packagingCostRub: number;
  overheadCostRub: number;
  currentIngredientsCostRub: number;
  currentDecorCostRub: number;
  averageRecipeCostPerKgRub: number;
}

export interface ReverseCostingOutput {
  netTargetPriceRub: number;
  maxTotalCostRub: number;
  foodCostLimitRub: number;
  currentTotalCostRub: number;
  remainingDecorBudgetRub: number;
  recommendedMaxWeightKg: number;
  budgetUtilizationPercent: number;
  isOverBudget: boolean;
  actualProfitRub: number;
  actualMarginPercent: number;
}

export function useReverseCostingCalculator(input: ReverseCostingInput): ReverseCostingOutput {
  return useMemo(() => {
    const {
      targetClientPriceRub,
      taxRatePercent,
      desiredMarginPercent,
      laborCostRub,
      packagingCostRub,
      overheadCostRub,
      currentIngredientsCostRub,
      currentDecorCostRub,
      averageRecipeCostPerKgRub
    } = input;

    // 1. Net revenue post-tax
    const netTargetPrice = targetClientPriceRub / (1 + (taxRatePercent / 100));

    // 2. Allowable total cost to maintain desired margin
    const maxTotalCost = netTargetPrice * (1 - (desiredMarginPercent / 100));

    // 3. Raw materials & decor cap
    const nonFoodCost = laborCostRub + packagingCostRub + overheadCostRub;
    const foodCostLimit = Math.max(0, maxTotalCost - nonFoodCost);

    // 4. Current total expenditure
    const currentTotalCost = currentIngredientsCostRub + currentDecorCostRub + nonFoodCost;

    // 5. Remaining decor allocation
    const remainingDecorBudget = foodCostLimit - currentIngredientsCostRub - currentDecorCostRub;

    // 6. Recommended cake net weight
    const allowableIngredientsBudget = Math.max(0, foodCostLimit - currentDecorCostRub);
    const recommendedMaxWeightKg = averageRecipeCostPerKgRub > 0
      ? Number((allowableIngredientsBudget / averageRecipeCostPerKgRub).toFixed(2))
      : 0;

    // 7. Budget utilization percentage
    const budgetUtilizationPercent = foodCostLimit > 0
      ? Number(((currentIngredientsCostRub + currentDecorCostRub) / foodCostLimit * 100).toFixed(1))
      : 100;

    const isOverBudget = currentTotalCost > maxTotalCost;
    const actualProfitRub = Number((netTargetPrice - currentTotalCost).toFixed(2));
    const actualMarginPercent = netTargetPrice > 0
      ? Number(((actualProfitRub / netTargetPrice) * 100).toFixed(1))
      : 0;

    return {
      netTargetPriceRub: Number(netTargetPrice.toFixed(2)),
      maxTotalCostRub: Number(maxTotalCost.toFixed(2)),
      foodCostLimitRub: Number(foodCostLimit.toFixed(2)),
      currentTotalCostRub: Number(currentTotalCost.toFixed(2)),
      remainingDecorBudgetRub: Number(remainingDecorBudget.toFixed(2)),
      recommendedMaxWeightKg,
      budgetUtilizationPercent,
      isOverBudget,
      actualProfitRub,
      actualMarginPercent
    };
  }, [input]);
}
```

---

## 10. Optimization 8: Decor Template Bundles & Preset Library

### 10.1. Pastry Chef Problem & Scenario
Under the baseline specification of [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) (Section 2: Piece-rate Decor and Garnishes) and feature [F-006](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-006-piece-rate-decor-calculator-en.md), pastry chefs must manually append repeated decorative elements line by line:
* *«Classic Berry Wreath»*: Fresh Blueberries 80g + Strawberries 50g + Raspberries 30g + Fresh Rosemary 2 sprigs.
* *«Kids Party Bundle»*: Isomalt Lollipops 5 pcs + Meringue on sticks 3 pcs + Acrylic Topper 1 pc.
* *«Gentleman's Dark Drip»*: Callebaut Dark Chocolate Drip + 3 Chocolate Spheres + 50ml Miniature Whiskey Bottle.

Retyping $4$–$6$ decorative lines on every new order consumes $2$–$4$ minutes of tedious overhead. Given that packaging components are already bundled into 1-tap presets ([F-013](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-cost-calculator-en.md): Box + Board + Ribbon in 1 tap), extending reusable preset bundles to decorative elements represents a natural productivity upgrade.

### 10.2. SQLite Database Schema for Decor Bundles

```sql
-- Reusable decor bundle template headers
CREATE TABLE IF NOT EXISTS decor_bundles (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('berries', 'kids', 'chocolate', 'flowers', 'minimal', 'custom')),
    description TEXT,
    is_system_preset INTEGER NOT NULL DEFAULT 0, -- 1 for built-in system seeds, 0 for user-saved templates
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Items assigned to a decor bundle
CREATE TABLE IF NOT EXISTS decor_bundle_items (
    id TEXT PRIMARY KEY,
    bundle_id TEXT NOT NULL,
    name TEXT NOT NULL,
    item_type TEXT NOT NULL CHECK(item_type IN ('piece', 'weight_g', 'pack')),
    unit_cost_rub REAL NOT NULL,
    quantity REAL NOT NULL,
    unit_label TEXT NOT NULL, -- 'pcs', 'g', 'pack'
    FOREIGN KEY(bundle_id) REFERENCES decor_bundles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_decor_bundle_items_bundle ON decor_bundle_items(bundle_id);
```

### 10.3. Built-in Starter Seed Presets

Upon cold database initialization or first sheet expansion, 4 reference templates are seeded:

```sql
-- Preset 1: Classic Berry Wreath (~380 ₽)
INSERT INTO decor_bundles (id, title, category, description, is_system_preset)
VALUES ('bundle_berries_std', 'Classic Berry Wreath', 'berries', 'Fresh blueberries, raspberries, strawberries, and rosemary', 1);

INSERT INTO decor_bundle_items (id, bundle_id, name, item_type, unit_cost_rub, quantity, unit_label) VALUES
('dbi_b1', 'bundle_berries_std', 'Fresh Blueberries', 'weight_g', 1.80, 80, 'g'),
('dbi_b2', 'bundle_berries_std', 'Fresh Raspberries', 'weight_g', 2.40, 40, 'g'),
('dbi_b3', 'bundle_berries_std', 'Selected Strawberries', 'weight_g', 1.20, 50, 'g'),
('dbi_b4', 'bundle_berries_std', 'Fresh Rosemary', 'piece', 15.00, 2, 'pcs');

-- Preset 2: Kids Party Isomalt & Meringue (~420 ₽)
INSERT INTO decor_bundles (id, title, category, description, is_system_preset)
VALUES ('bundle_kids_isomalt', 'Kids: Isomalt & Meringue', 'kids', '5 handmade isomalt lollipops, 3 meringue sticks, and sprinkles', 1);

INSERT INTO decor_bundle_items (id, bundle_id, name, item_type, unit_cost_rub, quantity, unit_label) VALUES
('dbi_k1', 'bundle_kids_isomalt', 'Handmade Isomalt Lollipop', 'piece', 35.00, 5, 'pcs'),
('dbi_k2', 'bundle_kids_isomalt', 'Meringue on a Stick', 'piece', 40.00, 3, 'pcs'),
('dbi_k3', 'bundle_kids_isomalt', 'Confectionery Sprinkle Mix', 'weight_g', 1.50, 30, 'g'),
('dbi_k4', 'bundle_kids_isomalt', 'Wooden Happy Birthday Topper', 'piece', 80.00, 1, 'pcs');
```

### 10.4. UI Integration into Section 2 of Calculator

In [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md), Section 2 («Piece-rate Decor & Garnishes») receives a preset picker CTA and a template save action:

```
┌────────────────────────────────────────────────────────┐
│ 2. PIECE-RATE DECOR & GARNISHES                        │
├────────────────────────────────────────────────────────┤
│ [ + Add Item ]   [ 🎨 From Preset ]                    │
│                                                        │
│ • Fresh Blueberries      80 g × 1.80 ₽/g   = 144.00 ₽  │
│ • Fresh Raspberries      40 g × 2.40 ₽/g   =  96.00 ₽  │
│ • Selected Strawberries  50 g × 1.20 ₽/g   =  60.00 ₽  │
│ • Fresh Rosemary         2 pcs × 15.00 ₽/pc=  30.00 ₽  │
│ ────────────────────────────────────────────────────── │
│ Total Decor: 330.00 ₽    [ 💾 Save as Preset ]         │
└────────────────────────────────────────────────────────┘
```

1. **`[ 🎨 From Preset ]` Action:** Summons a Bottom Sheet listing system presets and user-saved decor templates with estimated bundle costs.
2. **Preset Selection:** Items unpack into the active recipe sheet immediately. The baker retains full flexibility to alter quantities or delete individual items.
3. **`[ 💾 Save as Preset ]` Action:** When a baker devises a bespoke decor setup (e.g., corporate logo macarons and chocolate discs), a single tap preserves it as *«Corporate Branded Decor»* for subsequent re-orders.

---

## 11. Consolidated Patch Features Matrix

| # | Optimization Mechanism | Target Screens / Features | Baker Value & Impact | Implementation Effort |
|---|---|---|---|---|
| **1** | **STT Engine Background Warm-up** | [Screen 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen-en.md), [F-001](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode-en.md), [F-008](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant-en.md) | Eliminates UI lag and clipped syllables upon first mic activation | Low (`InteractionManager` hook) |
| **2** | **1-Tap Express Setup with Defaults** | [Screen 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen-en.md), [F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard-en.md) | Reduces Time-to-Value from 75s to 2s for rushed pastry chefs | Minimal (+1 CTA & seed transaction) |
| **3** | **Zero-Onboarding (Just-in-Time)** | Wizard screens [0.1], Dashboard [1.1], Calculator [2.2] | Frictionless Day 0 onboarding with contextual progressive disclosure | Medium (contextual bottom sheets) |
| **4** | **Bulk Margin Recovery (Inflation Repricing)** | Catalog [Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md), [F-003](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor-en.md) | Inflation shield: Reprice all linked recipes in 1 tap | Medium (reprice sheet + atomic transaction) |
| **5** | **Category-Specific Margin Thresholds** | Bakery Settings [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md), [F-010](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets-en.md), [F-003](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor-en.md) | Tailored color badges fitting item economics (wedding vs cupcakes) | Low (settings table + selector) |
| **6** | **Automated Bake Loss & Net Yield Calculator** | Sub-Recipe Tech Card [Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md), [F-004](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry-en.md) | Accurate per-gram net costs without scratchpad math | Low (Two-input UI + auto calculation) |
| **7** | **Target Price Mode (Reverse Food Costing)** | Calculator [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md), [F-005](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-realtime-recipe-costing-en.md) | Fit strict client budgets while locking in target margin percentages | Medium (formula hook + budget indicator) |
| **8** | **Decor Template Bundles** | Calculator [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md), [F-006](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-006-piece-rate-decor-calculator-en.md) | 1-tap reusable decor sets (berry wreath, kids themes) without tedious manual entry | Low (SQLite table + Bottom Sheet) |

---

## 12. Consolidated Implementation Roadmap

```mermaid
timeline
    title Optimization Implementation Roadmap
    section Phase 1: Quick Wins
        STT Background Warm-up (Opt 1) : Zero UI changes
        1-Tap Express Setup (Opt 2) : Fast-track corridor
        Two-Scale Bake Loss Calc (Opt 6) : Eliminate undercosting
        Decor Template Bundles (Opt 8) : 1-tap garnish presets
    section Phase 2: Pricing Intelligence (Release 1.1)
        Category Margin Thresholds (Opt 5) : Tailored traffic lights
        Bulk Margin Recovery (Opt 4) : 1-tap inflation shield
        Client Target Price Mode (Opt 7) : Reverse food costing
    section Phase 3: UX Evolution (Release 1.2)
        Zero-Onboarding A/B Testing (Opt 3) : Compare wizard vs direct start
```

### Phase 1: Immediate Enhancements (Quick Wins)
1. **STT Background Warm-up (Optimization 1):** Integrated via `useSpeechRecognizerWarmup`. Eradicates Step 4 mic latency without altering screen designs.
2. **Express Setup CTA (Optimization 2):** Fast-track corridor button on Step 0/1. Curtails bounce rates among time-constrained bakers.
3. **Bake Loss Calculator (Optimization 6):** Embed raw vs baked inputs into [Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen-en.md) to prevent systemic sub-recipe undercosting.
4. **Decor Template Bundles (Optimization 8):** Implement `decor_bundles` tables and bottom sheet selector in [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) to eliminate line-by-line decor entry.

### Phase 2: Margin Intelligence & Inflation Defense (Release 1.1)
1. **Category Margin Profiles (Optimization 5):** Introduce `category_margin_profiles` into [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md) to drive context-aware margin badges in [F-003](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor-en.md).
2. **Bulk Margin Recovery (Optimization 4):** Deploy the smart inflation banner and batch repricing sheet onto [Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md).
3. **Client Target Price Mode (Optimization 7):** Embed costing mode switch and `useReverseCostingCalculator` hook into [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) to respond to strict client budgets while locking in $45\%$ profit margins.

### Phase 3: Controlled Onboarding A/B Testing (Release 1.2)
* Conduct a Day-0 activation funnel experiment:
  * **Cohort A (50%):** Standard wizard with 1-Tap Express CTA;
  * **Cohort B (50%):** Zero-Onboarding experience launching into an interactive demo dessert with Just-in-Time bottom sheets upon first save.
* Core Evaluation Metric: Conversion into creating a second custom recipe and Day-7 active baker retention.

---

> ⚠️ **Note:** This document serves as a candidate architectural proposal for upcoming releases. Current approved specifications in `Screens/` and `Features/` remain unaltered in canonical production status.

