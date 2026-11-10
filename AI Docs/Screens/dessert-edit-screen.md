# Screen 2.3. Create / Edit Dessert Profile

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Route:** `app/(modals)/dessert-edit.tsx` (Fullscreen Modal Window)  
> **URL Parameters:** `?id=[dessert_id]` (editing existing dessert) or parameter-less (creating new dessert)  
> **Purpose:** Presentation passport and catalog profile for finished confectionery items. Manages media assets (high-resolution cake photos), commercial dessert name, product category, customer-facing flavor description for messaging quotes, base pan geometry (diameter, height, portion sizing), food safety tags (allergens), and storage conditions. Provides seamless transition to the costing engine ([Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)).

---

## 1. Concept & Role in User Flow

Screen 2.3 decouples **customer-facing presentation metadata** from complex back-of-house culinary math:
* **Uncluttering the Calculator:** In [Экран 2.2 (Калькулятор десерта)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), the pastry chef focuses purely on ingredient tare weights, baking shrinkage, labor time, and target profit margins.
* **Screen 2.3 as the "Dessert Passport":** This screen configures what the client sees in messenger quote receipts or digital showcase catalogs: appetizing cutaway photography, poetic layer descriptions, allergen disclaimers, and recommended guest headcount.

```mermaid
flowchart LR
    CAT["[Экран 2.1] Каталог изделий<br/>(FAB '+' или 'Редактировать')"] --> EDIT["[Экран 2.3] Профиль десерта<br/>(Фото, название, вкус, аллергены)"]
    EDIT -->|"[⚙️ Настроить состав и расчет ➔]"| CALC["[Экран 2.2] Калькулятор десерта<br/>(Заготовки, граммовки, маржа)"]
    CALC -->|"[Готово / Сохранить]"| EDIT
    EDIT -->|"[Сохранить десерт]"| CAT
    EDIT -.->|Автозаполнение| QUOTE["[Экран 5.2] Смета Max / WhatsApp<br/>(Карточка клиента с фото и описанием)"]
```

---

## 2. Kitchen UI Ergonomics in Dessert Profile

1. **Multi-Photo Dessert Gallery (3–5 Photos):** Supports 1 to 5 high-resolution photos (overall presentation, layer cutaway, packaging box). The primary image is badged `⭐ Обложка`. Bakers can reorder shots and assign cover status with a single tap.
2. **Interactive Save Confirmation Prompt:** When saving a newly created dessert profile, the system presents an intuitive fork prompt: *«Перейти к сборке слоев и расчету себестоимости сейчас?»* ➔ `[ 🥣 Да, рассчитать себестоимость ➔ ]` (routes to [Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)) or `[ 📋 Позже, вернуться в каталог ]` (routes to [Экран 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)).
3. **Hybrid Flavor Profile Copy (Auto-Compose + Manual Editing + Smart Tags):**
   * `[ ✨ Собрать описание из заготовок ]` button concatenates mapped batch names in 1 tap.
   * Freeform TextArea supports manual tweaking and hands-free voice dictation (`🎙`).
   * Quick culinary keyword suggestion chips (`[ + Влажный ]`, `[ + Воздушный ]`, `[ + Хруст ]`, `[ + Кислинка ]`) speed up drafting mouth-watering customer copy.
4. **Instant Allergen Safety Pills:** Single-tap chips for marking tree nuts, lactose, gluten, or eggs, establishing critical customer safety and legal clarity.

