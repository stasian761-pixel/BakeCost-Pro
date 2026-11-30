# Дизайн экрана: «Калькулятор десерта («Единый чек»)» (Screen 3)

> **Статус:** ✅ Утвержденный дизайн экрана V1 MVP  
> **Дата:** Октябрь 2026 / Обновлено: Ноябрь 2026  
> **Раздел:** Design (V1 MVP)  
> **Связанный экран:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> **Роут Expo Router:** `app/(tabs)/calculator.tsx` (поддерживает `?mode=new`, `?dessertId=...`, `scaledDiameter`, `scaledRatio`)  
> **Стиль:** Frosted Kitchen Ledger (Serene UI)  
> **Фичи ядра:** [VF-04](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md), [VF-05](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md), [VF-06](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md), [VF-07](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md), [VF-12](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)  
> **Назначение:** Полная спецификация главного расчетного ядра приложения: парадигма «Единый кухонный чек», автоматические ползунки упёка (10%) и срезки (12%), декор, упаковочный комплект (280 ₽), оплата труда, выбор налога НПД (4%/6%) и плавающий нижний подвал с симулятором чистой прибыли.

---

## 1. Визуальная концепция и кухонная эргономика

В отличие от громоздких ресторанных программ (где требуется заполнять 4 разных документа на бисквит, крем, пропитку и складское списание), калькулятор BakeCost Pro построен по принципу **«Единый кухонный чек»**: непрерывная вертикальная карточка от рецептуры до выручки «в карман».
- **Keep-Awake:** Экран защищен от засыпания у духовки (`expo-keep-awake`).
- **Слайдер маржи (VF-06):** Плавная регулировка от 20% до 70% с тактильным шагом в 5% (`expo-haptics`). Зеленый бейдж чистого дохода пересчитывается мгновенно.
- **Липкий подвал (Sticky Footer):** Нижняя панель закреплена над таб-баром. Кондитер всегда видит итоговую себестоимость, розничную цену и чистый доход.

---

## 2. Анатомия компонентов и разметка

```
Dessert Calculator View (px-4 pt-6 pb-44)
├── AppHeader Area (flex-row justify-between items-center)
│   ├── Title ("🍰 Торт «Сникерс» • 18 см")
│   └── Action: [ 💾 Сохранить ] (h-10 px-3 rounded-md bg-primary text-primary-foreground)
├── Section 1: Состав и кулинарные потери (Glass p-4 mt-3)
│   ├── Title ("Кулинарные потери выпечки" + пояснение разделения с кремами/начинками)
│   ├── PresetChipsRow ("Бисквит (+10% / +12%) | Без выпечки (0% / 0%)" — локально за десертом)
│   ├── LossSlidersRow (w-12 h-12 степперы + слайдеры 0..30%)
│   │   ├── LossControl ("🔥 Упёк в печи (влагопотери): 10%")
│   │   └── TrimControl ("✂️ Срезка купола и боков бисквита: 12%")
│   ├── LoadedSubRecipesStrip ("Заготовки в составе (N)" + бейджи влаги + кнопка "Слой" 48×48 dp)
│   ├── IngredientsList (mt-3 divide-y divide-border/40)
│   │   ├── Item ("• Шоколадный шифон" • 550 г • 280.50 ₽)
│   │   ├── Item ("• Крем-чиз на сливках" • 700 г • 485.00 ₽)
│   │   ├── Item ("• Соленая карамель с арахисом" • 300 г • 195.00 ₽)
│   │   └── Item ("• Шоколадный ганаш" • 250 г • 210.00 ₽)
│   ├── AddComponentButton ([ + Заготовка из базы ] h-12)
│   └── TotalNetWeight ("Полезный бисквит / выход: X г из Y г")
├── Section 2: Декор и допы (Glass p-4 mt-3)
│   └── DecorRow ("Арахис в карамели + мини-шоколадки" • 250.00 ₽)
├── Section 3: Упаковочный комплект (Glass p-4 mt-3)
│   └── CheckboxRow ("[x] Стандарт: подложка 3.2мм + коробка + лента" • 280.00 ₽)
├── Section 4: Оплата труда кондитера (Glass p-4 mt-3)
│   └── LaborStepper ("Время: [ - ] 3.5 ч [ + ] (400 ₽/ч) = 1 400.00 ₽")
├── Section 5: Налог и итоги (mt-3)
│   ├── TaxToggleRow ("[ (•) Ставка 22% (из настроек) ]  [ ( ) Юрлица 6% / Физлица 4% ]  [ ( ) 0% Без налога ]")
│   ├── BaseCostRow ("Себестоимость: 1 280.00 ₽" — строго сумма сырья, упаковки и работы)
│   ├── SellingPriceRow ("Цена продажи (маржа 50%): 2 800.00 ₽")
│   └── IncludedTaxRow ("В том числе налог НПД (XX%): ... ₽")
├── Section 6: Допуск ручной работы (±буфер) (Glass p-4 mt-3)
│   ├── BufferChipsRow ("±10 г (Пирожные) | ±50 г (Бенто) | ±100 г (Мини-торт) | ±150 г (Стандарт) | ±200 г (Ярусный)")
│   └── PrecisionWeightNotice ("⚖️ Вес: 0.45 кг (±100 г без доплаты) • 🛡️ Страховая масса сырья (+5%): 0.473 кг")
└── Sticky Bottom Calculation Bar (fixed bottom-16 left-0 right-0 p-4 bg-background/95 border-t)
    ├── CostSummaryRow ("С/С: 1 420.50 ₽ • Вес: 2.0 кг (буфер ±150 г)")
    ├── MarginSliderRow ("Маржа: 52% ➔ Цена: 3 600 ₽ (1 800 ₽/кг)")
    ├── NetIncomeHighlight ("💚 Чистый доход в карман: 2 035.00 ₽" text-success font-bold)
    └── ActionButtonsRow (flex-row gap-3 mt-3)
        ├── Button 1: [ 💬 СМЕТА В MAX С QR ] (h-14 flex-1 bg-primary -> Modal 5.2)
        └── Button 2: [ 📐 СКЕЙЛЕР ФОРМ ] (h-14 px-4 bg-surface/80 border -> Modal 5.1)
```

---

## 3. Токены и классы NativeWind

- Липкая панель подвала: `fixed bottom-16 left-0 right-0 border-t border-border bg-background/95 p-4 shadow-soft backdrop-blur-xl`
- Кнопка вызова сметы: `h-14 min-h-[56px] flex-1 rounded-md bg-primary flex-row items-center justify-center gap-2 active:scale-[0.98]`
- Чистый доход: `font-display text-lg font-bold text-success`
- Степперы часов труда: `h-11 min-h-[48px] px-3 rounded-md border border-border bg-surface/75 flex-row items-center justify-between`
