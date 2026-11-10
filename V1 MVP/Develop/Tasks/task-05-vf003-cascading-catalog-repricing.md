# Task 05: Cascading Reactive Cost Repricing & Order Price Protection Guard

> **Статус:** Утверждено  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks (V1 MVP)  
> **Назначение:** Реализация фичи VF-003 (Каскадный реактивный пересчет себестоимости) — транзакционный пересчет себестоимости полуфабрикатов и каталога десертов менее чем за 35 мс на 50 позиций, фиксация предыдущей себестоимости для индикации инфляции и полная защита замороженных цен в принятых заказах (Order Price Protection Guard).  
> **Связанные документы:**  
> * 📄 [Спецификация фичи: Features/VF-003-cascading-catalog-repricing.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)  
> * 📄 [Спецификация desserts: Develop/Data Base/05-desserts.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/05-desserts.md)  
> * 📄 [Спецификация orders: Develop/Data Base/07-orders.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/07-orders.md)  
> * 📄 [Экран «Кладовая»: Screens/pantry-catalog-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md)  
> * 📄 [Экран заказов: Screens/orders-calendar-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> * 📄 [Требования производительности: Non-functional-Requirements/performance.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/performance.md)  

---

## 1. Цель и бизнес-контекст задачи

### 1.1. Назначение
Решить острую проблему галопирующей продуктовой инфляции (рост цен на сливочное масло на +35% за квартал, подорожание шоколада и сливок). В условиях ведения расчетов в тетрадях или Excel кондитер не успевает обновлять 25 технологических карт и продает десерты по старым расчетам, теряя прибыль.

### 1.2. Защита клиентских договоренностей (Order Price Protection Guard)
Критический риск любого автоматического пересчета: **если бездумно обновить цены во всей базе, изменится стоимость в уже согласованных заказах!** Клиент договорился зафиксировать торт за 3 850 ₽, внес предоплату 50%, а в день выдачи кондитер видит пересчитанную сумму 4 050 ₽. Это разрушает доверие и ведет к скандалам.

### 1.3. Идеальный конечный результат (ИКР)
1. **Контур каталога:** При обновлении цены в «Кладовой» себестоимость всех связанных десертов пересчитывается за $<35$ мс с сохранением истории: **«Было: 1 820 ₽ ➔ Стало: 1 892 ₽ (+72 ₽)»**.
2. **Контур заказов:** Согласованная цена заказа `agreed_price_rub` и себестоимость на момент бронирования `cost_price_snapshot_rub` **никогда не изменяются**. В карточке заказа выводится честный индикатор влияния инфляции: *«В заказе #1042 зафиксирована цена 3 850 ₽. Сырье подорожало на +72 ₽. Ваша чистая прибыль: 1 778 ₽ вместо 1 850 ₽»*.

---

## 2. Архитектурное решение и техническая спецификация

### 2.1. Математическая модель каскадного пересчета
При изменении цены сырья $k$ с $U_{k, \text{old}}$ на $U_{k, \text{new}}$:
* **Дельта единицы сырья:** $\Delta U_k = U_{k, \text{new}} - U_{k, \text{old}}$ (₽/г или ₽/мл).
* **Пересчет полуфабриката $j$:**
  $$C_{\text{sub}, j}^{\text{new}} = C_{\text{sub}, j}^{\text{old}} + Q_{j, k} \times \Delta U_k$$
  $$\text{cost\_per\_100g}_j^{\text{new}} = \frac{C_{\text{sub}, j}^{\text{new}}}{\text{output\_net\_weight}_j} \times 100$$
* **Пересчет десерта $D$:**
  $$\Delta C_D = \sum_{\text{layers}} \Delta C_{\text{layer}} + \sum_{\text{direct}} Q_{\text{direct}, k} \times \Delta U_k$$
  $$C_{\text{dessert}}^{\text{new}} = C_{\text{dessert}}^{\text{old}} + \Delta C_D$$
  $$P_{\text{retail}}^{\text{new}} = \text{Math.ceil}\left(\frac{C_{\text{dessert}}^{\text{new}} + C_{\text{packaging}} + C_{\text{labor}} + C_{\text{overhead}}}{1 - \frac{\text{Margin}}{100} - \frac{\text{Tax}}{100}} \Bigg/ 50\right) \times 50$$

### 2.2. Исполняемый транзакционный движок (`src/core/services/cascading-repricing.ts`)

```typescript
import { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { eq, sql, inArray } from 'drizzle-orm';
import {
  ingredients,
  subRecipes,
  subRecipeItems,
  desserts,
  dessertComponents,
} from '@/core/database/schema';

export interface RepriceSummary {
  ingredientId: string;
  ingredientName: string;
  oldUnitCost: number;
  newUnitCost: number;
  updatedSubRecipesCount: number;
  updatedDessertsCount: number;
  maxDeltaRub: number;
  executionTimeMs: number;
}

export async function updateIngredientPriceAndCascade(
  db: ExpoSQLiteDatabase,
  ingredientId: string,
  newPackagePriceRub: number
): Promise<RepriceSummary> {
  const startTime = Date.now();

  return await db.transaction(async (tx) => {
    // 1. Извлекаем текущие параметры ингредиента
    const targetIng = await tx
      .select()
      .from(ingredients)
      .where(eq(ingredients.id, ingredientId))
      .get();

    if (!targetIng) {
      throw new Error(`[Reprice] Ингредиент с ID ${ingredientId} не найден.`);
    }

    const oldUnitCost = targetIng.costPerUnit;
    const newUnitCost = Number(
      (newPackagePriceRub / targetIng.packageWeightOrQuantity).toFixed(4)
    );
    const unitDelta = newUnitCost - oldUnitCost;

    const nowIso = new Date().toISOString();

    // 2. Обновляем цену пачки и цену за единицу в Кладовой
    await tx
      .update(ingredients)
      .set({
        packagePriceRub: newPackagePriceRub,
        costPerUnit: newUnitCost,
        updatedAt: nowIso,
      })
      .where(eq(ingredients.id, ingredientId));

    if (Math.abs(unitDelta) < 0.0001) {
      return {
        ingredientId,
        ingredientName: targetIng.name,
        oldUnitCost,
        newUnitCost,
        updatedSubRecipesCount: 0,
        updatedDessertsCount: 0,
        maxDeltaRub: 0,
        executionTimeMs: Date.now() - startTime,
      };
    }

    // 3. Обновляем строки sub_recipe_items и пересчитываем полуфабрикаты
    const affectedItems = await tx
      .select({
        subRecipeId: subRecipeItems.subRecipeId,
        grossWeightG: subRecipeItems.grossWeightG,
      })
      .from(subRecipeItems)
      .where(eq(subRecipeItems.ingredientId, ingredientId));

    const affectedSubRecipeIds = Array.from(new Set(affectedItems.map((i) => i.subRecipeId)));

    if (affectedSubRecipeIds.length > 0) {
      // Обновляем computed_cost_rub в позициях рецептур
      await tx.run(sql`
        UPDATE sub_recipe_items
        SET computed_cost_rub = ROUND(gross_weight_g * ${newUnitCost}, 2),
            updated_at = ${nowIso}
        WHERE ingredient_id = ${ingredientId}
      `);

      // Пересчитываем итоговую себестоимость полуфабрикатов и cost_per_100g
      await tx.run(sql`
        UPDATE sub_recipes
        SET computed_cost_rub = (
              SELECT ROUND(SUM(computed_cost_rub), 2)
              FROM sub_recipe_items
              WHERE sub_recipe_items.sub_recipe_id = sub_recipes.id
            ),
            cost_per_100g_rub = (
              SELECT ROUND((SUM(computed_cost_rub) / output_net_weight_g) * 100, 2)
              FROM sub_recipe_items
              WHERE sub_recipe_items.sub_recipe_id = sub_recipes.id
            ),
            updated_at = ${nowIso}
        WHERE id IN (${sql.join(affectedSubRecipeIds.map((id) => sql`${id}`), sql`, `)})
      `);
    }

    // 4. Обновляем компоненты десертов (и полуфабрикаты, и прямое сырье)
    // 4.1. Прямые ингредиенты в dessert_components
    await tx.run(sql`
      UPDATE dessert_components
      SET computed_cost_rub = ROUND(quantity_g_or_units * ${newUnitCost}, 2),
          updated_at = ${nowIso}
      WHERE ingredient_id = ${ingredientId}
    `);

    // 4.2. Слои полуфабрикатов в dessert_components
    if (affectedSubRecipeIds.length > 0) {
      await tx.run(sql`
        UPDATE dessert_components
        SET computed_cost_rub = (
              SELECT ROUND((sr.cost_per_100g_rub / 100) * dessert_components.quantity_g_or_units, 2)
              FROM sub_recipes sr
              WHERE sr.id = dessert_components.sub_recipe_id
            ),
            updated_at = ${nowIso}
        WHERE sub_recipe_id IN (${sql.join(affectedSubRecipeIds.map((id) => sql`${id}`), sql`, `)})
      `);
    }

    // 5. Находим все десерты, затронутые напрямую или через полуфабрикаты
    const affectedDessertRows = await tx.all<{ id: string; oldCost: number }>(sql`
      SELECT DISTINCT d.id, d.calculated_cost_price_rub as oldCost
      FROM desserts d
      JOIN dessert_components dc ON dc.dessert_id = d.id
      WHERE dc.ingredient_id = ${ingredientId}
         OR dc.sub_recipe_id IN (
              SELECT sub_recipe_id FROM sub_recipe_items WHERE ingredient_id = ${ingredientId}
            )
    `);

    let maxDeltaRub = 0;

    for (const d of affectedDessertRows) {
      // Суммируем актуальную стоимость всех слоев
      const compSumRow = await tx.get<{ totalCost: number }>(sql`
        SELECT ROUND(SUM(computed_cost_rub), 2) as totalCost
        FROM dessert_components
        WHERE dessert_id = ${d.id}
      `);

      const rawIngredientsCost = compSumRow?.totalCost ?? 0;

      // Получаем фиксированные параметры десерта (упаковка, труд, наценка, налог)
      const currentD = await tx
        .select({
          packagingCostRub: desserts.packagingCostRub,
          customDecorCostRub: desserts.customDecorCostRub,
          laborCostRub: desserts.laborCostRub,
          overheadCostRub: desserts.overheadCostRub,
          targetMarginPercent: desserts.targetMarginPercent,
          taxRatePercent: desserts.taxRatePercent,
          baseWeightKg: desserts.baseWeightKg,
        })
        .from(desserts)
        .where(eq(desserts.id, d.id))
        .get();

      if (currentD) {
        const fullPrimeCost = Number(
          (
            rawIngredientsCost +
            currentD.packagingCostRub +
            currentD.customDecorCostRub +
            currentD.laborCostRub +
            currentD.overheadCostRub
          ).toFixed(2)
        );

        const marginRatio = currentD.targetMarginPercent / 100;
        const taxRatio = currentD.taxRatePercent / 100;
        const divisor = Math.max(0.1, 1 - marginRatio - taxRatio);

        const rawRetailPrice = fullPrimeCost / divisor;
        const recommendedRetailPrice = Math.ceil(rawRetailPrice / 50) * 50;
        const pricePerKg = Number((recommendedRetailPrice / currentD.baseWeightKg).toFixed(2));
        const taxAmount = Number((recommendedRetailPrice * taxRatio).toFixed(2));
        const netProfit = Number((recommendedRetailPrice - fullPrimeCost - taxAmount).toFixed(2));
        const pocketIncome = Number((currentD.laborCostRub + netProfit).toFixed(2));

        const delta = Math.abs(fullPrimeCost - d.oldCost);
        if (delta > maxDeltaRub) maxDeltaRub = delta;

        // Записываем обновленные цены с фиксацией previous_cost_price_rub
        await tx
          .update(desserts)
          .set({
            previousCostPriceRub: d.oldCost,
            calculatedCostPriceRub: fullPrimeCost,
            recommendedSellingPriceRub: recommendedRetailPrice,
            sellingPricePerKgRub: pricePerKg,
            netProfitRub: netProfit,
            pocketIncomeRub: pocketIncome,
            lastRepricedAt: nowIso,
            updatedAt: nowIso,
          })
          .where(eq(desserts.id, d.id));
      }
    }

    // ВНИМАНИЕ: Таблица orders в данной транзакции НЕ модифицируется!
    // Согласованная цена заказа (agreed_price_rub) и слепок себестоимости заморожены.

    return {
      ingredientId,
      ingredientName: targetIng.name,
      oldUnitCost,
      newUnitCost,
      updatedSubRecipesCount: affectedSubRecipeIds.length,
      updatedDessertsCount: affectedDessertRows.length,
      maxDeltaRub: Number(maxDeltaRub.toFixed(2)),
      executionTimeMs: Date.now() - startTime,
    };
  });
}
```

---

## 3. Пошаговый план реализации

1. **Шаг 1: Создание сервиса пересчета `src/core/services/cascading-repricing.ts`**
   - Написать функцию `updateIngredientPriceAndCascade` с вложенными SQL-запросами и Drizzle-транзакцией.
2. **Шаг 2: Обеспечение строгой изоляции таблицы `orders`**
   - Убедиться в отсутствии любых операторов `UPDATE orders` внутри механизма каскадного пересчета.
3. **Шаг 3: Добавление UI-модалки экспресс-обновления цены в «Кладовой»**
   - При тапе на строку сырья в [pantry-catalog-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md) открывать Bottom Sheet с полем ввода новой цены пачки.
   - По кнопке «Сохранить и пересчитать десерты» запускать движок и отображать Snackbar: *«Обновлено 4 торта. Максимальное изменение себестоимости: +72 ₽»*.
4. **Шаг 4: Отображение динамической инфляции в карточках десертов**
   - На экране каталога показывать бейдж: `Себестоимость: 1 892 ₽ (ранее 1 820 ₽, +72 ₽)`.
5. **Шаг 5: Отображение инфляционного предупреждения в календаре заказов**
   - На экране [orders-calendar-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md) для активных заказов вычислять актуальную себестоимость десерта «на лету» и показывать дельту с `cost_price_snapshot_rub`.

---

## 4. Граничные случаи и обработка ошибок (Edge Cases)

* **EC-1: Снижение цены по акции / оптовой скидке:** Если кондитер купил сыр дешевле (дельта отрицательная), расчет выполняется идентично. `previous_cost_price_rub` фиксирует большую старую сумму, а интерфейс показывает зеленый бейдж удешевления: `Было: 1 892 ₽ ➔ Стало: 1 820 ₽ (-72 ₽)`.
* **EC-2: Ингредиент не используется ни в одном десерте:** Транзакция быстро обновляет запись в `ingredients`, не затрагивая таблицы `sub_recipes` и `desserts`. Время выполнения $<5$ мс.
* **EC-3: Ингредиент входит в десерт и как прямой слой, и через полуфабрикат:** Алгоритм корректно пересчитывает оба вхождения без дублирования или пропуска.
* **EC-4: Внезапное прерывание транзакции (сбой питания/ОС):** Транзакция SQLite `db.transaction` атомарна — если операция упадет на 4 шаге, ни одна таблица не останется в рассинхронизированном состоянии.

---

## 5. Критерии приемки (Acceptance Criteria) и Definition of Done

### Критерии приемки:
* **AC-1:** Обновление цены пачки любого сырья пересчитывает все зависимые полуфабрикаты и десерты каталога.
* **AC-2:** Полное время транзакции пересчета на каталоге из 50 десертов составляет $\le 35$ мс.
* **AC-3:** Поле `previous_cost_price_rub` в таблице `desserts` принимает значение себестоимости, предшествовавшей обновлению.
* **AC-4:** Значения `agreed_price_rub` и `cost_price_snapshot_rub` во всех существующих записях `orders` остаются строго неизменными.
* **AC-5:** Карточка заказа в календаре отображает актуальную чистую прибыль с учетом изменения стоимости сырья.
* **AC-6:** Рекомендованная цена десерта округляется до 50 ₽ вверх.

### Definition of Done (DoD):
1. Написан и протестирован модуль `cascading-repricing.ts`.
2. Проведен нагрузочный замер времени выполнения на симуляторе мобильного устройства.
3. Проверена неизменность таблицы `orders` unit-тестом.
4. Документ утвержден и синхронизирован со спецификацией VF-003.
