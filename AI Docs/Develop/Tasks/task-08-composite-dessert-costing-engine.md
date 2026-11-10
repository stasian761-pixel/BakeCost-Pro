# Task 08: Composite Dessert Costing Engine & Pricing Simulator

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Implement the commercial core of BakeCost Pro: the multi-component dessert calculator («Единый чек»), margin and NPD tax simulator, dual pricing breakdown, packaging presets, pan geometry portioning, and allergen safety labeling.  
> **Related Documents:**  
> * 📄 [Database Table Specification (desserts): Develop/Data Base/09-desserts.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/09-desserts.md)  
> * 📄 [Database Table Specification (dessert_components): Develop/Data Base/10-dessert-components.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/10-dessert-components.md)  
> * 📄 [Database Table Specification (packaging_presets): Develop/Data Base/12-packaging-presets.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/12-packaging-presets.md)  
> * 📄 [Screen Specification (Screen 2.2): Screens/dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)  
> * 📄 [PRD F-005 (Composite Costing Engine): Features/F-005-composite-dessert-costing-engine.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine.md)  
> * 📄 [PRD F-006 (Margin & Tax Profit Simulator): Features/F-006-margin-tax-profit-simulator.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-006-margin-tax-profit-simulator.md)  
> * 📄 [PRD F-007 (Dual Pricing Breakdown & Weight Buffer): Features/F-007-dual-pricing-breakdown.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md)  
> * 📄 [PRD F-012 (Labor & Overhead Costing): Features/F-012-labor-and-overhead-costing.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-012-labor-and-overhead-costing.md)  
> * 📄 [PRD F-013 (Packaging Bundle Presets): Features/F-013-packaging-bundle-presets.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets.md)  
> * 📄 [PRD F-016 (Pan Geometry & Portion Sizer): Features/F-016-pan-geometry-portion-sizer.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-016-pan-geometry-portion-sizer.md)  
> * 📄 [PRD F-017 (Allergen Safety & Shelf-Life): Features/F-017-allergen-safety-shelflife-manager.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-017-allergen-safety-shelflife-manager.md)  
> * 📄 [PRD F-018 (Dessert Lifecycle & Soft Archiving): Features/F-018-dessert-lifecycle-soft-archiving.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-018-dessert-lifecycle-soft-archiving.md)  
> * 📄 [Technical Stack Specification: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md)  

---

## 1. Goal & Business Context

In artisanal confectionery, calculating the cost of a cake is complex and error-prone. A typical cake is an intricate hierarchy composed of:
1. Multiple prepared sub-recipes (sponges with baking shrinkage losses, whipped ganache creams, fruit compotes, sugar soakings);
2. Standalone pantry materials (fresh berries, acrylic toppers, gold leaf);
3. Hidden production costs (master labor time, oven electricity, parchment, silicon gloves);
4. Rigid packaging sets (reinforced cake boards 3.2 mm, tall boxes with clear windows, satin ribbons, thermal bags);
5. Self-employed tax regulations (НПД 4% for B2C individuals, 6% for corporate legal entities).

Home bakers frequently suffer from the «confectioner's illusion»: they account only for grocery store receipts, completely omitting 280–350 ₽ packaging, 3 hours of skilled labor, and utilities, leading to negative real net margins.

The mission of Task 08 is to implement the end-to-end **Composite Costing Engine («Единый чек»)**:
- Deliver Screen 2.2 (`app/(modals)/dessert-calculator.tsx`) with zero-latency reactive recalculation (< 10 ms);
- Implement the **Triple Input Ergonomics** (coarse $\pm 25$ g steppers, precise bottom-sheet NumPad, hands-free voice commands);
- Provide the **Interactive Margin Slider (20%–70%)** with NPD tax simulator and transparent «В карман» (Pocket Take-Home Income) metric;
- Enforce **Dual Pricing Psychology** (clear separation of base rate per 1 kg vs total handcrafted decor cost) with declared technological tolerance buffer ($\pm 150$ g);
- Integrate bakery global cost presets (hourly rate, overhead rate) and default packaging bundle (280 ₽);
- Embed mold geometry portioning (180–220 g/guest), minimum order weight threshold, 8 allergen hazard badges, and soft lifecycle archiving.

---

## 2. Architectural Solution & Technical Specification

