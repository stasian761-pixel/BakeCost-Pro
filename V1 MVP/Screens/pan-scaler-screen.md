# Screen 5.1. Pan Scaler Express Mold Engine (16 ➔ 22 cm)

> **Status:** Approved (V1 MVP Screen Architecture)  
> **Date:** September 2026 / Updated: November 2026  
> **Section:** Screens (Screen 5.1)  
> **Expo Router Route:** `app/pan-scaler.tsx` (Modal Screen)  
> **Feature Specifications:**  
> * ⚙️ [VF-08: Pan Scaler Express Mold Engine](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md)  
> **Related Screens:**  
> * ➔ [Screen 1: Main Dashboard](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)  
> * ➔ [Screen 3: Dessert Calculator](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * ➔ [Screen 5.2: Max/WA Estimate Generator](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  

---

## 1. Purpose and Screen Value

Screen 5.1 eliminates one of the most persistent pastry chef headaches — **cumbersome manual recalculation of recipe proportions when switching pan diameters**.  
Most recipes across masterclasses and culinary textbooks are formulated for a 16 cm ring mold. When a customer requests a 20 or 22 cm cake, the baker struggles to recall school geometry formulas, performs mental division and multiplication, and frequently spoils the sponge or miscalculates final cake weight by 300–400 grams.

Pan Scaler recalculates formulations in 1 second using the circular area ratio formula:

$$K = \frac{D_{target}^2}{D_{source}^2}$$

---

## 2. Interface Wireframe (ASCII)

```
┌────────────────────────────────────────────────────────┐
│ [ ✕ Закрыть ]      Пересчет формы (Pan Scaler)         │
├────────────────────────────────────────────────────────┤
│ ДЕСЕРТ ИЗ БАЗЫ (`pan-scaler-dessert-selector`):        │
│ [ <Выбранный торт из каталога SQLite> ▼ ]               │
│ Подгружает базовый диаметр, состав (бисквиты+ингр.),   │
│ себестоимость и цену из `getDessertScalingBundle`      │
├────────────────────────────────────────────────────────┤
│ ИСХОДНАЯ ФОРМА:                                        │
│ Диаметр: [ (•) 16 см ]  [ ( ) 18 см ]  [ Другой: __ ]  │
│                                                        │
│ ЦЕЛЕВАЯ ФОРМА (НА КАКУЮ ПЕРЕСЧИТАТЬ):                  │
│ [ 18 см ]  [ 20 см ]  [ [✨ 22 см] ]  [ 24 см ] [ Квадрат ]│
├────────────────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────────────┐ │
│ │ ⚡ КОЭФФИЦИЕНТ УВЕЛИЧЕНИЯ:               x1.89      │ │
│ │ Вес: 1.10 кг   ➔   2.08 кг                         │ │
│ │ С/С и цена клиенту (`computeScaledDessertFinancials`):│
│ │ Новая цена: <scaledSellingPriceRub> (+<priceDeltaRub>)│
│ └────────────────────────────────────────────────────┘ │
├────────────────────────────────────────────────────────┤
│ ТАБЛИЦА ПЕРЕСЧИТАННЫХ ИНГРЕДИЕНТОВ (из рецепта базы):   │
│                                                        │
│ Ингредиент               Было (D1 см)     Стало (D2 см)│
│ ────────────────────────────────────────────────────── │
│ Реальные ингредиенты выбранного десерта и заготовок    │
│ • Яйца куриные С0 -> умный конвертер целых яиц + г     │
│ ────────────────────────────────────────────────────── │
│                                                        │
│ ══════════════ ПАНЕЛЬ ДЕЙСТВИЙ (>=56dp) ══════════════ │
│ [ 📋 СКОПИРОВАТЬ СПИСОК ]  [ 💾 ПРИМЕНИТЬ К РЕЦЕПТУ ]  │
└────────────────────────────────────────────────────────┘
```

---

## 3. Catalog Binding & Scaling Behavior

* **Real Catalog Binding (`getCatalogDesserts` & `getDessertScalingBundle`):** Loads real saved desserts from SQLite instead of defaulting to a static Snickers stub. Selecting a dessert pulls its `baseDiameterCm`, real ingredients (including sub-recipe ingredients), prime cost, and client price.
* **Live Financial Preview (`computeScaledDessertFinancials`):** Computes `scaledWeightKg`, `scaledRawIngredientsCostRub`, `scaledCostPriceRub`, `scaledSellingPriceRub`, `priceDeltaRub`, `scaledNetProfitRub`, and `scaledPocketIncomeRub` so the pastry chef can quote an urgent pan size change to the customer on the spot.
* **No Stub Redirect Guard:** When the catalog is non-empty and no dessert is selected yet, tapping `[ 💾 ПРИМЕНИТЬ К РЕЦЕПТУ ]` highlights the dessert picker with a validation warning rather than navigating to a stub recipe. Once selected, it passes `dessertId`, `scaledDiameter`, and `scaledRatio` back to `/(tabs)/calculator`. When the catalog is completely empty, it opens `/(tabs)/calculator?mode=new`.

---

## 4. Smart Egg Converter Logic

The primary bottleneck when scaling culinary recipes is fractional eggs (such as $5.7$ pcs).  
Pan Scaler incorporates an intuitive rounding algorithm:
* If fractional part $< 0.3$: round down to whole eggs;
* If fractional part $> 0.7$: round up to whole eggs;
* If fractional part falls within $0.3 – 0.7$: system specifies exact beaten egg melange weight (based on standard C0 egg = 55 g without shell).
