# Screen 5.1. Pan Scaler Express Mold Engine (16 ➔ 22 cm)

> **Status:** Approved (V1 MVP Screen Architecture)  
> **Date:** September 2026  
> **Section:** Screens (Screen 5.1)  
> **Expo Router Route:** `app/(modals)/pan-scaler.tsx` (Modal Sheet)  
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
│ ИСХОДНАЯ ФОРМА:                                        │
│ Диаметр: [ (•) 16 см ]  [ ( ) 18 см ]  [ Другой: __ ]  │
│                                                        │
│ ЦЕЛЕВАЯ ФОРМА (НА КАКУЮ ПЕРЕСЧИТАТЬ):                  │
│ [ 18 см ]  [ 20 см ]  [ [✨ 22 см] ]  [ 24 см ] [ Квадрат ]│
├────────────────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────────────┐ │
│ │ ⚡ КОЭФФИЦИЕНТ УВЕЛИЧЕНИЯ:               x1.89      │ │
│ │ Исходный вес: 1 100 г   ➔   Новый вес: 2 080 г     │ │
│ └────────────────────────────────────────────────────┘ │
├────────────────────────────────────────────────────────┤
│ ТАБЛИЦА ПЕРЕСЧИТАННЫХ ИНГРЕДИЕНТОВ:                    │
│                                                        │
│ Ингредиент               Было (16см)      Стало (22см) │
│ ────────────────────────────────────────────────────── │
│ • Мука пшеничная в/с          120 г    ➔         225 г │
│ • Сахар белый                 100 г    ➔         190 г │
│ • Яйца куриные С0             3 шт     ➔   5.7 шт (5шт)│
│   (Умный совет: 5 яиц + 35 г меланжа или белка)       │
│ • Сливочное масло 82.5%        80 г    ➔         150 г │
│ • Творожный сыр Cremette      400 г    ➔         755 г │
│ • Сливки животные 33%         200 мл   ➔        380 мл │
│ ────────────────────────────────────────────────────── │
│                                                        │
│ ══════════════ ПАНЕЛЬ ДЕЙСТВИЙ (>=56dp) ══════════════ │
│ [ 📋 СКОПИРОВАТЬ СПИСОК ]  [ 💾 ПРИМЕНИТЬ К ДЕСЕРТУ ]  │
└────────────────────────────────────────────────────────┘
```

---

## 3. Smart Egg Converter Logic

The primary bottleneck when scaling culinary recipes is fractional eggs (such as $5.7$ pcs).  
Pan Scaler incorporates an intuitive rounding algorithm:
* If fractional part $< 0.3$: round down to whole eggs;
* If fractional part $> 0.7$: round up to whole eggs;
* If fractional part falls within $0.3 – 0.7$: system specifies exact beaten egg melange weight (based on standard C0 egg = 55 g without shell).
