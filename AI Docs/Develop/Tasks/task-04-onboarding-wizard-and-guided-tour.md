# Task 04: Onboarding Wizard, Guided Highlights Tour & Spotlight Engine

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Build the 4-step first-launch setup wizard (F-002), 4-slide feature highlights tour (F-097), contextual element highlighter Spotlight engine (F-099), interactive Bento Cake demo sandbox (F-100), and help replay hub (F-098).  
> **Related Documents:**  
> * 📄 [PRD F-002 (Bakery Setup Wizard): Features/F-002-bakery-setup-wizard.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)  
> * 📄 [PRD F-097 (Interactive Highlights Tour): Features/F-097-interactive-feature-highlights-tour.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-097-interactive-feature-highlights-tour.md)  
> * 📄 [PRD F-098 (Help Center Hub): Features/F-098-tutorial-replay-help-center-hub.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-098-tutorial-replay-help-center-hub.md)  
> * 📄 [PRD F-099 (Spotlight Engine): Features/F-099-contextual-spotlight-walkthrough-engine.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-099-contextual-spotlight-walkthrough-engine.md)  
> * 📄 [PRD F-100 (Bento Cake Sandbox Demo): Features/F-100-interactive-sandbox-demo-dessert.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-100-interactive-sandbox-demo-dessert.md)  
> * 📄 [Screen 0.1 (Onboarding): Screens/onboarding-auth-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)  
> * 📄 [Screen 0.2 (Tour): Screens/onboarding-tour-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/onboarding-tour-screen.md)  
> * 📄 [Screen 0.3 (Help Hub): Screens/feature-help-hub-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/feature-help-hub-screen.md)  

---

## 1. Goal & Business Context

The primary conversion killer in traditional food costing software is "blank sheet syndrome": the baker opens an empty application, is confronted with empty spreadsheets, and must manually input 50 ingredients, prices, and conversion ratios before calculating a single cake. 

Task 04 eliminates this onboarding barrier through an integrated first-launch experience:
1. **4-Step Bakery Setup Wizard (F-002 / Screen 0.1):** Takes $<60$ seconds to establish default currency, hourly wage (default: 400 ₽/hr), tax status (Self-employed NPD 4%/6%), and injects a curated starter kit of **30 verified confectionery ingredients** with realistic 2026 market prices.
2. **Interactive 4-Slide Highlights Tour (F-097 / Screen 0.2):** Demonstrates the app's 4 core superpowers (shrinkage loss accounting, cascading repricing, hands-free voice, and SBP quote cards) with swipe gestures and an instant `[ Пропустить ]` option.
3. **Contextual Spotlight Walkthrough Engine (F-099):** An SVG cutout overlay that highlights key UI elements (e.g. margin sliders, shrinkage toggles) with pulsing focus rings and dismissible hints.
4. **Interactive Bento Cake Sandbox Demo (F-100):** Seeds a fully assembled demo cake (*«Бенто-торт "Ягодный пломбир"»*) with live sliders so bakers can experience instant profit modeling before creating custom recipes.
5. **Help Hub (F-098 / Screen 0.3):** Permanent knowledge base allowing bakers to replay tutorials and voice commands anytime.

---

## 2. Architectural Solution & Technical Specification

### 2.1. Onboarding Architecture & Flow Diagram

```mermaid
flowchart TD
    ColdStart["Cold App Launch (Fresh Install)"] --> CheckMMKV{"MMKV: onboarding_completed?"}
    CheckMMKV -->|true| Dashboard["app/(tabs)/index.tsx (Dashboard 1.1)"]
    CheckMMKV -->|false| TourScreen["app/(onboarding)/tour.tsx (Screen 0.2)"]

    TourScreen -->|Skip or Finish| WizardScreen["app/(onboarding)/index.tsx (Screen 0.1)"]

    subgraph WIZARD ["4-Step Setup Wizard"]
        Step1["Step 1: Brand & Currency (RUB, KZT, etc.)"]
        Step2["Step 2: Hourly Labor Rate (400 ₽/hr) & Tax Mode"]
        Step3["Step 3: Seed 30 Ingredients Catalog (One-Tap Preload)"]
        Step4["Step 4: Hands-Free Voice Assistant Preview (10s Mic Test)"]
    end

    WizardScreen --> Step1 --> Step2 --> Step3 --> Step4
    Step4 --> CommitSetup["Atomic SQLite Commit + Seed Bento Cake Demo"]
    CommitSetup --> SetFlag["MMKV: setOnboardingCompleted(true)"]
    SetFlag --> Dashboard
```

