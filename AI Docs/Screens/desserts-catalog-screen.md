# Screen 2.1. Desserts & Batches Catalog

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Route:** `app/(tabs)/desserts.tsx` (Tab 2: «Десерты»)  
> **Route Parameters:** `?tab=desserts` («Готовые десерты») / `?tab=subrecipes` («Полуфабрикаты»)  
> **Purpose:** Central catalog displaying all signature artisan desserts and pre-made culinary components (sponges, creams, compotes, mousses). Delivers instant visibility over calculated food costs, recommended selling prices, profit margins, and ingredient inflation status.

---

## 1. Kitchen UI Concept & Operational Ergonomics

The Desserts & Batches Catalog is the baker's core production ledger. It fulfills two primary objectives:
1. **At-a-Glance Profitability:** The baker immediately sees the net take-home earnings per dessert and verifies that raw ingredient inflation (butter, cream cheese, chocolate) has not eroded their margins.
2. **Seamless Segregation (Finished Cakes vs Sub-Recipes):** Complex cakes are assembled from reusable components (e.g. one batch of cream cheese frosting might be used across 5 different cakes). The top segmented control enables 1-tap switching between finished offerings and the underlying batch library.

### Kitchen Ergonomics Imperatives:
* **Large Card Layout:** Visual hierarchy and font sizes allow checking key metrics (weight, cost, margin, retail price) from 0.5–1 meter away while working on the counter.
* **High-Contrast Inflation Badges:** Amber/red warnings `⚠️ Подорожали сливки 33% (+18%)` draw immediate focus to items that need re-costing.
* **Instant Action Hooks:** Tapping any card opens the Costing Calculator [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), while a quick button books a new customer order for that specific dessert in 1 tap (`[ ➕ В новый заказ ]`).
* **Adaptive Floating Action Button (FAB `+`):** Prominently docked in the bottom-right ($56 \times 56$ dp) to add either a finished dessert (`[ ➕ НОВЫЙ ДЕСЕРТ ]`) or a sub-recipe (`[ ➕ НОВАЯ ЗАГОТОВКА ]`) depending on the active tab.

---

## 2. ASCII Interface Wireframes

### 2.1. Tab: Finished Desserts (`tab=desserts`)

```
┌──────────────────────────────────────────────────┐
│ 10:20                        📶 5G  🔋 94%       │
├──────────────────────────────────────────────────┤
│ 🎂 Каталог изделий                🔍 [Поиск]    │
│ ├────────────────────────────────────────────────┤
│ │    ┌──────────────────────┬─────────────────┐  │
│ │    │  [ГОТОВЫЕ ДЕСЕРТЫ]   │  Полуфабрикаты  │  │
│ │    └──────────────────────┴─────────────────┘  │
│ ├────────────────────────────────────────────────┤
│ │ [Все (18)] [Торты] [Бенто] [Капкейки] [Муссы] ➔│
│ ├────────────────────────────────────────────────┤
│ │ Сортировка: По марже (макс) ▼       Лимит: 18/∞│
│ ├────────────────────────────────────────────────┤
│ │                                                │
│ │ ┌────────────────────────────────────────────┐ │
│ │ │ ┌────────┐  Торт «Сникерс Карамельный»     │ │
│ │ │ │  ФОТО  │  Торты • Стандартный вес: 2.2 кг│ │
│ │ │ │ ДЕСЕРТА│  ────────────────────────────── │ │
│ │ │ │ [ 🎂 ] │  Себестоимость: 1 380 ₽ (627 ₽/кг)│
│ │ │ │        │  Цена продажи:  3 500 ₽ (1590₽/кг)│
│ │ │ └────────┘  Прибыль: 1 980 ₽ [ Маржа 48% 🟢 ]│
│ │ │ ────────────────────────────────────────── │ │
│ │ │ 🟢 Себестоимость актуальна                 │ │
│ │ │ [ 🧮 Калькулятор ]       [ ➕ В новый заказ ]│
│ │ └────────────────────────────────────────────┘ │
│ │                                                │
│ │ ┌────────────────────────────────────────────┐ │
│ │ │ ┌────────┐  Торт «Клубничный Бархат»       │ │
│ │ │ │  ФОТО  │  Торты • Стандартный вес: 1.8 кг│ │
│ │ │ │ ДЕСЕРТА│  ────────────────────────────── │ │
│ │ │ │ [ 🍓 ] │  Себестоимость: 1 240 ₽ (было 1050)
│ │ │ │        │  Цена продажи:  2 600 ₽         │ │
│ │ │ └────────┘  Прибыль: 1 256 ₽ [ Маржа 32% 🔴 ]│
│ │ │ ────────────────────────────────────────── │ │
│ │ │ ⚠️ Подорожали сливки 33% и маскарпоне (+18%)│ │
│ │ │ [ ⚡ Пересчитать цену ]   [ 🧮 Открыть расчет ]
│ │ └────────────────────────────────────────────┘ │
│ │                                                │
│ │ ┌────────────────────────────────────────────┐ │
│ │ │ ┌────────┐  Бенто-торт «Ягодный Пломбир»   │ │
│ │ │ │  ФОТО  │  Бенто • 450 г (диаметр 10 см) │ │
│ │ │ │ [ 🧁 ] │  Себестоимость: 410 ₽           │ │
│ │ │ └────────┘  Цена: 1 300 ₽    [ Маржа 61% 🟢 ]│
│ │ │ ────────────────────────────────────────── │ │
│ │ │ [ 🧮 Калькулятор ]       [ ➕ В новый заказ ]│
│ │ └────────────────────────────────────────────┘ │
│ │                                                │
│ ├────────────────────────────────────────────────┤
│ │                                   ┌──────────┐ │
│ │        [ ТАЙМЕРЫ: Бисквит 12:40 ⏳ ]│ ➕ НОВЫЙ │ │
│ │                                   │  ДЕСЕРТ  │ │
│ ├───────────────────────────────────┴──────────┤ │
│ │   [🏠]       [🎂]       [📦]       [📋]    [⚙️]│
│ │ Главная   Десерты   Кладовая    Заказы  Настройки
└─┴────────────────────────────────────────────────┘
```

