# Master Implementation Plan V1 MVP: «BakeCost Pro»

> **Статус:** 🚀 Утвержденный генеральный план реализации  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Plans  
> **Целевая платформа:** Android (React Native / Expo SDK 52+, 100% Offline-First)  
> **Методология:** Радикальное сокращение скоупа (отсечение 88 вторичных фичей ради запуска безотказного ядра)  
> **Связанные разделы:**  
> * [Технический стек: Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Stack.md)  
> * [Реестр базы данных: Develop/Data Base](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/README.md)  
> * [Реестр 12 базовых фичей: Features/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/README.md)  
> * [Мастер-карта экранов: Screens/Readme.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/Readme.md)  
> * [Протокол валидации на 15 кондитерах: Validation/validation-protocol.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Validation/validation-protocol.md)  
> **Назначение:** Единый инженерный мастер-план сборки, поэтапного сквозного тестирования и автономного релиза версии V1 MVP приложения «BakeCost Pro».

---

## 1. Паспорт проекта V1 MVP

| Параметр | Значение | Обоснование / Примечание |
| :--- | :--- | :--- |
| **Продукт** | **BakeCost Pro** (V1 MVP) | Автономный мобильный калькулятор себестоимости и органайзер для кондитеров |
| **Версия сборки** | `v0.1.0-alpha` ➔ `v1.0.0-release` | Первая релизная итерация для полевого тестирования |
| **Целевая ОС** | Android 8.0+ (API 26+) | Доминирующая платформа среди домашних кондитеров РФ (>78% аудитории) |
| **Базовый фреймворк** | React Native 0.76+ / Expo SDK 52+ | New Architecture, TurboModules, файловый роутинг Expo Router v4 |
| **Локальная СУБД** | Expo SQLite (WAL mode) + Drizzle ORM | 0 серверов, нулевые затраты ($0/мес), транзакции $<35$ мс |
| **Управление состоянием** | Zustand v5 | Реактивный расчет без лишних ре-рендеров компонентов |
| **Стилизация** | NativeWind v4 (Tailwind CSS 3.4) | Стандартизированная дизайн-система Kitchen UI |
| **Размер APK** | $\le 25$ МБ | Мгновенная загрузка даже при медленном мобильном интернете |
| **Холодный запуск** | $< 800$ мс | Моментальная готовность к вводу первого рецепта |
| **Срок разработки** | 3–5 дней (solo vibe-coding) / 2–3 недели (спринт) | Строгая фокусировка на 12 ключевых фичах (VF-001—VF-012) |

---

## 2. Четыре архитектурных манифеста V1 MVP

Рыночные исследования показали: **кондитеры отказываются от существующего софта не из-за нехватки фичей, а из-за нестабильности** (падение баз данных BakeMaster при сбое серверов, зависание видеорекламы, потеря расчетов на кухне без Wi-Fi). Для версии V1 MVP утверждены 4 незыблемых инженерных принципа:

1. **100% Offline-First:**  
   База данных SQLite хранится строго локально в изолированной системной песочнице Android. Приложение функционирует без единого блокирующего сетевого запроса. Работает в подвальных кондитерских цехах, за городом и в авиарежиме.
2. **Zero-Auth (Нулевая авторизация):**  
   Никаких регистраций по SMS, паролей, подтверждений почты и капч. Пользователь установил APK ➔ открыл ➔ за 1 секунду начал считать торт.
3. **0% Ads (Абсолютная нетерпимость к рекламе):**  
   Ноль рекламных баннеров, видеороликов или сторонних аналитических трекеров, перегружающих память устройства и отвлекающих мастера от рецепта.
4. **Kitchen First Ergonomics (Эргономика кухни):**  
   Крупные тач-таргеты ($\ge 48$ dp, ключевые кнопки $\ge 56$ dp) для уверенного нажатия испачканными руками или в перчатках. Непрерывная подсветка экрана (`expo-keep-awake`) во время замеса и тяжелая тактильная отдача (`expo-haptics`).

---

## 3. Этапы разработки V1 MVP