---

### 2.2. Starter Ingredient Dataset (30 Seed Items)

```typescript
// src/services/onboarding/seedCatalog.ts
export interface SeedIngredient {
  name: string;
  category: 'dairy' | 'chocolate' | 'flour_sugar' | 'fruit_puree' | 'decor' | 'packaging' | 'other';
  unitType: 'g' | 'ml' | 'pcs' | 'm';
  packageCostRub: number;
  packageQuantity: number;
  pieceWeightG?: number;
}

export const SEED_INGREDIENTS_2026: SeedIngredient[] = [
  // 1. Dairy & Fats
  { name: 'Сливки 33% (Чудское Озеро / Петмол)', category: 'dairy', unitType: 'ml', packageCostRub: 420.0, packageQuantity: 1000 },
  { name: 'Сливочный сыр Cremette (Hochland)', category: 'dairy', unitType: 'g', packageCostRub: 750.0, packageQuantity: 800 },
  { name: 'Маскарпоне (Bonfesto)', category: 'dairy', unitType: 'g', packageCostRub: 380.0, packageQuantity: 500 },
  { name: 'Сливочное масло 82.5% (Экомилк)', category: 'dairy', unitType: 'g', packageCostRub: 240.0, packageQuantity: 180 },
  { name: 'Молоко 3.2%', category: 'dairy', unitType: 'ml', packageCostRub: 90.0, packageQuantity: 900 },
  { name: 'Сметана 20%', category: 'dairy', unitType: 'g', packageCostRub: 110.0, packageQuantity: 300 },
  { name: 'Творог 9%', category: 'dairy', unitType: 'g', packageCostRub: 140.0, packageQuantity: 350 },
  { name: 'Сгущенное молоко ГОСТ', category: 'dairy', unitType: 'g', packageCostRub: 130.0, packageQuantity: 380 },

  // 2. Chocolate & Cocoa
  { name: 'Шоколад темный Callebaut 54.5%', category: 'chocolate', unitType: 'g', packageCostRub: 2900.0, packageQuantity: 1000 },
  { name: 'Шоколад белый Callebaut Velvet', category: 'chocolate', unitType: 'g', packageCostRub: 3100.0, packageQuantity: 1000 },
  { name: 'Шоколад молочный Callebaut 33.6%', category: 'chocolate', unitType: 'g', packageCostRub: 2950.0, packageQuantity: 1000 },
  { name: 'Какао-порошок алкализованный Cacao Barry', category: 'chocolate', unitType: 'g', packageCostRub: 1600.0, packageQuantity: 1000 },
  { name: 'Какао-масло в каллетах', category: 'chocolate', unitType: 'g', packageCostRub: 3400.0, packageQuantity: 1000 },

  // 3. Flour, Sugar & Dry Staples
  { name: 'Мука пшеничная в/с (Макфа)', category: 'flour_sugar', unitType: 'g', packageCostRub: 120.0, packageQuantity: 2000 },
  { name: 'Мука миндальная экстра мелкого помола', category: 'flour_sugar', unitType: 'g', packageCostRub: 1200.0, packageQuantity: 1000 },
  { name: 'Сахарный песок', category: 'flour_sugar', unitType: 'g', packageCostRub: 75.0, packageQuantity: 1000 },
  { name: 'Сахарная пудра нетающая', category: 'flour_sugar', unitType: 'g', packageCostRub: 180.0, packageQuantity: 500 },
  { name: 'Крахмал кукурузный', category: 'flour_sugar', unitType: 'g', packageCostRub: 90.0, packageQuantity: 400 },
  { name: 'Яйца куриные С0 (деревенские)', category: 'flour_sugar', unitType: 'pcs', packageCostRub: 150.0, packageQuantity: 10, pieceWeightG: 65.0 },
  { name: 'Разрыхлитель теста (Dr. Oetker)', category: 'flour_sugar', unitType: 'g', packageCostRub: 35.0, packageQuantity: 10 },

  // 4. Purees & Gelling Agents
  { name: 'Пюре клубничное без сахара (Ravifruit / AGROBAR)', category: 'fruit_puree', unitType: 'g', packageCostRub: 950.0, packageQuantity: 1000 },
  { name: 'Пюре маракуйя с семечками', category: 'fruit_puree', unitType: 'g', packageCostRub: 1100.0, packageQuantity: 1000 },
  { name: 'Пюре манго Альфонсо', category: 'fruit_puree', unitType: 'g', packageCostRub: 980.0, packageQuantity: 1000 },
  { name: 'Пектин NH термообратимый', category: 'fruit_puree', unitType: 'g', packageCostRub: 450.0, packageQuantity: 100 },
  { name: 'Желатин листовой 200 Bloom (Ewald)', category: 'fruit_puree', unitType: 'g', packageCostRub: 550.0, packageQuantity: 100 },
  { name: 'Агар-агар 900', category: 'fruit_puree', unitType: 'g', packageCostRub: 320.0, packageQuantity: 100 },

  // 5. Packaging & Consumables
  { name: 'Коробка для бенто-торта ламинированная', category: 'packaging', unitType: 'pcs', packageCostRub: 45.0, packageQuantity: 1 },
  { name: 'Коробка для торта 24x24x20 см с прозрачным окном', category: 'packaging', unitType: 'pcs', packageCostRub: 180.0, packageQuantity: 1 },
  { name: 'Подложка усиленная 26 см (ламинированная, 3.2 мм)', category: 'packaging', unitType: 'pcs', packageCostRub: 75.0, packageQuantity: 1 },
  { name: 'Атласная лента 25 мм', category: 'packaging', unitType: 'm', packageCostRub: 15.0, packageQuantity: 1 },
];
```

