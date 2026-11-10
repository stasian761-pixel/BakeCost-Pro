# Screen 2.2. Dessert Costing Calculator (Core Engine)

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Route:** `app/(modals)/dessert-calculator.tsx` (Modal View)  
> **Route Parameters:** `?id=[dessert_id]` (Edit Mode) or empty (Create New)  
> **Purpose:** The economic core of the BakeCost Pro application. Allows real-time mathematical assembly of a signature dessert from sub-recipes, decor items, packaging kits, labor, and utilities, with instant calculation of prime cost, retail price, and net profit.  
> **Technical Stack:** [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md)  

---

## 1. Mathematical Architecture & Cost Breakdown

```mermaid
flowchart TD
    SUB["1. Базовые заготовки<br/>(Бисквиты, кремы, начинки с учетом упёка)"] --> COST["Полная себестоимость изделия"]
    DEC["2. Штучный декор<br/>(Ягоды, акрил, печать, фигурки)"] --> COST
    PACK["3. Комплект упаковки<br/>(Подложка 3.2 мм, коробка, лента, пакет)"] --> COST
    UTIL["4. Коммуналка и амортизация<br/>(Энергия духовки, перчатки, пергамент)"] --> COST
    LABOR["5. Ручной труд мастера<br/>(Часы работы × Ставка/час)"] --> PROFIT["Итоговая экономика"]
    
    COST --> CALC["Калькулятор маржи и налогов"]
    CALC --> PROFIT
    
    PROFIT --> RETAIL["Рекомендуемая розничная цена (за торт и за 1 кг)"]
    PROFIT --> CASH["Чистая прибыль кондитера «в карман»"]
```

---

## 2. Kitchen UI Ergonomics: The Dual Input Paradigm

To achieve razor-sharp precision and practical speed in a working kitchen, the screen employs **triple input controls for every numeric parameter**:
1. **Quick Steppers ($\pm 25$ grams / $\pm 0.5$ hours):** Large touch targets ($48 \times 48$ dp) for coarse adjustments with flour-dusted hands or gloves.
2. **Direct Manual Typing:** Tapping any numeric value triggers a dedicated on-screen NumPad for entering exact weights directly from the kitchen scale (e.g., `537 г`).
3. **Hands-Free Voice Input:** Dictating precise quantities and values without touching the screen (*«Бисквит 537 грамм»*, *«Время работы 4 часа 15 минут»*, *«Коммуналка 200 рублей»*).
* **Sticky Footer Bar:** The calculation summary (Prime Cost, Selling Price, Profit, Margin) remains permanently docked at the bottom of the viewport.
* **Haptic Feedback on Sliders:** Moving the margin slider (from 20% to 70%) powered by [`@react-native-community/slider`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md) generates gentle tactile clicks (`expo-haptics`).

