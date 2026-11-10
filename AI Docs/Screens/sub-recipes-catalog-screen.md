# Screen 2.4. Sub-Recipes & Batches Directory

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Route:** `app/(tabs)/desserts.tsx?tab=subrecipes` (Tab 2: «Десерты», segment «Полуфабрикаты»)  
> **Purpose:** Back-of-house production catalog and library of modular confectionery preparations (sponge cakes, frostings, confit fillings, entremet mousses, soaking syrups, and crunchy praline bases). Provides live monitoring of unit costs (₽ per 100 g and per 1 kg), net finished batch yield factoring baking shrinkage, dependent finished cakes graph, and ingredient inflation alert indicators.  
> **Feature Specifications:** [F-004: Sub-Recipe Matrix](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry.md), [F-019: Two-Tier Search](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-019-reverse-ingredient-search-engine.md), [F-020: Inflation Audit & Repricing](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing.md), [F-021: Recipe Cloning & Forking](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-021-subrecipe-cloning-variant-forking.md), [F-022: Kitchen Timers Overlay](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-022-sticky-kitchen-timers-overlay.md)

---

## 1. Concept & Architectural Role of Sub-Recipes

In commercial and artisan pastry production, a custom cake is rarely formulated directly from raw groceries. Instead, it is an assembly of **reusable sub-recipes (batches)**:
* A signature *«Крем-чиз на сливках 33%»* is shared across 6 different cakes and 3 cupcake lines;
* A signature *«Шоколадный шифоновый бисквит»* forms the structural base for *«Сникерс»*, *«Прага»*, and *«Трюфель»* cakes;
* A *«Клубничное конфи»* is cooked in a 1.5 kg batch and frozen into inserts for upcoming weekly orders.

```mermaid
flowchart TD
    subgraph PANTRY ["Pantry Raw Materials (Screen 3.1)"]
        ING1["82.5% Butter"]
        ING2["Cremette Cream Cheese"]
        ING3["33% Whipping Cream"]
        ING4["Callebaut 54% Chocolate"]
    end

    subgraph SUBRECIPES ["Sub-Recipes Library (Screen 2.4)"]
        SR1["🍦 Cream Cheese Frosting<br/>(78.00 ₽ / 100 g)"]
        SR2["🍫 Chocolate Chiffon<br/>(49.23 ₽ / 100 g)"]
        SR3["🥜 Salted Caramel<br/>(42.00 ₽ / 100 g)"]
    end

    subgraph DESSERTS ["Finished Desserts (Screen 2.1 / 2.2)"]
        D1["🎂 «Snickers Cake»"]
        D2["🎂 «Strawberry Velvet»"]
        D3["🧁 Vanilla Cupcakes (6 pcs)"]
    end

    ING1 & ING2 & ING3 --> SR1
    ING1 & ING4 --> SR2
    ING1 & ING3 --> SR3

    SR1 --> D1 & D2 & D3
    SR2 --> D1
    SR3 --> D1
```