---

### 2.3. Spotlight Walkthrough Engine Component

```typescript
// src/components/onboarding/SpotlightOverlay.tsx
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import Svg, { Defs, Mask, Rect, Circle } from 'react-native-svg';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSequence } from 'react-native-reanimated';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SpotlightProps {
  visible: boolean;
  target: { x: number; y: number; width: number; height: number };
  title: string;
  description: string;
  onDismiss: () => void;
}

export const SpotlightOverlay: React.FC<SpotlightProps> = ({
  visible,
  target,
  title,
  description,
  onDismiss,
}) => {
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    if (visible) {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.15, { duration: 800 }),
          withTiming(1.0, { duration: 800 })
        ),
        -1,
        true
      );
    }
  }, [visible]);

  const animatedRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  if (!visible) return null;

  const centerX = target.x + target.width / 2;
  const centerY = target.y + target.height / 2;
  const radius = Math.max(target.width, target.height) / 2 + 12;

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="box-none" className="z-50">
      {/* SVG Mask cutting a transparent hole over the target element */}
      <Svg height={SCREEN_HEIGHT} width={SCREEN_WIDTH} style={StyleSheet.absoluteFillObject}>
        <Defs>
          <Mask id="spotlightMask">
            <Rect x="0" y="0" width={SCREEN_WIDTH} height={SCREEN_HEIGHT} fill="white" />
            <Circle cx={centerX} cy={centerY} r={radius} fill="black" />
          </Mask>
        </Defs>
        <Rect
          x="0"
          y="0"
          width={SCREEN_WIDTH}
          height={SCREEN_HEIGHT}
          fill="rgba(0,0,0,0.75)"
          mask="url(#spotlightMask)"
        />
      </Svg>

      {/* Pulsing ring around target */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: centerX - radius,
            top: centerY - radius,
            width: radius * 2,
            height: radius * 2,
            borderRadius: radius,
            borderWidth: 2,
            borderColor: '#F59E0B',
          },
          animatedRingStyle,
        ]}
        pointerEvents="none"
      />

      {/* Contextual Floating Tooltip */}
      <View
        style={{
          position: 'absolute',
          top: centerY + radius + 16 > SCREEN_HEIGHT - 160 ? centerY - radius - 140 : centerY + radius + 16,
          left: 20,
          right: 20,
        }}
        className="bg-stone-800 border border-amber-500/40 p-4 rounded-2xl shadow-2xl"
      >
        <Text className="text-amber-400 font-bold text-base mb-1">{title}</Text>
        <Text className="text-stone-300 text-sm leading-5 mb-3">{description}</Text>
        <TouchableOpacity
          onPress={onDismiss}
          className="bg-amber-500 py-2 px-4 rounded-xl items-center self-end"
        >
          <Text className="text-stone-900 font-semibold text-sm">Понятно</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
```

