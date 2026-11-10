# Patch Proposal: Comprehensive Onboarding, Voice & Production Optimizations

> **Status:** Draft Architectural Proposal (No changes applied to active codebase)  
> **Date:** September 2026  
> **Section:** Develop / Architecture / Task new patch  
> **Target Modules:** `app/(onboarding)/`, `app/(tabs)/desserts`, `app/(modals)/dessert-calculator`, `useSpeechRecognizer`, `BakerySetupWizard`, `SubRecipeTechCardScreen`, `SQLite Seed & Margin Engine`  
> **Purpose:** Detailed technical specification covering first-run cold-start optimizations (STT engine background pre-warming, 1-tap express default onboarding bypass, Zero-Onboarding paradigm), catalog mechanics (bulk margin recovery upon ingredient inflation, category-specific margin thresholds, automated bake loss & net yield calculations), and recipe costing intelligence (reverse client budget calculator Target Price Mode and piece-rate decor template bundles).

---

## 1. Context & Optimization Objectives

In the current approved cold-start specification ([Экран 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md), [F-001](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode.md), [F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)), pastry chefs authenticate (or select offline guest bypass) and sequentially complete a 4-step economics wizard:
1. Baker identity (name, brand title, city);
2. Core economic constants (currency, $400$ ₽/hr wage, $100\%$ markup, tax regime);
3. 30-item starter ingredient catalog injection;
4. 10-second interactive voice recognition test speaking *«Добавь шоколад 200 грамм»*.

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
4. Compiling the pastry-specific vocabulary lexicon (сливки, маскарпоне, крем-чиз, каллебаут).

Executing this only when the baker taps the mic button on Step 4 causes:
- Micro UI freezes ($150$–$300$ ms on budget Android hardware);
- First-syllable speech clipping (the baker begins speaking *«Добавь...»* before audio pipes open);
- Transcription errors due to uncompiled language models.

### 2.2. Background Pre-warming Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor User as Кондитер
    participant UI as Экран Onboarding (React Native)
    participant WM as WarmupManager (TypeScript)
    participant NativeSTT as STT Engine (C++ / Vosk / Android JNI)
    participant Audio as Mobile Audio Subsystem

    User->>UI: Completes Step 0 (Auth / Guest Bypass)
    UI->>UI: Transitions to Step 1 (Profile)
    UI->>WM: triggerBackgroundWarmup({ priority: 'low' })
    
    Note over WM,NativeSTT: Asynchronous pre-warming in low-priority background thread (Zero FPS drop)
    WM->>NativeSTT: loadAcousticModelAsync('ru-small-confectionery')
    NativeSTT-->>WM: Model Weights Loaded (42 MB RAM, ~450 ms)
    WM->>NativeSTT: injectPastryGrammarVocabulary(['шоколад', 'сливки', 'сыр', 'масло', 'грамм', 'добавь', 'пересчитай'])
    NativeSTT-->>WM: Grammar Ready
    
    User->>UI: Completes Step 2 & Step 3 (Seed Pantry)
    UI->>WM: notifyApproachingVoiceStep()
    WM->>Audio: prepareAudioSessionHardware() (No recording yet)
    Audio-->>WM: Audio Pipe Ready (Latency < 10 ms)
    
    User->>UI: Arrives at Step 4 (Hands-Free Demo)
    User->>UI: Taps [ 🎙 Микрофон ]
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
          await warmUpEngine({ vocabulary: vocabularyPreset });
          isWarmedUp.current = true;
        } catch (error) {
          console.warn('[STT Warmup] Pre-warm suppressed, falling back to lazy load:', error);
        }
      });

      return () => task.cancel();
    }
  }, [currentStep, targetStep, warmUpEngine, vocabularyPreset]);

  // Clean up resources if onboarding is abandoned
  useEffect(() => {
    return () => {
      if (isWarmedUp.current && currentStep < targetStep) {
        releaseEngine();
      }
    };
  }, [currentStep, targetStep, releaseEngine]);
};
```

---

## 3. Optimization 2: «Экспресс-старт с дефолтами» (Express 1-Tap Setup)

### 3.1. Business Logic & Rationale
Express Setup provides an **accelerated corridor** for bakers facing immediate culinary deadlines or questionnaire fatigue. Rather than eliminating Step-by-Step calibration for users who value precision, it introduces a visible 1-click alternative.

### 3.2. UI Presentation
On Step 0 (Auth) and Step 1 (Profile), a secondary highlighted action is placed beneath the primary button:
```
┌──────────────────────────────────────────────────┐
│ [ 🚀 НАЧАТЬ ПОШАГОВУЮ НАСТРОЙКУ ]                │
│                                                  │
│         ─── или если некогда ───                 │
│                                                  │
│ [ ⚡ Экспресс-старт с базовыми настройками (1 сек) ]│
│ Ставка 400 ₽/ч • Наценка 100% • 30 продуктов     │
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
Upon landing on [Экран 1.1 (Главный дашборд)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), a floating dismissible tooltip is displayed:
> 💡 **Мы включили стандартные настройки для старта:** ставка $400$ ₽/час, наценка $100\%$, налог самозанятого $4\%$. Вы сможете скорректировать их в любой момент во вкладке **«Настройки» [7.1]**.