---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ [ Отмена ]       Калькулятор десерта   [ Сохранить ]│
├──────────────────────────────────────────────────┤
│ 🎂 Торт «Сникерс Карамельный»                    │
│ Стандартная форма: Круг d=18 см  •  Вес: 2.20 кг │
├──────────────────────────────────────────────────┤
│ 🥣 1. СОСТАВНЫЕ ПОЛУФАБРИКАТЫ          [+ Заготовка]│
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍫 Шоколадный шифон (бисквит)      [ 550 г ] │ │
│ │ 49.23 ₽/100г  •  Упёк 10% учтен  •  270.77 ₽ │ │
│ │ [ - 25г ]   [ 550 г ✏️ ]   [ + 25г ]  [ ⋮ Меню ]│ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🍦 Крем-чиз на сливках 33%         [ 750 г ] │ │
│ │ 78.00 ₽/100г  •  585.00 ₽                    │ │
│ │ [ - 25г ]   [ 750 г ✏️ ]   [ + 25г ]  [ ⋮ Меню ]│ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🥜 Домашняя соленая карамель       [ 250 г ] │ │
│ │ 42.00 ₽/100г  •  105.00 ₽                    │ │
│ │ [ - 25г ]   [ 250 г ✏️ ]   [ + 25г ]  [ ⋮ Меню ]│ │
│ └──────────────────────────────────────────────┘ │
│ Чистый вес основы: 1 550 г      Сырье: 960.77 ₽  │
├──────────────────────────────────────────────────┤
│ 🍓 2. ДЕКОР И ШТУЧНЫЕ ДОПЫ               [+ Доп] │
│ ┌──────────────────────────────────────────────┐ │
│ │ • Свежая голубика (125 г)          180.00 ₽  │ │
│ │ • Шоколадные подтёки Callebaut     120.00 ₽  │ │
│ │ • Акриловый топпер «Happy Birthday» 150.00 ₽ │ │
│ └──────────────────────────────────────────────┘ │
│ Итого декор:                         450.00 ₽    │
├──────────────────────────────────────────────────┤
│ 📦 3. КОМПЛЕКТ УПАКОВКИ               [ Изменить ]│
│ ┌──────────────────────────────────────────────┐ │
│ │ Пресет: «Стандарт Премиум (Торт 2-3 кг)»     │ │
│ │ • Подложка усиленная 3.2 мм (d=24)   70.00 ₽ │ │
│ │ • Коробка с окном 26x26x20 см       140.00 ₽ │ │
│ │ • Атласная лента 2.5 см (2 метра)    25.00 ₽ │ │
│ │ • Крафт-пакет с ручками              45.00 ₽ │ │
│ └──────────────────────────────────────────────┘ │
│ Итого упаковка:                      280.00 ₽    │
├──────────────────────────────────────────────────┤
│ ⏱ 4. ТРУД И АМОРТИЗАЦИЯ                          │
│ Время работы: [ - 0.5ч ] [ 3.5 ч ✏️ ] [ + 0.5ч ]  │
│ Стоимость работы кондитера:         1 400.00 ₽   │
│ Электроэнергия, пергамент, вода (фикс): 150.00 ₽ ✏️│
├──────────────────────────────────────────────────┤
│ 📈 5. НАЛОГ И МАРЖИНАЛЬНОСТЬ                     │
│ Налог: [ [4% Самозанятый] | 6% Юрлицо | Выкл ]   │
│                                                  │
│ Желаемая чистая маржа: 48%                       │
│ 20% ────────────●───────────────────────── 70%   │
│ [ Мин: 30% ]          [ 48% ]        [ Макс: 60% ]│
├──────────────────────────────────────────────────┤
│ ⚡ БЫСТРЫЕ ДЕЙСТВИЯ                              │
│ [ 🎙 Hands-Free ]  [ 📐 Пересчет формы ]  [ Смета Max ]│
├──────────────────────────────────────────────────┤
│ ═══════════════ ЛИПКИЙ ПОДВАЛ ══════════════════ │
│ Себестоимость: 1 840 ₽    | Рекомендуемая цена:  │
│ (836 ₽/кг с упаковкой)    | 3 850 ₽ (1 750 ₽/кг) │
│ ──────────────────────────────────────────────── │
│ В карман кондитеру: 1 856 ₽ чистыми [ Маржа 48% ]│
│         [ ➕ Оформить заказ с этим тортом ]      │
└──────────────────────────────────────────────────┘
```

---

## 4. UI Block & Component Breakdown

### 4.1. Header & Dessert Metadata
* **Navigation:** `[ Отмена ]` (discard changes) and `[ Сохранить ]` (commit calculation to database).
* **Dessert Title:** Tappable input field (*Торт «Сникерс Карамельный»*).
* **Baking Geometry:** Baseline mold size (circle $d=18$ cm, height $10$ cm) and estimated net finished cake weight ($2.20$ kg).

### 4.2. Block 1: Composite Sub-Recipes Breakdown
* **List of Batches:** Sponges, buttercreams, compotes, crumbles, soaks.
* **Each Batch Item Displays:**
  - Sub-recipe title and unit cost pill (`49.23 ₽ / 100 г`);
  - Shrinkage loss indicator (`Упёк 10% учтен`);
  - **Unified Steppers with 25g Step:** Large `[ - 25г ]` and `[ + 25г ]` buttons;
  - **Direct Weight Entry:** Tapping the weight pill (e.g. `[ 550 г ✏️ ]`) opens the on-screen NumPad for exact gram values (e.g. `537 г`);
  - **Voice Dictation:** Dictate hands-free: *«Бисквит 537 грамм»*;
  - Computed row cost;
  - Context menu `⋮` (swap sub-recipe, open tech card, delete).
* **Button `[ + Заготовка ]`:** Quick selector from sub-recipes library ([Экран 2.4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md)).

### 4.3. Block 2: Decor and Piece-Rate Extras (Custom Decor)
* Tracks non-batch elements purchased per piece or bundle:
  - Fresh berries (strawberries, blueberries, raspberries);
  - Acrylic or wooden toppers;
  - Sugar sheet / wafer prints;
  - Edible gold leaf, glitter, candles;
  - Chocolate velour or mirror glaze.
* All decor amounts can be typed via NumPad, selected from pantry, or dictated via voice (*«Добавь топпер 150 рублей»*).
* Button `[ + Доп ]`: Pick from pantry or enter one-off cost.

### 4.4. Block 3: Packaging Preset Bundle
* 70% of bakers forget to bill boxes and cake boards, losing 250–400 ₽ per cake.
* **Automatic Preset Selection by Diameter:**
  - Choosing mold size ($d=18$ cm) auto-selects appropriate packaging kit (reinforced board $d=24$ cm 3.2 mm + window box $26 \times 26 \times 20$ cm + satin ribbon 2m + kraft bag = 280 ₽).
  - Bento cakes auto-select *«Бенто-бокс + ланч-бокс + ложечка + свечка»* = 95 ₽.
* **1-Tap Swap:** Button `[ Изменить ]` toggles preset bundle or removes items.

### 4.5. Block 4: Baker Labor & Overhead
* **Production Time:** Stepper with 0.5h step (`[ - 0.5ч ]` and `[ + 0.5ч ]`), direct typing (e.g. `3 ч 15 мин`), or voice dictation.
* **Hourly Wage Rate:** Ingested from profile ([Экран 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)), default **400 ₽/hour**.
* **Fixed Utility & Depreciation:**
  - Fixed sum in rubles (default **150.00 ₽** per cake).
  - Covers oven electricity, water, sanitizers, gloves, parchment paper.
  - Tappable field for direct edit (`[ 150.00 ₽ ✏️ ]`) or voice command (*«Коммуналка 200 рублей»*).

### 4.6. Block 5: Taxes & Margin Regulator
* **Tax Selector:**
  - `4% Самозанятый` (B2C self-employed);
  - `6% Юрлицо` (B2B corporate);
  - `Выкл` (tax disabled).
* **Target Margin Slider:**
  - Range from **20%** to **70%** (1% increment).
  - Quick presets: `[ 30% Минимум ]`, `[ 48% Оптимум ]`, `[ 60% Премиум ]`.
  - Direct percentage entry via typing or voice (*«Маржа 45 процентов»*).
  - Dragging recalculates retail price and net take-home pay in real time.

### 4.7. Sticky Calculation Footer
Anchored at the bottom above gesture navigation:
* **Total Prime Cost:** `1 840 ₽` (and normalized `836 ₽/кг`);
* **Recommended Retail Price:** `3 850 ₽` (and normalized `1 750 ₽/кг`);
* **Net Baker Take-Home:** `1 856 ₽` (labor compensation + net profit after taxes);
* **Button `[ ➕ Оформить заказ с этим тортом ]`:** Transports calculation into the order booking form in 1 tap.

### 4.8. Action Toolbar
1. **🎙 «Hands-Free»** ➔ Launch voice assistant terminal [Экран 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md).
2. **📐 «Пересчет формы»** ➔ Scale ingredient weights to different pan size (16 ➔ 22 cm) [Экран 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md).
3. **📋 «Смета Max»** ➔ Generate graphical quote card for messenger sharing [Экран 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md).

---

## 5. Zustand Store Data Model (`useDessertCalculatorStore`)

```typescript
export interface SubRecipeEntry {
  subRecipeId: string;
  name: string;
  weightGrams: number;
  costPerGram: number;
  totalCostRub: number;
}