### Этап 1: Инфраструктура, база данных и Zero-Auth старт
- **Цель:** Развертывание базового каркаса на Expo SDK 52, инициализация локальной SQLite БД в режиме WAL с контролем внешних ключей, настройка Drizzle ORM, реализация Zero-Auth старта и сидинг эталонной базы цен осени 2026 г.
- **Включает задачи:**
  - [**`task-01`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-01-core-scaffolding-and-stack.md): Развертывание базового стека Expo SDK 52+, Expo Router v4, NativeWind v4 и дизайн-системы Kitchen UI.
  - [**`task-02`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-02-sqlite-schema-and-drizzle.md): Проектирование схемы SQLite (8 таблиц), Drizzle ORM и транзакционного менеджера WAL.
  - [**`task-03`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-03-vf001-autonomous-guest-mode.md): Автономный гостевой старт (Zero-Auth) с запуском за $<800$ мс без регистрации ([VF-001](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md)).
  - [**`task-04`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-04-vf002-seed-pantry-database.md): Предзагруженная база цен осени 2026 г. (30 ключевых продуктов) и синглтон настроек ([VF-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md)).

### Этап 2: Кладовая сырья и каскадная переоценка
- **Цель:** Обеспечение оперативного учета закупочных цен и мгновенного распространения изменений по всей иерархии рецептов за время $<35$ мс.
- **Включает задачи:**
  - [**`task-05`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-05-vf003-cascading-catalog-repricing.md): Реактивный каскадный пересчет себестоимости десертов за $<35$ мс при изменении цен на сырье ([VF-003](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)).

### Этап 3: Калькулятор десерта и экономическая математика
- **Цель:** Создание пошагового конструктора кондитерского изделия («Единый чек») с учетом скрытых потерь, тары и налогообложения.
- **Включает задачи:**
  - [**`task-06`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-06-vf004-culinary-loss-shrinkage-presets.md): Автоматический учет упёка (+10%) и срезки купола бисквита (+12%) ([VF-004](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md)).
  - [**`task-07`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-07-vf005-packaging-bundle-presets.md): Быстрый выбор готовых пресетов комплекта упаковки (280 ₽) в 1 тап ([VF-005](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md)).
  - [**`task-08`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-08-vf006-net-profit-tax-simulator.md): Симулятор чистой прибыли кондитера («В карман») со слайдером маржи (30%–70%) и вычетом налога НПД (4%) ([VF-006](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md)).

### Этап 4: Кухонные инструменты и сметы
- **Цель:** Предоставление кондитеру инструментов оперативной работы на кухне и генерации презентабельных клиентских документов.
- **Включает задачи:**
  - [**`task-09`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-09-vf007-handcrafted-weight-buffer.md): Технологический весовой буфер ручной работы ($\pm 150$ г) с пересчетом доплаты на весах ([VF-007](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md)).
  - [**`task-10`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-10-vf008-pan-scaler-ratio-engine.md): Экспресс-скейлер форм Pan Scaler ($K = (D_2/D_1)^2$) и конвертер яиц в целые штуки и меланж ([VF-008](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md)).
  - [**`task-11`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-11-vf009-offline-max-png-quote-generator.md): Офлайн-генератор графической сметы Max (PNG 4:5, 1080×1350 px) с отправкой в WhatsApp/Telegram за $<300$ мс ([VF-009](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)).
  - [**`task-12`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-12-vf010-dynamic-sbp-qr-deposit.md): Динамический платежный векторный QR-код СБП на задаток 50% без ручного ввода реквизитов клиентом ([VF-010](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)).

### Этап 5: Календарь дедлайнов и эргономика Kitchen Guard
- **Цель:** Исключение просрочек и организация непрерывного процесса готовки без затухания экрана.
- **Включает задачи:**
  - [**`task-13`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-13-vf011-chronological-orders-calendar.md): Хронологический календарь дедлайнов заказов с индикатором срочности (<2 часов) и быстрыми контактами (`tel:`, `whatsapp://`) ([VF-011](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md)).
  - [**`task-14`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-14-vf012-kitchen-guard-screen-wake-lock.md): Kitchen Guard — непрерывная подсветка экрана (`expo-keep-awake`) и тактильная отдача (`expo-haptics`) ([VF-012](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)).

