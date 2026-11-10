# Task 11: Pan Scaler Geometry Engine & Smart Ingredient Conversions

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Implement the geometric Pan Scaler engine (circle, square, rectangle mold scaling with height compensation), isolated scratchpad recalculations, the Smart Egg Converter (whole egg rounding with melange breakdown), recipe-to-cost sync, clipboard export, and the reverse ingredient leftover scaler.  
> **Related Documents:**  
> * 📄 [Screen Specification (Screen 5.3): Screens/pan-scaler-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/pan-scaler-screen.md)  
> * 📄 [PRD F-058 (Pan Geometry Ratio Engine): Features/F-058-pan-geometry-ratio-engine.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-058-pan-geometry-ratio-engine.md)  
> * 📄 [PRD F-059 (Scratchpad & Smart Egg Converter): Features/F-059-pan-scratchpad-smart-egg-converter.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-059-pan-scratchpad-smart-egg-converter.md)  
> * 📄 [PRD F-060 (Recipe Cost Synchronization Bridge): Features/F-060-pan-scaler-recipe-cost-sync.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-060-pan-scaler-recipe-cost-sync.md)  
> * 📄 [PRD F-061 (Pan Scaler Export & Clipboard Bridge): Features/F-061-pan-scaler-export-clipboard-quote-bridge.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-061-pan-scaler-export-clipboard-quote-bridge.md)  
> * 📄 [PRD F-062 (Reverse Ingredient Leftover Pan Scaler): Features/F-062-reverse-ingredient-pan-scaler.md](file:///F:/F:/Идеи%20и%20MVP/AI%20Docs/Features/F-062-reverse-ingredient-pan-scaler.md)  
> * 📄 [Technical Stack Specification: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md)  

---

## 1. Goal & Business Context

In confectionery art, professional recipes are typically designed for a specific pan size—most commonly a round cake ring with diameter 16 cm or 18 cm. When a customer orders a large family celebration cake (diameter 22 cm, or a $20 \times 30$ cm rectangular sheet cake), bakers must recalculate all recipe ingredient weights.

Doing this manually on a desk calculator or scratch paper leads to frequent errors:
1. **Geometric Fallacy:** Bakers erroneously calculate the multiplier linearly: $K = 22 / 16 = 1.375$. In reality, surface area grows quadratically: $K = (22/16)^2 = 1.89$. A linear calculation produces a flat, under-filled cake with ruined sponge proportions.
2. **Whole Egg Dilemma:** If multiplying eggs by 1.89 yields $3.78$ eggs, the baker must decide whether to crack 3 or 4 eggs. Rounding to 4 eggs adds excess moisture that ruins sponge structure, whereas rounding to 3 causes dry crumb collapse. The application must offer an intelligent solution: recommend whole eggs alongside exact gram breakdown of separated egg white/yolk melange.
3. **Database Pollution:** Chefs want to perform rapid «what-if» scratchpad calculations without permanently overwriting production master recipes in the SQLite catalog.
4. **Leftover Ingredient Waste:** A baker finds 340 grams of mascarpone left in the refrigerator and wants to know: *«What diameter round cheesecake can I bake to use exactly this leftover without waste?»*

The mission of Task 11 is to build the comprehensive **Pan Scaler & Smart Conversions Suite** (Screen 5.3: `app/tools/pan-scaler.tsx`).

---

## 2. Architectural Solution & Technical Specification

```mermaid
flowchart TD
    subgraph GEOMETRY ["Pan Geometry Engine (F-058)"]
        SOURCE["Source Mold: Circle / Square / Rect (d1, h1)"]
        TARGET["Target Mold: Circle / Square / Rect (d2, h2)"]
        RATIO["Volume / Area Scaling Ratio K"]
    end

    subgraph SMART_CONVERT ["Smart Conversions & Helpers"]
        SCRATCH["In-Memory Scratchpad (F-059)<br/>(Zero DB Mutation)"]
        EGG["Smart Egg Converter (F-059)<br/>(C0: 65g, C1: 55g, C2: 45g)"]
        REVERSE["Reverse Leftover Scaler (F-062)<br/>(Given Leftover -> Optimal Mold)"]
    end

    subgraph SYNC_BRIDGES ["Export & Sync Bridges"]
        CLIP["Clipboard Export (F-061)<br/>(Formatted Telegram / Max Text)"]
        CALC_SYNC["Recipe Cost Sync Bridge (F-060)<br/>(Push Scaled Grams to Screen 2.2)"]
    end

    SOURCE & TARGET --> RATIO
    RATIO --> SCRATCH
    SCRATCH --> EGG
    SCRATCH --> CLIP
    SCRATCH --> CALC_SYNC
    REVERSE --> TARGET
```

---

### 2.1. Geometric Formulas & Scaling Math

1. **Surface Area ($S$):**
   - Circle: $S_{\text{circle}} = \pi \cdot \left(\frac{D}{2}\right)^2 = \frac{\pi}{4} \cdot D^2$
   - Square: $S_{\text{square}} = W^2$
   - Rectangle: $S_{\text{rect}} = W \cdot L$

2. **Mold Volume ($V$):**
   $$V = S \cdot H$$
   *(where $H$ is the mold height / cake thickness).*

3. **Scaling Factor ($K$):**
   - With identical height ($H_1 = H_2$):
     $$K = \frac{S_2}{S_1}$$
     *(For round molds: $K = \frac{D_2^2}{D_1^2}$).*
   - With height compensation ($H_1 \ne H_2$):
     $$K = \frac{V_2}{V_1} = \frac{S_2 \cdot H_2}{S_1 \cdot H_1}$$

4. **Reverse Scaler Equation (F-062):**
   Given source ingredient mass $M_1$ and available leftover mass $M_2$:
   $$K = \frac{M_2}{M_1}$$
   Target round mold diameter:
   $$D_2 = D_1 \cdot \sqrt{K}$$
   The engine rounds $D_2$ to the nearest standard pastry ring size ($\{14, 16, 18, 20, 22, 24, 26\}$ cm).

---

### 2.2. Smart Egg Converter Math (GOST R 52121-2003)

Standard Russian chicken egg weight classes:
- **C0 (Отборное):** Average whole mass $\approx 65$ g (White: $38$ g, Yolk: $20$ g, Shell: $7$ g). Net liquid melange $\approx 58$ g.
- **C1 (Первая категория):** Average whole mass $\approx 55$ g (White: $32$ g, Yolk: $17$ g, Shell: $6$ g). Net liquid melange $\approx 49$ g.
- **C2 (Вторая категория):** Average whole mass $\approx 45$ g (White: $26$ g, Yolk: $14$ g, Shell: $5$ g). Net liquid melange $\approx 40$ g.

When multiplying a recipe yields $N_{\text{scaled}}$ eggs:
$$\text{Remainder} = N_{\text{scaled}} - \lfloor N_{\text{scaled}} \rfloor$$
- If $\text{Remainder} \le 0.25$: Round down to $\lfloor N_{\text{scaled}} \rfloor$ whole eggs.
- If $\text{Remainder} \ge 0.75$: Round up to $\lceil N_{\text{scaled}} \rceil$ whole eggs.
- If $0.25 < \text{Remainder} < 0.75$: Prescribe $\lfloor N_{\text{scaled}} \rfloor$ whole eggs **plus** an exact gram addition of liquid egg melange:
  $$M_{\text{melange\_add}} = \text{ROUND}(\text{Remainder} \times M_{\text{melange\_unit}}, 0) \text{ grams}.$$

---

### 2.3. Core Pan Scaler Engine Implementation

```typescript
// src/services/scaler/panScalerEngine.ts

export type MoldShape = 'round' | 'square' | 'rectangle';
export type EggCategory = 'C0' | 'C1' | 'C2';

export interface MoldGeometry {
  shape: MoldShape;
  diameterCm?: number;
  widthCm?: number;
  lengthCm?: number;
  heightCm?: number; // Optional height compensation
}

export interface ScalableIngredientItem {
  id: string;
  name: string;
  quantity: number;
  unit: 'g' | 'pcs' | 'ml';
  isEgg?: boolean;
}

export interface ScaledEggBreakdown {
  originalCount: number;
  rawMultipliedCount: number;
  recommendedWholeEggs: number;
  additionalMelangeGrams: number;
  melangeCategory: EggCategory;
  breakdownNote: string;
}

export class PanScalerEngine {
  private static readonly EGG_MELANGE_WEIGHTS: Record<EggCategory, number> = {
    C0: 58,
    C1: 49,
    C2: 40,
  };

  static calculateArea(m: MoldGeometry): number {
    switch (m.shape) {
      case 'round': {
        const d = m.diameterCm || 18;
        return Math.PI * Math.pow(d / 2, 2);
      }
      case 'square': {
        const w = m.widthCm || 18;
        return Math.pow(w, 2);
      }
      case 'rectangle': {
        const w = m.widthCm || 18;
        const l = m.lengthCm || 25;
        return w * l;
      }
    }
  }

  static calculateRatio(source: MoldGeometry, target: MoldGeometry): number {
    const s1 = this.calculateArea(source);
    const s2 = this.calculateArea(target);

    const h1 = source.heightCm || 1;
    const h2 = target.heightCm || 1;

    const volumeRatio = (s2 * h2) / (s1 * h1);
    return Math.round(volumeRatio * 1000) / 1000; // 3 decimal places
  }

  static convertEggs(
    originalEggs: number,
    ratio: number,
    category: EggCategory = 'C1'
  ): ScaledEggBreakdown {
    const rawCount = originalEggs * ratio;
    const wholeFloor = Math.floor(rawCount);
    const remainder = rawCount - wholeFloor;
    const melangeUnitWeight = this.EGG_MELANGE_WEIGHTS[category];

    let recommendedWhole = wholeFloor;
    let additionalMelange = 0;
    let note = '';

    if (remainder <= 0.2) {
      recommendedWhole = wholeFloor;
      note = `Округлите до ${recommendedWhole} целых яиц`;
    } else if (remainder >= 0.8) {
      recommendedWhole = Math.ceil(rawCount);
      note = `Округлите до ${recommendedWhole} целых яиц`;
    } else {
      recommendedWhole = wholeFloor;
      additionalMelange = Math.round(remainder * melangeUnitWeight);
      note = `${recommendedWhole} целых яиц + ${additionalMelange} г меланжа (взбейте 1 яйцо и отмерьте на весах)`;
    }

    return {
      originalCount: originalEggs,
      rawMultipliedCount: Math.round(rawCount * 100) / 100,
      recommendedWholeEggs: recommendedWhole,
      additionalMelangeGrams: additionalMelange,
      melangeCategory: category,
      breakdownNote: note,
    };
  }

  static findOptimalDiameterFromLeftover(
    sourceDiameterCm: number,
    sourceIngredientGrams: number,
    leftoverGrams: number
  ): { calculatedDiameterCm: number; nearestStandardRingCm: number } {
    const ratio = leftoverGrams / sourceIngredientGrams;
    const targetDiameter = sourceDiameterCm * Math.sqrt(ratio);

    // Standard pastry ring sizing array (cm)
    const standardRings = [12, 14, 16, 18, 20, 22, 24, 26, 28, 30];
    const nearest = standardRings.reduce((prev, curr) =>
      Math.abs(curr - targetDiameter) < Math.abs(prev - targetDiameter) ? curr : prev
    );

    return {
      calculatedDiameterCm: Math.round(targetDiameter * 10) / 10,
      nearestStandardRingCm: nearest,
    };
  }
}
```

---

### 2.4. Pan Scaler UI Component (`app/tools/pan-scaler.tsx`)

```tsx
// app/tools/pan-scaler.tsx
import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { PanScalerEngine, MoldGeometry, ScalableIngredientItem } from '@/services/scaler/panScalerEngine';
import { Copy, ArrowRight, Sparkles, Scale, RefreshCw } from 'lucide-react-native';

export default function PanScalerScreen() {
  const [sourceMold, setSourceMold] = useState<MoldGeometry>({ shape: 'round', diameterCm: 16 });
  const [targetMold, setTargetMold] = useState<MoldGeometry>({ shape: 'round', diameterCm: 22 });

  // In-Memory Scratchpad Ingredients (F-059: zero DB mutation)
  const [ingredients, setIngredients] = useState<ScalableIngredientItem[]>([
    { id: '1', name: 'Мука пшеничная', quantity: 200, unit: 'g' },
    { id: '2', name: 'Сахар', quantity: 180, unit: 'g' },
    { id: '3', name: 'Яйца категории C1', quantity: 4, unit: 'pcs', isEgg: true },
    { id: '4', name: 'Сливочное масло', quantity: 100, unit: 'g' },
    { id: '5', name: 'Разрыхлитель', quantity: 8, unit: 'g' },
  ]);

  const scalingRatio = useMemo(
    () => PanScalerEngine.calculateRatio(sourceMold, targetMold),
    [sourceMold, targetMold]
  );

  const scaledIngredients = useMemo(() => {
    return ingredients.map((item) => {
      if (item.isEgg) {
        const eggData = PanScalerEngine.convertEggs(item.quantity, scalingRatio, 'C1');
        return {
          ...item,
          scaledQuantity: eggData.recommendedWholeEggs,
          eggNote: eggData.breakdownNote,
        };
      }
      return {
        ...item,
        scaledQuantity: Math.round(item.quantity * scalingRatio),
      };
    });
  }, [ingredients, scalingRatio]);

  const handleCopyFormattedText = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    let text = `🎂 Пересчет формы: ${sourceMold.diameterCm} см ➔ ${targetMold.diameterCm} см (K = ${scalingRatio})\n\n`;
    scaledIngredients.forEach((item) => {
      if (item.isEgg) {
        text += `• ${item.name}: ${item.eggNote}\n`;
      } else {
        text += `• ${item.name}: ${item.scaledQuantity} ${item.unit}\n`;
      }
    });
    text += `\nРассчитано в BakeCost Pro`;
    await Clipboard.setStringAsync(text);
    Alert.alert('Скопировано!', 'Рецепт готов к отправке в чат.');
  };

  return (
    <View className="flex-1 bg-neutral-900 px-4 pt-4">
      {/* Mold Selection Bar */}
      <View className="bg-neutral-800 rounded-2xl p-4 border border-neutral-700 mb-4">
        <Text className="text-xs font-bold text-neutral-400 uppercase mb-3">ГЕОМЕТРИЯ ФОРМЫ</Text>
        <View className="flex-row items-center justify-between">
          <View className="items-center flex-1">
            <Text className="text-xs text-neutral-400 mb-1">Исходная форма</Text>
            <View className="flex-row items-baseline">
              <Text className="text-2xl font-black text-white">{sourceMold.diameterCm}</Text>
              <Text className="text-sm text-neutral-400 ml-1">см</Text>
            </View>
          </View>

          <View className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 items-center justify-center">
            <ArrowRight size={18} color="#F59E0B" />
          </View>

          <View className="items-center flex-1">
            <Text className="text-xs text-neutral-400 mb-1">Целевая форма</Text>
            <View className="flex-row items-baseline">
              <Text className="text-2xl font-black text-amber-400">{targetMold.diameterCm}</Text>
              <Text className="text-sm text-amber-400 ml-1">см</Text>
            </View>
          </View>
        </View>

        {/* Quick Ring Selector Chips */}
        <View className="flex-row justify-between mt-4 pt-3 border-t border-neutral-700">
          {[16, 18, 20, 22, 24].map((d) => (
            <TouchableOpacity
              key={d}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setTargetMold({ shape: 'round', diameterCm: d });
              }}
              className={`px-3 py-1.5 rounded-lg border ${
                targetMold.diameterCm === d
                  ? 'bg-amber-500 border-amber-400'
                  : 'bg-neutral-700 border-neutral-600'
              }`}
            >
              <Text className={`text-xs font-bold ${targetMold.diameterCm === d ? 'text-black' : 'text-white'}`}>
                {d} см
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Scaling Ratio Badge */}
      <View className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5 mb-4 flex-row justify-between items-center">
        <Text className="text-sm font-bold text-amber-400">Коэффициент пересчета площади (K):</Text>
        <Text className="text-xl font-black text-amber-400">×{scalingRatio}</Text>
      </View>

      {/* Scaled Ingredients Scratchpad */}
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 100 }}>
        <Text className="text-xs font-bold text-neutral-400 uppercase mb-2">
          РАСКЛАДКА ИНГРЕДИЕНТОВ (ЧЕРНОВИК-БЛОКНОТ)
        </Text>
        {scaledIngredients.map((item) => (
          <View key={item.id} className="bg-neutral-800 rounded-xl p-3 mb-2 border border-neutral-700">
            <View className="flex-row justify-between items-center">
              <Text className="text-base font-bold text-white flex-1">{item.name}</Text>
              <View className="items-end">
                <Text className="text-lg font-black text-amber-400">
                  {item.scaledQuantity} {item.unit}
                </Text>
                <Text className="text-xs text-neutral-500">
                  исходно: {item.quantity} {item.unit}
                </Text>
              </View>
            </View>

            {/* Smart Egg Melange Note */}
            {item.isEgg && (
              <View className="bg-neutral-900 rounded-lg p-2.5 mt-2 border border-amber-500/20">
                <Text className="text-xs font-semibold text-amber-300">🥚 {item.eggNote}</Text>
              </View>
            )}
          </View>
        ))}
      </ScrollView>

      {/* Action Footer Bar */}
      <View className="absolute bottom-6 left-4 right-4 flex-row justify-between">
        <TouchableOpacity
          onPress={handleCopyFormattedText}
          className="flex-1 mr-2 h-14 bg-neutral-800 border border-neutral-600 rounded-2xl items-center justify-center flex-row"
        >
          <Copy size={18} color="#FFFFFF" className="mr-2" />
          <Text className="text-base font-bold text-white">В буфер обмена</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert('Синхронизировано', 'Раскладка передана в калькулятор десерта.');
          }}
          className="flex-1 ml-2 h-14 bg-amber-500 rounded-2xl items-center justify-center flex-row"
        >
          <Sparkles size={18} color="#000000" className="mr-2" />
          <Text className="text-base font-black text-black">В калькулятор</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
```

---

## 3. Step-by-Step Implementation Steps

1. **Step 1: Pure Geometric Scaling Service**
   - Implement `PanScalerEngine.calculateArea()` for round, square, and rectangular geometries.
   - Implement `calculateRatio()` including height compensation parameter $H_2 / H_1$.
   - Write unit tests verifying area ratios ($16 \rightarrow 22 \text{ cm} = 1.8906$).

2. **Step 2: Smart Egg Converter (F-059)**
   - Implement GOST R 52121-2003 weight conversions for C0, C1, C2 eggs.
   - Enforce fractional thresholds: $\le 0.2$ round down, $\ge 0.8$ round up, intermediate calculate net liquid melange in grams.

3. **Step 3: In-Memory Scratchpad Architecture**
   - Implement local in-memory state in Screen 5.3 avoiding unnecessary SQLite database writes.
   - Allow free manipulation of recipe rows without mutating production catalog data.

4. **Step 4: Reverse Leftover Scaler (F-062)**
   - Implement `findOptimalDiameterFromLeftover()` calculating $D_2 = D_1 \cdot \sqrt{M_2 / M_1}$ and mapping to standard confectionery rings.

5. **Step 5: Messenger Clipboard Export & Context Bridge**
   - Implement `Clipboard.setStringAsync` formatting markdown list with emojis.
   - Wire context sync bridge pushing scaled weights directly into `useDessertCalculatorStore`.

---

## 4. Edge Cases & Error Handling

1. **Zero / Negative Mold Dimensions:**
   - *Condition:* User inputs $0$ cm diameter.
   - *Handling:* Fallback constraint minimum clamp at $6$ cm (bento ring minimum) to prevent division by zero and `NaN`.
2. **Reverse Scaler with Tiny Leftover (< 20 g):**
   - *Condition:* Leftover mascarpone is only 15 g for a recipe requiring 500 g.
   - *Handling:* Engine alerts user that calculated diameter ($< 5$ cm) is physically impossible for baking and suggests alternative recipes.
3. **Height Discrepancy (Deep Mousse vs Shallow Tart):**
   - *Condition:* Scaling a 4 cm sponge into a 7 cm high mousse ring.
   - *Handling:* Height field triggers 3D volumetric scaling $V_2 / V_1$ rather than 2D surface area scaling.

---

## 5. Acceptance Criteria (AC)

- **AC-1:** Scaling from 16 cm to 22 cm calculates surface multiplier $K = 1.891 \pm 0.001$.
- **AC-2:** Scratchpad calculations execute 100% in memory without generating dirty rows in SQLite database tables.
- **AC-3:** Fractional egg values (e.g. 3.4 eggs) provide whole egg counts plus exact grams of liquid melange.
- **AC-4:** Reverse scaler calculates matching standard pastry ring diameter for leftover ingredients.
- **AC-5:** Copy to clipboard produces clean, emoji-formatted text suitable for direct transmission in Telegram and Max.
- **AC-6:** Synchronizing to calculator updates dessert component quantities in Screen 2.2 within $< 15$ ms.

---

## 6. Definition of Done (DoD)

- [ ] Unit tests for `PanScalerEngine` achieve 100% mathematical precision across all geometries.
- [ ] Screen 5.3 tested on iOS and Android devices without layout shifts.
- [ ] Clipboard export verified in native messaging apps.
- [ ] Reverse scaler tested against standard Russian confectionery ring diameters.
- [ ] Documentation complies with `AI Docs/Develop/Stack.md`.
