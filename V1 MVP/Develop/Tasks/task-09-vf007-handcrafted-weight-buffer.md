# Task 09: Implementation of Handcrafted Artisanal Weight Tolerance Buffer (VF-007)

> **Статус:** 📋 Готово к реализации  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks  
> **Связанная фича:** [VF-007: Handcrafted Weight Buffer (±150 g)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md)  
> **Целевые экраны:**  
> * [Screen 3: Калькулятор десерта («Единый чек»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * [Screen 4: Календарь заказов и дедлайнов](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> * [Screen 5.2: Генератор сметы Max (PNG)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  
> **Связанные таблицы БД:**  
> * [`desserts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/05-desserts.md)  
> * [`orders`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/07-orders.md)  
> **Назначение:** Реализация технологического буфера ручной работы ($\pm 150$ г) в калькуляторе десертов, юридическая защита кондитера в сметах и автоматический пересчет доплаты по фактическому весу при выдаче торта.

---

## 1. Цель задачи и бизнес-ценность

В крафтовом кондитерском производстве невозможно попасть в вес торта с точностью до грамма. Кондитер сталкивается с двумя рисками:
1. **Перевес (+250 г):** Клиент отказывается доплачивать за незаказанный вес, кондитер дарит 400–600 ₽ на ягодах и маскарпоне себе в убыток.
2. **Недовес (-80 г):** Клиент взвешивает торт дома на весах, устраивает скандал в мессенджере и требует скидку.

**Идеальный конечный результат (ИКР):**
- В калькуляторе десерта закладывается страховой буфер по сырью ($+5\%$) для защиты маржи мастера.
- В карточке и смете Max ([VF-009](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)) автоматически фиксируется юридически прозрачный дисклеймер: *«Вес изделия: 2.0 кг (допустимая ручная погрешность $\pm 150$ г без изменения стоимости)»*.
- В календаре заказов ([Screen 4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)) при передаче торта предусмотрено поле «Фактический вес на весах», которое автоматически пересчитывает остаток к доплате с учетом уже внесенного задатка.

---

## 2. Архитектурное решение

### 2.1. Алгоритмическая модель весового буфера

```typescript
// src/core/services/weight-buffer.ts

export interface WeightBufferSettings {
  targetWeightKg: number;
  toleranceGrams: number;       // Дефолт: 150 г (чипы 100 / 150 / 200)
  safetyCostMarginPct: number;  // 5% страховка себестоимости по сырью
  pricePerKgRub: number;
  fixedDecorRub: number;
  depositPaidRub: number;
}

export interface WeightToleranceSummary {
  minWeightKg: number;
  maxWeightKg: number;
  displayToleranceText: string;
  costEvaluationWeightKg: number;
}

export interface ActualWeightHandoverResult {
  actualWeightKg: number;
  weightDeltaGrams: number;
  isWithinTolerance: boolean;
  finalRecalculatedTotalRub: number;
  remainingBalanceRub: number;
}

/** Расчет диапазонов допустимого веса и страховой массы сырья */
export function computeWeightToleranceSummary(
  targetWeightKg: number,
  toleranceGrams: number = 150,
  safetyCostMarginPct: number = 5.0
): WeightToleranceSummary {
  const toleranceKg = toleranceGrams / 1000;
  const minWeightKg = Math.max(0.1, Number((targetWeightKg - toleranceKg).toFixed(3)));
  const maxWeightKg = Number((targetWeightKg + toleranceKg).toFixed(3));
  const costEvaluationWeightKg = Number((targetWeightKg * (1 + safetyCostMarginPct / 100)).toFixed(3));

  return {
    minWeightKg,
    maxWeightKg,
    displayToleranceText: `Вес: ${targetWeightKg.toFixed(1)} кг (±${toleranceGrams} г без доплаты)`,
    costEvaluationWeightKg,
  };
}

/** 
 * Расчет финального чека при передаче торта на весах.
 * Если фактический вес уложился в буфер — стоимость фиксирована по смете.
 * Если перевес превысил буфер — пересчет доплаты по согласованной цене за 1 кг.
 */
export function calculateHandoverBalance(
  agreedPriceRub: number,
  depositPaidRub: number,
  targetWeightKg: number,
  actualWeightKg: number,
  toleranceGrams: number = 150,
  pricePerKgRub?: number
): ActualWeightHandoverResult {
  const toleranceKg = toleranceGrams / 1000;
  const weightDeltaGrams = Math.round((actualWeightKg - targetWeightKg) * 1000);
  const isWithinTolerance = Math.abs(weightDeltaGrams) <= toleranceGrams;

  let finalRecalculatedTotalRub = agreedPriceRub;

  // Если превышен верхний допуск и кондитер активировал пересчет перевеса:
  if (!isWithinTolerance && weightDeltaGrams > toleranceGrams && pricePerKgRub && pricePerKgRub > 0) {
    const billableExcessKg = (weightDeltaGrams - toleranceGrams) / 1000;
    finalRecalculatedTotalRub = agreedPriceRub + Math.round(billableExcessKg * pricePerKgRub);
  }

  const remainingBalanceRub = Math.max(0, finalRecalculatedTotalRub - depositPaidRub);

  return {
    actualWeightKg,
    weightDeltaGrams,
    isWithinTolerance,
    finalRecalculatedTotalRub,
    remainingBalanceRub,
  };
}
```

### 2.2. Изменения в схеме данных SQLite (Drizzle ORM)

В таблице [`desserts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/05-desserts.md):
- `weight_buffer_g`: `real('weight_buffer_g').notNull().default(150.0)` — настраиваемый буфер (100, 150, 200 г).

В таблице [`orders`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/07-orders.md):
- `cake_weight_kg`: целевой вес изделия при заказе;
- Добавление поля `actual_weight_kg`: `real('actual_weight_kg')` — фактический вес готового изделия при взвешивании на выдаче;
- `final_payment_rub`: итоговая сумма доплаты, внесенная клиентом при получении.

---

## 3. Пошаговый план реализации

### Шаг 1: Сервисный модуль весового буфера
- Создать файл `src/core/services/weight-buffer.ts`.
- Реализовать чистые функции `computeWeightToleranceSummary` и `calculateHandoverBalance`.
- Покрыть unit-тестами граничные условия (2.0 кг при 2.12 кг, 2.0 кг при 2.35 кг, 1.90 кг).

### Шаг 2: Интеграция в Калькулятор десерта (Screen 3)
- В `app/(tabs)/desserts.tsx` добавить блок выбора весового допуска рядом с полем базового веса.
- Разместить горизонтальные чипы выбора допуска:
  `[ ±100 г ]  [ ● ±150 г (Стандарт) ]  [ ±200 г (Ярусный) ]` с тач-таргетами $\ge 48$ dp.
- При расчете себестоимости использовать $M_{\text{calc\_cost}} = M_{\text{target}} \times 1.05$.

### Шаг 3: Отображение в генераторе графической сметы Max (Screen 5.2)
- В карточке заказа `src/components/quote/QuoteCardView.tsx` отображать строку с иконкой весов:
  `⚖️ Вес изделия: 2.0 кг (допустимое ручное отклонение ±150 г)`
- В нижнем блоке мелким кеглем выводить юридический дисклеймер крафтового производства.

### Шаг 4: Модальное окно передачи заказа в Календаре (Screen 4)
- В `app/(tabs)/orders.tsx` при клике на заказ в статусе `ready` («Готов к выдаче») открывать модальный лист:
  - Инпут «Фактический вес на весах (г)»;
  - Индикатор соответствия: зеленый бейдж `В пределах нормы (±150 г)` или оранжевый `Перевес +250 г`;
  - Автоматический расчет строки `Остаток к доплате: 1 925 ₽` (Итого минус Задаток);
  - Кнопка `[ Заказ выдан и оплачен (1 925 ₽) ]` с тач-таргетом 56 dp.
- Сохранение `actual_weight_kg` и `final_payment_rub` в SQLite с переводом статуса заказа в `delivered`.

---

## 4. Граничные случаи (Edge Cases)

1. **Экстремальный перевес (> +500 г):** Мастер ошибся с пропиткой. Система подсвечивает предупреждающий алерт: *«Перевес +520 г превышает технологический допуск. Рекомендуется согласовать доплату с клиентом»*.
2. **Недовес ниже порога (< -150 г):** Если вес торта 1.80 кг при норме 2.0 кг, калькулятор предлагает сделать скидку пропорционально недостающему весу, защищая кондитера от претензий Роспотребнадзора.
3. **Штучные десерты (Капкейки, Бенто, Моти):** Для категории `bento` допуск автоматически переключается на $\pm 50$ г, для капкейков буфер граммов скрывается (расчет поштучный).

---

## 5. Критерии приемки (Acceptance Criteria)

- **AC-1:** Для всех новых тортов в калькуляторе весовой буфер по умолчанию равен $\pm 150$ г.
- **AC-2:** При экспорте сметы в PNG [VF-009](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md) строка веса содержит обязательное указание допуска $\pm 150$ г.
- **AC-3:** Себестоимость сырья включает 5% технологический запас ($K_{\text{safety}} = 1.05$).
- **AC-4:** В календаре заказов при вводе фактического веса готового изделия доплата пересчитывается мгновенно ($<5$ мс) с вычетом задатка.

---

## 6. Definition of Done (DoD)

- [ ] Модуль `weight-buffer.ts` написан на TypeScript со строгой типизацией.
- [ ] Покрыт юнит-тестами с 100% прохождением граничных случаев.
- [ ] Проверена визуальная верстка чипов и модального окна выдачи на Android ($\ge 48$ dp).
- [ ] База данных корректно сохраняет фактический вес в SQLite без потери целостности.
- [ ] Соответствует NFR по отзывчивости интерфейса ($<35$ мс).
