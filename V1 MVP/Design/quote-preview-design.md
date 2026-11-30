# Дизайн экрана: «Генератор сметы с нативной шторкой отправки» (Screen 5.2)

> **Статус:** ✅ Утвержденный дизайн экрана V1 MVP  
> **Дата:** Октябрь 2026  
> **Раздел:** Design (V1 MVP)  
> **Связанный экран:** [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  
> **Роут Expo Router:** `app/(modals)/quote-preview.tsx` (Модальное окно экспорта)  
> **Стиль:** Frosted Kitchen Ledger (Serene UI)  
> **Фичи ядра:** [VF-07](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md), [VF-09](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md), [VF-10](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)  
> **Назначение:** Модалка формирования презентабельной графической PNG-карточки 4:5 для отправки клиентам в мессенджеры: брендинг кондитера, фото торта, слои начинки, весовой буфер ($\pm 150$ г), правила перевозки на полу авто и динамический векторный QR-код СБП для оплаты 50% задатка без комиссии.

---

## 1. Концепция и эстетика сметы

Экран 5.2 превращает хаотичные договоренности в чатах мессенджеров в **высококлассный коммерческий документ**:
- **Формат 4:5:** Идеально заполняет экран смартфона клиента в WhatsApp и Telegram без необходимости открывать PDF.
- **Юридическая защита (VF-07):** В строке веса явно прописан выбранный допуск десерта/заказа (`±10 г` для пирожных/капкейков, `±50 г` для бенто, `±100/150/200 г` для тортов и ярусных тортов), например: `2.0 кг (буфер 1.85 – 2.15 кг)`, защищающий кондитера от необоснованных претензий за недовес/перевес.
- **Динамический QR СБП (VF-10):** Векторный QR-код Национальной системы платежных карт (НСПК), в который зашит номер телефона кондитера и сумма задатка (50%). Клиент наводит камеру смартфона и оплачивает за 15 секунд.
- **Отправка в 1 тап через нативную шторку ОС (Вариант 1):** По нажатию «Отправить смету» приложение обращается к операционной системе смартфона (`expo-sharing`). Телефон сам показывает нижнюю плашку со всеми установленными мессенджерами (WhatsApp, Telegram, Max, VK, Viber) и почтовыми клиентами (Gmail, Mail.ru, Яндекс.Почта, Outlook).
- **Стили карточки:** Переключатель тем оформления: `[ ✨ Пудровый ]`, `[ Минимал ]`, `[ Крафт ]`.

---

## 2. Анатомия компонентов и разметка

```
Quote Preview Modal View (px-4 pt-4 pb-10)
├── ModalHeader (flex-row justify-between items-center)
│   ├── CloseButton ([ ✕ Закрыть ] h-10 px-3)
│   ├── Title ("Смета для клиента")
│   └── StylePicker ([ 🎨 Стиль ])
├── StyleSelectorTabs (flex-row gap-2 mt-2)
│   ├── ActiveStyle ([ ✨ Пудровый ] rounded-md bg-primary text-primary-foreground)
│   ├── Style ([ Минимал ] rounded-md bg-muted)
│   └── Style ([ Крафт ] rounded-md bg-muted)
├── QuotePreviewCard (Контейнер 4:5 aspect-[4/5] rounded-xl bg-surface p-5 shadow-soft border mt-3)
│   ├── HeaderRow: Brand ("🎂 Кондитерская «Sweet Dreams»") • OrderNo ("#ORD-042")
│   ├── CakeImageHolder (h-36 rounded-lg bg-muted flex items-center justify-center)
│   ├── FillingDescription ("Шоколадный шифон, крем-чиз, соленая карамель, арахис")
│   ├── CalculationTable (mt-3 divide-y divide-border/30)
│   │   ├── BaseWeightRow ("Базовый вес: 2.0 кг (буфер 1.85–2.15 кг) • 3 600 ₽")
│   │   ├── DecorRow ("Декор: арахис в карамели • 360 ₽")
│   │   └── PackageRow ("Фирменная эко-упаковка • В подарок")
│   ├── TotalDueSection (mt-3 p-3 rounded-md bg-secondary/25)
│   │   ├── GrandTotal ("ИТОГО К ОПЛАТЕ: 3 960.00 ₽" font-bold)
│   │   ├── DepositRow ("Задаток для брони (50%): 2 000.00 ₽" text-primary font-bold)
│   │   └── BalanceRow ("Остаток при получении: 1 960.00 ₽")
│   ├── DeliveryNotice ("💡 Перевозить строго на ровном полу автомобиля с кондиционером!")
│   └── SbpQrSection (flex-row items-center gap-3 mt-3 p-3 border rounded-md bg-surface/80)
│       ├── QrCodeCanvas (size-20 bg-white p-1 rounded-sm)
│       └── QrText ("Оплата задатка 50% без комиссии по СБП (Тинькофф/Сбер)")
└── ShareButtonsBar (flex-row gap-3 mt-4)
    ├── SharePrimaryButton ([ 📤 ОТПРАВИТЬ СМЕТУ ] h-14 flex-1 bg-primary text-primary-foreground — вызов нативной шторки ОС)
    └── SavePngButton ([ 📥 СОХРАНИТЬ PNG ] h-14 px-5 border border-border bg-surface)
```

---

## 3. Токены и классы NativeWind

- Контейнер карточки 4:5: `aspect-[4/5] w-full rounded-xl border border-border bg-surface/90 p-5 shadow-soft backdrop-blur-xl`
- QR-контейнер: `size-20 rounded-md border border-border bg-white p-1 flex items-center justify-center`
- Кнопка отправки: `h-14 min-h-[56px] flex-1 rounded-md bg-primary flex-row items-center justify-center gap-2 active:scale-[0.98]`
