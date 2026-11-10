# Регламент принципа DRY и повторного использования кода (AI Docs)

> **Статус:** ✅ Утвержденный общесистемный стандарт разработки  
> **Дата:** Октябрь 2026  
> **Раздел:** Rules / Инженерные стандарты экосистемы BakeCost Pro  
> **Назначение:** Обязательные стандарты применения принципа DRY (*Don't Repeat Yourself*), предотвращения дублирования бизнес-логики, единого источника правды для моделей данных (Single Source of Truth), переиспользования компонентов Kitchen UI, хуков и чистых калькуляторов в `AI Docs/Develop`.

---

## 1. Единый источник правды для данных (Single Source of Truth)

База данных SQLite (`expo-sqlite`) и схемы таблиц Drizzle ORM в `src/db/schema/` являются **единственным источником правды** для структуры сущностей.

* **Запрет ручных интерфейсов:** Запрещено вручную объявлять параллельные `interface Ingredient` или `type OrderDTO`.
* **Вывод типов из Drizzle-схем:**
  ```typescript
  export const ingredients = sqliteTable("ingredients", {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    costPerUnitKopecks: integer("cost_per_unit_kopecks").notNull(),
    unit: text("unit").$type<"g" | "ml" | "pcs">().notNull(),
    shrinkageRatio: real("shrinkage_ratio").default(0.1).notNull(), // 10% упёк
    updatedAt: text("updated_at").notNull(),
  });

  export type Ingredient = typeof ingredients.$inferSelect;
  export type NewIngredient = typeof ingredients.$inferInsert;
  ```
* **Валидация пользовательского ввода:** Схемы ввода строятся на Zod, типы выводятся через `z.infer<typeof schema>`. Запрещено создавать отдельные дублирующие интерфейсы под формы.

---

## 2. Централизация расчетного ядра (`src/core/calculators/`)

Все кулинарные и финансовые формулы обязаны быть изолированы в чистых модулях без зависимостей от React/UI.

### 2.1. Запрет инлайн-математики в экранах
```typescript
// ❌ ЗАПРЕЩЕНО (Инлайн-расчет в TSX):
const price = grams * (cost / packGrams) * 1.1 + 280;

// ✅ ОБЯЗАТЕЛЬНО (Чистая функция ядра):
import { calculateComponentCost } from "@/core/calculators/cost";
const price = calculateComponentCost({ grams, cost, packGrams, shrinkageRatio: 0.1, boxCost: 280 });
```

### 2.2. Реестр обязательных калькуляторов
1. `src/core/calculators/currency.ts`:
   * `roundCurrency(val: number): number` — защита от аномалий IEEE 754 ($0.1 + 0.2$);
   * `formatRub(rub: number): string` — форматирование с неразрывным пробелом (`\u00A0 ₽`);
   * `kopecksToRub()` и `rubToKopecks()`.
2. `src/core/calculators/pan-scaler.ts`:
   * Формула пересчета диаметра и высоты формы:
     $$K = \left(\frac{D_{\text{новая}}}{D_{\text{исходная}}}\right)^2 \times \frac{H_{\text{новая}}}{H_{\text{исходная}}}$$
3. `src/core/calculators/shrinkage.ts`:
   * Учет упёка ($10\%$) и технологической срезки бисквита ($12\%$).
4. `src/core/calculators/pricing-margin.ts`:
   * Налог самозанятого (НПД $4\% / 6\%$), упаковка ($280$ ₽), чистая маржа и рекомендуемая розничная цена.
5. `src/core/calculators/dates.ts`:
   * Работа с дедлайнами и датами заказов через **`dayjs`** (локаль `ru`).

> [!TIP]
> Все модули ядра имеют **100% покрытие unit-тестами в Vitest**.

---

## 3. Kitchen UI Kit и кастомные хуки

1. **Kitchen UI Kit (`src/components/ui/`):**
   * Минимальный тач-таргет $\ge 48 \times 48$ dp (высота 56 dp) с тактильным откликом `expo-haptics`.
   * Единые компоненты: `KitchenButton`, `NumberStepper`, `CostSummaryCard`.
   * Семантические дизайн-токены в `tailwind.config.ts` (`bg-kitchen-surface`, `text-kitchen-primary`).
2. **Кастомные React-хуки (`src/hooks/`):**
   * `useRecipeCost(recipeId)` — загрузка ингредиентов и реактивный пересчет через Zustand;
   * `useOfflineOrders(statusFilter)` — выборка и сортировка заказов по дедлайну;
   * `useKeepAwakeKitchen(isActive)` — управление `expo-keep-awake` с очисткой в `useEffect`.

---

## 4. Баланс DRY vs WET (Правило трех повторений)

> [!WARNING]
> Не создавайте искусственные абстракции с десятками условий. Применяйте **Правило трех повторений (Rule of Three)**: код абстрагируется только при третьем появлении аналогичной задачи по одной и той же бизнес-причине. Если сценарии разные (карточка повара vs смета клиента) — сохраняйте два изолированных компонента.

---

## 5. Чеклист проверки DRY для AI-ассистента

- [ ] Модели и типы выведены напрямую из Drizzle/Zod, без ручных дублей.
- [ ] Все вычисления (упёк $10\%$, срезка $12\%$, коробка $280$ ₽, НПД, формы) вынесены в `src/core/calculators/`.
- [ ] Округление цен использует `roundCurrency()`, форматирование — `formatRub()`.
- [ ] Интерактивные элементы соответствуют тач-таргету $\ge 48$ dp из Kitchen UI Kit.
- [ ] Работа с датами дедлайнов идет строго через `dayjs` (локаль `ru`).
- [ ] Повторяющаяся логика выборок БД или стейта вынесена в специализированный хук.