export interface DecorEntry {
  id: string;
  title: string;
  quantity: number;
  unitPriceRub: number;
  totalCostRub: number;
}

export interface PackagingItem {
  id: string;
  name: string;
  priceRub: number;
}

export interface DessertCalculatorState {
  dessertId: string | null;
  name: string;
  panDiameterCm: number;
  targetWeightGrams: number;

  subRecipes: SubRecipeEntry[];
  decors: DecorEntry[];

  packagingBundleId: string;
  packagingItems: PackagingItem[];
  packagingCostRub: number;

  laborHours: number;
  hourlyRateRub: number;
  overheadCostRub: number;

  taxType: 'b2c_4' | 'b2b_6' | 'none';
  targetMarginPercent: number;

  computedPrimeCostRub: number;
  computedSellingPriceRub: number;
  computedPricePerKgRub: number;
  computedNetProfitRub: number;
  computedTaxRub: number;

  setSubRecipeWeight: (id: string, weightGrams: number) => void;
  addSubRecipe: (subRecipeId: string) => void;
  removeSubRecipe: (id: string) => void;
  addDecor: (decor: Omit<DecorEntry, 'id' | 'totalCostRub'>) => void;
  removeDecor: (id: string) => void;
  setLaborHours: (hours: number) => void;
  setTargetMargin: (margin: number) => void;
  setTaxType: (type: 'b2c_4' | 'b2b_6' | 'none') => void;
  scalePanSize: (newDiameterCm: number) => void;
  saveDessert: () => Promise<void>;
}
```

---

## 6. Navigation Graph & Inter-Screen Transitions

```mermaid
flowchart TD
    CALC["[2.2] Конструктор десерта<br/>(app/(modals)/dessert-calculator.tsx)"]
    
    %% Inbound
    S1_1["[1.1] Дашборд («Считать десерт»)" ] --> CALC
    S2_1["[2.1] Каталог десертов (Тап по карточке)" ] --> CALC
    S4_2["[4.2] Карточка заказа («Выбрать десерт»)" ] --> CALC
    
    %% Outbound
    CALC -->|"[+ Заготовка]"| S2_4["[2.4] Пикер полуфабрикатов"]
    CALC -->|"[+ Доп] / Сырье"| S3_1["[3.1] Кладовая сырья"]
    CALC -->|"[🎙 Hands-Free]"| S5_1["[5.1] Режим «Hands-Free Кухня»"]
    CALC -->|"[Смета Max]"| S5_2["[5.2] Генератор сметы для Max"]
    CALC -->|"[📐 Пересчет формы]"| S5_3["[5.3] Калькулятор Pan Scaler"]
    CALC -->|"[➕ Оформить заказ]"| S4_2
    
    %% Save / Cancel
    CALC -->|"[Сохранить]"| S2_1
    CALC -->|"[Отмена]"| BACK["Возврат на вызывающий экран"]