### Core Value of Screen 2.4 for the Baker:
1. **Standardized Metric Unit Costing:** The baker evaluates costs in universally actionable units: **₽ per 100 g** and **₽ per 1 kg**. This makes assembly in [Screen 2.2 (Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) instantaneous and predictable.
2. **Dependency Graph Awareness:** When butter or dairy costs rise, the baker immediately sees the ripple effect (*«Used across 5 finished cakes»*).
3. **Instant Pan Dimension Scaling (Pan Scaler):** Tapping the scale button adjusts recipe quantities from a 16 cm tin to a 22 cm tin in 1 tap without mental arithmetic.

---

## 2. Kitchen UI Ergonomics in Sub-Recipes Directory

* **Seamless Segmented Switcher:** Instant toggling between finished showcase items and component batches: `[ Готовые десерты ]` | `[ [ПОЛУФАБРИКАТЫ] ]`.
* **Two-Tier Search Engine:** Querying *«mascarpone»* matches both batch titles and any recipes containing mascarpone in their ingredients list.
* **Unit Cost Badging:** High-contrast pills showing `49.23 ₽ / 100 g` with color-coded inflation indicators (green = stable, yellow/red = price surge detected).
* **Floating Kitchen Timers Pill:** Glances live oven or chiller countdowns without navigating back to the home dashboard.

---

## 3. ASCII-схема интерфейса (Wireframe)

```
┌──────────────────────────────────────────────────┐
│ 10:22                        📶 5G  🔋 94%       │
├──────────────────────────────────────────────────┤
│ 🥣 Базовые полуфабрикаты          🔍 [Поиск]    │
├──────────────────────────────────────────────────┤
│    ┌─────────────────┬──────────────────────┐    │
│    │ Готовые десерты │   [ПОЛУФАБРИКАТЫ]    │    │
│    └─────────────────┴──────────────────────┘    │
├──────────────────────────────────────────────────┤
│ [Все (14)] [Бисквиты] [Кремы] [Начинки] [Муссы] ➔│
├──────────────────────────────────────────────────┤
│ Сортировка: По популярности в десертах ▼         │
├──────────────────────────────────────────────────┤
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍫 Шоколадный шифоновый бисквит              │ │
│ │ Категория: Бисквиты  •  Выход: 650 г         │ │
│ │ Упёк в духовке 10% учтен  •  Себест: 320.00 ₽│ │
│ │ ──────────────────────────────────────────── │ │
│ │ УДЕЛЬНАЯ ЦЕНА:   49.23 ₽ / 100 г  (492 ₽/кг) │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Входит в 3 десерта: «Сникерс», «Прага»... │ │
│ │ 🟢 Цены сырья стабильны                      │ │
│ │ [ 📋 Техкарта ]  [ 📐 Масштаб (16➔22 см) ]  ⋮ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍦 Крем-чиз на сливках 33%                   │ │
│ │ Категория: Кремы и начинки  •  Выход: 750 г  │ │
│ │ Себестоимость порции: 585.00 ₽               │ │
│ │ ──────────────────────────────────────────── │ │
│ │ УДЕЛЬНАЯ ЦЕНА:   78.00 ₽ / 100 г  (780 ₽/кг) │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Входит в 7 десертов (Сникерс, Ягодный...) │ │
│ │ ⚠️ Подорожали: Сливки 33% (+18%), Чиз (+12%) │ │
│ │ [ 📋 Техкарта ]  [ ⚡ Обновить расчет ]     ⋮ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍓 Клубничное конфи с пектином NH            │ │
│ │ Категория: Ягодные начинки  •  Выход: 350 г  │ │
│ │ Уварка 8% учтена  •  Себестоимость: 210.00 ₽ │ │
│ │ ──────────────────────────────────────────── │ │
│ │ УДЕЛЬНАЯ ЦЕНА:   60.00 ₽ / 100 г  (600 ₽/кг) │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Входит в: Торт «Клубничный Бархат»        │ │
│ │ 🟢 Цены сырья стабильны                      │ │
│ │ [ 📋 Техкарта ]                             ⋮ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🥜 Домашняя тягучая соленая карамель         │ │
│ │ Категория: Начинки и карамель • Выход: 400 г │ │
│ │ Уварка 12% учтена  •  Себест: 168.00 ₽       │ │
│ │ ──────────────────────────────────────────── │ │
│ │ УДЕЛЬНАЯ ЦЕНА:   42.00 ₽ / 100 г  (420 ₽/кг) │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Входит в: Торт «Сникерс», Капкейки (6 шт) │ │
│ │ [ 📋 Техкарта ]                             ⋮ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🧁 Крем «Тирамису Классик»                   │ │
│ │ Категория: Кремы и муссы  •  Выход: 600 г    │ │
│ │ 🔍 Найдено по сырью: Сыр Маскарпоне (250 г)  │ │
│ │ ──────────────────────────────────────────── │ │
│ │ УДЕЛЬНАЯ ЦЕНА:   84.50 ₽ / 100 г  (845 ₽/кг) │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Входит в: Торт «Тирамису», Трайфлы        │ │
│ │ [ 📋 Техкарта ]                             ⋮ │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
├──────────────────────────────────────────────────┤
│                                     ┌──────────┐ │
│        [ ⏳ ТАЙМЕР: Бисквит 10:15 ]  │ ➕ НОВАЯ │ │
│                                     │ ЗАГОТОВКА│ │
│ ────────────────────────────────────┴──────────┤ │
│   [🏠]       [🎂]       [📦]       [📋]      [⚙️]  │
│ Главная   [Десерты]  Кладовая    Заказы    Настройки│
└──────────────────────────────────────────────────┘
```

---

## 4. Block & Field Breakdown

### 4.1. Header, Segmented Switcher & Search
* **Title:** `🥣 Sub-Recipe Batches`.
* **Universal Search Bar `🔍 [Search]`:**
  - Full-text fuzzy query matching.
  - Supports two search vectors:
    1. Batch title matching (*"chiffon"*, *"cream cheese"*, *"caramel"*);
    2. Ingredient composition matching (*"pectin"*, *"54% chocolate"*, *"33% cream"*).
* **Segmented Section Control:**
  - `[ Готовые десерты ]` ➔ routes to Finished Desserts Showcase ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md));
  - `[ [ПОЛУФАБРИКАТЫ] ]` ➔ active component directory ([Screen 2.4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md)).