---

### 2.2. Tab: Sub-Recipes & Batches (`tab=subrecipes`)

> **Full Dedicated Sub-Recipes Specification:** See [sub-recipes-catalog-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipes-catalog-screen.md).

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
│ Сортировка: По названию (А-Я) ▼                  │
├──────────────────────────────────────────────────┤
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍫 Шоколадный шифоновый бисквит              │ │
│ │ Категория: Бисквиты                          │ │
│ │ Выход: 650 г  (с учетом упёка 10%)           │ │
│ │ Себестоимость: 320.00 ₽  •  49.23 ₽ / 100 г   │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Используется в: «Сникерс», «Прага», «Трюфель»│
│ │ 🟢 Цены ингредиентов стабильны               │ │
│ │ [ 📋 Открыть техкарту ]   [ 📐 Масштаб (16➔22) ]│
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍦 Крем-чиз на сливках 33%                   │ │
│ │ Категория: Кремы и начинки                   │ │
│ │ Выход: 750 г                                 │ │
│ │ Себестоимость: 585.00 ₽  •  78.00 ₽ / 100 г   │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Используется в 7 готовых тортах           │ │
│ │ ⚠️ Подорожали: Сливки 33% (+18%), Чиз (+12%) │ │
│ │ [ 📋 Открыть техкарту ]   [ ⚡ Обновить расчет ]│
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🍓 Клубничное конфи с пектином NH            │ │
│ │ Категория: Ягодные начинки                   │ │
│ │ Выход: 350 г                                 │ │
│ │ Себестоимость: 210.00 ₽  •  60.00 ₽ / 100 г   │ │
│ │ ──────────────────────────────────────────── │ │
│ │ 🔗 Используется в: «Клубничный Бархат»       │ │
│ │ [ 📋 Открыть техкарту ]                      │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
├──────────────────────────────────────────────────┤
│                                     ┌──────────┐ │
│        [ ТАЙМЕРЫ: Бисквит 10:15 ⏳ ] │ ➕ НОВАЯ │ │
│                                     │ ЗАГОТОВКА│ │
├─────────────────────────────────────┴──────────┤ │
│   [🏠]       [🎂]       [📦]       [📋]      [⚙️]  │
│ Главная   Десерты   Кладовая    Заказы    Настройки│
└──────────────────────────────────────────────────┘
```

---

## 3. UI Block & Component Breakdown

### 3.1. Header Bar & Segmented Control
* **Title:** «Каталог изделий» (for finished desserts tab) or «Базовые полуфабрикаты» (for sub-recipes).
* **Search:** Fulltext search field filtering by dessert/batch name or ingredient components.
* **Segmented Control:**
  - Toggles between `Готовые десерты` and `Полуфабрикаты`.
  - Smooth 60 FPS transitions without screen reloading. State is preserved in query params (`tab=desserts | subrecipes`).

### 3.2. Horizontal Category Filter Ribbon (Filter Chips)
* Large 40 dp scrollable chips:
  - **For finished desserts:** `Все`, `Торты`, `Бенто`, `Капкейки`, `Тарты`, `Муссовые`, `Чизкейки`, `Наборы`.
  - **For sub-recipes:** `Все`, `Бисквиты`, `Кремы`, `Начинки/Конфи`, `Муссы`, `Пропитки`, `Декор`.
* Shows count of items per category in parentheses.

### 3.3. Sort Selector & Tier Quota Counter
* **Sort Dropdown:**
  - **По маржинальности (макс) — DEFAULT:** Highest-margin creations appear at the top, while inflation-eroded cards sink to the bottom with red warning badges;
  - *По маржинальности (мин)* — instant audit of struggling items needing urgent price hikes;
  - *По цене продажи (убывание / возрастание)*;
  - *По себестоимости*;
  - *По алфавиту (А–Я)*;
  - *По дате изменения себестоимости*.
* **Tier Quota Counter:**
  - Free tier: `Лимит: 4/5 десертов` with non-intrusive upgrade prompt linking to [Paywall 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md).
  - PRO tier: indicator `PRO: Безлимитно`.

### 3.4. Finished Dessert Card (Dessert Card)
Each card acts as a standalone financial passport:
1. **Thumbnail:** Photo of finished cake with upload options from camera/gallery.
2. **Title & Net Weight:** Name and standard reference weight (e.g. *2.2 кг*).
3. **Dual Financial Metrics (Absolute Values + Scaled to 1 kg):**
   - **Себестоимость:** `1 380 ₽ (627 ₽/kg)` — full total of raw goods, packaging, decor, and baker labor;
   - **Цена продажи:** `3 500 ₽ (1 590 ₽/kg)` — retail price factoring taxes and desired margin;
   - **Прибыль:** `1 980 ₽` net profit per standard cake.
   *(The 1 kg breakdown is critical when negotiating custom non-standard orders, e.g. 3.5 kg instead of 2.2 kg).*
4. **Profit Margin Badge:**
   - 🟢 **Green:** Margin $\ge 40\%$ (high profit);
   - 🟡 **Yellow:** Margin $30–39\%$ (acceptable norm);
   - 🔴 **Red:** Margin $< 30\%$ (requires price revision or recipe optimization).
5. **Raw Material Inflation Indicator:**
   - When ingredients in the Pantry increase in price, card shows: `⚠️ Подорожали сливки 33% (+18%)`.
6. **Quick Action Buttons:**
   - `[ 🧮 Калькулятор ]` — opens [Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) to modify ratios, packaging, or labor.
   - `[ ➕ В новый заказ ]` — creates a pre-filled booking in [Экран 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md).

### 3.5. Sub-Recipe Card (Sub-Recipe Card)
1. **Title & Category:** E.g. *Шоколадный шифоновый бисквит (Бисквиты)*.
2. **Batch Yield:** Net output weight accounting for bake loss / evaporation (e.g. *650 г после выпечки*).
3. **Unit Prime Cost:** Calculated cost per batch and normalized cost: **per 100 g** and **per 1 kg**.
4. **Linked Desserts List:** Displays which finished cakes utilize this component (*«Используется в: Сникерс, Прага, Трюфель»*).
5. **Quick Action Buttons:**
   - `[ 📋 Открыть техкарту ]` — opens technical formula editor [Экран 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md).
   - `[ 📐 Масштаб (16➔22) ]` — opens pan scaler [Экран 5.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pan-scaler-screen.md) pre-filled with this sponge formula.

### 3.6. Floating Action Button (FAB `+`)
* Pinned button in the bottom-right corner ($56 \times 56$ dp).
* Text and action adapt dynamically to active tab:
  - On «Готовые десерты» ➔ opens dessert creator modal [Экран 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md);
  - On «Полуфабрикаты» ➔ opens sub-recipe editor [Экран 2.5](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/sub-recipe-tech-card-screen.md).

---

## 4. Navigation Graph & Inter-Screen Transitions

```mermaid
flowchart TD
    CAT["[2.1] Каталог десертов и заготовок<br/>(app/(tabs)/desserts.tsx)"]
    
    %% Switches
    CAT <-->|"Сегментный переключатель"| SUB["[2.4] Вкладка полуфабрикатов<br/>(?tab=subrecipes)"]
    
    %% Outgoing routes from dessert card
    CAT -->|"Тап по карточке / «Калькулятор»"| S2_2["[2.2] Конструктор себестоимости десерта<br/>(app/(modals)/dessert-calculator.tsx)"]
    CAT -->|"«В новый заказ»"| S4_2["[4.2] Оформление заказа с десертом<br/>(app/(modals)/order-edit.tsx)"]
    CAT -->|"FAB «+ Новый десерт»"| S2_3["[2.3] Создание профиля десерта<br/>(app/(modals)/dessert-edit.tsx)"]
    CAT -->|"⚠️ Алерт инфляции «Пересчитать»"| S2_2
    
    %% Outgoing routes from sub-recipe card
    SUB -->|"«Открыть техкарту»"| S2_5["[2.5] Техкарта полуфабриката<br/>(app/(modals)/sub-recipe-edit.tsx)"]
    SUB -->|"«Масштаб формы»"| S5_3["[5.3] Экспресс-калькулятор Pan Scaler<br/>(app/tools/pan-scaler.tsx)"]
    SUB -->|"FAB «+ Новая заготовка»"| S2_5
    
    %% Free tier quota
    CAT -.->|"Лимит > 5 десертов"| S7_3["[7.3] Paywall BakeCost PRO<br/>(app/(modals)/paywall.tsx)"]