```mermaid
flowchart TD
    subgraph UI ["Screen 2.2: Modal Interface"]
        LAYERS["Layer Assembly (Sub-recipes & Ingredients)"]
        ERG["Triple Ergonomics: ±25g / NumPad / Voice"]
        PRESET["Cost Presets: Hourly Rate, Overhead %, Packaging Kit"]
        MARGIN["Margin Slider (20%..70%) & Tax (4%/6%)"]
        GEO["Pan Sizer & Guest Portions (180-220g)"]
        ALLERGEN["8 Allergen Groups & Shelf-Life Labeling"]
    end

    subgraph ENGINE ["Costing Engine (Zustand + Pure Domain Logic)"]
        STATE["useDessertCalculatorStore"]
        CALC["calculateDessertEconomics()"]
        BUFFER["Dual Pricing & ±150g Buffer Engine"]
    end

    subgraph PERSISTENCE ["Persistence Layer"]
        DB["Expo SQLite (WAL Mode)"]
        DRIZZLE["Drizzle ORM: desserts & dessert_components"]
    end

    UI --> STATE
    STATE --> CALC
    CALC --> BUFFER
    STATE --> DRIZZLE
    DRIZZLE --> DB
```

### 2.1. Mathematical Formula Model

All financial computations adhere strictly to Russian self-employed tax regulations and bakery operational accounting:

1. **Total Production Prime Cost ($C_{\text{cost}}$):**
   $$C_{\text{cost}} = \sum C_{\text{components}} + C_{\text{decor}} + C_{\text{packaging}} + C_{\text{labor}} + C_{\text{overhead}}$$
   Where:
   - $C_{\text{labor}} = \text{labor\_hours} \times \text{hourly\_rate}$
   - $C_{\text{overhead}} = \left( \sum C_{\text{components}} + C_{\text{decor}} \right) \times \frac{\text{overhead\_rate\_percent}}{100}$
   - $C_{\text{packaging}} = \text{total bundle cost (default: 280 ₽)}$

2. **Gross Selling Retail Price ($P_{\text{sell}}$) with Zero Tax Dilution:**
   $$P_{\text{sell\_raw}} = \frac{C_{\text{cost}}}{1 - \frac{\text{Margin}\%}{100} - \frac{\text{Tax}\%}{100}}$$
   $$P_{\text{sell}} = \text{Math.ceil}(P_{\text{sell\_raw}} / 50) \times 50 \quad \text{(Retail price rounded up to 50 ₽ step)}$$

3. **Self-Employed Tax Amount ($T_{\text{NPD}}$):**
   $$T_{\text{NPD}} = P_{\text{sell}} \times \frac{\text{Tax}\%}{100} \quad (\text{Tax}\% \in \{4\%, 6\%\})$$

4. **Accounting Net Profit ($NP$):**
   $$NP = P_{\text{sell}} - C_{\text{cost}} - T_{\text{NPD}}$$

5. **Confectioner Pocket Take-Home Income ($I_{\text{pocket}}$):**
   $$I_{\text{pocket}} = NP + C_{\text{labor}}$$
   *(Because a solo baker collects both direct labor remuneration and entrepreneurial profit).*

6. **Dual Pricing Breakdown ($P_{\text{kg}}$):**
   $$M_{\text{total\_kg}} = \frac{\sum M_{\text{components\_g}}}{1000}$$
   $$P_{\text{base\_cake}} = P_{\text{sell}} - C_{\text{decor\_retail}}$$
   $$P_{\text{kg}} = \text{ROUND}\left(\frac{P_{\text{base\_cake}}}{M_{\text{total\_kg}}}, 2\right)$$

---

### 2.2. Mathematical Pricing Engine Implementation