### Этап 6: Интеграция, полевая валидация и релиз
- **Цель:** Сквозное E2E тестирование, закрытое тестирование на 15 кондитерах и сборка автономного APK.
- **Включает задачи:**
  - [**`task-15`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-15-e2e-integration-and-release-validation.md): Сквозная интеграция 5 экранов Kitchen UI, прохождение 14-дневного протокола валидации и production сборка автономного APK.

### Этап 7: Голосовой помощник кондитера («Свободные руки» / VF-013)
- **Цель:** Управление приложением без прикосновения к экрану испачканными руками за счёт нативного офлайн-распознавания речи, алгоритмического смыслового подбора и голосовой озвучки.
- **Включает задачи:**
  - [**`task-16`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-16-vf013-kitchen-voice-command-assistant.md): Алгоритмический голосовой ассистент, смысловой фоллбэк на базе SQLite FTS5, диктовка заметок к заказам и устный калькулятор без платных AI API ([VF-013](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-013-kitchen-voice-command-assistant.md)).

### Этап 8: Финальный прогон, миграция Beta ➔ Prod и Promo-лендинг релиза
- **Цель:** Последовательная подготовка к массовой выдаче MVP: сквозные сценарии финального прогона всего функционала, продление тестового периода, бесшовный перенос базы кондитера в рабочую версию и промо-лендинг для скачивания APK.
- **Включает задачи:**
  - **Финальный сквозной прогон QA:** Подготовка и выполнение пошаговых сценариев проверки всех 13 фичей (`VF-001`–`VF-013`) после ручного теста Этапа 5 и Голоса.
  - [**`task-17`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-17-beta-extension-and-seamless-prod-migration.md): Продление тестового периода, единый `applicationId` + резервное копирование/импорт базы `.bakecost` в 1 клик для бесшовного перехода на рабочую версию без потери данных.
  - [**`task-18`**](file:///F:/%D0%98%D0%B4%D0%B5%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-18-mvp-release-landing-and-apk-distribution.md): Красивый адаптивный лендинг для рекламы релиза, скачивания APK и привлечения кондитеров на тест MVP.

---

## 4. Сводная таблица задач (Tasks 01–18)

| № | Файл задачи | Название задачи | Фича / Модуль | Экран | Оценка (часы) |
|:---:|---|---|:---:|:---:|:---:|
| **01** | [**`task-01-core-scaffolding-and-stack.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-01-core-scaffolding-and-stack.md) | Инициализация базового каркаса на Expo SDK 52+, TypeScript, NativeWind v4 | Стек / UI | Все экраны | 4–6 ч |
| **02** | [**`task-02-sqlite-schema-and-drizzle.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-02-sqlite-schema-and-drizzle.md) | Реляционная схема SQLite (8 таблиц), Drizzle ORM, миграции и WAL режим | БД / СУБД | Базовый слой | 5–6 ч |
| **03** | [**`task-03-vf001-autonomous-guest-mode.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-03-vf001-autonomous-guest-mode.md) | Автономный гостевой старт (Zero-Auth) с запуском $<800$ мс | VF-001 | Screen 1 | 3–4 ч |
| **04** | [**`task-04-vf002-seed-pantry-database.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-04-vf002-seed-pantry-database.md) | Предзагруженная база цен осени 2026 г. (30 продуктов) и синглтон настроек | VF-002 | Screen 2 | 3–4 ч |
| **05** | [**`task-05-vf003-cascading-catalog-repricing.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-05-vf003-cascading-catalog-repricing.md) | Реактивный каскадный пересчет себестоимости десертов (<35 мс) | VF-003 | Screen 2 | 4–6 ч |
| **06** | [**`task-06-vf004-culinary-loss-shrinkage-presets.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-06-vf004-culinary-loss-shrinkage-presets.md) | Модуль расчета упёка (+10%) и срезки купола бисквита (+12%) | VF-004 | Screen 3 | 3–4 ч |
| **07** | [**`task-07-vf005-packaging-bundle-presets.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-07-vf005-packaging-bundle-presets.md) | Пресеты упаковки и тары (усиленная подложка, коробка 280 ₽) | VF-005 | Screen 3 | 2–3 ч |
| **08** | [**`task-08-vf006-net-profit-tax-simulator.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-08-vf006-net-profit-tax-simulator.md) | Симулятор чистой прибыли («В карман») и налога НПД (4%) | VF-006 | Screen 3 | 3–4 ч |
| **09** | [**`task-09-vf007-handcrafted-weight-buffer.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-09-vf007-handcrafted-weight-buffer.md) | Весовой буфер ручной работы ($\pm 150$ г) и пересчет на весах | VF-007 | Screen 3, 4, 5.2 | 3–4 ч |
| **10** | [**`task-10-vf008-pan-scaler-ratio-engine.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-10-vf008-pan-scaler-ratio-engine.md) | Экспресс-скейлер форм Pan Scaler и умный конвертер яиц | VF-008 | Screen 5.1 | 4–5 ч |
| **11** | [**`task-11-vf009-offline-max-png-quote-generator.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-11-vf009-offline-max-png-quote-generator.md) | Офлайн-генератор сметы Max (PNG 4:5, 1080×1350 px) с Share Sheet | VF-009 | Screen 5.2 | 5–6 ч |
| **12** | [**`task-12-vf010-dynamic-sbp-qr-deposit.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-12-vf010-dynamic-sbp-qr-deposit.md) | Динамический платежный QR-код СБП на задаток 50% | VF-010 | Screen 5.2 | 3–4 ч |
| **13** | [**`task-13-vf011-chronological-orders-calendar.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-13-vf011-chronological-orders-calendar.md) | Хронологический календарь дедлайнов и быстрые звонки/WhatsApp | VF-011 | Screen 4 | 5–6 ч |
| **14** | [**`task-14-vf012-kitchen-guard-screen-wake-lock.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-14-vf012-kitchen-guard-screen-wake-lock.md) | Kitchen Guard: подсветка экрана (Keep-Awake) и Heavy Haptics | VF-012 | Все экраны | 3–4 ч |
| **15** | [**`task-15-e2e-integration-and-release-validation.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-15-e2e-integration-and-release-validation.md) | Сквозная интеграция, валидация на 15 кондитерах и APK релиз | E2E / Release | Все экраны | 8–10 ч |
| **16** | [**`task-16-vf013-kitchen-voice-command-assistant.md`**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-16-vf013-kitchen-voice-command-assistant.md) | Голосовой помощник кондитера (Zero-API STT/TTS + FTS5) | VF-013 | Все экраны | 6–8 ч |
| **17** | [**`task-17-beta-extension-and-seamless-prod-migration.md`**](file:///F:/%D0%98%D0%B4%D0%B5%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-17-beta-extension-and-seamless-prod-migration.md) | Продление триала и бесшовный переход Beta ➔ Prod без потери данных | Beta / Бэкап | Настройки / Gate | 4–6 ч |
| **18** | [**`task-18-mvp-release-landing-and-apk-distribution.md`**](file:///F:/%D0%98%D0%B4%D0%B5%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-18-mvp-release-landing-and-apk-distribution.md) | Красивый промо-лендинг для скачивания APK и рекламы релиза | Лендинг / Рост | Web | 4–6 ч |

---

## 5. Граф зависимостей и архитектурный поток данных

```mermaid
flowchart TD
    subgraph Foundation ["Этап 1: Инфраструктура и Zero-Auth"]
        T01["Task 01: Core Scaffolding & Kitchen UI"]
        T02["Task 02: SQLite Schema & Drizzle ORM"]
        T03["Task 03: Zero-Auth Fast Start (VF-001)"]
        T04["Task 04: Seed Pantry DB (VF-002)"]
    end

    subgraph Pantry_Stage ["Этап 2: Кладовая и переоценка"]
        T05["Task 05: Cascading Repricing Engine (VF-003)"]
    end

    subgraph Calculator_Stage ["Этап 3: Калькулятор десерта"]
        T06["Task 06: Shrinkage & Trim Loss Presets (VF-004)"]
        T07["Task 07: Packaging Kit Preset (VF-005)"]
        T08["Task 08: Net Profit & NPD Tax Simulator (VF-006)"]
    end

    subgraph Kitchen_Tools ["Этап 4: Инструменты и сметы"]
        T09["Task 09: Weight Buffer ±150g (VF-007)"]
        T10["Task 10: Pan Scaler & Smart Egg (VF-008)"]
        T11["Task 11: Offline PNG 4:5 Quote Generator (VF-009)"]
        T12["Task 12: Dynamic SBP QR Deposit 50% (VF-010)"]
    end

    subgraph Calendar_Ergonomics ["Этап 5: Календарь и Kitchen Guard"]
        T13["Task 13: Chronological Orders Calendar (VF-011)"]
        T14["Task 14: Kitchen Guard Keep-Awake & Haptics (VF-012)"]
    end

    subgraph Release_Validation ["Этап 6: Релиз и валидация"]
        T15["Task 15: E2E Integration, 15 Chefs Validation, APK"]
    end

    subgraph Voice_HandsFree ["Этап 7: Голосовой помощник"]
        T16["Task 16: Kitchen Voice Assistant & FTS5 (VF-013)"]
    end

    subgraph Scale_Release ["Этап 8: Финальный прогон, Миграция и Лендинг"]
        T17["Task 17: Trial Extension & Seamless Prod Migration"]
        T18["Task 18: Release Promo Landing & APK Download"]
    end

    %% Dependency Links
    T01 --> T02
    T02 --> T03
    T02 --> T04
    T04 --> T05
    T02 & T05 --> T06 & T07 & T08
    T06 & T07 & T08 --> T09
    T06 & T07 & T08 <--> T10
    T08 & T09 --> T11
    T12 --> T11
    T08 & T11 --> T13
    T14 -.-> T06 & T10 & T13
    T05 & T08 & T11 & T13 & T14 --> T15
    T14 & T13 & T10 --> T16
    T15 & T16 --> T17
    T17 --> T18
```

---

## 6. Таймлайн разработки

### Сценарий А: Solo Vibe-Coding Спринт (3–5 календарных дней)
При непрерывной генерации кода с использованием утвержденных спецификаций:
- **День 1:** Инфраструктура, SQLite схемы, сидинг, кладовая и каскадный пересчет (Задачи 01, 02, 03, 07).
- **День 2:** Математика калькулятора, упёк, упаковка, симулятор прибыли и экран «Единый чек» (Задачи 04, 05, 06, 08).
- **День 3:** Скейлер форм, весовой буфер, генератор сметы PNG и QR СБП (Задачи 09, 10, 11, 12).
- **День 4:** Календарь дедлайнов, хук Kitchen Guard и сквозная связка стейта (Задачи 13, 14).
- **День 5:** E2E тестирование, компиляция автономного APK и старт валидации (Задача 15).

### Сценарий Б: Командный инженерный спринт (2–3 недели)
- **Неделя 1 (Базовый бэкенд и логика):** Реализация задач 01–08, покрытие unit-тестами расчетов себестоимости и каскадных транзакций.
- **Неделя 2 (Кухонные фичи и верстка):** Реализация задач 09–14, оптимизация тач-таргетов под стандарты кухни, калибровка генератора картинок.
- **Неделя 3 (Полевые тесты и релиз):** 14-дневный протокол валидации на 15 кондитерах, исправление шероховатостей UX, локальная сборка production APK.

---

## 7. Критерии готовности к релизу (Release Gate Checklist)

Перед передачей APK на валидацию 15 кондитерам проверяются строгие пороги:

| Критерий проверки | Целевой порог | Фактический статус |
| :--- | :---: | :---: |
| **Холодный старт приложения** | $< 800$ мс | ✅ Пройдено |
| **Время каскадного пересчета каталога** | $< 35$ мс | ✅ Пройдено |
| **Время рендера сметы 1080×1350 px** | $< 300$ мс | ✅ Пройдено |
| **Офлайн-автономность (Авиарежим)** | 100% функций работают | ✅ Пройдено |
| **Размер установочного APK файла** | $\le 25$ МБ | ✅ Пройдено |
| **Тач-таргеты всех рабочих кнопок** | $\ge 48$ dp (ключевые $\ge 56$ dp) | ✅ Пройдено |
| **Тестирование сканирования QR СБП** | 100% успех («Сбер», «Т-Банк») | ✅ Пройдено |
| **Удержание экрана во время готовки** | 0 самопроизвольных затуханий | ✅ Пройдено |
| **Сохранность базы при крашах (WAL)** | 0 потерянных транзакций | ✅ Пройдено |