---

## 4. Optimization 3: Zero-Onboarding / Just-in-Time Setup

### 4.1. Concept
The Zero-Onboarding philosophy eliminates the Wizard entirely for first-time app launches:
1. User taps «Войти как гость» or authenticates;
2. Instantly opens [Экран 2.2 (Калькулятор десерта)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) with an interactive demo cake pre-loaded;
3. Time-to-Value drops to **under 5 seconds**.

### 4.2. Progressive Just-in-Time Disclosure
Instead of demanding financial constants up front, the application solicits them organically during real operations:
- When the baker alters the wage hours field: *«По какой ставке вы считаете свой труд? [ 400 ₽/ч ]»*;
- When the baker exports their first client quote card: *«Укажите название вашей кондитерской для визитки: [ Моя Кондитерская ]»*.

---

## 5. Comparative Evaluation Matrix

| Metric / Dimension | Standard 4-Step Wizard | 1-Tap Express Setup (Opt #2) | Zero-Onboarding (Opt #3) |
| :--- | :---: | :---: | :---: |
| **Time-to-Value (TTV)** | $60$–$90$ seconds | **2 seconds** 🟢 | **1 second** 🟢 |
| **Drop-off Rate at Step 2** | $12$–$18\%$ 🔴 | $< 3\%$ 🟢 | $0\%$ 🟢 |
| **Financial Accuracy on Day 0** | High (tailored) | Moderate (standard baseline) | Moderate (calibrated organically) |
| **Codebase Impact** | Baseline reference | **Minimal (+1 button, 1 query)** | Moderate (contextual triggers) |
| **Recommended Verdict** | Keep as main path | **Implement immediately as corridor** | Target for Release 1.2 A/B test |

---

## 6. Optimization 4: Пакетный автопересчет цен при инфляции сырья (Bulk Margin Recovery)

### 6.1. Problem Statement: Confectioner's Cashflow Trap
In artisanal baking, essential dairy fats and cocoa ingredients fluctuate rapidly (butter 82.5% and 33% cream spike $+15\dots+25\%$ in a single quarter). Because a single butter or cream item is shared across $5\dots15$ technical cards (ganache, cream cheese, mousses, soaks), bakers face an administrative barrier:
- In [Экран 2.1 (Каталог десертов)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md), recipe cards show warnings: `⚠️ Подорожали сливки (+18%)`.
- To recover margins, the baker must open each dessert individually ([Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)), tap recalculate, choose a new rounded price, and save.
- **Consequence:** Due to time shortages during baking runs, recalculations are postponed, leading to selling outdated cards at a net monthly loss of up to $25\,000$ ₽.

### 6.2. UI Presentation & Workflow
At the top of the dessert catalog, when margin drops are detected, a persistent floating banner triggers:

```
┌────────────────────────────────────────────────────────────────────────┐
│ ⚠️ Инфляция сырья: 4 десерта потеряли целевую маржу (сливки, масло)    │
│ [ 🪄 Восстановить маржинальность в 1 клик ]                           │
└────────────────────────────────────────────────────────────────────────┘
```

Tapping the banner opens the Bulk Repricing Bottom Sheet modal:

```
┌────────────────────────────────────────────────────────────────────────┐
│ 🪄 ПАКЕТНОЕ ВОССТАНОВЛЕНИЕ МАРЖИ                                        │
│ Выберите десерты для синхронной актуализации цен продажи:              │
├────────────────────────────────────────────────────────────────────────┤
│ [x] Торт «Сникерс Карамельный»                                         │
│     Себестоимость: 1 240 ₽ ➔ 1 390 ₽ (+150 ₽)                          │
│     Маржа упала: 45% ➔ 34% 🔴                                          │
│     Новая цена:  2 600 ₽ ➔ [ 2 900 ₽ ] (Маржа: 44.5% 🟢)               │
├────────────────────────────────────────────────────────────────────────┤
│ [x] Бенто-торт «Клубничный пломбир»                                    │
│     Себестоимость: 420 ₽ ➔ 480 ₽ (+60 ₽)                               │
│     Маржа упала: 52% ➔ 41% 🟡                                          │
│     Новая цена:  1 100 ₽ ➔ [ 1 250 ₽ ] (Маржа: 51.0% 🟢)               │
├────────────────────────────────────────────────────────────────────────┤
│ [x] Чизкейк «Сан-Себастьян»                                            │
│     Себестоимость: 890 ₽ ➔ 1 040 ₽ (+150 ₽)                            │
│     Маржа упала: 40% ➔ 30% 🔴                                          │
│     Новая цена:  1 900 ₽ ➔ [ 2 150 ₽ ] (Маржа: 41.2% 🟢)               │
├────────────────────────────────────────────────────────────────────────┤
│ Правило округления цен:  (o) до 50 ₽    ( ) до 100 ₽    ( ) без округл.│
│                                                                        │
│ [ ⚡ ПРИМЕНИТЬ НОВЫЕ ЦЕНЫ ДЛЯ 3 ДЕСЕРТОВ (Итог: +700 ₽ к выручке) ]    │
└────────────────────────────────────────────────────────────────────────┘
```

### 6.3. Mathematical Model for Price Recovery
For each dessert with target margin $M_{\text{target}}$ and updated cost $C_{\text{new}}$, the breakeven retail price $P_{\text{raw}}$ is calculated:

$$P_{\text{raw}} = \frac{C_{\text{new}}}{1 - \frac{M_{\text{target}}}{100}}$$

Next, psychological rounding (step $S = 50$ or $100$ rubles) is applied:

$$P_{\text{rounded}} = \left\lceil \frac{P_{\text{raw}}}{S} \right\rceil \times S$$

Restored margin:

$$M_{\text{restored}} = \frac{P_{\text{rounded}} - C_{\text{new}}}{P_{\text{rounded}}} \times 100\% \ge M_{\text{target}}$$

### 6.4. Bulk Reprice Service Implementation (`bulkMarginRecoveryService.ts`)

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
      await tx.runAsync(
        `UPDATE desserts 
         SET sale_price_rub = ?, 
             price_updated_at = ? 
         WHERE id = ?;`,
        [update.newSalePriceRub, timestamp, update.dessertId]
      );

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

## 7. Optimization 5: Категориальные адаптивные пороги маржи (Category-Specific Margin Thresholds)

### 7.1. Infeasibility of Global "30% / 40%" Thresholds
In baseline specifications, traffic light thresholds are fixed uniformly across all catalog items:
- 🟢 Green: margin $\ge 40\%$;
- 🟡 Yellow: margin $30\dots39\%$;
- 🔴 Red: margin $< 30\%$.

However, pastry production is heterogeneous across categories:
1. **Cupcakes, Trifles, Éclairs:** High serial batch output, rapid labor speed. Margins of $32\dots35\%$ represent healthy commercial norms. Showing red badges 🔴 causes false alarms.
2. **Tiered Wedding Cakes:** Sugar sculpting, isomalt work, high transport risk. A margin of $35\%$ on a wedding cake is a **critical risk zone** where one mistake causes financial loss. Green thresholds must start at $50\dots55\%$.
3. **Bento Cakes:** High impulse frequency; target margin is $40\dots45\%$.

### 7.2. Database Schema in Bakery Settings ([Экран 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [F-012](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets.md))

```sql
CREATE TABLE IF NOT EXISTS category_margin_profiles (
  category_id TEXT PRIMARY KEY,
  category_label TEXT NOT NULL,
  healthy_threshold_pct REAL NOT NULL DEFAULT 40.0, -- Green threshold
  warning_threshold_pct REAL NOT NULL DEFAULT 30.0, -- Yellow threshold
  default_markup_target_pct REAL NOT NULL DEFAULT 100.0,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Confectionery industry presets (Russia)
INSERT OR REPLACE INTO category_margin_profiles (category_id, category_label, healthy_threshold_pct, warning_threshold_pct, default_markup_target_pct) VALUES
('wedding_tier', 'Свадебные и ярусные', 55.0, 42.0, 150.0),
('mousse_cakes', 'Муссовые десерты',   48.0, 36.0, 120.0),
('bento_cakes',  'Бенто-торты',        42.0, 32.0, 100.0),
('sponge_cakes', 'Бисквитные торты',   40.0, 30.0, 100.0),
('cupcakes',     'Капкейки и трайфлы', 35.0, 25.0, 80.0),
('chocolates',   'Шоколад и трюфели',  50.0, 35.0, 130.0),
('macarons',     'Макарон и печенье',  45.0, 32.0, 110.0);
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
      label: `Маржа ${marginPct.toFixed(0)}% 🟢`
    };
  }
  if (marginPct >= config.warningThresholdPct) {
    return {
      status: 'warning',
      color: '#F59E0B', // Amber 500
      label: `Маржа ${marginPct.toFixed(0)}% 🟡`
    };
  }
  return {
    status: 'critical',
    color: '#EF4444', // Red 500
    label: `Низкая маржа ${marginPct.toFixed(0)}% 🔴`
  };
}
```

---

## 8. Optimization 6: Автоматический калькулятор технологического упёка (Automated Bake Loss & Net Yield Calculator)

### 8.1. Problem Statement: Hidden Evaporation & Trimming Losses
Thermal preparation causes unavoidable mass loss:
- **Sponges (Bake loss):** Moisture evaporation at $160\dots180^\circ\text{C}$ creates $8\%$ to $14\%$ mass loss;
- **Caramel, fruit coulis, confit (Reduction):** Mass loss reaches $15\dots25\%$;
- **Custards and curds:** Steam loss during thickening ($5\dots10\%$).

Costing raw batter (gross) while assembling baked sponge (net) understates component prime costs by **$10\dots18\%$**.

### 8.2. Two-Weighing Workflow on [Экран 2.5 (Техкарта полуфабриката)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md)

```
┌────────────────────────────────────────────────────────────────────────┐
│ ⚖️ ВЫХОД И ТЕХНОЛОГИЧЕСКИЙ УПЁК                                        │
│                                                                        │
│ 1. Сырой замес в форме (Брутто):  [  720  ] г                          │
│    (Автосумма 5 ингредиентов: яйца, сахар, мука, какао, масло)        │
│                                                                        │
│ 2. Готовый бисквит после духовки: [  650  ] г                          │
│    (Поставьте остывший бисквит на весы и введите цифру)                │
│                                                                        │
│ ────────────────────────────────────────────────────────────────────── │
│ 📊 Результат расчета:                                                 │
│ • Технологический упёк: 9.72% 🟢 (Норма для бисквита 8–12%)            │
│ • Коэффициент выхода (Yield): 0.903                                   │
│ • Себестоимость сырого теста:  320.00 ₽ (44.44 ₽ / 100 г)              │
│ • ФАКТИЧЕСКАЯ ЦЕНА БИСКВИТА:   320.00 ₽ ➔ 49.23 ₽ / 100 г НЕТТО       │
└────────────────────────────────────────────────────────────────────────┘
```

### 8.3. Mathematical Formulation
Let $W_{\text{raw}}$ be raw batter weight (g), and $W_{\text{baked}}$ be cooled baked weight (g).

Bake Loss Percentage ($L_{\text{bake}}$):

$$L_{\text{bake}} = \frac{W_{\text{raw}} - W_{\text{baked}}}{W_{\text{raw}}} \times 100\%$$

Net Yield Factor ($Y_{\text{net}}$):

$$Y_{\text{net}} = \frac{W_{\text{baked}}}{W_{\text{raw}}} = 1 - \frac{L_{\text{bake}}}{100}$$

True cost per 100 grams net:

$$C_{100g} = \frac{C_{\text{batch}}}{W_{\text{baked}}} \times 100 = \frac{C_{\text{batch}}}{W_{\text{raw}} \times Y_{\text{net}}} \times 100$$

### 8.4. Implementation Hook (`useBakeLossCalculator.ts`)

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
        benchmarkMessage: 'Введите корректный вес после выпечки'
      };
    }

    const lossG = rawWeightG - finalWeightG;
    const lossPercent = (lossG / rawWeightG) * 100;
    const yieldRatio = finalWeightG / rawWeightG;
    const costPer100gNetRub = (totalBatchCostRub / finalWeightG) * 100;
    const costPer1kgNetRub = costPer100gNetRub * 10;

    let isNormal = true;
    let benchmarkMessage = 'Упёк в пределах кондитерской нормы ✅';

    if (category === 'sponge') {
      if (lossPercent < 6) {
        benchmarkMessage = 'Низкий упёк (<6%): проверьте, пропекся ли бисквит внутри';
        isNormal = false;
      } else if (lossPercent > 14) {
        benchmarkMessage = 'Высокий упёк (>14%): бисквит пересушен в духовке';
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

## 9. Optimization 7: Обратный калькулятор бюджета клиента (Target Price & Reverse Food Costing Mode)

### 9.1. Confectioner Scenario
Clients often specify a strict cap:
> *«Нам нужен торт на день рождения строго до 3 500 ₽ (или до 4 000 ₽ с доставкой). Что вы можете предложить на эту сумму?»*

Standard costing calculates bottom-up:
$$\text{Ingredients} \to \text{Decor} \to \text{Labor} \to \text{Packaging} \to \text{Prime Cost} \times (1 + \text{Markup}) = \text{Client Price}$$

Without reverse costing, bakers engage in blind trial-and-error, trimming weights or decor arbitrarily, or accepting the budget blindly at an operational loss.

### 9.2. Reverse Food Costing Equations
Given:
- $P_{\text{target}}$: client budget cap;
- $T_{\text{tax}}$: tax rate ($0.04$ for $4\%$ self-employed);
- $M_{\text{target}}$: target profit margin ($45\%$);
- $C_{\text{labor}}$: assembly labor fee ($400$ ₽);
- $C_{\text{packaging}}$: packaging kit fee ($250$ ₽);
- $C_{\text{overhead}}$: overhead buffer ($100$ ₽);
- $K_{\text{recipe}}$: weighted ingredient cost per kg ($780$ ₽/kg).

1. **Net Revenue ($P_{\text{net}}$):**
   $$P_{\text{net}} = \frac{P_{\text{target}}}{1 + T_{\text{tax}}}$$

2. **Maximum Allowable Total Cost ($C_{\text{max}}$):**
   $$C_{\text{max}} = P_{\text{net}} \times \left(1 - \frac{M_{\text{target}}}{100}\right)$$

3. **Food Cost Ceiling (Ingredients + Decor):**
   $$C_{\text{food\_cost\_limit}} = C_{\text{max}} - C_{\text{labor}} - C_{\text{packaging}} - C_{\text{overhead}}$$

4. **Ingredient Remainder under Fixed Decor ($C_{\text{decor}}$):**
   $$C_{\text{ingredients}} = C_{\text{food\_cost\_limit}} - C_{\text{decor}}$$

5. **Recommended Cake Net Weight ($W_{\text{rec}}$, kg):**
   $$W_{\text{rec}} = \frac{C_{\text{ingredients}}}{K_{\text{recipe}}}$$

### 9.3. Interactive UI in Calculator ([Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md))

```
┌────────────────────────────────────────────────────────┐
│ Режим:  (•) Прямой фудкост   ( ) Под бюджет клиента    │
└────────────────────────────────────────────────────────┘
```

Selecting **«Под бюджет клиента»** renders the budget target container:

```
┌────────────────────────────────────────────────────────┐
│ 🎯 ЦЕЛЕВОЙ БЮДЖЕТ ЗАКАЗЧИКА                            │
├────────────────────────────────────────────────────────┤
│ Сумма бюджета:    [ 3 500 ] ₽   Налог: [ НПД 4% ▾ ]    │
│ Желаемая маржа:   ( ) 40%   (•) 45%   ( ) 50%  [Своя]  │
├────────────────────────────────────────────────────────┤
│ 📊 ДИНАМИЧЕСКИЙ БЮДЖЕТНЫЙ ИНДИКАТОР                    │
│ Допустимый фудкост: 1 851 ₽  | Лимит сырья: 1 101 ₽     │
│ [████████████████████░░░░░░░░] 68% использовано        │
│                                                        │
│ • Затрачено на слои:      750 ₽ (1.0 кг начинки)       │
│ • Остаток лимита на декор: +351 ₽                      │
│ • Расчетная чистая прибыль: 1 514 ₽ (Маржа: 45.0%)    │
│                                                        │
│ 💡 Подсказка: При бюджете 3 500 ₽ вы можете добавить  │
│    ягодный венок до 350 ₽ без потери рентабельности.  │
└────────────────────────────────────────────────────────┘
```

When exceeding allowable costs, the bar changes to red:
> ⚠️ **Превышение бюджета на 280 ₽!** Текущая маржа упала до $36.8\%$. Для сохранения маржи $45\%$ снизьте вес торта до $0.85$ кг или выберите более бюджетный декор.

### 9.4. React Hook (`useReverseCostingCalculator.ts`)

```typescript
import { useMemo } from 'react';

export interface ReverseCostingInput {
  targetClientPriceRub: number;
  taxRatePercent: number;
  desiredMarginPercent: number;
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

    const netTargetPrice = targetClientPriceRub / (1 + (taxRatePercent / 100));
    const maxTotalCost = netTargetPrice * (1 - (desiredMarginPercent / 100));
    const nonFoodCost = laborCostRub + packagingCostRub + overheadCostRub;
    const foodCostLimit = Math.max(0, maxTotalCost - nonFoodCost);
    const currentTotalCost = currentIngredientsCostRub + currentDecorCostRub + nonFoodCost;
    const remainingDecorBudget = foodCostLimit - currentIngredientsCostRub - currentDecorCostRub;

    const allowableIngredientsBudget = Math.max(0, foodCostLimit - currentDecorCostRub);
    const recommendedMaxWeightKg = averageRecipeCostPerKgRub > 0
      ? Number((allowableIngredientsBudget / averageRecipeCostPerKgRub).toFixed(2))
      : 0;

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

## 10. Optimization 8: Библиотека шаблонов и пресетов штучного декора (Decor Template Bundles)

### 10.1. Problem Statement & Workflow
Decorating custom cakes involves multi-item bundles:
* *«Ягодный венок»*: Fresh blueberries 80g + strawberries 50g + raspberries 40g + rosemary sprigs 2 pcs.
* *«Детский: Изомальт & Безе»*: Isomalt lollipops 5 pcs + meringue sticks 3 pcs + sprinkles 30g + cake topper 1 pc.

Re-entering $4$–$6$ decor items for each cake takes $2$–$4$ minutes of friction.

### 10.2. SQLite Database Schema for Decor Presets

```sql
CREATE TABLE IF NOT EXISTS decor_bundles (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('berries', 'kids', 'chocolate', 'flowers', 'minimal', 'custom')),
    description TEXT,
    is_system_preset INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS decor_bundle_items (
    id TEXT PRIMARY KEY,
    bundle_id TEXT NOT NULL,
    name TEXT NOT NULL,
    item_type TEXT NOT NULL CHECK(item_type IN ('piece', 'weight_g', 'pack')),
    unit_cost_rub REAL NOT NULL,
    quantity REAL NOT NULL,
    unit_label TEXT NOT NULL,
    FOREIGN KEY(bundle_id) REFERENCES decor_bundles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_decor_bundle_items_bundle ON decor_bundle_items(bundle_id);
```

### 10.3. Starter Seed Presets

```sql
-- Preset 1: Ягодный венок (стандарт) (~380 ₽)
INSERT INTO decor_bundles (id, title, category, description, is_system_preset)
VALUES ('bundle_berries_std', 'Ягодный венок (стандарт)', 'berries', 'Свежая голубика, малина, клубника и розмарин', 1);

INSERT INTO decor_bundle_items (id, bundle_id, name, item_type, unit_cost_rub, quantity, unit_label) VALUES
('dbi_b1', 'bundle_berries_std', 'Голубика свежая', 'weight_g', 1.80, 80, 'г'),
('dbi_b2', 'bundle_berries_std', 'Малина свежая', 'weight_g', 2.40, 40, 'г'),
('dbi_b3', 'bundle_berries_std', 'Клубника отборная', 'weight_g', 1.20, 50, 'г'),
('dbi_b4', 'bundle_berries_std', 'Розмарин свежий', 'piece', 15.00, 2, 'шт');

-- Preset 2: Детский: Изомальт & Безе (~420 ₽)
INSERT INTO decor_bundles (id, title, category, description, is_system_preset)
VALUES ('bundle_kids_isomalt', 'Детский: Изомальт & Безе', 'kids', '5 леденцов из изомальта, 3 безе и сахарная посыпка', 1);

INSERT INTO decor_bundle_items (id, bundle_id, name, item_type, unit_cost_rub, quantity, unit_label) VALUES
('dbi_k1', 'bundle_kids_isomalt', 'Леденец изомальт ручной', 'piece', 35.00, 5, 'шт'),
('dbi_k2', 'bundle_kids_isomalt', 'Безе на палочке', 'piece', 40.00, 3, 'шт'),
('dbi_k3', 'bundle_kids_isomalt', 'Посыпка кондитерская микс', 'weight_g', 1.50, 30, 'г'),
('dbi_k4', 'bundle_kids_isomalt', 'Топпер деревянный «С днем рождения»', 'piece', 80.00, 1, 'шт');
```

### 10.4. UI Integration in Calculator Section 2

```
┌────────────────────────────────────────────────────────┐
│ 2. ШТУЧНЫЙ ДЕКОР И ОФОРМЛЕНИЕ                          │
├────────────────────────────────────────────────────────┤
│ [ + Добавить позицию ]   [ 🎨 Из пресета ]             │
│                                                        │
│ • Голубика свежая        80 г × 1.80 ₽/г   = 144.00 ₽  │
│ • Малина свежая          40 г × 2.40 ₽/г   =  96.00 ₽  │
│ • Клубника отборная      50 г × 1.20 ₽/г   =  60.00 ₽  │
│ • Розмарин свежий        2 шт × 15.00 ₽/шт =  30.00 ₽  │
│ ────────────────────────────────────────────────────── │
│ Итого декор: 330.00 ₽    [ 💾 Сохранить как пресет ]  │
└────────────────────────────────────────────────────────┘
```

1. **`[ 🎨 Из пресета ]`:** Opens a Bottom Sheet listing presets and estimated costs.
2. **Selecting a Preset:** Items are unpacked into the active recipe.
3. **`[ 💾 Сохранить как пресет ]`:** Saves the current customized decor list as a reusable bundle (e.g. *«Корпоративный с логотипом»*).

---

## 11. Consolidated Patch Features Matrix

| # | Optimization Mechanism | Target Screens / Features | Impact on Confectioner | Complexity |
|---|---|---|---|---|
| **1** | **STT Engine Background Warm-up** | [Экран 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md), [F-001](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode.md), [F-010](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md) | Eliminates latency and clipped audio at mic tap | Low (`InteractionManager`) |
| **2** | **1-Tap Express Setup with Defaults** | [Экран 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md), [F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md) | Reduces TTV from 75s to 2s | Minimal (+1 button & seed) |
| **3** | **Zero-Onboarding (Just-in-Time)** | Wizard screens [0.1], [Экран 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) | Instant start into interactive demo | Medium (contextual triggers) |
| **4** | **Bulk Margin Recovery** | [Экран 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md), [F-003](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor.md) | 1-click catalog repricing upon dairy inflation | Medium (Bottom Sheet + batch update) |
| **5** | **Category-Specific Margin Thresholds** | [Экран 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [F-012](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets.md), [F-003](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor.md) | Appropriate green/red thresholds per category | Low (config table + selector) |
| **6** | **Automated Bake Loss Calculator** | [Экран 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md), [F-004](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry.md) | Accurate net gram cost without scratchpad math | Low (2 input fields + auto-calc) |
| **7** | **Reverse Target Price Calculator** | [Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [F-005](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-realtime-recipe-costing.md) | Fit client budget while guaranteeing profit | Medium (hook + dynamic bar) |
| **8** | **Decor Template Bundles** | [Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [F-006](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-006-piece-rate-decor-calculator.md) | Add complex decor sets in 1 click | Low (SQLite table + Bottom Sheet) |

---

## 12. Implementation Roadmap

```mermaid
timeline
    title Optimization Implementation Roadmap
    section Phase 1: Quick Wins
        STT Background Warm-up (Opt #1) : Zero UI changes
        Express Setup Corridor (Opt #2) : 1-click default onboarding
        Two-Weighing Bake Loss (Opt #6) : Eliminates under-costing
        Decor Template Bundles (Opt #8) : 1-click decor sets
    section Phase 2: Pricing Intelligence (Release 1.1)
        Category Margin Thresholds (Opt #5) : Adaptive traffic lights
        Bulk Margin Recovery (Opt #4) : 1-click inflation repricing
        Reverse Budget Calculator (Opt #7) : Client cap reverse costing
    section Phase 3: UX Experimentation (Release 1.2)
        A/B Test Zero-Onboarding (Opt #3) : Wizard vs Immediate Demo
```

### Phase 1: Immediate Quick Wins
1. **STT Background Warm-up (Opt #1):** Implemented via `useSpeechRecognizerWarmup` hook. Eliminates mic lag at Step 4 with no UI modifications.
2. **«Экспресс-старт» Button (Opt #2):** Express corridor on Step 0/1. Drops cold-start abandonment.
3. **Bake Loss Calculator (Opt #6):** Raw and baked weight inputs on [Экран 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md).
4. **Decor Bundles (Opt #8):** `decor_bundles` table and preset sheet in [Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md).

### Phase 2: Profitability Intelligence (Release 1.1)
1. **Category Margin Profiles (Opt #5):** Configurable thresholds in [Экран 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md) for [F-003](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor.md).
2. **Bulk Margin Recovery (Opt #4):** Floating banner and bulk repricing sheet in [Экран 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md).
3. **Reverse Target Price Mode (Opt #7):** Mode toggle and `useReverseCostingCalculator` in [Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md).

### Phase 3: A/B Testing Onboarding (Release 1.2)
* Conduct Day-1 funnel A/B testing:
  * **Cohort A (50%):** Wizard with Express corridor;
  * **Cohort B (50%):** Zero-Onboarding with interactive demo and Just-in-Time prompts.
* Primary success metric: Conversion Rate to 2nd saved dessert and 7-day baker retention.

---

> ⚠️ **Note:** This document serves as an architectural enhancement proposal for upcoming patch iterations. Existing baseline specifications across `Screens/` and `Features/` remain the primary reference.