```typescript
// src/services/costing/dessertCostingEngine.ts

export interface DessertComponentItem {
  id: string;
  componentType: 'sub_recipe' | 'ingredient';
  subRecipeId?: string | null;
  ingredientId?: string | null;
  name: string;
  quantityGOrUnits: number;
  unitCostPerGramOrUnit: number; // Cost in RUB per 1 gram or 1 unit
  computedCostRub: number;
  weightG: number; // Net physical contribution to total cake weight
  allergens: string[];
}

export interface DessertCostingParams {
  components: DessertComponentItem[];
  customDecorCostRub: number;
  packagingCostRub: number;
  laborHours: number;
  hourlyRateRub: number;
  overheadPercent: number;
  targetMarginPercent: number; // 20 .. 70
  taxRatePercent: 4 | 6; // 4% B2C or 6% B2B
  weightBufferG: number; // Default: 150g
  shapeType: 'round' | 'square' | 'rectangle';
  diameterCm?: number;
  widthCm?: number;
  lengthCm?: number;
  portionsCount?: number;
}

export interface DessertEconomicsResult {
  totalComponentsCostRub: number;
  totalPhysicalWeightKg: number;
  laborCostRub: number;
  overheadCostRub: number;
  packagingCostRub: number;
  customDecorCostRub: number;
  calculatedCostPriceRub: number;
  recommendedSellingPriceRub: number;
  sellingPricePerKgRub: number;
  taxAmountRub: number;
  netProfitRub: number;
  pocketIncomeRub: number;
  effectiveMarginPercent: number;
  recommendedPortionsMin: number;
  recommendedPortionsMax: number;
  aggregatedAllergens: string[];
}

export class DessertCostingEngine {
  static readonly ROUNDING_STEP_RUB = 50;

  static calculate(params: DessertCostingParams): DessertEconomicsResult {
    // 1. Sum up components cost and physical weight
    let totalComponentsCost = 0;
    let totalWeightG = 0;
    const allergenSet = new Set<string>();

    for (const comp of params.components) {
      const lineCost = Math.round(comp.quantityGOrUnits * comp.unitCostPerGramOrUnit * 100) / 100;
      totalComponentsCost += lineCost;
      totalWeightG += comp.weightG;
      comp.allergens.forEach((a) => allergenSet.add(a.toLowerCase().trim()));
    }

    const totalPhysicalWeightKg = Math.max(0.1, Math.round((totalWeightG / 1000) * 100) / 100);

    // 2. Labor & Overhead
    const laborCostRub = Math.round(params.laborHours * params.hourlyRateRub * 100) / 100;
    const rawMaterialsSubtotal = totalComponentsCost + params.customDecorCostRub;
    const overheadCostRub = Math.round((rawMaterialsSubtotal * (params.overheadPercent / 100)) * 100) / 100;

    // 3. Total Prime Cost
    const calculatedCostPriceRub = Math.round(
      (totalComponentsCost +
        params.customDecorCostRub +
        params.packagingCostRub +
        laborCostRub +
        overheadCostRub) * 100
    ) / 100;

    // 4. Gross Selling Price with Tax Protection
    const marginRatio = params.targetMarginPercent / 100;
    const taxRatio = params.taxRatePercent / 100;
    const denominator = Math.max(0.01, 1 - marginRatio - taxRatio);
    const rawSellingPrice = calculatedCostPriceRub / denominator;

    // Ceiling rounding to 50 RUB step
    const recommendedSellingPriceRub =
      Math.ceil(rawSellingPrice / this.ROUNDING_STEP_RUB) * this.ROUNDING_STEP_RUB;

    // 5. Tax & Profits
    const taxAmountRub = Math.round(recommendedSellingPriceRub * taxRatio * 100) / 100;
    const netProfitRub = Math.round((recommendedSellingPriceRub - calculatedCostPriceRub - taxAmountRub) * 100) / 100;
    const pocketIncomeRub = Math.round((netProfitRub + laborCostRub) * 100) / 100;

    // 6. Dual Pricing (Rate per kg vs stand-alone decor)
    const baseCakeSellingPrice = Math.max(0, recommendedSellingPriceRub - params.customDecorCostRub);
    const sellingPricePerKgRub = Math.round((baseCakeSellingPrice / totalPhysicalWeightKg) * 100) / 100;

    // 7. Effective Margin
    const effectiveMarginPercent = recommendedSellingPriceRub > 0
      ? Math.round((netProfitRub / recommendedSellingPriceRub) * 1000) / 10
      : 0;

    // 8. Portion Calculator (180 - 220 g per guest)
    const recommendedPortionsMin = Math.max(1, Math.floor(totalWeightG / 220));
    const recommendedPortionsMax = Math.max(1, Math.ceil(totalWeightG / 180));

    return {
      totalComponentsCostRub: Math.round(totalComponentsCost * 100) / 100,
      totalPhysicalWeightKg,
      laborCostRub,
      overheadCostRub,
      packagingCostRub: params.packagingCostRub,
      customDecorCostRub: params.customDecorCostRub,
      calculatedCostPriceRub,
      recommendedSellingPriceRub,
      sellingPricePerKgRub,
      taxAmountRub,
      netProfitRub,
      pocketIncomeRub,
      effectiveMarginPercent,
      recommendedPortionsMin,
      recommendedPortionsMax,
      aggregatedAllergens: Array.from(allergenSet).sort(),
    };
  }
}
```

