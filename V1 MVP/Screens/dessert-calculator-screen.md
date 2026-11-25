# Screen 3. Dessert Constructor and Cost Calculator («Единый чек»)

> **Status:** Approved (V1 MVP Screen Architecture)  
> **Date:** September 2026 / Updated: November 2026  
> **Section:** Screens (Screen 3)  
> **Expo Router Route:** `app/(tabs)/calculator.tsx` (also reachable via catalog `app/(tabs)/desserts.tsx`)  
> **Feature Specifications:**  
> * ⚙️ [VF-04: Loss Coefficients (Bake Shrinkage & Trimming)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md)  
> * ⚙️ [VF-05: Packaging Bundle Preset (280 ₽)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md)  
> * ⚙️ [VF-06: Net Take-Home Profit Simulator](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md)  
> * ⚙️ [VF-07: Handcrafted Weight Buffer](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md)  
> * ⚙️ [VF-12: Kitchen Guard (Keep-Awake)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)  
> **Related Screens:**  
> * ➔ [Screen 1: Main Dashboard](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)  
> * ➔ [Screen 2: Pantry Catalog](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md)  
> * ➔ [Screen 4: Orders Calendar](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> * ➔ [Screen 5.1: Pan Scaler Express Modal](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)  
> * ➔ [Screen 5.2: Max/WA Estimate Generator](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  
> * 📄 [Technical Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  

---

## 1. Purpose and Ergonomics of the "Single Kitchen Check"

Screen 3 is the central mathematical and computational engine of the app.  
Unlike restaurant ERPs (which require navigating 4 separate documents for sponge, cream, sub-assembly, and stock deduction), this interface applies the **«Единый кухонный чек»** paradigm: the baker builds their dessert on one uninterrupted vertical screen from top to bottom.

All nuanced culinary realities (10% oven sponge shrinkage, 12% dome trimming, 280 ₽ packaging bundle) are pre-configured into the formulas by default.

---

## 2. Interface Wireframe (ASCII)

```
┌────────────────────────────────────────────────────────┐
│ 🍰 Торт «Сникерс» • 18 см                  [ 💾 Сохранить ]│
├────────────────────────────────────────────────────────┤
│ 1. СОСТАВ И КУЛИНАРНЫЕ ПОТЕРИ БИСКВИТА (1%–20%):       │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🔥 Упёк в духовке:    [────●───────────] 10%       │ │
│ │ ✂️ Срезка купола:     [──────●─────────] 12%       │ │
│ │ 💡 Поправка потерь: +26.3% к сырому замесу         │ │
│ ├────────────────────────────────────────────────────┤ │
│ │ • Шоколадный шифон (нетто)       550 г    280.50 ₽ │ │
│ │ • Крем-чиз на сливках            700 г    485.00 ₽ │ │
│ │ • Соленая карамель с арахисом    300 г    195.00 ₽ │ │
│ │ • Шоколадный ганаш (покрытие)    250 г    210.00 ₽ │ │
│ │ [ + Добавить компонент из Кладовой ]               │ │
│ └────────────────────────────────────────────────────┘ │
│ Итого чистый вес основы: 1 800 г                       │
│                                                        │
│ 2. ДЕКОР И ДОПОЛНИТЕЛЬНЫЕ ЭЛЕМЕНТЫ:                    │
│ ┌────────────────────────────────────────────────────┐ │
│ │ Арахис в карамели + мини-шоколадки         250.00 ₽ │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ 3. УПАКОВОЧНЫЙ КОМПЛЕКТ (ГОТОВЫЙ БАНДЛ):               │
│ ┌────────────────────────────────────────────────────┐ │
│ │ [x] Стандарт: подложка 3.2мм + коробка     280.00 ₽ │ │
│ │     с окном + лента 2м + крафт-пакет                 │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ 4. ОПЛАТА ТРУДА КОНДИТЕРА:                             │
│ ┌────────────────────────────────────────────────────┐ │
│ │ Время работы: [ - ]  3.5 часа  [ + ] (400 ₽/час)   │ │
│ │ Затраты на труд:                         1 400.00 ₽ │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ 5. НАЛОГ САМОЗАНЯТОГО (НПД):                           │
│ [ (•) 4% B2C (Физлица) ]  [ ( ) 6% B2B ]  [ ( ) 0% ]   │
│                                                        │
├────────────────────────────────────────────────────────┤
│ ══════════════ ЛИПКИЙ ПОДВАЛ (STICKY FOOTER) ═════════ │
│ С/С: 1 420.50 ₽ (было: 1 350 ₽, +70.5 ₽) • 2.0 кг(±150)│
│ ┌────────────────────────────────────────────────────┐ │
│ │ МАРЖА: [─────●─────] 52%   ЦЕНА: 3 600 ₽ (1800 ₽/кг)│ │
│ └────────────────────────────────────────────────────┘ │
│ 💚 ЧИСТЫЙ ДОХОД В КАРМАН: 2 035.00 ₽                   │
│                                                        │
│ [ 💬 СМЕТА В MAX С QR ]   [ 📐 ПЕРЕСЧИТАТЬ ФОРМУ (16➔22) ] │
└────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Component Specifications and Interactive Controls

### 3.1. Formulation & Culinary Loss Block (VF-04)
* When adding a sponge, the system automatically inflates raw batter mass by $K_{\text{shrink}} = 1.10$ and $K_{\text{trim}} = 1.12$. The pastry chef sees true net yield and honest per-gram ingredient costing.

### 3.2. Packaging Bundle Section (VF-05)
* Packaging bundle checkbox is enabled **by default** (280 ₽). This prevents the primary newcomer mistake of supplying cake boards and carrier boxes to customers without charge.

### 3.3. Margin Slider & Profit Simulator (VF-06)
* Smooth interactive slider spanning 20% to 70% powered by [`@react-native-community/slider`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md) with tactile haptic clicks (`expo-haptics`) at every 5% interval.
* Real-time calculation of client retail price and net personal income after deducting raw materials, packaging, and NPD tax (4%).

### 3.4. Bottom Sticky Action Triggers & Entry Modes
* **New Dessert Mode (`?mode=new`):** Navigating from Dashboard quick action `+ Десерт` opens an empty **«Новый десерт»** creation card rather than pre-loading a default Snickers stub, enabling clean recipe creation from scratch.
* **Catalog & Pan Scaler Params (`?dessertId=...&scaledDiameter=...&scaledRatio=...`):** Opening from catalog or [Screen 5.1 (Pan Scaler)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md) loads the selected SQLite recipe (`getDessertScalingBundle`) and applies scaled diameter/ratios directly.
* **`[ 💬 СМЕТА В MAX С QR ]` (56 dp Height):** Instantly transfers all computed order parameters (cake title, weight $\pm 150$ g, retail price, 50% deposit) into [Screen 5.2 (Quote Generator)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md).
* **`[ 📐 ПЕРЕСЧИТАТЬ ФОРМУ ]`:** Opens the utility modal [Screen 5.1 (Pan Scaler)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md) for proportional diameter scaling.
