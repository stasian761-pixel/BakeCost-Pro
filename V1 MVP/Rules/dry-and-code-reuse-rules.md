# Регламент принципа DRY и повторного использования кода (V1 MVP)

> **Статус:** ✅ Утвержденный регламент разработки V1 MVP  
> **Дата:** Октябрь 2026  
> **Раздел:** Rules / Инженерные стандарты V1 MVP  
> **Назначение:** Обязательные стандарты применения принципа DRY (*Don't Repeat Yourself*), централизации расчетных формул, единого источника правды для моделей данных и переиспользования Kitchen UI компонентов для фокусного ядра V1 MVP ([`VF-01` — `VF-12`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md), 5 экранов Kitchen UI).

---

## 1. Контекст V1 MVP: Точность без технического долга

В сжатые сроки разработки V1 MVP (3–5 дней) копипаста формул и стилей категорически запрещена:
* Любая ошибка в расчете себестоимости, скопированная между экранами, разрушит доверие 15 кондитеров тестовой группы.
* Принцип DRY обеспечивает **безупречную точность расчетов при компактной кодовой базе**.

---

## 2. Единый источник правды для моделей данных (Drizzle ORM)

В V1 MVP используются 4 основные сущности: `Ingredient`, `Dessert`, `Order`, `ClientQuote`.

* **Запрет ручных интерфейсов:** Запрещено дублировать `interface Ingredient` или `type OrderDTO` в экранах.
* **Вывод типов из Drizzle-схем (`src/db/schema/`):**
  ```typescript
  export const ingredients = sqliteTable("ingredients", {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    purchasePriceKopecks: integer("purchase_price_kopecks").notNull(),
    packageGrams: real("package_grams").notNull(),
    shrinkageRatio: real("shrinkage_ratio").default(0.1).notNull(), // 10% упёк
    updatedAt: text("updated_at").notNull(),
  });

  export type Ingredient = typeof ingredients.$inferSelect;
  export type NewIngredient = typeof ingredients.$inferInsert;
  ```
* **Валидация форм:** Схемы ввода строятся на Zod, типы выводятся через `z.infer<typeof schema>`.

---

## 3. Централизация расчетного ядра (`src/core/calculators/`)

Все математические вычисления изолируются в чистых модулях без зависимостей от React/UI.

### 3.1. Запрет инлайн-математики в экранах
```typescript
// ❌ ЗАПРЕЩЕНО:
const cost = (weight / 1000) * pricePerKg * 1.1 + 280;

// ✅ ОБЯЗАТЕЛЬНО:
import { calculatePortionCost } from "@/core/calculators/cost";
const cost = calculatePortionCost({ weightGrams: weight, pricePerKg, includeBox: true });
```

### 3.2. Реестр калькуляторов ядра
1. `src/core/calculators/currency.ts`:
   * `roundCurrency(val: number): number` — защита от IEEE 754 ($0.1 + 0.2$);
   * `formatRub(rub: number): string` — форматирование с неразрывным пробелом (`\u00A0 ₽`).
2. `src/core/calculators/pan-scaler.ts`:
   * Формула пересчета диаметра формы: $K = (D_2 / D_1)^2$.
3. `src/core/calculators/shrinkage.ts`:
   * Учет упёка ($10\%$) и технологической срезки бисквита ($12\%$).
4. `src/core/calculators/margin.ts`:
   * Налог самозанятого (НПД $4\% / 6\%$), коробка $280$ ₽, расчет чистой маржи.
5. `src/core/calculators/dates.ts`:
   * Дедлайны заказов через **`dayjs`** (локаль `ru`).

> [!TIP]
> Калькуляторы ядра покрываются юнит-тестами в Vitest на 100%. В экранах используются готовые чистые функции.

---

## 4. Kitchen UI Kit и кастомные хуки

1. **Кнопка с нормативным тач-таргетом (`KitchenButton.tsx`):**
   * Минимальный размер $\ge 48 \times 48$ dp (высота 56 dp), виброотклик `expo-haptics`.
2. **Степпер изменения веса (`WeightStepper.tsx`):**
   * Крупные кнопки `+` и `-` для пальцев в муке (шаг 10 г, 50 г, 100 г).
3. **Строка затрат (`CostRow.tsx`):**
   * Единая верстка статьи расходов (сырье, упаковка, налог) с форматированием рублей.
4. **Кастомные хуки (`src/hooks/`):**
   * `usePantryIngredients()` — выборка сырья с кэшированием;
   * `useRecipeRecalculator(dessertId)` — каскадный пересчет в Zustand ($<35$ мс);
   * `useOrderCountdown(deliveryDate)` — расчет остатка времени на базе `dayjs`.

---

## 5. Баланс DRY vs KISS (Защита от оверинжиниринга)

> [!WARNING]
> Не создавайте универсальные мега-компоненты с десятками флагов. DRY в V1 MVP применяется к **математике, моделям данных и базовым кнопкам**. Если два экрана имеют разный флоу — пишите два простых экрана.

---

## 6. Чеклист проверки DRY для V1 MVP

- [ ] Модели взяты напрямую из Drizzle schema, без ручных дублей интерфейсов.
- [ ] Все формулы (упёк $10\%$, срезка $12\%$, коробка $280$ ₽, НПД, пересчет формы) вынесены в `src/core/calculators/`.
- [ ] Округление цен использует `roundCurrency()`, форматирование — `formatRub()`.
- [ ] Тач-таргеты интерактивных элементов $\ge 48$ dp из Kitchen UI Kit.
- [ ] Работа с датами дедлайнов идет строго через `dayjs` (локаль `ru`).
- [ ] Инлайн-математика в JSX/TSX отсутствует.