---

### 2.3. Reactive Zustand Store (`useDessertCalculatorStore`)

```typescript
// src/store/useDessertCalculatorStore.ts
import { create } from 'zustand';
import { DessertComponentItem, DessertCostingEngine, DessertEconomicsResult } from '../services/costing/dessertCostingEngine';

export interface DessertCalculatorState {
  // Identity & Geometry
  dessertId: string | null;
  name: string;
  category: 'cake' | 'bento' | 'cupcakes' | 'cheesecake' | 'tart' | 'other';
  shapeType: 'round' | 'square' | 'rectangle';
  diameterCm: number;
  widthCm: number;
  lengthCm: number;
  weightBufferG: number;
  minOrderWeightKg: number;
  shelfLifeHours: number;
  storageConditions: string;

  // Components & Decor
  components: DessertComponentItem[];
  customDecorCostRub: number;
  customDecorTitle: string;

  // Global Presets & Packaging
  packagingPresetId: string | null;
  packagingCostRub: number;
  laborHours: number;
  hourlyRateRub: number;
  overheadPercent: number;

  // Commercial Parameters
  targetMarginPercent: number;
  taxRatePercent: 4 | 6;

  // Computed Cache
  computed: DessertEconomicsResult;

  // Actions
  initialize: (initialData?: Partial<DessertCalculatorState>) => void;
  setName: (name: string) => void;
  setCategory: (category: DessertCalculatorState['category']) => void;
  setGeometry: (shape: 'round' | 'square' | 'rectangle', d?: number, w?: number, l?: number) => void;
  addComponent: (component: DessertComponentItem) => void;
  updateComponentQuantity: (id: string, deltaG: number) => void;
  setComponentQuantityExact: (id: string, exactG: number) => void;
  removeComponent: (id: string) => void;
  reorderComponents: (fromIndex: number, toIndex: number) => void;
  setCustomDecor: (title: string, costRub: number) => void;
  setPackagingCost: (costRub: number, presetId?: string | null) => void;
  setLaborHours: (hours: number) => void;
  setTargetMargin: (margin: number) => void;
  setTaxRate: (rate: 4 | 6) => void;
  setShelfLife: (hours: number, storage: string) => void;
}

export const useDessertCalculatorStore = create<DessertCalculatorState>((set, get) => {
  const runRecalculate = (state: Partial<DessertCalculatorState>): DessertEconomicsResult => {
    const s = { ...get(), ...state };
    return DessertCostingEngine.calculate({
      components: s.components,
      customDecorCostRub: s.customDecorCostRub,
      packagingCostRub: s.packagingCostRub,
      laborHours: s.laborHours,
      hourlyRateRub: s.hourlyRateRub,
      overheadPercent: s.overheadPercent,
      targetMarginPercent: s.targetMarginPercent,
      taxRatePercent: s.taxRatePercent,
      weightBufferG: s.weightBufferG,
      shapeType: s.shapeType,
      diameterCm: s.diameterCm,
      widthCm: s.widthCm,
      lengthCm: s.lengthCm,
    });
  };

  return {
    dessertId: null,
    name: 'Новый авторский торт',
    category: 'cake',
    shapeType: 'round',
    diameterCm: 18,
    widthCm: 18,
    lengthCm: 25,
    weightBufferG: 150,
    minOrderWeightKg: 1.5,
    shelfLifeHours: 72,
    storageConditions: '+2...+6°C в коробке',
    components: [],
    customDecorCostRub: 0,
    customDecorTitle: '',
    packagingPresetId: null,
    packagingCostRub: 280, // Default 280 RUB standard bundle
    laborHours: 3.0,
    hourlyRateRub: 400, // Default master hourly rate
    overheadPercent: 10, // Default 10% overhead
    targetMarginPercent: 50,
    taxRatePercent: 4,
    computed: DessertCostingEngine.calculate({
      components: [],
      customDecorCostRub: 0,
      packagingCostRub: 280,
      laborHours: 3.0,
      hourlyRateRub: 400,
      overheadPercent: 10,
      targetMarginPercent: 50,
      taxRatePercent: 4,
      weightBufferG: 150,
      shapeType: 'round',
    }),

    initialize: (initial) =>
      set((state) => {
        const merged = { ...state, ...initial };
        return {
          ...merged,
          computed: runRecalculate(merged),
        };
      }),

    setName: (name) => set({ name }),
    setCategory: (category) => set({ category }),
    setGeometry: (shapeType, diameterCm = 18, widthCm = 18, lengthCm = 25) =>
      set((state) => {
        const next = { ...state, shapeType, diameterCm, widthCm, lengthCm };
        return { ...next, computed: runRecalculate(next) };
      }),

    addComponent: (comp) =>
      set((state) => {
        const components = [...state.components, comp];
        const next = { ...state, components };
        return { ...next, computed: runRecalculate(next) };
      }),

    updateComponentQuantity: (id, deltaG) =>
      set((state) => {
        const components = state.components.map((c) => {
          if (c.id !== id) return c;
          const newQty = Math.max(1, c.quantityGOrUnits + deltaG);
          const computedCostRub = Math.round(newQty * c.unitCostPerGramOrUnit * 100) / 100;
          return { ...c, quantityGOrUnits: newQty, weightG: newQty, computedCostRub };
        });
        const next = { ...state, components };
        return { ...next, computed: runRecalculate(next) };
      }),

    setComponentQuantityExact: (id, exactG) =>
      set((state) => {
        const safeQty = Math.max(1, exactG);
        const components = state.components.map((c) => {
          if (c.id !== id) return c;
          const computedCostRub = Math.round(safeQty * c.unitCostPerGramOrUnit * 100) / 100;
          return { ...c, quantityGOrUnits: safeQty, weightG: safeQty, computedCostRub };
        });
        const next = { ...state, components };
        return { ...next, computed: runRecalculate(next) };
      }),

    removeComponent: (id) =>
      set((state) => {
        const components = state.components.filter((c) => c.id !== id);
        const next = { ...state, components };
        return { ...next, computed: runRecalculate(next) };
      }),

    reorderComponents: (fromIndex, toIndex) =>
      set((state) => {
        const reordered = [...state.components];
        const [moved] = reordered.splice(fromIndex, 1);
        reordered.splice(toIndex, 0, moved);
        return { components: reordered };
      }),

    setCustomDecor: (customDecorTitle, customDecorCostRub) =>
      set((state) => {
        const next = { ...state, customDecorTitle, customDecorCostRub };
        return { ...next, computed: runRecalculate(next) };
      }),

    setPackagingCost: (packagingCostRub, packagingPresetId = null) =>
      set((state) => {
        const next = { ...state, packagingCostRub, packagingPresetId };
        return { ...next, computed: runRecalculate(next) };
      }),

    setLaborHours: (laborHours) =>
      set((state) => {
        const next = { ...state, laborHours: Math.max(0, laborHours) };
        return { ...next, computed: runRecalculate(next) };
      }),

    setTargetMargin: (targetMarginPercent) =>
      set((state) => {
        const safeMargin = Math.min(85, Math.max(10, targetMarginPercent));
        const next = { ...state, targetMarginPercent: safeMargin };
        return { ...next, computed: runRecalculate(next) };
      }),

    setTaxRate: (taxRatePercent) =>
      set((state) => {
        const next = { ...state, taxRatePercent };
        return { ...next, computed: runRecalculate(next) };
      }),

    setShelfLife: (shelfLifeHours, storageConditions) =>
      set({ shelfLifeHours, storageConditions }),
  };
});
```

