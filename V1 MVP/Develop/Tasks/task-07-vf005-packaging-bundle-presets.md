# Task 07: Packaging Bundle Presets Engine (Default 280 ₽ Cake Kit)

> **Статус:** Утверждено  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks (V1 MVP)  
> **Назначение:** Реализация фичи VF-005 (Готовый пресет комплекта упаковки 280 ₽) — автоматический учет полного набора расходников (усиленная подложка 3.2 мм, высокая коробка с окном, атласная лента 2м, прозрачный пакет-майка, стикер/открытка), 1-тап выбор пресетов в калькуляторе («Единый чек») и гибкая кастомизация комплекта.  
> **Связанные документы:**  
> * 📄 [Спецификация фичи: Features/VF-005-packaging-bundle-presets.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md)  
> * 📄 [Спецификация desserts: Develop/Data Base/05-desserts.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/05-desserts.md)  
> * 📄 [Экран калькулятора: Screens/dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * 📄 [Анализ болей кондитеров: Marketing/Pain CA/customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Цель и бизнес-контекст задачи

### 1.1. Назначение
Закрыть главную «черную дыру» скрытых убытков домашней кондитерской. При расчете сметы кондитер держит в голове абстрактное: *«Ну, коробка рублей 80–90»*. Однако в реальности для передачи премиального торта заказчику требуется полный упаковочный комплект:
1. **Высокая коробка d24 см с прозрачным окном** — 135 ₽;
2. **Усиленная ламинированная подложка 3.2 мм** (которая не прогибается под весом 2.5–3 кг) — 65 ₽;
3. **Атласная лента 2.5 см** (отрез 2 метра для пышного банта) — 16 ₽;
4. **Прозрачный пакет с усиленной ручкой** для безопасной транспортировки — 55 ₽;
5. **Наклейка «Ручная работа» + карточка по срокам годности** — 9 ₽.

Итоговая сумма комплекта составляет **ровно 280 ₽**. Не учитывая эти траты, кондитер отдает заказчику 5 600 ₽ своих личных денег в месяц (при объеме в 20 тортов).

### 1.2. Идеальный конечный результат (ИКР)
В калькуляторе себестоимости десерта кондитер видит готовый блок упаковки с уже включенным по умолчанию комплектом `[📦 Комплект торта (280 ₽)]`. Одно нажатие переключает комплект на «Бенто» (110 ₽) или «Капкейки x6» (145 ₽). При необходимости кондитер может раскрыть аккордеон и снять галочку (например, если клиент забирает торт на своей подставке без пакета).

---

## 2. Архитектурное решение и техническая спецификация

### 2.1. Спецификация структуры пресетов (`src/core/services/packaging-bundles.ts`)

```typescript
export interface PackagingBundleItem {
  id: string;
  name: string;
  priceRub: number;
  isRequiredByDefault: boolean;
  ingredientId?: string; // Связь с Кладовой
}

export interface PackagingBundlePreset {
  id: string;
  title: string;
  description: string;
  defaultTotalRub: number;
  items: PackagingBundleItem[];
}

export const PACKAGING_PRESETS: Record<string, PackagingBundlePreset> = {
  standard_cake_d24: {
    id: 'standard_cake_d24',
    title: 'Торт d24 см',
    description: 'Коробка d24 + подложка 3.2 мм + лента 2м + пакет + стикер',
    defaultTotalRub: 280.0,
    items: [
      { id: 'p_box_d24', ingredientId: 'ing_box_d24', name: 'Коробка d24 с окном', priceRub: 135.0, isRequiredByDefault: true },
      { id: 'p_base_d24', ingredientId: 'ing_base_d24', name: 'Подложка усиленная 3.2 мм', priceRub: 65.0, isRequiredByDefault: true },
      { id: 'p_ribbon', ingredientId: 'ing_ribbon_25mm', name: 'Атласная лента (2 м)', priceRub: 16.0, isRequiredByDefault: true },
      { id: 'p_bag', ingredientId: 'ing_bag_heavy', name: 'Пакет для переноски', priceRub: 55.0, isRequiredByDefault: true },
      { id: 'p_sticker', name: 'Наклейка + визитка', priceRub: 9.0, isRequiredByDefault: true },
    ],
  },
  bento_cake: {
    id: 'bento_cake',
    title: 'Бенто-бокс',
    description: 'Ланч-бокс тростник + ложечка + свечка + крафт-пакет',
    defaultTotalRub: 110.0,
    items: [
      { id: 'p_bento_box', name: 'Ланч-бокс тростниковый d12', priceRub: 45.0, isRequiredByDefault: true },
      { id: 'p_wood_spoon', name: 'Деревянная ложечка', priceRub: 15.0, isRequiredByDefault: true },
      { id: 'p_candle', name: 'Свечка тонкая золотая', priceRub: 15.0, isRequiredByDefault: true },
      { id: 'p_kraft_bag', name: 'Крафт-пакет с плоским дном', priceRub: 35.0, isRequiredByDefault: true },
    ],
  },
  cupcakes_6x: {
    id: 'cupcakes_6x',
    title: 'Капкейки x6',
    description: 'Коробка с ложементом + 6 капсул + лента + пакет',
    defaultTotalRub: 145.0,
    items: [
      { id: 'p_box_cup_6', ingredientId: 'ing_box_cupcakes_6', name: 'Коробка на 6 ячеек с окном', priceRub: 85.0, isRequiredByDefault: true },
      { id: 'p_capsules_6', ingredientId: 'ing_capsules_cupcakes', name: 'Капсулы усиленные (6 шт)', priceRub: 12.0, isRequiredByDefault: true },
      { id: 'p_ribbon_15', name: 'Лента атласная (1.5 м)', priceRub: 13.0, isRequiredByDefault: true },
      { id: 'p_kraft_bag_cup', name: 'Крафт-пакет с дном', priceRub: 35.0, isRequiredByDefault: true },
    ],
  },
  none: {
    id: 'none',
    title: 'Без упаковки',
    description: 'Упаковка предоставляется заказчиком',
    defaultTotalRub: 0.0,
    items: [],
  },
};
```

### 2.2. Синхронизация с ценами в Кладовой (`src/core/services/packaging-sync.ts`)
Если кондитер обновил в «Кладовой» стоимость коробки со 135 на 150 ₽, пресет автоматически пересчитывает свою базовую стоимость:

```typescript
import { db } from '@/core/database/client';
import { ingredients } from '@/core/database/schema';
import { inArray } from 'drizzle-orm';
import { PACKAGING_PRESETS, PackagingBundlePreset } from './packaging-bundles';

export async function resolveDynamicPresetCost(presetCode: string): Promise<number> {
  const preset = PACKAGING_PRESETS[presetCode];
  if (!preset || preset.items.length === 0) return 0;

  // Извлекаем связанные ингредиенты из базы
  const linkedIngIds = preset.items
    .map((i) => i.ingredientId)
    .filter((id): id is string => !!id);

  if (linkedIngIds.length === 0) return preset.defaultTotalRub;

  const currentPrices = await db
    .select({ id: ingredients.id, price: ingredients.packagePriceRub })
    .from(ingredients)
    .where(inArray(ingredients.id, linkedIngIds));

  const priceMap = new Map(currentPrices.map((p) => [p.id, p.price]));

  let total = 0;
  for (const item of preset.items) {
    if (item.ingredientId && priceMap.has(item.ingredientId)) {
      total += priceMap.get(item.ingredientId)!;
    } else {
      total += item.priceRub;
    }
  }

  return Number(total.toFixed(2));
}
```

### 2.3. UI компонент выбора комплекта упаковки (`src/ui/PackagingBundleSelector.tsx`)

```typescript
import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import { PACKAGING_PRESETS, PackagingBundleItem } from '@/core/services/packaging-bundles';

interface PackagingBundleSelectorProps {
  selectedPresetCode: string;
  onPresetSelect: (presetCode: string, costRub: number) => void;
  onCustomCostChange?: (costRub: number) => void;
}

export const PackagingBundleSelector: React.FC<PackagingBundleSelectorProps> = ({
  selectedPresetCode,
  onPresetSelect,
}) => {
  const [isAccordionOpen, setIsAccordionOpen] = useState(false);
  const activePreset = PACKAGING_PRESETS[selectedPresetCode] || PACKAGING_PRESETS.standard_cake_d24;
  const [activeItems, setActiveItems] = useState<string[]>(
    activePreset.items.map((i) => i.id)
  );

  const handleSelectPreset = (code: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const target = PACKAGING_PRESETS[code];
    setActiveItems(target.items.map((i) => i.id));
    onPresetSelect(code, target.defaultTotalRub);
  };

  const toggleItem = (item: PackagingBundleItem) => {
    Haptics.selectionAsync();
    let updated: string[];
    if (activeItems.includes(item.id)) {
      updated = activeItems.filter((id) => id !== item.id);
    } else {
      updated = [...activeItems, item.id];
    }
    setActiveItems(updated);

    const newTotal = activePreset.items
      .filter((i) => updated.includes(i.id))
      .reduce((acc, curr) => acc + curr.priceRub, 0);

    onPresetSelect(selectedPresetCode, newTotal);
  };

  const presetOptions = [
    { code: 'standard_cake_d24', label: 'Торт (280 ₽)' },
    { code: 'bento_cake', label: 'Бенто (110 ₽)' },
    { code: 'cupcakes_6x', label: 'Капкейки (145 ₽)' },
  ];

  return (
    <View className="bg-white rounded-kitchen p-4 border border-kitchen-cardBorder my-3 shadow-sm">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-base font-bold text-kitchen-textPrimary">
          📦 Упаковка и расходники
        </Text>
        <Pressable
          onPress={() => setIsAccordionOpen(!isAccordionOpen)}
          hitSlop={12}
          className="py-1 px-2 bg-gray-100 rounded-lg"
        >
          <Text className="text-xs font-semibold text-kitchen-textSecondary">
            {isAccordionOpen ? 'Свернуть ▲' : 'Состав набора ▼'}
          </Text>
        </Pressable>
      </View>

      {/* Горизонтальный переключатель пресетов */}
      <View className="flex-row justify-between mb-3 gap-2">
        {presetOptions.map((opt) => {
          const isActive = selectedPresetCode === opt.code;
          return (
            <Pressable
              key={opt.code}
              onPress={() => handleSelectPreset(opt.code)}
              className={`flex-1 min-h-[48px] items-center justify-center rounded-xl border ${
                isActive
                  ? 'bg-amber-600 border-amber-600'
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              <Text
                className={`font-bold text-sm text-center ${
                  isActive ? 'text-white' : 'text-kitchen-textPrimary'
                }`}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Раскрывающийся чек-лист состава комплекта */}
      {isAccordionOpen && activePreset.items.length > 0 && (
        <View className="mt-2 pt-3 border-t border-gray-100">
          <Text className="text-xs font-bold text-kitchen-textSecondary mb-2">
            Включено в расчет себестоимости:
          </Text>
          {activePreset.items.map((item) => {
            const isChecked = activeItems.includes(item.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => toggleItem(item)}
                className="flex-row items-center justify-between py-2 min-h-[44px]"
              >
                <View className="flex-row items-center flex-1">
                  <View
                    className={`w-6 h-6 rounded-md items-center justify-center mr-3 border ${
                      isChecked
                        ? 'bg-amber-600 border-amber-600'
                        : 'bg-white border-gray-300'
                    }`}
                  >
                    {isChecked ? <Text className="text-white text-xs font-bold">✓</Text> : null}
                  </View>
                  <Text
                    className={`text-sm ${
                      isChecked
                        ? 'text-kitchen-textPrimary font-medium'
                        : 'text-gray-400 line-through'
                    }`}
                  >
                    {item.name}
                  </Text>
                </View>
                <Text
                  className={`text-sm font-bold ${
                    isChecked ? 'text-kitchen-textPrimary' : 'text-gray-400'
                  }`}
                >
                  {item.priceRub} ₽
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};
```

---

## 3. Пошаговый план реализации

1. **Шаг 1: Создание реестра пресетов `packaging-bundles.ts`**
   - Описать структуру для `standard_cake_d24` (280 ₽), `bento_cake` (110 ₽), `cupcakes_6x` (145 ₽) и `none` (0 ₽).
2. **Шаг 2: Реализация механизма динамической синхронизации с Кладовой**
   - Связать позиции пресетов с id системных ингредиентов (`ing_box_d24`, `ing_base_d24`, `ing_ribbon_25mm`, `ing_bag_heavy`).
3. **Шаг 3: Разработка UI-компонента `PackagingBundleSelector.tsx`**
   - Создать сегментированные кнопки с минимальной высотой $\ge 48$ dp.
   - Реализовать раскрывающийся аккордеон с возможностью исключения отдельных позиций.
4. **Шаг 4: Интеграция в калькулятор десертов**
   - По умолчанию для всех тортов категории `cake` активировать пресет `standard_cake_d24`.
   - Включать значение упаковки в расчет себестоимости и в состав графической сметы (VF-009).
5. **Шаг 5: Проверка персистентности в таблице `desserts`**
   - Убедиться, что поля `packaging_preset_code` и `packaging_cost_rub` корректно сохраняются и загружаются из локальной БД.

---

## 4. Граничные случаи и обработка ошибок (Edge Cases)

* **EC-1: Кондитер отключает все позиции упаковки:** Итоговая сумма упаковки становится равной $0$ ₽, предупреждая ошибки отрицательной стоимости.
* **EC-2: Отсутствие коробки в наличии у кондитера (своя тара заказчика):** В аккордеоне можно снять галочки с коробки и подложки, оставив только пакет и ленту.
* **EC-3: Изменение цены коробки в Кладовой:** Функция `resolveDynamicPresetCost` на лету подтягивает обновленную цену, поддерживая консистентность каталога.
* **EC-4: Создание бенто-торта:** При выборе категории `bento` пресет упаковки автоматически переключается на `bento_cake` (110 ₽).

---

## 5. Критерии приемки (Acceptance Criteria) и Definition of Done

### Критерии приемки:
* **AC-1:** При создании нового торта пресет `standard_cake_d24` с суммой `280.0` ₽ выбран по умолчанию.
* **AC-2:** Переключение между пресетами «Торт», «Бенто» и «Капкейки» происходит в 1 тап и мгновенно обновляет себестоимость десерта.
* **AC-3:** Раскрытие аккордеона позволяет выборочно отключать отдельные элементы комплекта с пересчетом итоговой суммы на лету.
* **AC-4:** Высота кликабельных кнопок выбора пресетов составляет $\ge 48$ dp.
* **AC-5:** В таблице `desserts` сохраняются как код пресета (`packaging_preset_code`), так и итоговая сумма упаковки (`packaging_cost_rub`).

### Definition of Done (DoD):
1. Модули `packaging-bundles.ts` и `PackagingBundleSelector.tsx` реализованы и протестированы.
2. Протестирована синхронизация цен с таблицей `ingredients`.
3. Документ утвержден и синхронизирован со спецификацией VF-005.