---

### 2.4. Interactive Bento Cake Sandbox Seeder (F-100)

```typescript
// src/services/onboarding/SandboxDemoService.ts
import { DatabaseBootstrapService } from '@/database/bootstrap';
import { dessertsTable, subRecipesTable, subRecipeItemsTable, dessertComponentsTable, packagingPresetsTable } from '@/database/schema';

export class SandboxDemoService {
  static async seedBentoCakeDemo(userId: string): Promise<string> {
    const db = await DatabaseBootstrapService.initialize();

    // 1. Create Sub-recipe: Sponge (Vanilla Bento Sponge)
    const spongeId = crypto.randomUUID();
    await db.insert(subRecipesTable).values({
      id: spongeId,
      userId,
      name: 'Бенто-бисквит ванильный',
      category: 'sponge',
      bakeLossPct: 10.0,
      trimLossPct: 12.0,
      outputNetWeightG: 220.0,
      costPer100gRub: 24.50,
      totalBatchCostRub: 53.90,
    });

    // 2. Create Sub-recipe: Cream (Plombir Cream Cheese)
    const creamId = crypto.randomUUID();
    await db.insert(subRecipesTable).values({
      id: creamId,
      userId,
      name: 'Крем «Пломбир» на Cremette',
      category: 'cream',
      bakeLossPct: 0.0,
      trimLossPct: 3.0,
      outputNetWeightG: 200.0,
      costPer100gRub: 52.00,
      totalBatchCostRub: 104.00,
    });

    // 3. Create Bento Packaging Preset
    const packagingId = crypto.randomUUID();
    await db.insert(packagingPresetsTable).values({
      id: packagingId,
      userId,
      name: 'Упаковка: Бенто-бокс + свечка + лента',
      totalPresetCostRub: 65.0,
      itemsBreakdownJson: JSON.stringify([
        { title: 'Ланч-бокс бенто', costRub: 45.0 },
        { title: 'Ложечка и свечка', costRub: 12.0 },
        { title: 'Атласная лента', costRub: 8.0 },
      ]),
    });

    // 4. Create Finished Dessert
    const dessertId = crypto.randomUUID();
    await db.insert(dessertsTable).values({
      id: dessertId,
      userId,
      packagingPresetId: packagingId,
      name: 'Бенто-торт «Ягодный пломбир» (Демо)',
      shapeType: 'round',
      baseDiameterCm: 11.0,
      totalNetWeightG: 450.0,
      foodCostRub: 222.90, // Sponge + Cream + Packaging
      laborHours: 0.75, // 45 min
      laborCostRub: 300.0, // @ 400 ₽/hr
      targetMarginPercent: 45.0,
      taxRatePercent: 4.0,
      recommendedSellingPriceRub: 1000.0, // Rounded to 50 step
      pocketIncomeRub: 727.10, // Labor + Net profit
    });

    // 5. Connect Dessert Layers
    await db.insert(dessertComponentsTable).values([
      {
        id: crypto.randomUUID(),
        dessertId,
        subRecipeId: spongeId,
        componentWeightG: 220.0,
        layerOrder: 1,
      },
      {
        id: crypto.randomUUID(),
        dessertId,
        subRecipeId: creamId,
        componentWeightG: 200.0,
        layerOrder: 2,
      },
    ]);

    return dessertId;
  }
}
```