---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ [ Отмена ]          Новый десерт     [ Сохранить ]│
├──────────────────────────────────────────────────┤
│ 📷 ФОТОГАЛЕРЕЯ ДЕСЕРТА (3–5 фото)                │
│                                                  │
│ ┌──────────────┐ ┌──────────────┐ ┌────────────┐ │
│ │ ⭐ Обложка   │ │ 📷 Срез      │ │ ➕ Добавить │ │
│ │ [Заменить] ✕ │ │ [Сделать ⭐] ✕│ │ (до 5 шт)  │ │
│ └──────────────┘ └──────────────┘ └────────────┘ │
│ Первое фото используется в каталоге и в смете    │
│                                                  │
│ Название изделия *                               │
│ [ 🎂 Торт «Сникерс Карамельный»                ] │
│                                                  │
│ Категория изделия:                               │
│ [ [Торты] ] [ Бенто ] [ Капкейки ] [ Чизкейки ] ➔│
├──────────────────────────────────────────────────┤
│ 🍓 ВКУСОВОЕ ОПИСАНИЕ НАЧИНКИ ДЛЯ СМЕТЫ    [ 🎙 ] │
│ ┌──────────────────────────────────────────────┐ │
│ │ Шоколадный шифоновый бисквит, арахисовый    │ │
│ │ крем-чиз, домашняя тягучая соленая карамель  │ │
│ │ и хрустящий обжаренный арахис.               │ │
│ └──────────────────────────────────────────────┘ │
│ [ ✨ Собрать описание из заготовок ]             │
│ Подсказки: [ + Влажный ] [ + Воздушный ] [ + Хруст ]│
├──────────────────────────────────────────────────┤
│ 📐 БАЗОВАЯ ГЕОМЕТРИЯ И ПОРЦИИ                     │
│ Форма: [ ⚪ Круг d=18 см ▾ ]   Высота: [ 10 см ▾ ] │
│ Базовый вес: [ - 100г ] [ 2.20 кг ✏️ ] [ + 100г ] │
│ Порционность: [ 8–10 персон ▾ ]  Мин. заказ: 1.5 кг│
├──────────────────────────────────────────────────┤
│ ⚠️ АЛЛЕРГЕНЫ И ОСОБЕННОСТИ (для карточки клиента)│
│ [ [🥜 Орехи] ] [ [🌾 Глютен] ] [ [🥛 Лактоза] ]   │
│ [ [🥚 Яйца]  ] [ 🍓 Клубника ] [ 🌱 Без сахара ] │
├──────────────────────────────────────────────────┤
│ ❄️ СРОК ГОДНОСТИ И ТЕМПЕРАТУРА ХРАНЕНИЯ          │
│ [ [72 часа при +2...+6°C] ]  [ 48 часов ]  [ Свое ]│
├──────────────────────────────────────────────────┤
│ ══════════════ СВЯЗЬ С КАЛЬКУЛЯТОРОМ ═══════════ │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🥣 Экономика и себестоимость десерта         │ │
│ │ Себестоимость: 1 840 ₽  •  Цена: 3 850 ₽      │ │
│ │ Слоев заготовок: 3  •  Маржа: 48%            │ │
│ │ [ ⚙️ Настроить состав и расчет (Экран 2.2) ➔ ]│ │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ [ 💾 Сохранить десерт в каталог ]                │
│                                                  │
│ [ 🗄 Перенести в архив ]   [ 🗑 Удалить десерт ]   │
└──────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────┐
│ ❓ ДИАЛОГ ПРИ СОХРАНЕНИИ НОВОГО ДЕСЕРТА:          │
│ ┌──────────────────────────────────────────────┐ │
│ │ ✅ Десерт успешно сохранен!                   │ │
│ │ Перейти к сборке слоев и расчету             │ │
│ │ себестоимости прямо сейчас?                  │ │
│ │                                              │ │
│ │ [ 🥣 Да, рассчитать себестоимость ➔ ]        │ │
│ │ [ 📋 Позже, вернуться в каталог ]            │ │
│ └──────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

---

## 4. UI Block & Component Specifications

### 4.1. Header & Navigation Actions
* **Cancel Button `[ Отмена ]`:** Exits without saving. If unsaved changes exist, shows confirmation alert: *«Несохраненные данные будут потеряны. Выйти?»*.
* **Title:** «Новый десерт» (when `id` is null) or «Редактирование десерта» (when `id` exists).
* **Save Button `[ Сохранить ]`:** Validates required fields and commits the record.

### 4.2. Photo Gallery Block
* **Upload Trigger:** Tapping `[ ➕ Добавить (до 5 шт) ]` opens system picker with camera and photo library access via `expo-image-picker`.
* **Primary Image Assignment:** Tapping `[ Сделать ⭐ ]` designates that shot as the main cover photo for catalogs and customer quote receipts.

### 4.3. Naming & Category Selection
* **Dessert Name:** Freeform text input (*Торт «Сникерс Карамельный»*).
* **Category Pills:** Horizontal selector: `Торты`, `Бенто`, `Капкейки`, `Тарты`, `Муссовые`, `Чизкейки`, `Шоколад`, `Наборы`.

