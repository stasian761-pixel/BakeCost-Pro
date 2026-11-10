# Task 10: Implementation of Pan Scaler Ratio Engine and Smart Egg Converter (VF-008)

> **Статус:** 📋 Готово к реализации  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks  
> **Связанная фича:** [VF-008: Pan Scaler Mold Engine & Smart Egg Converter](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md)  
> **Целевые экраны:**  
> * [Screen 5.1: Экспресс-скейлер форм Pan Scaler](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)  
> * [Screen 3: Калькулятор десерта («Единый чек»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> **Связанные таблицы БД:**  
> * [`sub_recipes`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/03-sub-recipes.md)  
> * [`sub_recipe_items`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/04-sub-recipe-items.md)  
> * [`desserts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/05-desserts.md)  
> **Назначение:** Реализация квадратичного масштабирования рецептов между кондитерскими формами ($K = (D_2/D_1)^2$), конвертера яиц в целые штуки и точный меланж, и бесшовного переноса в активный калькулятор десерта в 1 тап.

---

## 1. Цель задачи и бизнес-ценность

Базовые авторские техкарты кондитеров отработаны под кольцо 16 см. При заказе торта на форму 20 или 22 см до 40% мастеров совершают ошибку линейного масштабирования ($22 / 16 = 1.375$), получая сухие тонкие «блины» вместо пышных бисквитов из-за игнорирования площади круга:

$$K = \left(\frac{22}{16}\right)^2 = 1.8906 \quad (+89\%)$$

Вторая острая боль — калькуляторы из интернета выдают дробные яйца («3.74 яйца»), которые невозможно отмерить на кухне без деления сырого желтка.

**Идеальный конечный результат (ИКР):**
- Кондитер выбирает исходный размер «16 см» и целевой «22 см» в 2 тапа.
- За 1 мс все ингредиенты пересчитываются с точностью до грамма.
- Дробные яйца конвертируются либо в целые штуки с рекомендацией по муке, либо в точные граммы меланжа.
- Кнопка `«Применить к рецепту»` переносит новые граммовки в рабочий калькулятор торта без ручного перепечатывания.

---

## 2. Архитектурное решение

### 2.1. Математический движок Pan Scaler (TypeScript)

```typescript
// src/core/services/pan-scaler.ts

export type PanShape = 'round' | 'square' | 'rectangle';

export interface PanGeometry {
  shape: PanShape;
  d1?: number; // диаметр 1 (см)
  d2?: number; // диаметр 2 (см)
  w1?: number; // ширина 1 (см)
  h1?: number; // длина/высота 1 (см)
  w2?: number; // ширина 2 (см)
  h2?: number; // длина/высота 2 (см)
}

export type EggCategory = 'C0' | 'C1' | 'C2';

export const EGG_WEIGHTS: Record<EggCategory, number> = {
  C0: 55, // граммов меланжа без скорлупы
  C1: 48,
  C2: 42,
};

export interface ScaledIngredient {
  id: string;
  name: string;
  originalQuantity: number;
  scaledQuantity: number;
  unit: string;
  isEgg: boolean;
  eggRecommendation?: {
    rawEggs: number;
    wholeEggs: number;
    excessEggFraction: number;
    extraFlourGrams: number;
    melangeGrams: number;
  };
}

/** Вычисление площади формы в кв. см */
export function calculatePanArea(shape: PanShape, dim: { d?: number; w?: number; h?: number }): number {
  if (shape === 'round') {
    if (!dim.d || dim.d <= 0) throw new Error('Некорректный диаметр круглой формы');
    return Math.PI * Math.pow(dim.d / 2, 2);
  }
  if (shape === 'square') {
    if (!dim.w || dim.w <= 0) throw new Error('Некорректная сторона квадратной формы');
    return Math.pow(dim.w, 2);
  }
  if (shape === 'rectangle') {
    if (!dim.w || !dim.h || dim.w <= 0 || dim.h <= 0) throw new Error('Некорректные стороны прямоугольной формы');
    return dim.w * dim.h;
  }
  throw new Error('Неподдерживаемая геометрия формы');
}

/** Вычисление коэффициента масштабирования K */
export function computeScalingFactor(
  sourceShape: PanShape,
  sourceDim: { d?: number; w?: number; h?: number },
  targetShape: PanShape,
  targetDim: { d?: number; w?: number; h?: number }
): number {
  const s1 = calculatePanArea(sourceShape, sourceDim);
  const s2 = calculatePanArea(targetShape, targetDim);
  return Number((s2 / s1).toFixed(4));
}

/** Алгоритм масштабирования ингредиентов и конвертации яиц */
export function scaleRecipe(
  items: Array<{ id: string; name: string; quantity: number; unit: string }>,
  ratio: number,
  eggCategory: EggCategory = 'C0'
): ScaledIngredient[] {
  const eggGramsPerUnit = EGG_WEIGHTS[eggCategory];

  return items.map((item) => {
    const isEgg = item.unit === 'pcs' || item.name.toLowerCase().includes('яйц');
    const rawScaled = item.quantity * ratio;

    if (isEgg) {
      const wholeEggs = Math.round(rawScaled);
      const excessEggFraction = Number((wholeEggs - rawScaled).toFixed(2));
      // Если округлили вверх более чем на +0.3 яйца — рекомендация добавить муки (+15 г на каждые 0.3 яйца)
      const extraFlourGrams = excessEggFraction > 0.25 ? Math.round((excessEggFraction / 0.3) * 15) : 0;
      const melangeGrams = Math.round(rawScaled * eggGramsPerUnit);

      return {
        id: item.id,
        name: item.name,
        originalQuantity: item.quantity,
        scaledQuantity: wholeEggs,
        unit: 'шт',
        isEgg: true,
        eggRecommendation: {
          rawEggs: Number(rawScaled.toFixed(2)),
          wholeEggs,
          excessEggFraction,
          extraFlourGrams,
          melangeGrams,
        },
      };
    }

    return {
      id: item.id,
      name: item.name,
      originalQuantity: item.quantity,
      scaledQuantity: Math.round(rawScaled),
      unit: item.unit,
      isEgg: false,
    };
  });
}
```

### 2.2. Управление состоянием (Zustand Scaler Store)

```typescript
// src/core/state/usePanScalerStore.ts
import { create } from 'zustand';
import { PanShape, EggCategory, computeScalingFactor, scaleRecipe, ScaledIngredient } from '../services/pan-scaler';

interface PanScalerState {
  sourceShape: PanShape;
  sourceD: number;
  targetShape: PanShape;
  targetD: number;
  eggCategory: EggCategory;
  eggDisplayMode: 'whole' | 'melange';
  activeRecipeItems: Array<{ id: string; name: string; quantity: number; unit: string }>;
  ratio: number;
  scaledItems: ScaledIngredient[];
  
  setSourceDiameter: (d: number) => void;
  setTargetDiameter: (d: number) => void;
  setEggCategory: (cat: EggCategory) => void;
  setEggDisplayMode: (mode: 'whole' | 'melange') => void;
  loadRecipeForScaling: (items: Array<{ id: string; name: string; quantity: number; unit: string }>) => void;
  recalculate: () => void;
}

export const usePanScalerStore = create<PanScalerState>((set, get) => ({
  sourceShape: 'round',
  sourceD: 16,
  targetShape: 'round',
  targetD: 22,
  eggCategory: 'C0',
  eggDisplayMode: 'whole',
  activeRecipeItems: [],
  ratio: 1.8906,
  scaledItems: [],

  setSourceDiameter: (d) => {
    set({ sourceD: d });
    get().recalculate();
  },
  setTargetDiameter: (d) => {
    set({ targetD: d });
    get().recalculate();
  },
  setEggCategory: (cat) => {
    set({ eggCategory: cat });
    get().recalculate();
  },
  setEggDisplayMode: (mode) => set({ eggDisplayMode: mode }),
  loadRecipeForScaling: (items) => {
    set({ activeRecipeItems: items });
    get().recalculate();
  },
  recalculate: () => {
    const { sourceShape, sourceD, targetShape, targetD, activeRecipeItems, eggCategory } = get();
    const ratio = computeScalingFactor(sourceShape, { d: sourceD }, targetShape, { d: targetD });
    const scaledItems = scaleRecipe(activeRecipeItems, ratio, eggCategory);
    set({ ratio, scaledItems });
  },
}));
```

---

## 3. Пошаговый план реализации

### Шаг 1: Сервисный модуль геометрии и яиц
- Создать файл `src/core/services/pan-scaler.ts`.
- Реализовать расчет площадей круга, квадрата и прямоугольника с защитой от нуля и отрицательных значений.
- Реализовать таблицу категорий яиц C0 (55 г), C1 (48 г), C2 (42 г).
- Написать 8 unit-тестов (16 ➔ 22 см = 1.8906; 20 ➔ 16 см = 0.64; круг 18 см ➔ квадрат 20 см).

### Шаг 2: Хранилище скейлера на Zustand
- Создать `src/core/state/usePanScalerStore.ts`.
- Обеспечить реактивный расчет при смене диаметра в один клик.

### Шаг 3: Верстка кухонного экрана Pan Scaler (Screen 5.1)
- Создать модальный маршрут `app/(modals)/pan-scaler.tsx`.
- Разместить горизонтальные скролл-чипы диаметров с высотой $\ge 48$ dp:
  `[ 14 ] [ 16 ] [ 18 ] [ 20 ] [ 22 ] [ 24 ] [ 26 ] [ 28 ] см`.
- В центре экрана отрисовать визуальный бейдж коэффициента:
  `K = 1.89 (+89%)` с акцентным цветом и виброоткликом `Haptics.selectionAsync()`.
- Свитчер режима яиц:
  `[ ● Целые штуки ]  [ ○ Точный меланж (г) ]`.
- Список пересчитанных ингредиентов в формате таблицы с крупным шрифтом (18 sp) для считывания с 1 метра.

### Шаг 4: Бесшовный перенос в Калькулятор торта (Screen 3)
- По кнопке `«Применить к рецепту»` (высота 56 dp, `Haptics.notificationAsync(Success)`):
  - Перенести смасштабированные граммовки в Zustand-стор калькулятора десертов `useDessertCalculatorStore`;
  - Обновить базовый диаметр десерта `desserts.base_diameter_cm = targetD`;
  - Закрыть модальное окно и запустить мгновенный каскадный пересчет себестоимости десерта.

---

## 4. Граничные случаи (Edge Cases)

1. **Экстремальные размеры (< 5 см или > 100 см):** Валидатор блокирует ввод и возвращает подсказку: *«Допустимый диаметр форм: от 5 до 100 см»*.
2. **Одинаковые формы (16 ➔ 16 см):** Коэффициент $K = 1.00$, подсказка: *«Формы одинакового размера, пересчет не требуется»*.
3. **Обратный скейлинг на уменьшение (24 ➔ 16 см):** $K = 0.4444$. Если количество яиц получается меньше 1 шт (например, 0.4 шт), выводится рекомендация: *«Используйте 1 яйцо C2 или отмерьте 22 г меланжа»*.

---

## 5. Критерии приемки (Acceptance Criteria)

- **AC-1:** Пересчет круглой формы 16 ➔ 22 см дает коэффициент ровно $1.8906$ ($\approx 1.89$).
- **AC-2:** Пересчет круглой формы 20 ➔ 16 см дает коэффициент ровно $0.6400$ ($0.64$).
- **AC-3:** Для 4 яиц при $K=1.89$ ($7.56$ шт) система предлагает «8 шт целых (+15 г муки) или 416 г меланжа (C0)».
- **AC-4:** Скорость пересчета 20 ингредиентов при переключении чипа диаметра $<1$ мс.
- **AC-5:** Тап по кнопке «Применить к рецепту» сохраняет новые граммовки в активный калькулятор десерта без потери данных.

---

## 6. Definition of Done (DoD)

- [ ] Модуль `pan-scaler.ts` полностью протестирован.
- [ ] Экран `pan-scaler.tsx` сверстан по гайдлайнам Kitchen First (тач-таргеты $\ge 48$ dp).
- [ ] Перенос данных в `dessert-calculator-screen.md` работает синхронно и стабильно.
- [ ] Добавлена тактильная отдача `expo-haptics` на переключение чипов и подтверждение.
- [ ] Код не содержит внешних зависимостей и работает 100% офлайн.