---

## 3. Step-by-Step Implementation Plan

### Step 1: Highlights Tour Carousel Screen (`app/(onboarding)/tour.tsx`)
- Implement 4-slide horizontal paging using `react-native-reanimated` and gesture handler.
- Slide 1: Oven Shrinkage & Cap Loss ($10\% + 12\%$ true food cost).
- Slide 2: Cascading Repricing (1-second updates across all desserts).
- Slide 3: Hands-Free Voice Culinary Assistant (flour-proof cooking).
- Slide 4: Instant SBP Quote Card with Vector QR.
- Header contains `[ Пропустить ]` routing directly to Wizard setup.

### Step 2: 4-Step Wizard Screen (`app/(onboarding)/index.tsx`)
- Implement step indicator: Progress bar `(Step 1 of 4)`.
- Step 1: Bakery name and currency selector.
- Step 2: Labor rate stepper (default 400 ₽) and tax switch (NPD 4%).
- Step 3: Starter ingredient checkbox list preselected with all 30 items.
- Step 4: Microphone test button with audible voice feedback chime.

### Step 3: Atomic Database Seeder Execution
- Wrap insertion of `users`, `bakery_settings`, 30 `ingredients`, and demo Bento Cake in a single SQLite transaction.
- Update MMKV flag `onboarding_completed = true`.
- Transition route to `app/(tabs)/index.tsx`.

### Step 4: Spotlight Engine & Help Hub
- Build `SpotlightOverlay` with SVG cutout and pulse animation.
- Implement `app/guide/index.tsx` (Help Hub) listing guided tutorials and allowing re-running of the Tour or Sandbox at will.

---

## 4. Edge Cases & Resilience Engineering

| Edge Case Scenario | Risk / Failure Mode | Engineering Mitigation |
| :--- | :--- | :--- |
| **User forces kill of app during Wizard step 3** | Incomplete partial seed data, orphaned records on subsequent launch. | Setup mutations are executed inside an atomic `db.transactionAsync()`. MMKV flag `onboarding_completed` is written ONLY upon full transaction commit. |
| **Microphone permission denied during Step 4 voice preview** | App crashes or wizard hangs waiting for STT response. | Audio preview gracefully handles permission denial, presents fallback informational note, and allows wizard completion without blocking. |
| **Screen layout changes while Spotlight overlay is active** | SVG cutout coordinates point to wrong screen coordinates. | Spotlight targets track `measureInWindow` via layout callback, recalibrating cutout center on orientation change or keyboard open. |
| **User unchecks all 30 seed ingredients** | Application starts with zero items, triggering blank sheet syndrome. | App displays a warning banner: *"Вы можете начать с чистого листа, но мы рекомендуем оставить хотя бы 5 базовых продуктов для быстрого старта"*. |

---

## 5. Acceptance Criteria & Definition of Done

### Acceptance Criteria
- [ ] **AC-1 (Tour Carousel):** Screen 0.2 displays 4 interactive slides; tapping `[ Пропустить ]` navigates immediately to Screen 0.1.
- [ ] **AC-2 (Wizard Seeding):** Completing Screen 0.1 seeds 30 ingredients with unit prices calculated to 4 decimals in $<300$ ms.
- [ ] **AC-3 (Sandbox Demo Cake):** Bento Cake demo is present in catalog with realistic margin and selling price rounded to 1,000 ₽.
- [ ] **AC-4 (Spotlight Cutout):** Spotlight overlay renders a sharp circular mask over target elements and dims the background with 75% opacity.
- [ ] **AC-5 (Help Hub Replay):** Navigating to `app/guide/index.tsx` allows re-launching the tour and highlights without resetting existing recipes.

### Definition of Done (DoD)
1. Wizard completes in $<60$ seconds from cold launch to dashboard.
2. Zero UI layout jumps or flickering during step transitions.
3. 100% test coverage for `SandboxDemoService` and `seedCatalog.ts`.