```

---

## 7. Acceptance Criteria (AC)

* **AC-1 (Reactive Realtime Calculation):** Any change to sub-recipe grams, labor hours, or margin slider position recalculates prime cost, retail price, and profit in $<5$ ms in the local Zustand store.
* **AC-2 (Sticky Calculation Footer):** Financial totals (`Себестоимость`, `Рекомендуемая цена`, `Прибыль`, `Маржа`) are permanently docked at the bottom of the modal, never obscured by the keyboard or scroll content.
* **AC-3 (Haptic Slider Response):** Moving the margin slider triggers `Haptics.selectionAsync()`, producing the tactile feel of an analog physical dial.
* **AC-4 (Direct Export to Messenger Quote):** Tapping «Смета Max» packages the dessert object into modal [5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md) to generate a PNG quote card without saving the draft to the database.
* **AC-5 (Cross-Screen Pan Scaling):** Navigating to Pan Scaler [5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md) and returning multiplies all sub-recipe grams by geometric factor $K = D_2^2 / D_1^2$.
* **AC-6 (Ergonomic 25g Steppers):** Steppers `[ - 25г ]`, `[ + 25г ]`, `[ - 0.5ч ]`, and `[ + 0.5ч ]` have touch targets $\ge 48 \times 48$ dp for reliable taps in kitchen gloves.
* **AC-7 (Direct NumPad Input):** Tapping any numeric value (`[ 550 г ✏️ ]`, `[ 3.5 ч ✏️ ]`, `[ 150.00 ₽ ✏️ ]`) opens the numeric keyboard for entering exact scale measurements (e.g. `537 г`).
* **AC-8 (Fixed Utility & Overhead):** Default utility and depreciation is a fixed 150.00 ₽ per cake/item, editable via direct tap or voice.
* **AC-9 (Hands-Free Voice Input):** All numeric recipe parameters support voice speech recognition (*«Бисквит 537 грамм»*, *«Коммуналка 200 рублей»*, *«Маржа 45 процентов»*) with immediate realtime recalculation.

---

## 8. Linked Features (Features)

- [`[F-005] Многокомпонентный конструктор себестоимости десерта`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine.md) — Step-by-step dessert assembly from sub-recipes (with bake loss), decor, packaging, labor, and utilities with triple input (25g steppers, NumPad, voice).
- [`[F-006] Интерактивный симулятор маржи, налога и чистой прибыли`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-006-margin-tax-profit-simulator.md) — Retail price and take-home profit modeling via margin slider (20%–70%) with haptics, presets, and taxes (4%/6%).
- [`[F-007] Двойное ценообразование и буфер веса`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md) — Dual pricing per item and per 1 kg factoring culinary weight error buffers.
- [`[F-010] Hands-Free Кухня: Голосовой ассистент`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md) — Voice recipe editing and hands-free prime cost queries.
- [`[F-012] Экономические пресеты себестоимости и ставки труда`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets.md) — Auto-injection of hourly wage and overhead percentages from bakery settings.
- [`[F-013] Управление пресетами комплектов упаковки`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets.md) — 1-click standard packaging bundle assignment (box, board, ribbon).
