# Дизайн экрана: «Скейлер форм Pan Scaler» (Screen 5.1)

> **Статус:** ✅ Утвержденный дизайн экрана V1 MVP  
> **Дата:** Октябрь 2026 / Обновлено: Ноябрь 2026  
> **Раздел:** Design (V1 MVP)  
> **Связанный экран:** [pan-scaler-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)  
> **Роут Expo Router:** `app/pan-scaler.tsx` (Модальное окно-шторка)  
> **Стиль:** Frosted Kitchen Ledger (Serene UI)  
> **Фичи ядра:** [VF-08](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md)  
> **Назначение:** Экспресс-модалка пересчета пропорций реального десерта из каталога SQLite (`getCatalogDesserts`, `getDessertScalingBundle`) при смене диаметра кондитерского кольца ($K = D_2^2 / D_1^2$), расчет нового веса, себестоимости, цены клиенту и дельты (`computeScaledDessertFinancials`), таблица пересчитанных ингредиентов, умный совет по округлению яиц и перенос параметров (`dessertId`, `scaledDiameter`, `scaledRatio`) в калькулятор.

---

## 1. Концепция и эргономика

Pan Scaler решает главную математическую боль кондитера — необходимость пересчета ингредиентов в уме или на бумаге.
- **Быстрый выбор диаметра:** Крупные чипсы исходной и целевой форм (16, 18, 20, 22, 24 см) с областью нажатия $\ge 48$ dp.
- **Карточка коэффициента:** Выделенный блок с коэффициентом увеличения (`x1.89`) и сравнением веса (`1 100 г ➔ 2 080 г`).
- **Умное округление яиц:** Если в расчете получается `5.7 шт`, система выводит практическую подсказку: `5 шт + 35 г меланжа или белка`.

---

## 2. Анатомия компонентов и разметка

```
Pan Scaler Modal View (px-4 pt-4 pb-10)
├── ModalHeader (flex-row justify-between items-center)
│   ├── CloseButton ([ ✕ Закрыть ] h-10 px-3)
│   └── Title ("Пересчет формы (Pan Scaler)")
├── CatalogDessertSelector (mt-3, pan-scaler-dessert-selector)
│   ├── Label ("ДЕСЕРТ ИЗ БАЗЫ (getCatalogDesserts / getDessertScalingBundle):")
│   └── HorizontalDessertChips ("Выбор реального торта из каталога с подгрузкой диаметра, ингредиентов и финансов")
├── SourceDiameterSection (mt-3)
│   ├── Label ("ИСХОДНАЯ ФОРМА:")
│   └── RadiosRow ("[ (•) 16 см ]  [ ( ) 18 см ]  [ Другой: __ ]")
├── TargetDiameterSection (mt-3)
│   ├── Label ("ЦЕЛЕВАЯ ФОРМА (НА КАКУЮ ПЕРЕСЧИТАТЬ):")
│   └── ChipsRow (flex-row gap-2 mt-1.5)
│       ├── Chip ([ 18 см ] rounded-md bg-muted)
│       ├── Chip ([ 20 см ] rounded-md bg-muted)
│       ├── ActiveChip ([ ✨ 22 см ] rounded-md bg-primary text-primary-foreground)
│       └── Chip ([ 24 см ] rounded-md bg-muted)
├── CoefficientHighlightCard (Glass p-4 mt-4 border border-secondary bg-secondary/30)
│   ├── FactorRow ("⚡ КОЭФФИЦИЕНТ: x1.89" font-display text-lg font-bold text-primary)
│   ├── WeightDiffRow ("Вес: 1.10 кг ➔ 2.08 кг" font-sans text-sm)
│   └── FinancialPreviewRow ("С/С, цена клиенту и дельта +Δ ₽ из computeScaledDessertFinancials")
├── ScaledIngredientsTable (Glass p-4 mt-4)
│   ├── TableHeader ("Реальные ингредиенты выбранного рецепта • Было ➔ Стало")
│   ├── Rows (divide-y divide-border/30)
│   │   └── Dynamic IngredientRows + EggTipBadge
└── ActionButtonsBar (flex-row gap-3 mt-5)
    ├── CopyButton ([ 📋 СКОПИРОВАТЬ ] h-14 flex-1 border border-border bg-surface)
    └── ApplyButton ([ 💾 ПРИМЕНИТЬ К РЕЦЕПТУ ] -> требует выбор десерта при непустом каталоге; передает dessertId, scaledDiameter, scaledRatio в /(tabs)/calculator)
```

---

## 3. Токены и классы NativeWind

- Карточка коэффициента: `rounded-lg border border-secondary bg-secondary/30 p-4 shadow-soft`
- Таблица пересчета: `rounded-lg border border-border bg-surface/75 p-4 shadow-soft mt-4`
- Подсказка по яйцам: `rounded-sm bg-accent/40 px-2 py-1 font-sans text-[11px] text-accent-foreground mt-1`
- Кнопки панели: `h-14 min-h-[56px] flex-1 flex-row items-center justify-center gap-2 rounded-md active:scale-[0.98]`