### 4.2. Category Filter Pills
Horizontal scrolling filter:
* `[ Все (14) ]` — complete component inventory;
* `[ 🍫 Бисквиты (4) ]` — chiffon, butter, genoise, dacquoise;
* `[ 🍦 Кремы (3) ]` — cream cheese frosting, ganaches, pastry cream, namelaka;
* `[ 🍓 Начинки и конфи (4) ]` — berry confit, curds, salted caramel, praline;
* `[ 🍮 Муссы (2) ]` — entremet inserts and bavaroise;
* `[ 🍯 Пропитки (1) ]` — cake soaking syrups;
* `[ 🥨 Хрустящие слои (1) ]` — crumble, feuilletine crunch.

### 4.3. Sorting Options
Dropdown trigger:
* `По популярности в десертах ▼` (default: most heavily referenced sub-recipes at the top);
* `По удельной цене (дешевые ➔ дорогие)`;
* `По удельной цене (дорогие ➔ дешевые)`;
* `По названию (А–Я)`;
* `Требующие внимания (⚠️ подорожало сырье)` — prioritizes items impacted by supplier price increases.

### 4.4. Sub-Recipe Card Structure
Each list entry highlights:
1. **Title & Category:** e.g. *«🍫 Chocolate Chiffon Sponge»* • *«Sponges»*.
2. **Net Yield:** Finished batch output (`Yield: 650 g`) with culinary shrinkage notes (`Oven Shrinkage 10% factored`).
3. **Metric Unit Cost Badge:**
   - Prominent readout: `49.23 ₽ / 100 g (492.30 ₽ / 1 kg)`.
   - Aggregate batch cost: `320.00 ₽`.
4. **Dependent Desserts Graph:**
   - `🔗 Used in 3 cakes: «Сникерс», «Прага», «Трюфель»`.
   - Tapping reveals dependent desserts list with direct navigation links.
5. **Inflation Stability Monitor:**
   - `🟢 Цены сырья стабильны`: no ingredient cost increases in $>30$ days.
   - `⚠️ Подорожали: Сливки 33% (+18%)`: alert with `[ ⚡ Обновить расчет ]` shortcut.
6. **Reverse Ingredient Match Badge:**
   - When a sub-recipe appears in search results because of raw material composition (e.g. query *"mascarpone"*), card displays a clear badge:
     `🔍 Найдено по сырью: Сыр Маскарпоне (250 г)`.
   - Explains directly to the baker why this batch matched their query.
7. **Action Shortcuts & Context Menu `⋮`:**
   - `[ 📋 Техкарта ]` ➔ opens Tech Card Editor ([Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-25-sub-recipe-tech-card-with-technological-losses)).
   - `[ 📐 Масштаб (16➔22 см) ]` (sponges/inserts) ➔ launches Pan Scaler ([Screen 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-53-pan-dimension-scaling-calculator-16--22-cm)).
   - **Context Menu `⋮`:**
     - `[ 📋 Дублировать рецептуру ]` ➔ recipe variant forking ([F-021](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-021-subrecipe-cloning-variant-forking.md)).
     - `[ 📦 Скрыть в архив ]` ➔ soft delete (`is_archived = true`). Removes the batch from future dessert assembly selectors while keeping historic costings intact.
     - `[ 🗑️ Удалить ]` ➔ hard delete.
       - **Data Integrity Protection:** Enforced by SQLite `FOREIGN KEY (sub_recipe_id) REFERENCES sub_recipes(id) ON DELETE RESTRICT`. If the sub-recipe is referenced in $\ge 1$ active dessert (`dependentDesserts.length > 0`), physical deletion is strictly blocked.
       - System displays a dialog:
         > *«Этот полуфабрикат используется в 3 десертах: Торт "Сникерс", Торт "Прага"...*  