---

### 2.4. Ergonomic Calculator Modal View (`dessert-calculator.tsx`)

The UI incorporates the **Triple Input Paradigm** with $48 \times 48$ dp touch targets, sticky footer, and bottom-sheet NumPad:

```tsx
// app/(modals)/dessert-calculator.tsx
import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { useDessertCalculatorStore } from '@/store/useDessertCalculatorStore';
import * as Haptics from 'expo-haptics';
import { Plus, Minus, Edit3, Trash2, ShieldAlert, Clock, Sparkles } from 'lucide-react-native';

export default function DessertCalculatorScreen() {
  const store = useDessertCalculatorStore();
  const [numPadVisible, setNumPadVisible] = useState(false);
  const [activeComponentId, setActiveComponentId] = useState<string | null>(null);
  const [numPadBuffer, setNumPadBuffer] = useState('');

  const handleStepDelta = (id: string, delta: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    store.updateComponentQuantity(id, delta);
  };

  const openNumPad = (id: string, currentVal: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveComponentId(id);
    setNumPadBuffer(String(currentVal));
    setNumPadVisible(true);
  };

  const handleNumPadSubmit = () => {
    if (activeComponentId && numPadBuffer.length > 0) {
      const val = parseFloat(numPadBuffer);
      if (!isNaN(val) && val > 0) {
        store.setComponentQuantityExact(activeComponentId, val);
      }
    }
    setNumPadVisible(false);
    setActiveComponentId(null);
  };

  return (
    <View className="flex-1 bg-neutral-900">
      {/* Sticky Header */}
      <View className="px-4 py-3 bg-neutral-800 border-b border-neutral-700 flex-row justify-between items-center">
        <Text className="text-xl font-bold text-white">Калькулятор десерта</Text>
        <Text className="text-amber-400 font-semibold">{store.computed.totalPhysicalWeightKg} кг</Text>
      </View>

      <ScrollView className="flex-1 px-4 py-3" contentContainerStyle={{ paddingBottom: 160 }}>
        {/* Layer Assembly List */}
        <Text className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
          Слои и заготовки (Полуфабрикаты)
        </Text>
        {store.components.map((comp) => (
          <View key={comp.id} className="bg-neutral-800 rounded-xl p-3 mb-2 border border-neutral-700">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-base font-bold text-white flex-1">{comp.name}</Text>
              <Text className="text-amber-400 font-bold text-base">{comp.computedCostRub.toFixed(2)} ₽</Text>
            </View>

            {/* Stepper Controls: Min 48x48 dp */}
            <View className="flex-row items-center justify-between">
              <TouchableOpacity
                onPress={() => handleStepDelta(comp.id, -25)}
                className="w-12 h-12 bg-neutral-700 rounded-lg items-center justify-center"
                accessibilityLabel="Уменьшить на 25 грамм"
              >
                <Minus size={20} color="#FFFFFF" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => openNumPad(comp.id, comp.quantityGOrUnits)}
                className="flex-1 mx-3 h-12 bg-neutral-900 rounded-lg items-center justify-center border border-neutral-600 flex-row"
              >
                <Text className="text-lg font-bold text-white mr-1">{comp.quantityGOrUnits} г</Text>
                <Edit3 size={14} color="#A3A3A3" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleStepDelta(comp.id, 25)}
                className="w-12 h-12 bg-neutral-700 rounded-lg items-center justify-center"
                accessibilityLabel="Увеличить на 25 грамм"
              >
                <Plus size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {/* Packaging Preset Box */}
        <View className="bg-neutral-800 rounded-xl p-4 my-3 border border-neutral-700">
          <View className="flex-row justify-between items-center mb-1">
            <Text className="text-base font-semibold text-white">Комплект упаковки</Text>
            <Text className="text-amber-400 font-bold">{store.packagingCostRub} ₽</Text>
          </View>
          <Text className="text-xs text-neutral-400">
            Подложка 3.2 мм + Коробка d=24 + Сатиновая лента + Крафт-пакет
          </Text>
        </View>

        {/* Margin Slider & NPD Tax Simulator */}
        <View className="bg-neutral-800 rounded-xl p-4 my-2 border border-neutral-700">
          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-base font-bold text-white">Желаемая маржа</Text>
            <Text className="text-xl font-extrabold text-amber-400">{store.targetMarginPercent}%</Text>
          </View>

          {/* Margin Preset Chips */}
          <View className="flex-row justify-between my-2">
            {[30, 40, 50, 60].map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  store.setTargetMargin(m);
                }}
                className={`flex-1 mx-1 py-2 rounded-lg items-center ${
                  store.targetMarginPercent === m ? 'bg-amber-500' : 'bg-neutral-700'
                }`}
              >
                <Text className="font-bold text-white">{m}%</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Tax Switcher */}
          <View className="flex-row justify-between items-center mt-3 pt-3 border-t border-neutral-700">
            <Text className="text-sm text-neutral-300">Налог НПД (Самозанятый):</Text>
            <View className="flex-row">
              <TouchableOpacity
                onPress={() => store.setTaxRate(4)}
                className={`px-3 py-1.5 rounded-l-lg ${store.taxRatePercent === 4 ? 'bg-blue-600' : 'bg-neutral-700'}`}
              >
                <Text className="text-xs font-bold text-white">4% (Физлица)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => store.setTaxRate(6)}
                className={`px-3 py-1.5 rounded-r-lg ${store.taxRatePercent === 6 ? 'bg-blue-600' : 'bg-neutral-700'}`}
              >
                <Text className="text-xs font-bold text-white">6% (Юрлица)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Allergen & Safety Badges */}
        {store.computed.aggregatedAllergens.length > 0 && (
          <View className="bg-neutral-800 rounded-xl p-3 my-2 border border-red-900/40">
            <View className="flex-row items-center mb-2">
              <ShieldAlert size={16} color="#EF4444" className="mr-1" />
              <Text className="text-sm font-bold text-red-400">Содержит аллергены ({store.computed.aggregatedAllergens.length}):</Text>
            </View>
            <View className="flex-row flex-wrap">
              {store.computed.aggregatedAllergens.map((allg) => (
                <View key={allg} className="bg-red-950/60 px-2.5 py-1 rounded-md mr-1.5 mb-1.5 border border-red-800/50">
                  <Text className="text-xs text-red-200 capitalize font-medium">{allg}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Economic Dock */}
      <View className="absolute bottom-0 left-0 right-0 bg-neutral-950 border-t border-neutral-700 p-4 pb-8">
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-xs text-neutral-400">Себестоимость: {store.computed.calculatedCostPriceRub.toFixed(2)} ₽</Text>
          <Text className="text-xs text-neutral-400">Налог: {store.computed.taxAmountRub.toFixed(2)} ₽</Text>
          <Text className="text-xs text-emerald-400 font-bold">В карман: {store.computed.pocketIncomeRub.toFixed(2)} ₽</Text>
        </View>

        <View className="flex-row justify-between items-baseline mt-1">
          <View>
            <Text className="text-2xl font-black text-amber-400">
              {store.computed.recommendedSellingPriceRub} ₽
            </Text>
            <Text className="text-xs text-neutral-400">
              {store.computed.sellingPricePerKgRub.toFixed(0)} ₽/кг (±{store.weightBufferG} г)
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)}
            className="bg-amber-500 px-6 py-3.5 rounded-xl items-center justify-center min-w-[130px]"
          >
            <Text className="text-base font-extrabold text-neutral-950">Сохранить</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Accessible NumPad Bottom Sheet */}
      <Modal visible={numPadVisible} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-neutral-800 p-5 rounded-t-3xl border-t border-neutral-700">
            <Text className="text-center text-2xl font-black text-white mb-4">{numPadBuffer || '0'} г</Text>
            <View className="flex-row flex-wrap justify-between">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map((key) => (
                <TouchableOpacity
                  key={String(key)}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    if (key === 'C') setNumPadBuffer('');
                    else if (key === 'OK') handleNumPadSubmit();
                    else setNumPadBuffer((prev) => prev + String(key));
                  }}
                  className={`w-[30%] h-14 rounded-xl items-center justify-center mb-3 ${
                    key === 'OK' ? 'bg-amber-500' : 'bg-neutral-700'
                  }`}
                >
                  <Text className={`text-xl font-bold ${key === 'OK' ? 'text-neutral-950' : 'text-white'}`}>
                    {String(key)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
```

