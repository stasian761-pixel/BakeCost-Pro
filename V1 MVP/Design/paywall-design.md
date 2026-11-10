# Дизайн экрана: «Пейволл подписки BakeCost PRO» (Screen 5.3)

> **Статус:** ✅ Утвержденный дизайн экрана V1 MVP  
> **Дата:** Октябрь 2026  
> **Раздел:** Design (V1 MVP)  
> **Связанный экран:** [paywall-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/paywall-screen.md)  
> **Роут Expo Router:** `app/(modals)/paywall.tsx` (Модальное окно подписки)  
> **Стиль:** Frosted Kitchen Ledger (Serene UI)  
> **Назначение:** Модальное окно перехода на платный тариф BakeCost PRO (200 ₽/мес или 1 990 ₽/год): триггеры лимитов бесплатного тарифа (более 20 продуктов в кладовой, более 5 десертов в каталоге), перечень ценностей PRO, выбор тарифа и главный CTA ($\ge 56$ dp).

---

## 1. Концепция и триггеры конверсии

Пейволл открывается мягко при естественном столкновении с ограничениями Free Starter:
- Попытка добавить **21-й ингредиент** в Кладовую;
- Попытка создать **6-й десерт** в Калькуляторе;
- Желание убрать водяной знак со сметы в Генераторе;
- Тап по бейджу `[ ⭐ PRO ]` в шапке дашборда.

Интерфейс не давит агрессивно, а позиционирует окупаемость подписки: *«Окупается с одного сохраненного торта при защите от инфляции»*.

---

## 2. Анатомия компонентов и разметка

```
Paywall Modal View (px-5 pt-4 pb-10)
├── ModalHeader (flex-row justify-between items-center)
│   ├── CloseButton ([ ✕ Закрыть ] h-10 px-3)
│   ├── Title ("BakeCost PRO")
│   └── RestoreButton ([ Восстановить ])
├── ValuePropositionArea (text-center mt-3)
│   ├── CrownIcon (👑 size-10 text-primary mx-auto)
│   ├── HeroHeading ("ЗАЩИТИТЕ СВОЮ МАРЖУ ОТ ИНФЛЯЦИИ" font-display text-xl font-bold)
│   └── Subheading ("И сохраняйте до 35 000 ₽ каждый месяц на правильном учете")
├── BenefitsListCard (Glass p-5 mt-4)
│   ├── SectionTitle ("✨ ЧТО ВЫ ПОЛУЧАЕТЕ В ТАРИФЕ PRO:")
│   ├── Benefits (mt-2 divide-y divide-border/20)
│   │   ├── Item ("• Безлимитный каталог десертов (вместо 5)")
│   │   ├── Item ("• Безлимитная кладовая сырья (вместо 20)")
│   │   ├── Item ("• Мгновенный 1-клик каскадный пересчет всех цен")
│   │   ├── Item ("• Чистые клиентские сметы без водяных знаков")
│   │   └── Item ("• Персональный логотип кондитерской на сметах")
├── PlansSelectionSection (mt-4 gap-3)
│   ├── AnnualPlanCard (Active: rounded-lg border-2 border-primary bg-primary/10 p-4)
│   │   ├── RadioSelected ([ (•) НА 1 ГОД: 1 990 ₽ (Всего 165 ₽/мес) 🔥 -17% ])
│   │   └── AnnualValue ("Окупается с одного сохраненного торта")
│   └── MonthlyPlanCard (Inactive: rounded-lg border border-border bg-surface/75 p-4)
│       ├── RadioUnselected ([ ( ) 1 МЕСЯЦ: 200 ₽ / месяц ])
│       └── MonthlyValue ("Дешевле одной чашки кофе капучино")
└── CTAActionBar (mt-6)
    ├── MainCTAButton ([ 🚀 АКТИВИРОВАТЬ PRO ЗА 165 ₽/МЕС ] h-14 w-full bg-primary font-bold)
    └── CancelDisclaimer ("Автопродление можно отменить в любой момент в 1 клик.")
```

---

## 3. Токены и классы NativeWind

- Активная карточка годового тарифа: `rounded-lg border-2 border-primary bg-primary/10 p-4 shadow-soft active:scale-[0.99]`
- Неактивная карточка месячного тарифа: `rounded-lg border border-border bg-surface/75 p-4 shadow-soft active:scale-[0.99]`
- Кнопка оформления подписки: `h-14 min-h-[56px] w-full rounded-md bg-primary flex items-center justify-center shadow-soft active:scale-[0.98]`
- Текст кнопки CTA: `font-display text-sm font-bold text-primary-foreground tracking-wide`