> *Удаление невозможно, чтобы не сломать расчеты себестоимости десертов.*  
> *Вы можете скрыть его в архив.*  
> *[ Отмена ]  [ 📦 Скрыть в архив ]»**

### 4.5. Floating Action Button & System Timers (Live Activities & Ongoing Notifications)
* **FAB `[ ➕ Новая заготовка ]`:** Docked in bottom right ($56 \times 56$ dp), opens new tech card formulation ([Screen 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-25-sub-recipe-tech-card-with-technological-losses)).
* **Sticky Timers Pill `[ ⏳ ТАЙМЕР: Бисквит 10:15 ]`:** Persistently floating above bottom tab bar, keeping baking countdowns visible during catalog browsing ([F-022](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-022-sticky-kitchen-timers-overlay.md)).
* **OS-Level Kitchen Widgets:**
  - **iOS:** ActivityKit integration displaying live countdown in Dynamic Island and Lock Screen (Live Activities).
  - **Android:** Foreground Service pinned notification (`setOngoing(true)`) with native `Chronometer` widget, shielded against Android LMK app eviction during camera operations or phone locking.

---

## 5. TypeScript Data Model (`SubRecipeListItem`)

```typescript
export type SubRecipeCategory = 
  | 'sponge'       // Sponges & cakes
  | 'cream'        // Creams & ganaches
  | 'filling'      // Fruit confit, curds, caramel
  | 'mousse'       // Mousses
  | 'soaking'      // Soaking syrups
  | 'crunch'       // Praline & crumble
  | 'other';

export interface DependentDessertSummary {
  dessertId: string;
  dessertName: string;
  category: string;
}

export interface SubRecipeListItem {
  id: string;                          // Sub-recipe UUID
  name: string;                        // "Chocolate Chiffon Sponge"
  category: SubRecipeCategory;         // 'sponge'
  
  // Yield & losses
  outputWeightGrams: number;           // 650 g (net yield)
  shrinkagePercent: number;            // 10% (oven loss)
  trimmingLossPercent: number;         // 12% (crust trimming)
  
  // Economics
  totalBatchCostRub: number;           // 320.00 ₽ (total preparation cost)
  costPerGramRub: number;              // 0.4923 ₽
  costPer100gRub: number;              // 49.23 ₽
  costPerKgRub: number;                // 492.30 ₽
  
  // Dependency tracking
  dependentDesserts: DependentDessertSummary[]; // Linked finished cakes
  
  // Inflation markers
  hasPriceWarning: boolean;            // true if ingredient costs rose
  priceWarningDetails?: string;        // "Heavy Cream 33% (+18%)"
  
  // Archiving status & search snippet
  isArchived: boolean;                 // true if sub-recipe is archived (Soft Delete)
  matchedIngredientSnippet?: string;   // "Mascarpone Cheese (250 g)" when matched via reverse search
  
  updatedAt: string;                   // ISO 8601
}
```

---

## 6. Inter-Screen Navigation Map

```mermaid
flowchart TD
    SUB["[2.4] Sub-Recipes Directory<br/>(app/(tabs)/desserts.tsx?tab=subrecipes)"]
    
    %% Incoming navigation
    S2_1["[2.1] Finished Cakes Showcase<br/>(Segment Tab 'Sub-Recipes')"] --> SUB
    S2_2["[2.2] Costing Calculator<br/>(Button '[+ Batch]')"] -->|Component Picker| SUB
    S1_1["[1.1] Dashboard<br/>(Batches Widget)"] --> SUB
    
    %% Outgoing navigation
    SUB -->|"[ 📋 Tech Card ] / Card Tap"| S2_5["[2.5] Sub-Recipe Tech Card<br/>(app/(modals)/sub-recipe-edit.tsx)"]
    SUB -->|"[ 📐 Scale (16➔22) ]"| S5_3["[5.3] Pan Scaler Calculator<br/>(app/(modals)/pan-scaler.tsx)"]
    SUB -->|"FAB '[ ➕ New Batch ]'"| S2_5
    SUB -->|Tap Segment 'Finished Cakes'| S2_1
    SUB -->|"🔗 Dependent Dessert Link"| S2_2
```