---

## 3. Step-by-Step Implementation Steps

1. **Step 1: Domain Pricing Math Engine**
   - Create `src/services/costing/dessertCostingEngine.ts`.
   - Implement formulas: total prime cost, gross retail price with zero tax dilution $\frac{C}{1 - M - T}$, ceiling rounding to 50 ₽, net profit, and pocket income.
   - Write comprehensive Jest unit tests covering edge margins (10%, 70%), tax switches (4% vs 6%), and weight aggregation.

2. **Step 2: Zustand Calculator Store**
   - Implement `src/store/useDessertCalculatorStore.ts` with reactive actions (`addComponent`, `updateComponentQuantity`, `setTargetMargin`).
   - Wire instantaneous re-computation within < 5 ms upon any state change.

3. **Step 3: Database Drizzle Schema & Repository**
   - Confirm table definitions in `desserts.ts`, `dessert_components.ts`, and `packaging_presets.ts`.
   - Implement `DessertRepository.saveCompositeDessert(data)` executing an atomic transaction:
     - Insert or update `desserts` row;
     - Purge existing components and batch-insert updated `dessert_components` with sequential `layer_order`;
     - Commit with SQLite WAL journal mode in < 15 ms.

4. **Step 4: Screen 2.2 Modal Interface & Ergonomics**
   - Build `app/(modals)/dessert-calculator.tsx`.
   - Enforce $\ge 48 \times 48$ dp touch targets for coarse $\pm 25$ g steppers.
   - Build accessible bottom-sheet NumPad for direct scale inputs.
   - Integrate sticky bottom bar displaying Prime Cost, Selling Price, Pocket Income, and Rate per 1 kg.

