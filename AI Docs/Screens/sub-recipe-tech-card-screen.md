# Screen 2.5. Sub-Recipe Tech Card (with Technological Losses)

> **Status:** Approved (Specification and UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Path:** `app/(modals)/sub-recipe-edit.tsx` (Full-screen Modal)  
> **URL Parameters:** `?id=[sub_recipe_id]` (editing existing card) or none (creating new sub-recipe)  
> **Purpose:** Calculation engine for sub-recipe tech cards. Composes batch recipes from Pantry raw materials (gross weight), automatically calculates physical culinary losses (oven baking shrinkage, syrup/confit reduction, manual dome leveling and crust trimming), computes net usable yield weight and accurate unit cost per 100g and per 1kg. Triggers cascading recalculation across all dependent finished desserts.

---

## 1. Culinary Science & Mathematical Loss Model

The number one root cause of hidden cash bleed for artisanal pastry chefs is calculating costs based on **raw mix weight (gross)** rather than **actual usable yield (net)**.

### Physics of Culinary Processes:
1. **Baking Shrinkage ($K_{shrink}$):** During sponge baking, moisture evaporates by 8% to 12% (default: **10%**).
2. **Trimming & Dome Leveling Loss ($K_{trim}$):** During cake assembly, the baker cuts off dry crusts and the domed top, losing 10% to 15% of mass (default: **12%**).
3. **Boiling Reduction:** When boiling berry confit or salted caramel, moisture evaporates by 8–15%.
4. **Scraping Loss:** For dense buttercreams and ganaches, 3–5% of the batch clings to mixer bowls and whisks.

$$\text{Gross Weight} = \sum W_{ingredients}$$

$$\text{Weight Post-Thermal Processing} = W_{gross} \times (1 - K_{shrink})$$

$$\text{Net Usable Yield} = W_{post\_thermal} \times (1 - K_{trim})$$

$$\text{True Net Cost per 100g} = \frac{\sum \text{Raw Material Costs}}{W_{net}} \times 100$$

```mermaid
flowchart TD
    RAW["1. Raw Mix Gross<br/>(Eggs, flour, sugar, cocoa, oil: 680 g = 123.90 ₽)"] 
    -->|"-10% Oven Shrinkage (-68 g moisture loss)"| BAKED["2. Baked Sponge<br/>(612 g)"]
    BAKED -->|"-12% Dome Leveling & Crust Trimming (-73 g)"| NET["3. Net Usable Layers<br/>(539 g)"]
    
    NET --> TRUE_COST["True Net Cost:<br/>22.99 ₽ / 100 g (229.90 ₽ / 1 kg)"]
    RAW -.->|"Blind calculation ignoring losses:<br/>18.22 ₽ / 100 g (+26.1% UNDERCOSTING ERROR!)"| ILLUSION["Margin Illusion (Cash Gap)"]
```

---

## 2. Kitchen UI Ergonomics in Tech Card Builder

* **Category-Based Loss Presets:**
  - Selecting *«Бисквиты»* automatically enables toggles: `[✓] Упёк в духовке (10%)` and `[✓] Срезание купола и корок (12%)`;
  - Selecting *«Начинки и конфи»* automatically enables: `[✓] Уварка влаги (10%)` (trimming disabled);
  - Selecting *«Кремы»* automatically enables: `[✓] Потери на посуде/деже (3%)`.
  - Each percentage can be tuned manually via $\pm 1\%$ steppers or by entering exact kitchen scale weight.
* **Triple Weight Input (Dual Input):**
  - Large touch steppers $\pm 10$g / $\pm 25$g / $\pm 1$ pc;
  - Direct exact weight entry by tapping the badge via on-screen NumPad (e.g. `137 g`);
  - Voice-enabled Hands-Free logging (*«Сахар 150 грамм»*, *«Какао 40 грамм»*).
* **"Aha!" Hidden Loss Indicator:** The sticky footer highlights the economic difference: *«Без учета потерь себестоимость была бы 18.22 ₽/100г. Реальная себестоимость: 22.99 ₽/100г (+26.1% скрытых издержек)»*.
* **Integrated Pan Scaler Shortcut:** An express recalculation button right below the formula rescales all batch quantities in 1 tap for cake rings of different diameters (e.g. 18 cm to 22 cm).

---

## 3. ASCII-схема интерфейса (Wireframe)

```
┌──────────────────────────────────────────────────┐
│ [ Отмена ]          Техкарта         [ Сохранить ]│
├──────────────────────────────────────────────────┤
│ 🥣 Название полуфабриката *                      │
│ [ 🍫 Шоколадный шифоновый бисквит              ] │
│                                                  │
│ Категория:                                       │
│ [ [Бисквиты] ] [ Кремы ] [ Начинки ] [ Муссы ] ➔ │
├──────────────────────────────────────────────────┤
│ 🛒 1. ИНГРЕДИЕНТЫ (БРУТТО)          [+ Продукт]  │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🥚 Яйца куриные С0 (4 шт)            220 г   │ │
│ │ 40.00 ₽ (0.18 ₽/г)                           │ │
│ │ [ - 1шт ]  [ 4 шт ✏️ ]  [ + 1шт ]   [ ✕ ]    │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🍚 Сахар белый экстра                150 г   │ │
│ │ 10.50 ₽ (0.07 ₽/г)                           │ │
│ │ [ - 25г ]  [ 150 г ✏️ ]  [ + 25г ]   [ ✕ ]   │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🌾 Мука пшеничная в/с                130 г   │ │
│ │ 7.80 ₽ (0.06 ₽/г)                            │ │
│ │ [ - 25г ]  [ 130 г ✏️ ]  [ + 25г ]   [ ✕ ]   │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🍫 Какао-порошок Barry Callebaut      40 г   │ │
│ │ 52.00 ₽ (1.30 ₽/г)                           │ │
│ │ [ - 10г ]  [ 40 г ✏️ ]  [ + 10г ]    [ ✕ ]   │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🥛 Молоко коровье 3.2%                80 г   │ │
│ │ 6.40 ₽ (0.08 ₽/г)                            │ │
│ │ [ - 10г ]  [ 80 г ✏️ ]   [ + 10г ]   [ ✕ ]   │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🌻 Масло подсолнечное рафинированное  60 г   │ │
│ │ 7.20 ₽ (0.12 ₽/г)                            │ │
│ │ [ - 10г ]  [ 60 г ✏️ ]   [ + 10г ]   [ ✕ ]   │ │
│ └──────────────────────────────────────────────┘ │
│ Сырой замес (Брутто): 680 г    Сырье: 123.90 ₽   │
├──────────────────────────────────────────────────┤
│ 🔥 2. ТЕХНОЛОГИЧЕСКИЕ ПОТЕРИ И УПЁК              │
│ ┌──────────────────────────────────────────────┐ │
│ │ [✓] 1. Упёк в печи (испарение влаги): 10%   │ │
│ │     Потеря массы: -68 г  •  После печи: 612 г│ │
│ │     [ - 1% ]    [ 10% ✏️ ]    [ + 1% ]       │ │
│ ├──────────────────────────────────────────────┤ │
│ │ [✓] 2. Срезание купола и корок: 12%          │ │
│ │     Потеря массы: -73 г  •  Чистые коржи:539г│ │
│ │     [ - 1% ]    [ 12% ✏️ ]    [ + 1% ]       │ │
│ └──────────────────────────────────────────────┘ │
│ Общие технологические потери: -141 г (-20.8%)    │
│ ──────────────────────────────────────────────── │
│ ⚖️ ГОТОВЫЙ ВЫХОД (НЕТТО): 539 г                   │
├──────────────────────────────────────────────────┤
│ 📐 3. ЭКСПРЕСС-МАСШТАБИРОВАНИЕ (PAN SCALER)      │
│ Рецепт рассчитан на форму: [ Круг d=18 см ▾ ]    │
│ [ 📐 Пересчитать пропорции под другую форму ➔ ]  │
├──────────────────────────────────────────────────┤
│ ═══════════════ ЛИПКИЙ ПОДВАЛ ══════════════════ │
│ Сырье замеса: 123.90 ₽   | Чистый выход: 539 г   │
│ ──────────────────────────────────────────────── │
│ СЕБЕСТОИМОСТЬ: 22.99 ₽ / 100 г (229.87 ₽ / 1 кг) │
│ 💡 Без потерь было бы: 18.22 ₽/100г (+26.1% брак)│
│      [ 💾 Сохранить техкарту и пересчитать ]     │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component Specification

### 4.1. Header & Sub-Recipe Metadata
* **`[ Отмена ]`:** Dismisses modal. Prompts confirmation dialog if dirty changes exist.
* **Sub-Recipe Name:** Text input (e.g., *"🍫 Chocolate Chiffon Sponge"*).
* **Category Selector:**
  - `[ Бисквиты ]` (auto-enables 10% shrinkage + 12% trimming);
  - `[ Кремы ]` (auto-enables 3% bowl scraping);
  - `[ Начинки и конфи ]` (auto-enables 10% moisture reduction);
  - `[ Муссы ]`, `[ Пропитки ]`, `[ Хрустящие слои ]`.

### 4.2. Block 1: Raw Ingredients (Gross Weight)
* **`[+ Продукт]` Button:** Opens fast ingredient picker from Pantry ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-31-pantry-inventory--price-tracker)) grouped by category with live search.
* **Each ingredient row displays:**
  - Ingredient name & icon (Eggs, Flour, Sugar, Cocoa, Cream);
  - Gross batch weight in grams (or units for count-based items);
  - Calculated item cost based on current purchase prices in SQLite;
  - **Triple Weight Control:**
    1. Steppers with $\pm 10$g / $\pm 25$g / $\pm 1$ pc steps;
    2. Direct tap on pencil badge (`[ 150 g ✏️ ]`) for exact scale weight;
    3. Hands-Free voice recognition.
  - Quick delete button `✕`.
* **Summary Row:** Total gross mix weight (e.g. `680 g`) and total raw ingredients cost (`123.90 ₽`).

### 4.3. Block 2: Culinary Loss Engine
Specialized culinary physics module:
1. **Toggle 1: "Baking Shrinkage / Reduction (Thermal)"**:
   - Enable checkbox;
   - Moisture loss percentage (default **10%**);
   - Steppers $\pm 1\%$ and direct percentage input;
   - Live display of lost mass ($-68$ g) and weight after oven ($612$ g).
2. **Toggle 2: "Dome Leveling & Crust Trimming (Mechanical)"**:
   - Enable checkbox;
   - Trimmed top and crust percentage (default **12%**);
   - Steppers $\pm 1\%$ and direct input;
   - Live display of trimmed mass ($-73$ g) and final sponge weight ($539$ g).
3. **Block Summary:** Total loss percentage ($-20.8\%$) and final **NET USABLE YIELD: 539 g**.

### 4.4. Block 3: Express Pan Scaler Integration
* Pan calibration label (e.g., Round $d=18$ cm, height $6$ cm).
* `[ 📐 Пересчитать навеску под другую форму ➔ ]` button: opens Pan Scaler ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-53-express-pan-scaler-16--22-cm)), where the baker selects the target pan size (e.g. $d=22$ cm), scaling all ingredient weights proportionally by $K = D_2^2 / D_1^2$.

### 4.5. Sticky Costing Footer
Pinned to screen bottom above OS gesture bar:
* **Raw Materials:** `123.90 ₽` | **Net Yield:** `539 g`;
* **Final Cost:** **`22.99 ₽ / 100 g`** (`229.87 ₽ / 1 kg`);
* **Comparative Loss Marker:**  
  `💡 Без учета потерь: 18.22 ₽/100г (+26.1% скрытых издержек)`;
* **`[ 💾 Сохранить техкарту и пересчитать ]` Button:**  
  Persists recipe and triggers cascading cost recalculation across all finished desserts containing this sub-recipe.

---

## 5. TypeScript Data Model (`SubRecipeDetail`)

```typescript
export interface SubRecipeIngredientItem {
  id: string;                          // Recipe item UUID
  ingredientId: string;                // Reference to Pantry item (Screen 3.1)
  name: string;                        // "Premium Wheat Flour"
  grossWeightGrams: number;            // 130
  unitPricePerGramRub: number;         // 0.06
  totalCostRub: number;                // 7.80
}

export interface SubRecipeDetail {
  id: string;                          // Sub-recipe UUID
  name: string;                        // "Chocolate Chiffon Sponge"
  category: 'sponge' | 'cream' | 'filling' | 'mousse' | 'soaking' | 'crunch' | 'other';
  
  // Base Pan Geometry
  basePanForm: 'round' | 'square' | 'rectangle';
  basePanDiameterCm: number;           // 18
  basePanHeightCm: number;             // 6
  
  // Gross Ingredients
  ingredients: SubRecipeIngredientItem[];
  totalGrossWeightGrams: number;       // 680
  totalRawCostRub: number;             // 123.90
  
  // Loss Coefficients
  enableOvenShrinkage: boolean;        // true
  ovenShrinkagePercent: number;        // 10.0
  
  enableTrimmingLoss: boolean;         // true
  trimmingLossPercent: number;         // 12.0
  
  // Calculated Net Yield
  netYieldWeightGrams: number;         // 539
  totalLossWeightGrams: number;        // 141
  totalLossPercent: number;            // 20.8
  
  // Unit Economics
  costPerGramNetRub: number;           // 0.2299
  costPer100gNetRub: number;           // 22.99
  costPerKgNetRub: number;             // 229.87
  
  // Hidden Loss Difference ("Aha!" indicator)
  costPer100gWithoutLossRub: number;   // 18.22
  lossMarginImpactPercent: number;     // +26.1%
  
  updatedAt: string;                   // ISO 8601
}
```

---

## 6. Inter-Screen Navigation Map (Routing Map)

```mermaid
flowchart TD
    EDIT["[2.5] Sub-Recipe Tech Card<br/>(app/(modals)/sub-recipe-edit.tsx)"]
    
    %% Inbound Routes
    S2_4["[2.4] Sub-Recipes Catalog<br/>(FAB '+' or Card Tap)"] -->|"?id=..."| EDIT
    S2_2["[2.2] Dessert Calculator<br/>('New Sub-Recipe')"] --> EDIT
    
    %% Outbound Routes
    EDIT -->|"[+ Product]"| S3_1["[3.1] Pantry Raw Materials Picker"]
    EDIT -->|"[ 📐 Recalculate Pan ]"| S5_3["[5.3] Pan Scaler Calculator"]
    EDIT -->|"[ Сохранить ]"| CASCADING["Cascading Dessert Recalculation<br/>(Zustand / SQLite)"]
    CASCADING --> S2_4
    CASCADING --> S2_2
    EDIT -->|"[ Отмена ]"| BACK["Return to Prior Screen"]
```

---

## 7. Screen Acceptance Criteria

* **AC-1 (Net Yield Calculation Accuracy):** Net yield weight must be calculated sequentially: first deduct baking shrinkage from gross ($W_1 = W_{gross} \times (1 - K_{shrink})$), then trimming percentage from resulting mass ($W_{net} = W_1 \times (1 - K_{trim})$). Rounding tolerance $\le 1$ gram.
* **AC-2 (Automatic Culinary Presets):** Category toggles dynamically apply standard presets: Sponges (10% shrinkage + 12% trimming), Fillings (10% reduction + 0% trimming), Creams (3% scraping + 0% trimming). Manual adjustments are preserved across re-edits.
* **AC-3 (Reactive Unit Economics Recalculation):** Any change to ingredient weights or loss percentages recalculates unit cost per 100g and 1kg in $<5$ ms via local Zustand store.
* **AC-4 (Pan Scaler Integration):** Navigating to Pan Scaler [Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-53-express-pan-scaler-16--22-cm) scales all ingredient quantities by $K = D_{new}^2 / D_{old}^2$ and returns them seamlessly to the tech card form.
* **AC-5 (Cascading Recalculation Across Dependent Items):** Saving a tech card finds all finished desserts in [Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md) using this batch, updating their total cost and margins without manual intervention.
* **AC-6 (Kitchen Ergonomics):** All add buttons, steppers ($\pm 10$g / $\pm 1\%$), and deletion buttons `✕` have touch targets $\ge 48 \times 48$ dp for comfortable use with gloves or wet hands.