---

## 7. Acceptance Criteria (AC)

* **AC-1 (Zero-Latency Segment Switching):** Toggling between `[ Finished Cakes ]` and `[ Sub-Recipes ]` executes at 60 fps ($<16$ ms) preserving independent scroll offsets in memory.
* **AC-2 (Two-Tier Ingredient Search):** Search bar filters records matching either sub-recipe title substrings or ingredient composition (e.g., searching "cheese" surfaces both "Cream Cheese Frosting" and "Baked Cheesecake Base"). When matched by raw material, displays badge `🔍 Matched via Raw Material: [Name] ([Weight])`.
* **AC-3 (Automated Unit Cost Computation):** Cost per 100 g and 1 kg is evaluated dynamically via $C_{100g} = (C_{total} / W_{net}) \times 100$, reacting to raw ingredient price updates from Pantry ([Screen 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-31-raw-materials--packaging-catalog)).
* **AC-4 (Active Dependency Linking):** Tapping the linked desserts indicator displays all parent cakes containing this sub-recipe, enabling one-tap navigation to edit.
* **AC-5 (Inflation Escalation Badging):** When any constituent ingredient price climbs $>5\%$ since last recipe confirmation, the batch card receives an alert badge `⚠️ Сырье подорожало` and elevates to the top when sorting by attention priority.
* **AC-6 (Kitchen Ergonomics):** All action buttons (`[ 📋 Техкарта ]`, `[ 📐 Scale ]`, FAB `+`) strictly enforce touch targets $\ge 48 \times 48$ dp.
* **AC-7 (Popularity-First Default Sorting):** By default, component batches are sorted in descending order of dependent desserts count (`dependentDesserts.length` descending), keeping the most vital workhorse recipes at the top.
* **AC-8 (Card-Level Pan Scaling Shortcut):** Tapping `[ 📐 Масштаб (16➔22 см) ]` feeds sub-recipe parameters directly into [Screen 5.3 (Pan Scaler)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-53-pan-dimension-scaling-calculator-16--22-cm) for instantaneous batch rescaling without opening the full tech card editor.
* **AC-9 (Data Integrity Protection & Soft Delete):** Physical deletion of sub-recipes referenced in active desserts is blocked via SQLite `FOREIGN KEY ... ON DELETE RESTRICT`. Attempting to delete shows a dialog with linked desserts and an option to archive (`is_archived = true`), preserving costing integrity.
* **AC-10 (OS-Level Live Activities & Ongoing Timers):** Active kitchen timers continue running when minimizing the app: on iOS via ActivityKit (Live Activities on Dynamic Island and Lock Screen), on Android via a Foreground Service with `setOngoing(true)` and native system `Chronometer`.

---

## Features

- [`[F-004] Sub-Recipe Matrix & Dependency Registry`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry.md) — Modular batch catalog (shrinkage-adjusted sponges, frostings, confits) computing unit costs (₽ per 100g / 1kg) with live parent cake dependency tracking.
- [`[F-019] Two-Tier Ingredient & Sub-Recipe Search Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-019-reverse-ingredient-search-engine.md) — Reverse search discovering sub-recipes either by recipe title or raw grocery components (pectin, cream cheese) with match badges.
- [`[F-020] Sub-Recipe Inflation Audit & Fast Batch Repricing`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-020-subrecipe-inflation-audit-repricing.md) — Detection of inflation-impacted batches, batch cost delta breakdown, and one-tap confirmation cascading updates across parent cakes.
- [`[F-021] Sub-Recipe Recipe Cloning & Variant Forking`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-021-subrecipe-cloning-variant-forking.md) — Instantaneous duplication of sub-recipe tech cards preserving loss factors and ingredient lines for frictionless recipe variations.
- [`[F-022] Sticky Kitchen Timers & Proofing Overlay`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-022-sticky-kitchen-timers-overlay.md) — Persistent floating timer pill docked above tabs and catalogs with background push alarms, Keep-Awake, and intense haptics.