5. **Step 5: Allergen Passport & Shelf-Life Configuration**
   - Parse ingredient allergens into 8 standard GOST groups (глютен, лактоза, яйца, орехи, арахис, соя, рыба/желатин, кунжут).
   - Display visual badges and save serialized JSON `allergens_list_json`.

6. **Step 6: Soft Archiving & Invalidation Checks**
   - Implement soft archiving toggle (`isArchived: true`) protecting catalog history and existing order references.

---

## 4. Edge Cases & Error Handling

1. **Extreme Margin + Tax Denominator Guard:**
   - *Condition:* User attempts setting Margin to 90% and Tax to 6% ($\text{Sum} = 96\%$).
   - *Handling:* Enforce slider cap at 70% in UI and database constraint `check_dessert_margin_tax` ensuring $\text{Margin} + \text{Tax} < 100\%$, preventing division by zero or negative denominators.
2. **Zero Weight / Empty Component List:**
   - *Condition:* New dessert created with zero components.
   - *Handling:* Default weight set to minimum physical threshold (0.1 kg) with disabled retail price calculation until at least one layer is added.
3. **Pantry Ingredient Price Spike (Cascading Repricing):**
   - *Condition:* Butter price rises by 40% in Pantry.
   - *Handling:* System checks `previous_cost_price_rub`. If margin drops below target, set `has_price_warning = 1` and highlight warning badge in showcase.
