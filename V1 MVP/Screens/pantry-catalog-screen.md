# Screen 2. Raw Material Pantry and Cascading Price Tracker (Pantry)

> **Status:** Approved (V1 MVP Screen Architecture)  
> **Date:** September 2026  
> **Section:** Screens (Screen 2)  
> **Expo Router Route:** `app/(tabs)/pantry.tsx` (Second Tab)  
> **Feature Specifications:**  
> * ⚙️ [VF-02: Autumn 2026 Pre-seeded Price Database](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md)  
> * ⚙️ [VF-03: Cascading Cost Repricing](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)  
> **Related Screens:**  
> * ➔ [Screen 1: Main Dashboard](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)  
> * ➔ [Screen 3: Dessert Calculator](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * ➔ [Screen 5.3: BakeCost PRO Paywall](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/paywall-screen.md)  

---

## 1. Purpose and Usage Context

The Pantry is the central registry of purchase costs for confectionery raw materials and packaging.  
Primary purpose: **eliminate tedious manual recipe updates when grocery store prices inflate**.  
When the pastry chef returns from the store and sees on their receipt that butter jumped from 190 to 235 ₽, they adjust a single number on the product card ➔ the system automatically recalculates every cake in the catalog within 0.5 seconds.

---

## 2. Interface Wireframe (ASCII)

```
┌────────────────────────────────────────────────────────┐
│ 📦 Кладовая сырья                            [ + Новый ]│
├────────────────────────────────────────────────────────┤
│ 🔍 [ Поиск по названию (напр. маскарпоне)...         ] │
├────────────────────────────────────────────────────────┤
│ КАТЕГОРИИ:                                             │
│ [ [Все (28)] ] [ Молочка ] [ Шоколад ] [ Мука ] [ Тара ]│
├────────────────────────────────────────────────────────┤
│ СПИСОК СЫРЬЯ (ТАП ДЛЯ БЫСТРОЙ СМЕНЫ ЦЕНЫ):             │
│                                                        │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🧈 Масло сливочное 82.5%               180 г       │ │
│ │ Категория: Молочные продукты         235.00 ₽ 🔴   │ │
│ │ Удельная цена: 1.31 ₽/г             (+18% за мес)  │ │
│ └────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🧀 Творожный сыр Cremette             800 г       │ │
│ │ Категория: Молочные продукты         480.00 ₽ ⚪   │ │
│ │ Удельная цена: 0.60 ₽/г                            │ │
│ └────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🥛 Сливки 33% (Чудское озеро)        1 000 мл      │ │
│ │ Категория: Молочные продукты         460.00 ₽ 🔴   │ │
│ │ Удельная цена: 0.46 ₽/мл            (+15% за мес)  │ │
│ └────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🍫 Шоколад Callebaut 54.5%           1 000 г       │ │
│ │ Категория: Шоколад и какао         1 950.00 ₽ ⚪   │ │
│ │ Удельная цена: 1.95 ₽/г                            │ │
│ └────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 📦 Коробка для торта 24x24x24           1 шт       │ │
│ │ Категория: Упаковка и ленты          140.00 ₽ ⚪   │ │
│ │ Удельная цена: 140.00 ₽/шт                         │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
├────────────────────────────────────────────────────────┤
│ [ 🏠 Главная ] [ 📦 Кладовая ] [ 🍰 Десерты ] [ 📅 Заказы ]│
└────────────────────────────────────────────────────────┘
```

---

## 3. Quick Price Edit Bottom Sheet

Tapping a product card smoothly opens a bottom sheet for immediate receipt price adjustment without leaving the screen:

```
┌────────────────────────────────────────────────────────┐
│  Обновление цены: Масло сливочное 82.5%          [ ✕ ] │
├────────────────────────────────────────────────────────┤
│ Фасовка пачки:                                         │
│ [ 180 ] грамм                                          │
│                                                        │
│ Новая цена за пачку в чеке:                            │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 235.00 ₽                                           │ │
│ └────────────────────────────────────────────────────┘ │
│ Новая удельная цена: 1.31 ₽/грамм                      │
│                                                        │
│ ⚠️ Затронет: 6 заготовок и 18 готовых тортов          │
│                                                        │
│ [ 💾 СОХРАНИТЬ И ПЕРЕСЧИТАТЬ ВСЕ ТОРТЫ (0.5 сек) ]     │
└────────────────────────────────────────────────────────┘
```

---

## 4. Logic Specification and Edge Cases

1. **Reactive Repricing:** Tapping save triggers an atomic SQLite transaction ([VF-03](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)). A green toast emerges on screen: *«Обновлено 18 десертов. Себестоимость пересчитана»*.
2. **Free Starter Quota Limit:** The Free Starter tier supports up to 20 custom pantry items. Attempting to add a 21st item presents [Screen 5.3 (Paywall)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/paywall-screen.md).
3. **Cascading Safe Deletion:** If an ingredient is actively referenced by any catalog recipe, direct physical deletion is prevented (displaying a warning listing dependent desserts) to maintain relational database integrity.