### 4.4. Flavor Profile Copy for Customer Quotes
* **Auto-Generation:** Button `[ ✨ Собрать описание из заготовок ]` scans linked sub-recipe names and drafts descriptive text.
* **Voice Dictation Button (`🎙`):** Ingests oral descriptions hands-free.
* **Suggestion Chips:** Quick additions: `[ + Влажный ]`, `[ + Воздушный ]`, `[ + Хруст ]`, `[ + Кислинка ]`.

### 4.5. Pan Geometry & Portion Calculator
* **Pan Mold Shape:** Dropdown selector: `Круг (диаметр)`, `Квадрат (сторона)`, `Прямоугольник (ДхШ)`.
* **Dimensions:** Diameter / side inputs with standard step options.
* **Portion Estimator:** Auto-calculates suggested guest headcount based on 180–220g per serving standard.

### 4.6. Food Safety & Allergen Tags
Toggleable safety chips:
* `🥜 Орехи` (Peanuts / Tree nuts);
* `🌾 Глютен` (Wheat flour);
* `🥛 Лактоза` (Dairy);
* `🥚 Яйца` (Egg products);
* `🍓 Клубника / Ягоды` (Allergenic fruits);
* `🌱 Без сахара / Веган`.

### 4.7. Shelf Life & Storage Conditions
Presets:
* `72 часа при +2...+6°C` (standard sponge/cream cakes);
* `48 часов` (fresh berry arrangements);
* `120 часов` (frozen mousses);
* `Свое` (custom temperature / timeframe).

### 4.8. Costing Engine Link Card
Summary tile displaying current economic status:
* **Себестоимость:** Calculated prime cost;
* **Цена:** Recommended selling price;
* **Маржа:** Calculated profit margin percentage;
* **Button `[ ⚙️ Настроить состав и расчет (Экран 2.2) ➔ ]`:** Directly transitions to the Costing Calculator.

---

## 5. Screen Data Model (SQLite & State)

```typescript
export interface DessertProfileState {
  id: string;
  name: string;
  category: 'cakes' | 'bento' | 'cupcakes' | 'cheesecakes' | 'mousse' | 'sets';
  photos: Array<{
    id: string;
    uri: string;
    isCover: boolean;
    displayOrder: number;
  }>;
  tasteDescription: string;
  panShape: 'round' | 'square' | 'rectangle';
  panDimensionCm: number;
  panHeightCm: number;
  standardWeightGrams: number;
  portionCountMin: number;
  portionCountMax: number;
  allergens: string[];
  shelfLifeHours: number;
  storageTempMin: number;
  storageTempMax: number;
  primeCostRub: number;
  sellingPriceRub: number;
  marginPercent: number;
}
```

---

## 6. Acceptance Criteria (AC)

* **AC-1 (Cover Photo Selection):** The baker can upload up to 5 photos and assign any photo as `⭐ Обложка`. The cover photo is displayed in [Экран 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md) and messenger quote receipts.
* **AC-2 (Auto-Generated Flavor Copy):** Tapping «Собрать описание из заготовок» concatenates existing sub-recipe names into a coherent descriptive sentence.
* **AC-3 (Save Fork Confirmation):** When saving a new dessert, the app presents the fork dialog: `[ 🥣 Да, рассчитать себестоимость ➔ ]` vs `[ 📋 Позже, вернуться в каталог ]`.
* **AC-4 (Allergen Persistence):** Selected allergens are stored in SQLite and automatically injected into client quote cards.
* **AC-5 (Two-Way Costing Sync):** Returning from Screen 2.2 updates the prime cost, selling price, and margin values on Screen 2.3 in real time.

---

## 7. Linked Features (Features)

- [`[F-003] Витрина готовых десертов, мониторинг маржи и алерты сырьевой инфляции`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor.md) — Production catalog displaying dessert profiles with profit and inflation indicators.
- [`[F-005] Многокомпонентный конструктор себестоимости десерта`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-005-composite-dessert-costing-engine.md) — Recipe costing engine linked directly from the profile screen.
- [`[F-007] Двойное ценообразование и буфер веса`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-007-dual-pricing-breakdown.md) — Weight configuration and serving portion sizing.
