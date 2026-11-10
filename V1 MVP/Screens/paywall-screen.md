# Screen 5.3. BakeCost PRO Subscription Screen (Paywall)

> **Status:** Approved (V1 MVP Screen Architecture)  
> **Date:** September 2026  
> **Section:** Screens (Screen 5.3)  
> **Expo Router Route:** `app/(modals)/paywall.tsx` (Subscription Modal)  
> **Related Screens:**  
> * ➔ [Screen 1: Main Dashboard](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)  
> * ➔ [Screen 2: Pantry Catalog](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md)  
> * ➔ [Screen 3: Dessert Calculator](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * ➔ [Screen 5.2: Estimate Generator](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  

---

## 1. Purpose and Conversion Triggers

The paywall modal triggers when the baker naturally encounters the Free Starter tier constraints:
1. Attempting to add a **21st ingredient** to the Pantry ([Screen 2](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md));
2. Attempting to add a **6th cake** to the Dessert Catalog ([Screen 3](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md));
3. Desire to remove the watermark from estimates on [Screen 5.2](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md);
4. Tapping the `[ ⭐ PRO ]` badge on the [Main Dashboard](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md).

---

## 2. Interface Wireframe (ASCII)

```
┌────────────────────────────────────────────────────────┐
│ [ ✕ Закрыть ]           BakeCost PRO       [ Восстановить ]│
├────────────────────────────────────────────────────────┤
│ 👑 ЗАЩИТИТЕ СВОЮ МАРЖУ ОТ ИНФЛЯЦИИ                     │
│    И СОХРАНЯЙТЕ ДО 35 000 ₽ КАЖДЫЙ МЕСЯЦ               │
│                                                        │
│ ┌────────────────────────────────────────────────────┐ │
│ │ ✨ ЧТО ВЫ ПОЛУЧАЕТЕ В ТАРИФЕ PRO:                  │ │
│ │                                                    │ │
│ │ • Безлимитный каталог десертов (вместо 5)          │ │
│ │ • Безлимитная кладовая сырья (вместо 20)           │ │
│ │ • Мгновенный 1-клик каскадный пересчет всех цен    │ │
│ │ • Чистые клиентские сметы без водяных знаков       │ │
│ │ • Персональный бренд и контакты на сметах          │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ ВЫБЕРИТЕ ТАРИФ:                                        │
│ ┌────────────────────────────────────────────────────┐ │
│ │ [ (•) НА 1 ГОД: 1 990 ₽  (Всего 165 ₽/мес) 🔥 -17% ]│ │
│ │       Окупается с одного сохраненного торта        │ │
│ └────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────┐ │
│ │ [ ( ) 1 МЕСЯЦ:  200 ₽ / месяц                      ]│ │
│ │       Дешевле одной чашки кофе капучино            │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ ══════════════ КНОПКА ОФОРМЛЕНИЯ (>=56dp) ════════════ │
│ [ 🚀 АКТИВИРОВАТЬ PRO ЗА 165 ₽/МЕС ] (Основной CTA)   │
│                                                        │
│ Автопродление можно отменить в любой момент в 1 клик. │
└────────────────────────────────────────────────────────┘
```

---

## 3. Russian Federation Payment Gateway Integration

In compliance with Russian regulatory frameworks in V1 MVP, payments are processed via:
* **RuStore In-App Pay** (for Android users in the Russian Federation);
* **YooKassa / Robokassa** (SBP payments or self-employed bank card processing);
* **Apple In-App Purchase** (for iOS users).