```

---

## 5. Screen Data Model (SQLite & Zustand Store)

```typescript
export interface DessertListItem {
  id: string;
  name: string;
  category: 'Cakes' | 'Bento' | 'Cupcakes' | 'Tarts' | 'Mousse' | 'Cheesecakes';
  photoUri: string | null;
  weightGrams: number;
  primeCostRub: number;
  sellingPriceRub: number;
  profitRub: number;
  marginPercent: number;
  costPerKgRub: number;
  hasInflationWarning: boolean;
  inflationWarningText?: string;
  updatedAt: string;
}

export interface SubRecipeListItem {
  id: string;
  name: string;
  category: 'Sponges' | 'Creams' | 'Fillings' | 'Mousses' | 'Syrups';
  outputWeightGrams: number; // factoring bake loss
  costRub: number;
  costPer100gRub: number;
  linkedDessertsCount: number;
  linkedDessertNames: string[];
  hasInflationWarning: boolean;
  updatedAt: string;
}

export interface DessertsCatalogState {
  activeTab: 'desserts' | 'subrecipes';
  searchQuery: string;
  selectedCategory: string;
  sortBy: 'margin_desc' | 'margin_asc' | 'price_desc' | 'cost_desc' | 'name_asc';
  desserts: DessertListItem[];
  subRecipes: SubRecipeListItem[];
  freeTierCount: number;
  isPro: boolean;
}
```

---

## 6. Acceptance Criteria (AC)

* **AC-1 (Instant Segment Toggling):** Switching between «Готовые десерты» and «Полуфабрикаты» executes in $<16$ ms (60 FPS) without layout jitter or network calls.
* **AC-2 (Accurate Margin & Dual Metrics):** Profit margin is computed via strict formula:  
  $$\text{Margin} = \frac{\text{Selling Price} - \text{Prime Cost}}{\text{Selling Price}} \times 100\%$$  
  Dessert cards strictly present both total unit price and normalized 1 kg price. Catalog defaults to descending margin sort (`margin_desc`). Badge colors (green/yellow/red) match user-defined bakery thresholds.
* **AC-3 (Automated Inflation Detection):** If any ingredient in a cake's component sub-recipes experienced a price increase within 14 days, the card displays an alert badge detailing the affected items.
* **AC-4 (Seamless Booking Integration):** Tapping «➕ В новый заказ» opens the order editor [4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md) with that dessert pre-selected.
* **AC-5 (Component Traceability):** Sub-recipe cards display the exact titles of all cakes utilizing that batch.
* **AC-6 (Kitchen Ergonomics):** All buttons adhere to $\ge 48 \times 48$ dp, and FAB adheres to $56 \times 56$ dp.
* **AC-7 (Free Tier Quota Gate):** Attempting to add a 6th dessert on the free plan triggers the [7.3 Paywall](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md).

---

## 7. Linked Features (Features)

- [`[F-003] Витрина готовых десертов, мониторинг маржи и алерты сырьевой инфляции`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor.md) — Production catalog of desserts with automatic profit calculations, margin traffic lights, dual metrics per piece and per 1 kg, and inflation alerts.
- [`[F-004] Реестр полуфабрикатов и матрица использования в десертах`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-004-sub-recipe-matrix-registry.md) — Sub-recipes database (sponges factoring bake loss, creams, fillings, mousses) with standardized 100g / 1kg prices and linked dessert usage matrix.
- [`[F-044] Выбор десерта из каталога, синхронизация начинки и расчет порций в заказе`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-044-in-order-dessert-selector-portion-calc.md) — In-order dessert linking from catalog, portion guest count calculator, and real-time baker profit tracking.
