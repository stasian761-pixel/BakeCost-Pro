# Task 08: Net Profit Simulator ("Take-Home Pay") & NPD Self-Employed Tax Guard

> **Статус:** Утверждено  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks (V1 MVP)  
> **Назначение:** Реализация фичи VF-006 (Симулятор чистой прибыли «В карман» и налог НПД) — интерактивный слайдер целевой маржи 30%–70%, чекбокс самозанятого (налог НПД 4% физлица / 6% юрлица), финансовая формула ценообразования с защитой от вымывания налога и динамический расчет чистой прибыли мастера в закрепленном Sticky Footer.  
> **Связанные документы:**  
> * 📄 [Спецификация фичи: Features/VF-006-net-profit-tax-simulator.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md)  
> * 📄 [Спецификация desserts: Develop/Data Base/05-desserts.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/05-desserts.md)  
> * 📄 [Экран калькулятора: Screens/dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * 📄 [Технический стек: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [Анализ болей кондитеров: Marketing/Pain CA/customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Цель и бизнес-контекст задачи

### 1.1. Назначение
Предотвратить работу кондитера в убыток из-за иллюзии выручки. Начинающие мастера часто путают выручку и чистый заработок: продав торт за 3 500 ₽, кондитер считает, что «заработал 3 500 ₽». В реальности:
* 1 450 ₽ ушло на продукты и коробку;
* 140 ₽ составляет налог самозанятого (4% НПД по чеку в приложении «Мой налог»);
* 110 ₽ — накладные расходы (электричество для духовки, вода, перчатки).

Реальный чистый доход за 6–7 часов тяжелого физического труда составляет всего 1 800 ₽ (около 260 ₽/час). Поддавшись на уговоры клиента сделать скидку до 2 500 ₽, кондитер фактически работает бесплатно или уходит в минус.

### 1.2. Идеальный конечный результат (ИКР)
Калькулятор четко разделяет стоимость заказа для клиента и реальный чистый доход мастера. При перемещении слайдера маржи 30%–70% в нижнем закрепленном блоке (Sticky Footer) крупным зеленым шрифтом отображается сумма: **«💰 В карман (чистая прибыль): 1 850 ₽»** с уже вычтенными расходами на сырье, коробку и налог 4%.

---

## 2. Архитектурное решение и техническая спецификация

### 2.1. Математическая модель ценообразования (Retail Pricing & Tax Shield)

1. **Базовая себестоимость с учетом труда ($C_{\text{base}}$):**
   $$C_{\text{base}} = C_{\text{prime}} + L_{\text{work}}$$
   где:
   * $C_{\text{prime}} = C_{\text{raw}} + C_{\text{packaging}} + C_{\text{decor}} + C_{\text{overhead}}$ — прямые материальные и накладные затраты;
   * $L_{\text{work}} = \text{Часы работы} \times \text{Почасовая ставка (руб/час)}$ — оплата труда кондитера.

2. **Формула розничной цены ($P_{\text{retail}}$):**
   Классическая ошибка — начисление налога «сверху» ($P = C \times (1 + M) \times (1 + T)$), что занижает реальную маржу. В BakeCost Pro применяется формула удержания:
   $$P_{\text{retail\_raw}} = \frac{C_{\text{base}}}{1 - \frac{M}{100} - \frac{T_{\text{npd}}}{100}}$$
   где:
   * $M$ — целевая маржа (30%..70%);
   * $T_{\text{npd}}$ — ставка налога НПД (4% при расчетах с физлицами, 6% с юрлицами, 0% при отключении).

3. **Округление цены для клиента (VF-006 AC-3):**
   Цена кондитерского изделия округляется вверх с шагом 50 ₽:
   $$P_{\text{retail}} = \text{Math.ceil}\left(\frac{P_{\text{retail\_raw}}}{50}\right) \times 50$$

4. **Налог на профессиональный доход (НПД):**
   $$T_{\text{amount}} = \text{ROUND}\left(P_{\text{retail}} \times \frac{T_{\text{npd}}}{100}, 2\right)$$

5. **Чистый доход кондитера «В карман» ($W_{\text{pocket}}$):**
   Метрика отражает совокупный чистый заработок соло-мастера (оплату собственного времени плюс предпринимательскую прибыль):
   $$W_{\text{pocket}} = P_{\text{retail}} - C_{\text{prime}} - T_{\text{amount}} = L_{\text{work}} + \text{NetProfit}$$

### 2.2. Сервисный модуль симулятора (`src/core/services/profit-simulator.ts`)

```typescript
export interface ProfitSimulatorInput {
  costPrimeRub: number;       // Сырье + декор + упаковка 280 ₽ + накладные
  laborHours: number;         // Трудозатраты в часах (например, 3.5 ч)
  hourlyRateRub: number;      // Часовая ставка (по умолчанию 400 ₽/ч)
  targetMarginPct: number;    // Слайдер маржи (30% .. 70%)
  isNpdTaxEnabled: boolean;   // Включен ли налог самозанятого
  isB2BClient: boolean;       // Юрлицо (6%) vs физлицо (4%)
}

export interface ProfitSimulatorResult {
  recommendedRetailPriceRub: number;
  netPocketIncomeRub: number;  // Доход «В карман»
  pureEntrepreneurProfitRub: number; // Чистая прибыль сверх оплаты труда
  laborCostRub: number;       // Оплата труда мастера
  taxAmountRub: number;       // Сумма налога для приложения «Мой налог»
  effectiveMarginPct: number; // Реальная эффективная маржинальность
  pricePerKgRub: number;
}

export function simulateProfit(
  input: ProfitSimulatorInput,
  baseWeightKg: number = 2.0
): ProfitSimulatorResult {
  const taxRate = input.isNpdTaxEnabled ? (input.isB2BClient ? 0.06 : 0.04) : 0.0;
  const laborCostRub = Number((input.laborHours * input.hourlyRateRub).toFixed(2));
  const totalBaseCost = input.costPrimeRub + laborCostRub;

  // Защита от деления на ноль и отрицательного знаменателя
  const targetMarginRatio = input.targetMarginPct / 100;
  const denominator = Math.max(0.1, 1 - targetMarginRatio - taxRate);

  const rawRetailPrice = totalBaseCost / denominator;
  // Кондитерское округление до 50 ₽ вверх
  const retailPrice = Math.ceil(rawRetailPrice / 50) * 50;

  const taxAmountRub = Number((retailPrice * taxRate).toFixed(2));
  const netPocketIncomeRub = Number(
    (retailPrice - input.costPrimeRub - taxAmountRub).toFixed(2)
  );
  const pureEntrepreneurProfitRub = Number(
    (netPocketIncomeRub - laborCostRub).toFixed(2)
  );

  const effectiveMarginPct = Math.round((netPocketIncomeRub / retailPrice) * 100);
  const pricePerKgRub = Number((retailPrice / Math.max(0.1, baseWeightKg)).toFixed(2));

  return {
    recommendedRetailPriceRub: retailPrice,
    netPocketIncomeRub,
    pureEntrepreneurProfitRub,
    laborCostRub,
    taxAmountRub,
    effectiveMarginPct,
    pricePerKgRub,
  };
}
```

### 2.3. UI компонент Sticky Profit Footer (`src/ui/StickyProfitFooter.tsx`)

```typescript
import React from 'react';
import { View, Text, Switch, Pressable } from 'react-native';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';
import { ProfitSimulatorResult } from '@/core/services/profit-simulator';

interface StickyProfitFooterProps {
  marginPct: number;
  onMarginChange: (margin: number) => void;
  isNpdEnabled: boolean;
  onNpdToggle: (enabled: boolean) => void;
  result: ProfitSimulatorResult;
  onSaveQuotePress: () => void;
}

export const StickyProfitFooter: React.FC<StickyProfitFooterProps> = ({
  marginPct,
  onMarginChange,
  isNpdEnabled,
  onNpdToggle,
  result,
  onSaveQuotePress,
}) => {
  const handleSliderChange = (val: number) => {
    const rounded = Math.round(val / 5) * 5;
    if (rounded !== marginPct) {
      if (rounded === 40 || rounded === 50 || rounded === 60) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        Haptics.selectionAsync();
      }
      onMarginChange(rounded);
    }
  };

  return (
    <View className="bg-kitchen-surface border-t border-kitchen-cardBorder px-4 pt-3 pb-6 shadow-lg">
      {/* Слайдер маржи и переключатель налога НПД */}
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-1 mr-4">
          <View className="flex-row justify-between items-center mb-1">
            <Text className="text-xs font-bold text-kitchen-textSecondary uppercase tracking-wider">
              Желаемая маржа:
            </Text>
            <Text className="text-sm font-bold text-amber-700">{marginPct}%</Text>
          </View>
          <Slider
            style={{ width: '100%', height: 40 }}
            minimumValue={30}
            maximumValue={70}
            step={5}
            value={marginPct}
            onValueChange={handleSliderChange}
            minimumTrackTintColor="#D97706"
            maximumTrackTintColor="#E5E7EB"
            thumbTintColor="#D97706"
          />
        </View>

        {/* Переключатель налога */}
        <View className="items-end">
          <Text className="text-xs font-bold text-kitchen-textSecondary mb-1">
            Налог НПД (4%)
          </Text>
          <Switch
            value={isNpdEnabled}
            onValueChange={(val) => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onNpdToggle(val);
            }}
            trackColor={{ false: '#D1D5DB', true: '#15803D' }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Финансовый индикатор «Единый чек» */}
      <View className="bg-gray-50 rounded-2xl p-3 border border-gray-200 mb-3">
        <View className="flex-row justify-between items-baseline mb-1">
          <Text className="text-xs font-bold text-kitchen-textSecondary uppercase">
            Цена для клиента:
          </Text>
          <Text className="text-2xl font-black text-kitchen-textPrimary">
            {result.recommendedRetailPriceRub.toLocaleString('ru-RU')} ₽
          </Text>
        </View>

        <View className="flex-row justify-between items-baseline">
          <Text className="text-sm font-bold text-kitchen-profitGreen">
            💰 В карман (чистая прибыль):
          </Text>
          <Text className="text-xl font-black text-kitchen-profitGreen">
            {result.netPocketIncomeRub.toLocaleString('ru-RU')} ₽
          </Text>
        </View>

        <View className="flex-row justify-between mt-1 pt-1 border-t border-gray-200">
          <Text className="text-[11px] text-kitchen-textSecondary">
            {isNpdEnabled ? `в т.ч. налог НПД: ${result.taxAmountRub} ₽` : 'налог не учтен'}
          </Text>
          <Text className="text-[11px] font-semibold text-kitchen-textSecondary">
            {result.pricePerKgRub} ₽/кг
          </Text>
        </View>
      </View>

      {/* Большая кнопка сохранения сметы */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onSaveQuotePress();
        }}
        className="min-h-[56px] bg-amber-600 active:bg-amber-700 rounded-2xl items-center justify-center shadow-md"
        accessibilityRole="button"
        accessibilityLabel="Зафиксировать и сформировать смету"
      >
        <Text className="text-white text-base font-bold">
          Зафиксировать смету ({result.recommendedRetailPriceRub} ₽)
        </Text>
      </Pressable>
    </View>
  );
};
```

---

## 3. Пошаговый план реализации

1. **Шаг 1: Создание сервиса `profit-simulator.ts`**
   - Реализовать функцию `simulateProfit` с поддержкой ставок налога 0%, 4%, 6% и округлением цены до 50 ₽.
2. **Шаг 2: Реализация UI компонента `StickyProfitFooter.tsx`**
   - Настроить плавный слайдер маржи с шагом 5% и тактильным откликом Haptics на круглых значениях.
   - Оформить контрастный блок индикатора прибыли «В карман» насыщенным зеленым цветом WCAG AAA.
3. **Шаг 3: Интеграция футера в экран калькулятора (`app/(tabs)/calculator.tsx`)**
   - Закрепить компонент в нижней части экрана с учетом нижнего отступа Safe Area.
   - Реактивно пересчитывать финансовые показатели при любых изменениях веса, слоев десерта или времени работы.
4. **Шаг 4: Запись расчетных значений в таблицу `desserts`**
   - При сохранении десерта записывать поля: `target_margin_percent`, `tax_rate_percent`, `recommended_selling_price_rub`, `selling_price_per_kg_rub`, `net_profit_rub`, `pocket_income_rub`.
5. **Шаг 5: Передача сметы в модуль генерации СБП QR и цитаты**
   - Связать рассчитанную розничную стоимость с модулем графической сметы (VF-009) и генерацией задатка 50% (VF-010).

---

## 4. Граничные случаи и обработка ошибок (Edge Cases)

* **EC-1: Недопустимая комбинация маржи и налога ($\ge 100\%$):** Если маржа 95% и налог 6% (знаменатель $\le 0$), защитный оператор `Math.max(0.1, 1 - targetMarginRatio - taxRate)` предотвращает отрицательные цены и деление на ноль. В схеме SQLite действует ограничение `CHECK (target_margin_percent + tax_rate_percent < 100)`.
* **EC-2: Отключение налога самозанятого:** При выключении свитча налог приравнивается к 0 ₽, вся разница переходит в чистый доход мастера.
* **EC-3: Округление до 50 ₽ вверх:** Если расчетная цена получается 3 812 ₽, калькулятор выдает 3 850 ₽, сохраняя коммерческую эстетику кондитерских прайс-листов.
* **EC-4: Корпоративный заказ (B2B):** При переключении типа клиента на юрлицо ставка налога автоматически повышается до 6%, защищая чистую прибыль мастера от повышенного налога.

---

## 5. Критерии приемки (Acceptance Criteria) и Definition of Done

### Критерии приемки:
* **AC-1:** Слайдер маржи плавно регулирует значение в диапазоне от 30% до 70% с шагом 5%.
* **AC-2:** При изменении положения слайдера пересчет цены клиента и дохода «В карман» происходит мгновенно ($<16$ мс, 60 FPS).
* **AC-3:** Рекомендованная цена клиенту строго округляется до 50 ₽ вверх (`Math.ceil(raw / 50) * 50`).
* **AC-4:** Переключатель налога НПД корректно включает и исключает 4% налог из расчетов.
* **AC-5:** Нижний блок Sticky Profit Footer надежно закреплен на экране и имеет тач-таргеты кнопок $\ge 56$ dp.
* **AC-6:** В таблице `desserts` сохраняются все финансовые метрики, включая `pocket_income_rub` и `net_profit_rub`.

### Definition of Done (DoD):
1. Модуль `profit-simulator.ts` покрыт юнит-тестами с проверкой формул и граничных значений.
2. Компонент `StickyProfitFooter` протестирован на устройствах с разными разрешениями экрана.
3. Документ утвержден и синхронизирован со спецификацией VF-006.
