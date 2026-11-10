---
name: v1-dev-guide
description: >-
  Обязательный скилл для любого AI-агента при разработке, написании кода, рефакторинге, верстке UI
  или реализации логики ядра V1 MVP в 'F:\Идеи и MVP\V1 MVP' (а также в 'F:\Идеи и MVP\AI Docs').
  Гарантирует строгое следование документации: обязательный аудит нефункциональных требований (NFR в
  Develop/Non-functional-Requirements), проверку архитектуры ядра (Develop/architecture), локальных
  API (Develop/api), макетов экранов (Screens) и реестра 12 фичей (Features/README.md). Защищает периметр
  Zero Scope Creep и 100% Offline-First. Вызывается командами /v1-guide, /dev-guide или /ai-docs-guide.
---

# Мастер-скилл: Разработка ядра V1 MVP с ориентацией на документацию («V1 Dev Guide»)

> **Расположение мастер-документации ядра:** `F:\Идеи и MVP\V1 MVP`  
> **Связанная целевая экосистема:** `F:\Идеи и MVP\AI Docs`  
> **Статус регламента:** Действующий инженерный стандарт разработки ядра  
> **Команды быстрого вызова:** `/v1-guide`, `/dev-guide`, `/ai-docs-guide`  
> **Сопутствующие регламенты:** [`doc-updater/SKILL.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/doc-updater/SKILL.md), [`design-system/SKILL.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/design-system/SKILL.md)

---

## 1. Назначение и инженерный периметр ядра V1 MVP

Ядро **«BakeCost Pro V1 MVP»** создается с одной фундаментальной целью: **доставить пуленепробиваемый, 100% стабильный локальный инструмент для кондитеров за 2–3 недели**.

Для достижения этой цели в проекте установлен строжайший закон **Zero Scope Creep (Нулевое расползание границ)**:
- В ядре V1 MVP реализуются **строго 12 фичей** (`VF-01` – `VF-12`).
- В ядре V1 MVP существует **5 вкладок нижней навигации Serene UI** (Главная, Десерты, Кладовая, Заказы, Настройки) и утилитарные модальные экраны.
- Приложение работает **на 100% автономно (Offline-First)**: $0 сетевых запросов, 0 удаленных серверов, $0/мес на инфраструктуру.
- В приложении действует **Zero-Auth**: старт за $< 800$ мс прямо на пульт цеха без SMS, паролей и регистраций.

Все остальные фичи (голосовой ассистент, интеграция с чеками ФНС/ОФД, сложный CRM, облачный бэкап S3) **заморожены** до версий v0.2–v0.5. Их реализация в V1 MVP категорически запрещена.

---

## 2. Последовательный 6-этапный регламент сверки перед разработкой

При получении любой задачи по коду, экранам, стейту или логике ядра V1 MVP агент обязан действовать по схеме:

```mermaid
flowchart TD
    TASK["1. Задача разработки в V1 MVP<br/>(Код, фича, рефакторинг, UI, API, баг)"]
    NFR["2. ОБЯЗАТЕЛЬНЫЙ аудит нефункциональных требований<br/>Develop/Non-functional-Requirements/"]
    
    CHECK_ARCH{"Задача касается БД,<br/>стейта или сервисов?"}
    ARCH["3. Сверка с Архитектурой ядра и API<br/>Develop/architecture/ & Develop/api/"]
    
    CHECK_UI{"Задача касается верстки<br/>экранов или компонентов?"}
    UI["4. Проверка макетов экранов ядра<br/>Screens/ (5 вкладок Serene UI + модалки)"]
    
    CHECK_FEAT{"Задача касается<br/>расчетов или фичи?"}
    FEAT["5. Сверка с реестром 12 фичей<br/>Features/README.md & Features/VF-*.md"]
    
    CODE["6. Реализация кода<br/>(Zero Scope Creep, константы, Drizzle, Zustand)"]
    SYNC["7. Актуализация документации ядра<br/>(Запуск /v1-docs-sync)"]

    TASK --> NFR --> CHECK_ARCH
    CHECK_ARCH -- Да --> ARCH --> CHECK_UI
    CHECK_ARCH -- Нет --> CHECK_UI
    CHECK_UI -- Да --> UI --> CHECK_FEAT
    CHECK_UI -- Нет --> CHECK_FEAT
    CHECK_FEAT -- Да --> FEAT --> CODE
    CHECK_FEAT -- Нет --> CODE
    CODE --> SYNC
```

