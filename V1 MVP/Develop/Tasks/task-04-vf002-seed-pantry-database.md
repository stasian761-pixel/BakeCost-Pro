# Task 04: Seed Pantry Database (Autumn 2026 Raw Material Prices)

> **Статус:** Утверждено  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks (V1 MVP)  
> **Назначение:** Реализация фичи VF-002 (Предзагруженная база цен сырья осени 2026 г.) — посев 30 базовых кондитерских ингредиентов и упаковки, разделение системных и пользовательских позиций (`is_custom = 0`), поддержка единиц измерения (г, мл, шт, м) и веса штуки (`piece_weight_g`), отображение на экране «Кладовая» с поиском $<10$ мс.  
> **Связанные документы:**  
> * 📄 [Спецификация фичи: Features/VF-002-seed-pantry-database.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md)  
> * 📄 [Экран «Кладовая»: Screens/pantry-catalog-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md)  
> * 📄 [Спецификация таблицы ingredients: Develop/Data Base/02-ingredients.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/02-ingredients.md)  
> * 📄 [Анализ болей кондитеров: Marketing/Pain CA/customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Цель и бизнес-контекст задачи

### 1.1. Назначение
Ликвидировать проблему «холодного старта» и синдром пустого экрана. В классических приложениях (BakeMaster, пустые Excel-таблицы) кондитер вынужден тратить 1.5–2 часа на ручной ввод 30–50 наименований сырья по бумажным чекам из магазинов («Тортомастер», METRO, «Быстроном»).

### 1.2. Бизнес-контекст и идеальный конечный результат (ИКР)
Сразу после установки BakeCost Pro кондитер открывает вкладку «Кладовая» и видит 30 актуальных позиций сырья с реальными рыночными ценами осени 2026 года (Cremette 480 ₽ / 800 г, сливки 33% 430 ₽ / 1000 мл, масло 82.5% 245 ₽ / 180 г, шоколад Callebaut, упаковка, усиленные подложки). Себестоимость за 1 г, 1 мл и 1 штуку уже рассчитана с точностью до 4 знаков. Кондитер может мгновенно собрать торт без предварительной рутины.

### 1.3. Защита квоты бесплатного тарифа Free Starter
Все 30 предзагруженных позиций имеют системный флаг `is_custom = 0`. Квота бесплатного тарифа (до 20 ингредиентов) распространяется исключительно на позиции, созданные кондитером вручную (`WHERE is_custom = 1 AND is_archived = 0`), поэтому базовый посев не сжигает бесплатный лимит пользователя.

---

## 2. Архитектурное решение и техническая спецификация

### 2.1. Реестр 30 базовых ингредиентов (`src/core/database/seed-pantry.ts`)

```typescript
import { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { ingredients } from './schema';

export interface SeedIngredientItem {
  id: string;
  name: string;
  category: 'dairy' | 'chocolate' | 'flours_sugars' | 'purees' | 'packaging' | 'decor' | 'other';
  unitType: 'g' | 'ml' | 'pcs' | 'm';
  packageWeightOrQuantity: number;
  packagePriceRub: number;
  pieceWeightG?: number;
}

export const SEED_INGREDIENTS: SeedIngredientItem[] = [
  // --- МОЛОЧКА (DAIRY) ---
  { id: 'ing_cremette_800', name: 'Творожный сыр Cremette', category: 'dairy', unitType: 'g', packageWeightOrQuantity: 800, packagePriceRub: 480.0 },
  { id: 'ing_cream_33', name: 'Сливки 33% (Чудское Озеро / Петмол)', category: 'dairy', unitType: 'ml', packageWeightOrQuantity: 1000, packagePriceRub: 430.0 },
  { id: 'ing_butter_825', name: 'Масло сливочное 82.5% (ГОСТ)', category: 'dairy', unitType: 'g', packageWeightOrQuantity: 180, packagePriceRub: 245.0 },
  { id: 'ing_sour_cream_20', name: 'Сметана 20%', category: 'dairy', unitType: 'g', packageWeightOrQuantity: 300, packagePriceRub: 115.0 },
  { id: 'ing_milk_32', name: 'Молоко пастеризованное 3.2%', category: 'dairy', unitType: 'ml', packageWeightOrQuantity: 900, packagePriceRub: 95.0 },
  { id: 'ing_mascarpone_250', name: 'Сыр Маскарпоне (Bonfesto)', category: 'dairy', unitType: 'g', packageWeightOrQuantity: 250, packagePriceRub: 260.0 },

  // --- БАКАЛЕЯ (FLOURS & SUGARS) ---
  { id: 'ing_eggs_c0', name: 'Яйца куриные С0', category: 'flours_sugars', unitType: 'pcs', packageWeightOrQuantity: 10, packagePriceRub: 145.0, pieceWeightG: 55.0 },
  { id: 'ing_flour_prem', name: 'Мука пшеничная в/с (Алейка / Макфа)', category: 'flours_sugars', unitType: 'g', packageWeightOrQuantity: 2000, packagePriceRub: 130.0 },
  { id: 'ing_sugar_white', name: 'Сахар белый ГОСТ', category: 'flours_sugars', unitType: 'g', packageWeightOrQuantity: 1000, packagePriceRub: 78.0 },
  { id: 'ing_icing_sugar', name: 'Сахарная пудра мелкого помола', category: 'flours_sugars', unitType: 'g', packageWeightOrQuantity: 500, packagePriceRub: 110.0 },
  { id: 'ing_corn_starch', name: 'Крахмал кукурузный', category: 'flours_sugars', unitType: 'g', packageWeightOrQuantity: 200, packagePriceRub: 85.0 },

  // --- ШОКОЛАД И КАКАО (CHOCOLATE) ---
  { id: 'ing_choc_white_28', name: 'Шоколад белый 28% (Callebaut W2)', category: 'chocolate', unitType: 'g', packageWeightOrQuantity: 1000, packagePriceRub: 2400.0 },
  { id: 'ing_choc_milk_33', name: 'Шоколад молочный 33.6% (Callebaut 823)', category: 'chocolate', unitType: 'g', packageWeightOrQuantity: 1000, packagePriceRub: 2550.0 },
  { id: 'ing_choc_dark_54', name: 'Шоколад темный 54.5% (Callebaut 811)', category: 'chocolate', unitType: 'g', packageWeightOrQuantity: 1000, packagePriceRub: 2700.0 },
  { id: 'ing_cacao_barry', name: 'Какао-порошок алкализованный (Extra Brute)', category: 'chocolate', unitType: 'g', packageWeightOrQuantity: 1000, packagePriceRub: 2850.0 },

  // --- ОРЕХИ И ПЮРЕ (PUREES) ---
  { id: 'ing_almond_flour', name: 'Миндальная мука 100% (экстра-помол)', category: 'purees', unitType: 'g', packageWeightOrQuantity: 1000, packagePriceRub: 1450.0 },
  { id: 'ing_puree_strawberry', name: 'Пюре клубника без сахара (Agrobar)', category: 'purees', unitType: 'g', packageWeightOrQuantity: 1000, packagePriceRub: 780.0 },
  { id: 'ing_puree_raspberry', name: 'Пюре малина без сахара (Agrobar)', category: 'purees', unitType: 'g', packageWeightOrQuantity: 1000, packagePriceRub: 920.0 },
  { id: 'ing_puree_mango', name: 'Пюре манго без сахара (Agrobar)', category: 'purees', unitType: 'g', packageWeightOrQuantity: 1000, packagePriceRub: 850.0 },

  // --- КОНДИТЕРСКАЯ ХИМИЯ И ДЕКОР (DECOR) ---
  { id: 'ing_gelatin_sheets', name: 'Желатин листовой (Ewald Silver 160 bloom)', category: 'decor', unitType: 'pcs', packageWeightOrQuantity: 200, packagePriceRub: 3200.0, pieceWeightG: 5.0 },
  { id: 'ing_pectin_nh', name: 'Пектин NH термообратимый', category: 'decor', unitType: 'g', packageWeightOrQuantity: 100, packagePriceRub: 390.0 },
  { id: 'ing_baking_powder', name: 'Разрыхлитель теста (Dr. Oetker)', category: 'decor', unitType: 'g', packageWeightOrQuantity: 100, packagePriceRub: 95.0 },
  { id: 'ing_vanilla_paste', name: 'Ванильная паста Bourbon (Madagascar)', category: 'decor', unitType: 'g', packageWeightOrQuantity: 50, packagePriceRub: 650.0 },
  { id: 'ing_gel_color', name: 'Краситель гелевый пищевой (Kredo)', category: 'decor', unitType: 'g', packageWeightOrQuantity: 21, packagePriceRub: 220.0 },

  // --- УПАКОВКА (PACKAGING) ---
  { id: 'ing_box_d24', name: 'Коробка высокая d24 с прозрачным окном', category: 'packaging', unitType: 'pcs', packageWeightOrQuantity: 1, packagePriceRub: 135.0 },
  { id: 'ing_base_d24', name: 'Подложка усиленная d24 ламинированная 3.2 мм', category: 'packaging', unitType: 'pcs', packageWeightOrQuantity: 1, packagePriceRub: 65.0 },
  { id: 'ing_ribbon_25mm', name: 'Лента атласная 2.5 см (бобина 23 м)', category: 'packaging', unitType: 'm', packageWeightOrQuantity: 23, packagePriceRub: 180.0 },
  { id: 'ing_bag_heavy', name: 'Пакет прозрачный для переноски торта', category: 'packaging', unitType: 'pcs', packageWeightOrQuantity: 1, packagePriceRub: 55.0 },
  { id: 'ing_capsules_cupcakes', name: 'Бумажные капсулы для капкейков (усиленные)', category: 'packaging', unitType: 'pcs', packageWeightOrQuantity: 100, packagePriceRub: 190.0 },
  { id: 'ing_box_cupcakes_6', name: 'Коробка на 6 капкейков с ложементом', category: 'packaging', unitType: 'pcs', packageWeightOrQuantity: 1, packagePriceRub: 85.0 },
];

export async function seedPantryAutumn2026(db: ExpoSQLiteDatabase): Promise<void> {
  const records = SEED_INGREDIENTS.map((item) => ({
    id: item.id,
    userId: 'local_user',
    name: item.name,
    packageWeightOrQuantity: item.packageWeightOrQuantity,
    packagePriceRub: item.packagePriceRub,
    costPerUnit: Number((item.packagePriceRub / item.packageWeightOrQuantity).toFixed(4)),
    unitType: item.unitType,
    pieceWeightG: item.pieceWeightG ?? null,
    category: item.category,
    isCustom: false,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  // Идемпотентная вставка: при совпадении primary key запись не перезаписывается
  await db.insert(ingredients).values(records).onConflictDoNothing();
}
```

### 2.2. Запросы Кладовой с поиском и фильтрацией (`src/core/repositories/ingredients-repository.ts`)

```typescript
import { db } from '@/core/database/client';
import { ingredients } from '@/core/database/schema';
import { eq, and, like, desc, sql } from 'drizzle-orm';

export interface PantryFilterParams {
  category?: string;
  searchQuery?: string;
}

export async function getPantryIngredients(params: PantryFilterParams = {}) {
  let conditions = and(
    eq(ingredients.isArchived, false),
    sql`${ingredients.deletedAt} IS NULL`
  );

  if (params.category && params.category !== 'all') {
    conditions = and(conditions, eq(ingredients.category, params.category as any));
  }

  if (params.searchQuery && params.searchQuery.trim().length > 0) {
    conditions = and(
      conditions,
      like(ingredients.name, `%${params.searchQuery.trim()}%`)
    );
  }

  return await db
    .select()
    .from(ingredients)
    .where(conditions)
    .orderBy(desc(ingredients.isCustom), ingredients.name);
}
```

---

## 3. Пошаговый план реализации

1. **Шаг 1: Создание констант и массива `SEED_INGREDIENTS`**
   - Разместить полный список 30 позиций в `src/core/database/seed-pantry.ts`.
   - Проверить корректность формулы расчета `costPerUnit = packagePriceRub / packageWeightOrQuantity` с 4 знаками после запятой.
2. **Шаг 2: Подключение вызова посева в `bootstrap-service.ts`**
   - Вызывать `seedPantryAutumn2026(db)` при `user_version === 0`.
3. **Шаг 3: Реализация репозитория ингредиентов**
   - Создать методы `getPantryIngredients`, `updateIngredientPackagePrice`, `createCustomIngredient`.
4. **Шаг 4: Верстка экрана «Кладовая» (`app/(tabs)/pantry.tsx`)**
   - Добавить поисковую строку с мгновенным откликом (debouncing 150 мс).
   - Разместить горизонтальный фильтр категорий: «Все», «Молочка», «Шоколад», «Бакалея», «Пюре», «Упаковка», «Декор».
   - Создать компонент строки `PantryItemRow.tsx` с бейджем системной/пользовательской позиции и отображением стоимости за единицу (`0.60 ₽/г`, `14.50 ₽/шт`).
5. **Шаг 5: Проверка и тестирование производительности**
   - Замерить время фильтрации и поиска по 30–100 записям: целевой показатель $<10$ мс благодаря B-Tree индексам `idx_v1_ingredients_name` и `idx_v1_ingredients_category`.

---

## 4. Граничные случаи и обработка ошибок (Edge Cases)

* **EC-1: Повторные запуски приложения:** Директива `.onConflictDoNothing()` гарантирует, что если запись с `id = 'ing_cremette_800'` уже существует, она не перезапишется. Если кондитер скорректировал цену сыра Cremette с 480 ₽ на 460 ₽, его правка останется в сохранности.
* **EC-2: Попытка ввода нулевого или отрицательного веса пачки:** Ограничение `CHECK (package_weight_or_quantity > 0)` и валидация на уровне UI блокируют ввод `0` или отрицательных чисел, предотвращая деление на ноль и получение `Infinity / NaN`.
* **EC-3: Расчет веса теста для штучных яиц:** Для яиц С0 (`unitType = 'pcs'`) задан `pieceWeightG = 55.0`. При добавлении 4 яиц в бисквит калькулятор берет $4 \times 55 = 220$ г сырой массы, а не 4 г, обеспечивая 100% корректность технологического упёка.
* **EC-4: Нетипичные символы в поиске:** Поиск через `like(ingredients.name, '%...%')` экранирует спецсимволы и поддерживает поиск в нижнем и верхнем регистрах на русском языке.

---

## 5. Критерии приемки (Acceptance Criteria) и Definition of Done

### Критерии приемки:
* **AC-1:** После первого запуска таблица `ingredients` содержит ровно 30 записей с флагом `is_custom = false`.
* **AC-2:** Каждая позиция содержит точный расчет `cost_per_unit` с округлением до 4 десятичных знаков.
* **AC-3:** Для яиц С0 и листового желатина корректно заполнен вес штуки `piece_weight_g` (55.0 г и 5.0 г соответственно).
* **AC-4:** Экран «Кладовая» отображает список ингредиентов с группировкой/фильтрацией по 7 категориям.
* **AC-5:** Поиск по подстроке (например, «сыр» или «шоколад») отрабатывает быстрее 15 мс.
* **AC-6:** Ни одна из 30 базовых позиций не расходует бесплатную квоту пользователя (до 20 кастомных позиций).

### Definition of Done (DoD):
1. Модуль `seed-pantry.ts` написан, типизирован и протестирован.
2. Проверена идемпотентность вставки в SQLite без дублирования записей.
3. Экран «Кладовая» подключен к реальной локальной БД.
4. Документ утвержден и синхронизирован со спецификацией VF-002.
