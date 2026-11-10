# Task 06: Culinary Loss & Shrinkage Presets (Oven Shrinkage & Dome Trim)

> **Статус:** Утверждено  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks (V1 MVP)  
> **Назначение:** Реализация фичи VF-004 (Встроенные коэффициенты кулинарных потерь: упёк и срезка) — автоматический расчет влагопотерь в духовом шкафу ($10\%$) и срезки купола бисквита ($12\%$), интеграция кухонных слайдеров 0%–30% на базе `@react-native-community/slider` с тактильным откликом Haptics.  
> **Связанные документы:**  
> * 📄 [Спецификация фичи: Features/VF-004-culinary-loss-shrinkage-presets.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md)  
> * 📄 [Спецификация sub_recipes: Develop/Data Base/03-sub-recipes.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/03-sub-recipes.md)  
> * 📄 [Экран калькулятора: Screens/dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * 📄 [Технический стек: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [Анализ скрытых потерь: Marketing/Pain CA/customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Цель и бизнес-контекст задачи

### 1.1. Назначение
Устранить системную финансовую ошибку кондитеров при калькуляции бисквитов. Замесив 700 г сырого теста (мука, сахар, яйца, масло) на сумму 220 ₽, начинающий мастер делит 220 ₽ на 700 г и получает ошибочную себестоимость $0.314\text{ ₽/г}$.

### 1.2. Физика кондитерских потерь
В реальности сырое тесто проходит две стадии потерь:
1. **Упёк в духовке (Oven Shrinkage):** Испарение свободной влаги при выпечке отнимает в среднем $10\%$ массы сырого замеса ($K_{\text{упёк}} = 0.90$).
2. **Срезка купола и корок (Dome Trimming):** Для сборки ровного торта с четкими горизонтальными слоями выпуклая шапочка и подпеченные бока срезаются струной или ножом-пилой, что отнимает еще $12\%$ массы ($K_{\text{срезка}} = 0.88$).

Итоговый полезный вес готового бисквита составляет:
$$M_{\text{net}} = 700 \times 0.90 \times 0.88 = 554.4\text{ г}$$
Фактическая себестоимость полезного бисквита вырастает до:
$$\text{Cost}_{\text{real}} = \frac{220\text{ ₽}}{554.4\text{ г}} = 0.397\text{ ₽/г} \quad (+26.3\%)$$
Игнорирование этих потерь приводит к незаметной потере 60–90 ₽ на каждом килограмме готового десерта.

### 1.3. Идеальный конечный результат (ИКР)
Кондитер выбирает категорию «Бисквит» и видит активированные слайдеры: «Упёк в печи: 10%» и «Срезка купола: 12%». Калькулятор автоматически рассчитывает удорожание (+26.3%) и подсказывает точный вес замеса. Для кремов, муссов и конфи дефолтные потери строго равны 0%, исключая искажения.

---

## 2. Архитектурное решение и техническая спецификация

### 2.1. Математическая модель технологических потерь

1. **Суммарная масса сырого замеса ($M_{\text{raw}}$):**
   $$M_{\text{raw}} = \sum_{i} \begin{cases} Q_i \times \text{coalesce}(\text{piece\_weight\_g}_i, 55.0), & \text{если } \text{unit\_type}_i = 'pcs' \\ Q_i, & \text{если } \text{unit\_type}_i \in \{'g', 'ml'\} \end{cases}$$
2. **Коэффициент выхода полезной массы ($Y$):**
   $$Y = \left(1 - \frac{S_{\text{bake}}}{100}\right) \times \left(1 - \frac{S_{\text{trim}}}{100}\right)$$
3. **Множитель удорожания себестоимости ($K_{\text{loss}}$):**
   $$K_{\text{loss}} = \frac{1}{Y}$$
4. **Полезный выход готового полуфабриката ($M_{\text{net}}$):**
   $$M_{\text{net}} = \text{ROUND}(M_{\text{raw}} \times Y, 0)$$
5. **Себестоимость за 100 г готового полуфабриката:**
   $$\text{cost\_per\_100g} = \text{ROUND}\left(\frac{\text{Сумма стоимости сырья}}{M_{\text{net}}} \times 100, 2\right)$$

### 2.2. Сервисный модуль калькуляции (`src/core/services/culinary-loss-engine.ts`)

```typescript
export interface CulinaryLossConfig {
  bakeLossPct: number; // 0..30%
  trimLossPct: number; // 0..30%
}

export interface CulinaryLossResult {
  rawBatchWeightGrams: number;
  netOutputWeightGrams: number;
  rawCostRub: number;
  netCostRub: number;
  costPer100gRub: number;
  lossMultiplier: number;
  totalLossPercentage: number;
  deltaRub: number;
}

export function computeCulinaryLosses(
  rawCostRub: number,
  rawBatchWeightGrams: number,
  config: CulinaryLossConfig
): CulinaryLossResult {
  const bakeClamped = Math.min(30, Math.max(0, config.bakeLossPct));
  const trimClamped = Math.min(30, Math.max(0, config.trimLossPct));

  const yieldFactor = (1 - bakeClamped / 100) * (1 - trimClamped / 100);
  const lossMultiplier = Number((1 / Math.max(0.01, yieldFactor)).toFixed(4));

  const netOutputWeightGrams = Math.max(1, Math.round(rawBatchWeightGrams * yieldFactor));
  const netCostRub = Number(rawCostRub.toFixed(2)); // Сумма закупки не меняется, меняется выход!
  
  const costPer100gRub = Number(((netCostRub / netOutputWeightGrams) * 100).toFixed(2));
  const totalLossPercentage = Number(((1 - yieldFactor) * 100).toFixed(1));
  const deltaRub = Number((netCostRub * (lossMultiplier - 1)).toFixed(2));

  return {
    rawBatchWeightGrams,
    netOutputWeightGrams,
    rawCostRub,
    netCostRub,
    costPer100gRub,
    lossMultiplier,
    totalLossPercentage,
    deltaRub,
  };
}
```

### 2.3. Интерактивный UI компонент слайдеров (`src/ui/KitchenLossSliders.tsx`)

```typescript
import React from 'react';
import { View, Text } from 'react-native';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';

interface KitchenLossSlidersProps {
  bakeLoss: number;
  trimLoss: number;
  onBakeLossChange: (value: number) => void;
  onTrimLossChange: (value: number) => void;
  lossMultiplier: number;
  deltaRub: number;
  isSpongeCategory: boolean;
}

export const KitchenLossSliders: React.FC<KitchenLossSlidersProps> = ({
  bakeLoss,
  trimLoss,
  onBakeLossChange,
  onTrimLossChange,
  lossMultiplier,
  deltaRub,
  isSpongeCategory,
}) => {
  const handleBakeChange = (val: number) => {
    Haptics.selectionAsync();
    onBakeLossChange(Math.round(val));
  };

  const handleTrimChange = (val: number) => {
    Haptics.selectionAsync();
    onTrimLossChange(Math.round(val));
  };

  return (
    <View className="bg-white rounded-kitchen p-4 border border-kitchen-cardBorder my-3 shadow-sm">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-base font-bold text-kitchen-textPrimary">
          Технологические потери {isSpongeCategory ? '(Бисквит)' : ''}
        </Text>
        <View className="bg-amber-100 px-2.5 py-1 rounded-full">
          <Text className="text-xs font-bold text-amber-800">
            +{((lossMultiplier - 1) * 100).toFixed(1)}% к себестоимости
          </Text>
        </View>
      </View>

      {/* Слайдер упёка */}
      <View className="mb-4">
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-sm font-medium text-kitchen-textSecondary">
            🔥 Упёк в печи (влагопотери):
          </Text>
          <Text className="text-base font-bold text-kitchen-textPrimary">{bakeLoss}%</Text>
        </View>
        <Slider
          style={{ width: '100%', height: 48 }}
          minimumValue={0}
          maximumValue={30}
          step={1}
          value={bakeLoss}
          onValueChange={handleBakeChange}
          minimumTrackTintColor="#D97706"
          maximumTrackTintColor="#E5E7EB"
          thumbTintColor="#D97706"
        />
      </View>

      {/* Слайдер срезки */}
      <View className="mb-3">
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-sm font-medium text-kitchen-textSecondary">
            ✂️ Срезка купола и корочек:
          </Text>
          <Text className="text-base font-bold text-kitchen-textPrimary">{trimLoss}%</Text>
        </View>
        <Slider
          style={{ width: '100%', height: 48 }}
          minimumValue={0}
          maximumValue={30}
          step={1}
          value={trimLoss}
          onValueChange={handleTrimChange}
          minimumTrackTintColor="#D97706"
          maximumTrackTintColor="#E5E7EB"
          thumbTintColor="#D97706"
        />
      </View>

      {/* Информационная подсказка по потерям */}
      <View className="bg-gray-50 rounded-xl p-3 border border-gray-200">
        <Text className="text-xs text-kitchen-textSecondary leading-4">
          💡 С учетом упёка и выравнивания себестоимость полезного бисквита возрастает на{' '}
          <Text className="font-bold text-red-700">+{deltaRub} ₽</Text>. Калькулятор учел эти потери
          в цене десерта.
        </Text>
      </View>
    </View>
  );
};
```

---

## 3. Пошаговый план реализации

1. **Шаг 1: Создание вычислительного модуля `culinary-loss-engine.ts`**
   - Реализовать чистые функции расчета потерь и множителя.
2. **Шаг 2: Реализация компонента слайдеров `KitchenLossSliders.tsx`**
   - Настроить высоту тач-области слайдера $\ge 48$ dp.
   - Подключить `expo-haptics` для виброотклика на каждом целом делении.
3. **Шаг 3: Логика категориальных пресетов**
   - При создании полуфабриката:
     - Если `category === 'sponge'`: выставлять начальные значения `bakeLoss = 10`, `trimLoss = 12`.
     - Если `category !== 'sponge'`: выставлять `bakeLoss = 0`, `trimLoss = 0` (слайдеры по умолчанию свернуты под спойлер «Дополнительные потери»).
4. **Шаг 4: Интеграция в экран конструктора рецептур**
   - Связать слайдеры с состоянием формы. При сдвиге ползунка пересчет `cost_per_100g_rub` происходит реактивно без фризов (60 FPS).
5. **Шаг 5: Сохранение значений в БД**
   - При сохранении рецепта записывать значения `bake_loss_pct` и `trim_loss_pct` в таблицу `sub_recipes`.

---

## 4. Граничные случаи и обработка ошибок (Edge Cases)

* **EC-1: Установка слайдеров в 0% и 0%:** Если кондитер выпекает бисквит в специальной силиконовой форме без купола и с низкой влагопотерей, калькулятор корректно считает $K_{\text{loss}} = 1.0$, без деления на ноль.
* **EC-2: Максимальные потери 30% и 30%:** Множитель составляет $1 / (0.7 \times 0.7) = 2.04$. Ограничение в коде `Math.max(0.01, yieldFactor)` предотвращает переполнение и `Infinity`.
* **EC-3: Кремы и муссы:** Для кремов чиз на масле или ганашей испарение влаги минимально (0%). В базе дефолтные значения `bake_loss_pct` строго зафиксированы как `0.0`, чтобы избежать необоснованного завышения цен на крем.
* **EC-4: Конфликт округления граммов:** Полезный выход `output_net_weight_g` округляется до целых граммов (`Math.round`), а финансовая себестоимость за 100 г — до 2 знаков.

---

## 5. Критерии приемки (Acceptance Criteria) и Definition of Done

### Критерии приемки:
* **AC-1:** Для категории «Бисквит» (`sponge`) дефолтные значения слайдеров автоматически устанавливаются в 10% (упёк) и 12% (срезка).
* **AC-2:** Для остальных категорий (кремы, начинки, декор) начальные значения строго равны 0%.
* **AC-3:** Перемещение слайдера вызывает тактильный клик `Haptics.selectionAsync()` и мгновенно пересчитывает стоимость за 100 г с частотой 60 FPS.
* **AC-4:** Значение множителя удорожания сырья при 10% упёка и 12% срезки равно ровно $+26.3\%$ ($K = 1.2626$).
* **AC-5:** Тач-зона слайдера соответствует стандарту Kitchen UI ($\ge 48$ dp).

### Definition of Done (DoD):
1. Модуль `culinary-loss-engine.ts` покрыт юнит-тестами на все граничные значения.
2. Компонент `KitchenLossSliders` интегрирован в конструктор рецептур.
3. Проверено отсутствие подергиваний UI при непрерывном перемещении слайдера.
4. Документ утвержден и зафиксирован в репозитории проекта.