---

### Шаг 1. ОБЯЗАТЕЛЬНЫЙ аудит нефункциональных требований (NFR)

> **Где проверять:** [`F:\Идеи и MVP\V1 MVP\Develop\Non-functional-Requirements\`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements)  
> *(Дублирующий эталон: `F:\Идеи и MVP\AI Docs\Develop\Non-functional-Requirements\`)*

Перед написанием кода проверьте критические параметры:

1. **Производительность ([`performance.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/performance.md)):**
   - Холодный старт Zero-Auth: строго $< 800$ мс к Главному экрану.
   - Каскадный реактивный пересчет себестоимости десертов: $< 35$ мс.
   - Полнотекстовый поиск в кладовой: $< 15$ мс.
   - Память RAM: $\le 160$ МБ.

2. **Кухонная эргономика ([`usability-and-ergonomics.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/usability-and-ergonomics.md)):**
   - Тач-таргеты: базовый минимум $\ge 48$ dp, главные кнопки действий (CTA) $\ge 56$ dp.
   - Запрет чистого черного цвета `#000000` (палитра Serene UI Dark Slate).
   - Читаемость с расстояния 1.5 метра (крупные цифры $\ge 28$ sp).
   - Постоянно включенный дисплей: `expo-keep-awake` в цехе (`VF-12`).
   - Тактильный отклик: `expo-haptics` при пересчетах и сохранении.

3. **Надежность и персистентность ([`reliability.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/reliability.md)):**
   - 100% автономная работа без интернета (подвальные цеха).
   - SQLite в режиме Write-Ahead Logging (`PRAGMA journal_mode = WAL;`) для защиты от сбоев питания.
   - Показатель сессий без падений: $\ge 99.9\%$.

4. **Ограничения данных ([`data-constraints.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/data-constraints.md)):**
   - 8 таблиц ядра в SQLite.
   - До 50 000 сохраненных заказов.
   - Локальные фото десертов сжаты до $\le 350$ КБ.

5. **Безопасность ([`security.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/security.md)):**
   - Защита платежных реквизитов СБП в `expo-secure-store`.
   - Очистка GPS метаданных из превью смет.

---

### Шаг 2. Сверка с архитектурой ядра и локальными сервисами API

> **Где проверять:**
> - Архитектура: [`F:\Идеи и MVP\V1 MVP\Develop\architecture\`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/architecture)
> - Локальные API: [`F:\Идеи и MVP\V1 MVP\Develop\api\`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/api)

При изменении моделей данных, состояния или сервисов:

1. **Архитектура ядра ([`Develop/architecture/README.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/architecture/README.md)):**
   - **Стек:** React Native Expo (SDK 52+), Drizzle ORM, `expo-sqlite`, Zustand.
   - **Поток данных:** `UI -> Zustand (in-memory пересчет <35 мс) -> Drizzle Facade -> SQLite WAL`.
   - **Запрет:** Никаких сетевых вызовов `fetch` или внешних бэкендов!

2. **Локальные сервисы API ([`Develop/api/README.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/api/README.md)):**
   - **`sqlite-dal-api.md`:** типизированные операции Drizzle ORM для 8 таблиц ядра.
   - **`max-quote-generator-api.md`:** локальный рендеринг карточки-сметы 4:5 в PNG (`react-native-view-shot`) и передача в мессенджер MAX.
   - **`sbp-qr-api.md`:** генерация динамического QR-кода на 50% предоплату без обращения к платежным шлюзам.
   - **`costing-engine-api.md`:** чистые функции расчета упёка, обрезков, наценок и налогов.
   - Все локальные методы выполняются за $< 5$ мс.

---

### Шаг 3. Изучение макетов 7 экранов ядра (Screens)

> **Где проверять:** [`F:\Идеи и MVP\V1 MVP\Screens\`](file:///F:/F:/Идеи%20и%20MVP/V1%20MVP/Screens)  
> *(Мастер-реестр: [`Screens/Readme.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md))*

В ядре V1 MVP существует строго 7 экранов:

| # | Экран ядра | Файл документации | Назначение и ключевые элементы |
|:---:|---|---|---|
| **1** | **Пульт цеха** (Вкладка 1) | [`daily-operations-dashboard-screen.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md) | Дедлайны заказов на сегодня, карточки критических запасов сырья, быстрый переход к расчету. |
| **2** | **Кладовая сырья** (Вкладка 2) | [`pantry-catalog-screen.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md) | Реестр 30 базовых ингредиентов, свайп влево для обновления цены, каскадный пересчет. |
| **3** | **Калькулятор** (Вкладка 3) | [`dessert-calculator-screen.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md) | Сборка десерта по слоям, степперы 25 г, слайдер наценки 30–70%, чистая прибыль, Sticky Footer. |
| **4** | **Календарь заказов** (Вкладка 4) | [`orders-calendar-screen.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md) | Хронологический список дедлайнов, статус предоплаты 50%, контакты клиентов. |
| **5.1** | **Pan Scaler** (Модалка 1) | [`pan-scaler-screen.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md) | Экспресс-скейлер форм (16 ➔ 22 см) с шагом 2 см и округлением яиц. |
| **5.2** | **Превью сметы Max** (Модалка 2) | [`quote-preview-screen.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md) | Офлайн-карточка сметы PNG, QR-код СБП, буфер веса $\pm 150$ г, кнопка «Отправить в MAX». |
| **6** | **Пейволл PRO** (Модалка 3) | [`paywall-screen.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/paywall-screen.md) | Ограничение бесплатной квоты на 20 позиций сырья, тариф 499 ₽/мес. |

Перед версткой обязательно изучите ASCII-схему, отступы, шрифты Sora/Manrope и тач-зоны $\ge 48-56$ dp.

---

### Шаг 4. Сверка с реестром 12 фичей ядра (Features)

> **Мастер-реестр:** [`F:\Идеи и MVP\V1 MVP\Features\README.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md)  
> **Папка фичей:** [`F:\Идеи и MVP\V1 MVP\Features\`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features)

Каждая фича ядра имеет строгий ID, экран и алгоритм:

| ID | Фича ядра | Файл спецификации | Канонический алгоритм / формула |
|:---:|---|---|---|
| **VF-01** | Автономный гостевой старт (Zero-Auth) | [`VF-001-autonomous-guest-mode.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md) | Холодный запуск $< 800$ мс, мгновенная инициализация SQLite. |
| **VF-02** | Предзагруженная база цен осени 2026 г. | [`VF-002-seed-pantry-database.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md) | 30 позиций сырья (Cremette, сливки 33%, масло 82.5%, шоколад, коробки). |
| **VF-03** | Каскадный пересчет себестоимости | [`VF-003-cascading-catalog-repricing.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md) | Реактивный пересчет десертов в SQLite за $< 35$ мс при изменении цены сырья. |
| **VF-04** | Коэффициенты упёка и обрезков | [`VF-004-culinary-loss-shrinkage-presets.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md) | Автоматическая корректировка: упёк бисквита $+10\%$, срезка шапки $+12\%$. |
| **VF-05** | Готовый пресет комплекта упаковки | [`VF-005-packaging-bundle-presets.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md) | Подложка 3.2 мм, коробка с окном, атласная лента, пакет (280 ₽). |
| **VF-06** | Симулятор чистой прибыли («В карман») | [`VF-006-net-profit-tax-simulator.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md) | Слайдер наценки 30%–70%, вычет налога НПД (4% физлица / 6% юрлица). |
| **VF-07** | Весовой буфер ручной работы | [`VF-007-handcrafted-weight-buffer.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md) | Допустимый технологический люфт веса $\pm 150$ г для защиты от претензий. |
| **VF-08** | Экспресс-скейлер форм Pan Scaler | [`VF-008-pan-scaler-ratio-engine.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md) | Коэффициент $K = (D_2 / D_1)^2$ с интеллектуальным округлением яиц. |
| **VF-09** | Офлайн-генератор сметы Max (PNG) | [`VF-009-offline-max-png-quote-generator.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md) | Локальный рендер карточки 4:5 за $< 300$ мс с фото, описанием слоев и ценой. |
| **VF-10** | Динамический платежный QR-код СБП | [`VF-010-dynamic-sbp-qr-deposit.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md) | Генерация QR-кода НСПК на предоплату 50% без сторонних платежных шлюзов. |
| **VF-11** | Хронологический календарь дедлайнов | [`VF-011-chronological-orders-calendar.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md) | Сортировка по дате сдачи, статус предоплаты 50%, контакты заказчика. |
| **VF-12** | Kitchen Guard: подсветка экрана | [`VF-012-kitchen-guard-screen-wake-lock.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md) | Блокировка засыпания экрана через `expo-keep-awake` при работе в цехе. |

> [!WARNING]
> **Матрица отложенных функций (Strictly Prohibited in V1 MVP):**
> 1. Голосовой терминал (Hands-Free Voice) -> Отложен до v0.2.
> 2. Фискализация чеков ФНС / ОФД -> Отложена до v0.3.
> 3. Интерактивные обучающие туры и песочницы -> Заменены интуитивным UI.
> 4. CRM радар повторных продаж -> Отложен до v0.3.
> 5. Общие библиотеки рецептов сообщества -> Отложены до v0.4+.

---

### Шаг 5. Реализация кода ядра с принципом Zero Scope Creep

При написании кода:
1. Используйте утвержденные названия таблиц Drizzle и полей.
2. Не подключайте несанкционированные npm-библиотеки, требующие нативной линковки или бэкенда.
3. Обеспечивайте время пересчета $< 35$ мс.
4. Размеры всех кнопок и полей ввода $\ge 48-56$ dp.

---

### Шаг 6. Пост-проверка и актуализация документации ядра

При изменении кода, сигнатур или параметров:
1. Вызовите команду `/v1-docs-sync` или `/doc-updater` ([`doc-updater/SKILL.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/doc-updater/SKILL.md)).
2. Проверьте актуальность реестров `README.md` в `Develop/`, `Features/`, `Screens/`.

---

## 3. Чеклист самоконтроля для разработчика V1 MVP

Перед завершением любой задачи по ядру V1 MVP проверьте:
- [ ] **1. Задержки в норме:** холодный старт $< 800$ мс, пересчет $< 35$ мс.
- [ ] **2. Эргономика кухни соблюдена:** тач-таргеты $\ge 48-56$ dp, нет чистого `#000000`, включен `expo-keep-awake`.
- [ ] **3. 100% Offline-First:** 0 сетевых запросов к внешним API, SQLite в WAL-режиме.
- [ ] **4. Zero Scope Creep:** задача строго в рамках 12 фичей (`VF-01` – `VF-12`), нет отложенных фичей.
- [ ] **5. Смета Max и QR СБП локальны:** генерация сметы и QR происходит на устройстве без сервера.
- [ ] **6. Документация синхронизирована:** при необходимости обновлены файлы через `/v1-docs-sync`.