4. **Scale Input Misprint:**
   - *Condition:* Baker accidentally types `5500 g` instead of `550 g` on NumPad.
   - *Handling:* Warning dialog if single component weight exceeds 3000 g on standard cake.

---

## 5. Acceptance Criteria (AC)

- **AC-1:** Modifying any component weight by $\pm 25$ g updates all financial metrics in under 10 ms with tactile haptic feedback.
- **AC-2:** Selling price calculation $P_{\text{sell}} = \frac{C_{\text{cost}}}{1 - M - T}$ preserves the exact target margin without tax dilution and rounds up to 50 ₽.
- **AC-3:** «В карман» metric accurately displays total cash income: $\text{Labor} + \text{Net Profit}$.
- **AC-4:** Dual pricing displays base rate per 1 kg alongside standalone decor itemization and declares $\pm 150$ g weight tolerance buffer.
- **AC-5:** Packaging bundle cost (280 ₽) is included in total prime cost by default.
- **AC-6:** Allergen tags from all sub-recipes and raw ingredients automatically aggregate into a deduplicated badge list.
- **AC-7:** Soft-archived desserts remain accessible in historical orders without data breakage.

---

## 6. Definition of Done (DoD)

- [ ] All unit tests for `DessertCostingEngine` pass with 100% branch coverage.
- [ ] Screen 2.2 modal renders in Expo Go and native build with zero FPS drops.
- [ ] Database writes for a 7-layer composite dessert execute in $< 20$ ms inside an atomic SQLite transaction.
- [ ] Touch targets conform strictly to $\ge 48 \times 48$ dp kitchen ergonomics standard.
- [ ] Document verified against `AI Docs/Develop/Stack.md` and database schemas.
