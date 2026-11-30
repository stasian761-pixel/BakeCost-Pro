# Реестр несоответствий ветки main: Комплексный аудит /reviewer

> **Документ:** `ISSUE-01-main-branch-compliance-audit.md`  
> **Статус:** 🔴 Открыт (Требуется устранение дефектов)  
> **Дата аудита:** 23 ноября 2026  
> **Проверяемая ветка:** `main` (коммит `945952e`)  
> **Инструмент аудита:** `/reviewer` ([`Subagents/reviewer.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Subagents/reviewer.md))  
> **Рабочая директория:** `F:\Идеи и MVP\V1 MVP`  
> **Нормативные регламенты:**  
> - 🛡️ Безопасность: [`Rules/security-rules.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/security-rules.md)  
> - ♻️ DRY и архитектура: [`Rules/dry-and-code-reuse-rules.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/dry-and-code-reuse-rules.md)  
> - 🧪 Тестирование: [`Skills/test-writer/SKILL.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/test-writer/SKILL.md)  
> - 📚 Синхронизация документации: [`Skills/doc-updater/SKILL.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/doc-updater/SKILL.md)  
> - 📜 Общие правила ядра: [`GEMINI.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/GEMINI.md)

---

## 1. Сводная карточка аудита

| Метрика | Значение на ветке `main` | Норматив проекта | Статус |
|---|:---:|:---:|:---:|
| **Компиляция TypeScript (`tsc --noEmit`)** | 0 ошибок | 0 ошибок (`strict: true`) | ✅ PASSED |
| **Автотесты Vitest (`npm test`)** | 44 файла / 230 тестов | 100% pass | ✅ PASSED |
| **Expo Lint (`npx expo lint`)** | 12 предупреждений | 0 ошибок / 0 варнингов | ⚠️ WARNING |
| **Сетевые вызовы (100% Offline-First)** | 0% вызовов (`fetch`/`axios` = 0) | 0% вызовов | ✅ PASSED |
| **Запрет чистого черного цвета `#000000`** | 0 вхождений | 0 вхождений | ✅ PASSED |
| **Запрет типа `any`** | 0 вхождений | 0 вхождений | ✅ PASSED |
| **Запрещенные библиотеки (`moment`, `date-fns`, `luxon`)** | 0 импортов | 0 импортов (строго `dayjs`) | ✅ PASSED |
| **Изоляция SQLite в системной песочнице** | `openDatabaseSync('bakecost.db')` | Изолированная песочница | ✅ PASSED |
| **Директивы SQLite PRAGMA** | WAL, foreign_keys=ON, synchronous=NORMAL | Обязательны | ✅ PASSED |
| **Тач-таргеты кухни ($\ge 48 \times 48$ dp, CTA $\ge 56$ dp)** | Нарушения в `index.tsx`, `orders.tsx` | Строго $\ge 48$ dp | 🚫 BLOCKER |
| **Защита периметра (Zero Scope Creep)** | Найдены элементы «Голосовой ассистент» | Строго запрещен в V1 | 🚫 BLOCKER |
| **Реализация 12 фичей ядра (`VF-01`..`VF-12`)** | `VF-07`, `VF-08`, `VF-09`, `VF-010` — моки/заглушки | Полная реализация в коде | 🚫 BLOCKER |
| **Карта экранов (`Screens/Readme.md`)** | Лишний экран `calendar.tsx`, моки в `quote` и `scaler` | Строго утвержденная структура | 🚫 BLOCKER |
| **Единый источник типов и запрет инлайн-математики (DRY)** | Инлайн-формулы в `pan-scaler.tsx`, `toFixed(2)` | Вынос в калькуляторы | ⚠️ WARNING |
| **Использование `new Date()` вместо `dayjs`** | 2 вызова в `bootstrap-service.ts` | Строго `dayjs` | ⚠️ WARNING |

---

## 2. 🚫 Блокирующие проблемы (BLOCKER)

### BLOCKER-01: Нарушение периметра Zero Scope Creep — элементы «Голосового ассистента»
> **Статус решения:** ⏸️ Отложено решением владельца продукта (кнопка сохранена, подключение логики отложено на следующие фазы).
- **Файлы:**
  - [`V1 MVP/app/app/(tabs)/index.tsx#L41-L47`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/index.tsx#L41-L47)
  - [`V1 MVP/app/app/(tabs)/settings.tsx#L225-L230`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/settings.tsx#L225-L230)
- **Нарушение:** В шапке главного дашборда размещена кнопка голосового помощника `<Mic size={20} color="#C4552D" />` с `accessibilityLabel="Голосовой помощник"`. В настройках пекарни добавлен пункт «Режим кухни: Голос Алёна».
- **Регламент:** [`V1 MVP/GEMINI.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/GEMINI.md#L18): *«Любые новые идеи (OCR, облако S3, голосовой ассистент) откладываются в патч-планы AI Docs/Task new patch/»*.
- **Текущий статус:** Кнопка сохранена с зоной нажатия $\ge 48$ dp (`w-12 h-12`, `hitSlop={4}`).

---

### BLOCKER-02: Критическое нарушение тач-таргетов кухни (< 48 dp)
> **Статус решения:** ✅ Полностью устранено на ветке `Phase-4` (коммиты `2f99f8c` и `ffa1440`). Все кнопки дашборда, калькулятора, журнала заказов, модалок сметы и настроек приведены к нормативу $\ge 48 \times 48$ dp (основные CTA $\ge 56$ dp) без нарушения верстки, подтверждено 100% прохождением автотестов Vitest (`DashboardScreen.test.tsx`, `OrdersScreen.test.tsx`, `SettingsScreen.test.tsx`, `QuoteScreen.test.tsx`).
- **Файлы:**
  - [`V1 MVP/app/app/(tabs)/index.tsx#L41-L47`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/index.tsx#L41-L47) (кнопка микрофона увеличена до `w-12 h-12` с `hitSlop={4}`)
  - [`V1 MVP/app/app/(tabs)/index.tsx#L97-L103`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/index.tsx#L97-L103) (кнопка «Готов» увеличена до `min-h-[48px]`)
  - [`V1 MVP/app/app/(tabs)/index.tsx#L104-L111`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/index.tsx#L104-L111) (кнопка «Позвонить клиенту» увеличена до `w-12 h-12`)
  - [`V1 MVP/app/app/(tabs)/index.tsx#L127-L135`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/index.tsx#L127-L135) (кнопка «Открыть заказ» увеличена до `min-h-[48px]`)
  - [`V1 MVP/app/app/(tabs)/index.tsx#L180-L197`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/index.tsx#L180-L197) (баннер инфляции `min-h-[56px]`, контейнер иконки `w-12 h-12`)
  - [`V1 MVP/app/app/(tabs)/calculator.tsx`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/calculator.tsx) (степперы маржи `[-]` и `[+]` расширены с `hitSlop={8}`)
  - [`V1 MVP/app/app/(tabs)/orders.tsx`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/orders.tsx) (кнопки смены месяцев `w-12 h-12` с `hitSlop={6}`, «Сегодня» с `hitSlop={8}`, ячейки дней с `hitSlop={4}`, кнопки закрытия модалок с `hitSlop={6..10}`)
  - [`V1 MVP/app/app/quote/[orderId].tsx`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/quote/[orderId].tsx) (кнопки закрытия Zoom модалки и Share шторки расширены `hitSlop={8..10}`)
  - [`V1 MVP/app/app/(tabs)/settings.tsx`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/settings.tsx) (кнопка закрытия модалки и пресетные чипы ставок расширены `hitSlop={6..10}`)
- **Нарушение:** Интерактивные элементы кухни имели физический размер меньше $48 \times 48$ dp.
- **Регламент:** [`Rules/code-quality-and-testing-rules.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/code-quality-and-testing-rules.md), [`GEMINI.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/GEMINI.md#L45).
- **Результат исправления:** Все интерактивные элементы ядра строго соответствуют нормативу $\ge 48 \times 48$ dp. 53 тестовых набора (322 теста) проходят со 100% успехом.

---

### BLOCKER-03: Фичи ядра VF-007, VF-008, VF-009, VF-010 представлены статическими UI-заглушками
- **Файлы:**
  - [`V1 MVP/app/app/pan-scaler.tsx`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/pan-scaler.tsx) (VF-008)
  - [`V1 MVP/app/app/quote/[orderId].tsx`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/quote/[orderId].tsx) (VF-009, VF-010)
  - [`V1 MVP/app/app/(tabs)/calculator.tsx`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/calculator.tsx) (VF-007, VF-008)
  - [`V1 MVP/app/app/(tabs)/settings.tsx`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/settings.tsx) (VF-010)
  - [`V1 MVP/app/app/(tabs)/orders.tsx`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/orders.tsx) (VF-007, VF-011)
- **Нарушение:**
  1. **VF-008 (Pan Scaler):** Экран `pan-scaler.tsx` имеет жестко зашитые `sourceDiameter = 16`, `targetDiameter = 22` без возможности редактирования, без Smart Egg Converter, без поддержки форм разной геометрии (квадрат/прямоугольник), кнопка в `calculator.tsx` отсутствует.
  2. **VF-009 (Графическая смета PNG 4:5):** В `quote/[orderId].tsx` нет генерации графической карточки PNG 4:5 через `captureRef`, нет компонента `QuoteCardView`, нет переключателя тем («☀️ Светлая / 🌙 Темная»), данные заказа полностью захардкожены («Торт Сникерс 2.0 кг», «3 950 ₽»).
  3. **VF-010 (Динамический QR СБП):** Вместо реального векторного QR-кода на задаток 50% отрисовывается статическая иконка Lucide `<QrCode size={120} />`, реквизиты СБП не настраиваются в `settings.tsx`, отсутствуют банковские диплинки (ГОСТ Р 56042-2014 / НСПК СБП).
  4. **VF-007 (Весовой буфер ±150 г):** В калькуляторе отсутствуют чипы допуска веса, а в журнале заказов отсутствует модальное окно фактического взвешивания и расчета доплаты за перевес.
- **Регламент:** Реестр обязательных фичей ядра [`Features/README.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md).
- **Примечание:** В ветке `Phase-4` эти сервисы и компоненты уже частично разработаны, но **не объединены в `main`**.

---

### BLOCKER-04: Несанкционированный экран `calendar.tsx` и нарушение структуры навигации
- **Файл:** [`V1 MVP/app/app/(tabs)/calendar.tsx`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/calendar.tsx)
- **Нарушение:**
  - В каталоге `(tabs)` находится файл `calendar.tsx`, содержащий 100% фиктивные статичные данные (`ord-1042`, `ord-1043`).
  - При нажатии кнопки «Новый заказ» (`+`) в `orders.tsx:135` происходит не открытие модалки создания заказа, а навигация на этот устаревший мок-экран `router.push('/(tabs)/calendar')`.
  - В файле `calendar.tsx` зафиксированы 4 предупреждения линтера о неиспользуемых импортах (`KitchenButton`, `CalendarIcon`, `CheckCircle2`, `Phone`).
- **Регламент:** [`Screens/Readme.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md#L11-L30) (строго 5 вкладок таб-бара и модальные экраны; отдельный таб `calendar` не входит в утвержденную спецификацию).
- **Требуемое исправление:** Удалить файл `calendar.tsx`, убрать его регистрацию из `app/(tabs)/_layout.tsx`, а кнопку `+` в `orders.tsx` связать с модальным окном создания заказа.

---

### BLOCKER-05: Неинтерактивная сетка календаря в журнале заказов
- **Файл:** [`V1 MVP/app/app/(tabs)/orders.tsx#L195-L215`](file:///F:/Идеи%20и%20MVP/V1%20MVP/app/app/(tabs)/orders.tsx#L195-L215)
- **Нарушение:** Ячейки дат месяца отрисованы как невизуальные контейнеры `<View>` без обработчика `onPress`. Нажатие на число не фильтрует заказы по выбранному дню и не позволяет создать заказ на эту дату.
- **Регламент:** [`Screens/orders-calendar-screen.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md), фича [`VF-011`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md).
- **Требуемое исправление:** Обернуть ячейки дат в `Pressable` с минимальным тач-таргетом $48 \times 48$ dp, добавить фильтрацию заказов по нажатию на дату и кнопку быстрого создания заказа на выбранную дату.

---

## 3. ⚠️ Предупреждения и замечания (WARNING)

### WARNING-01: 12 предупреждений линтера `@typescript-eslint/no-unused-vars`
- **Файлы:**
  - `app/(tabs)/calendar.tsx:1:10` — неиспользуемый `KitchenButton`
  - `app/(tabs)/calendar.tsx:4:22` — неиспользуемый `CalendarIcon`
  - `app/(tabs)/calendar.tsx:4:36` — неиспользуемый `CheckCircle2`
  - `app/(tabs)/calendar.tsx:4:57` — неиспользуемый `Phone`
  - `app/(tabs)/orders.tsx:6:8` — неиспользуемый `CreateOrderDto`
  - `app/(tabs)/orders.tsx:29:3` — неиспользуемый `Clock`
  - `app/(tabs)/orders.tsx:36:3` — неиспользуемый `Sparkles`
  - `app/(tabs)/orders.tsx:427:9` — неиспользуемый `todayDate`
  - `src/core/database/client.web.ts:1:13` — неиспользуемый `schema`
  - `src/core/services/__tests__/cascading-repricing.test.ts:2:44` — неиспользуемый `vi`
  - `src/core/store/__tests__/beta-access-store.test.ts:2:8` — неиспользуемый `dayjs`
  - `src/ui/__tests__/BetaAppreciationCard.test.tsx:4:19` — неиспользуемый `Platform`
- **Регламент:** [`V1 MVP/Subagents/reviewer.md#L109`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Subagents/reviewer.md#L109).
- **Требуемое исправление:** Очистить неиспользуемые импорты и переменные, чтобы команда `npx expo lint` завершалась с 0 замечаний.

---

### WARNING-02: Использование запрещенного конструктора `new Date()` вместо `dayjs`
- **Файл:** [`V1 MVP/app/src/core/bootstrap/bootstrap-service.ts#L58-L59`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/bootstrap/bootstrap-service.ts#L58-L59)
  ```typescript
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ```
- **Файл:** [`V1 MVP/app/src/ui/__tests__/SettingsScreen.test.tsx#L47-L48`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/__tests__/SettingsScreen.test.tsx#L47-L48)
- **Нарушение:** Создание дат через нативный `new Date()` вместо утвержденной библиотеки проекта `dayjs`.
- **Регламент:** [`V1 MVP/GEMINI.md#L41`](file:///F:/Идеи%20и%20MVP/V1%20MVP/GEMINI.md#L41): *«Даты: строго dayjs (локаль ru). Запрещены moment, date-fns, luxon, new Date()»*.
- **Требуемое исправление:** Заменить на `dayjs().toISOString()`.

---

### WARNING-03: Инлайн-математика и прямое использование `.toFixed(2)` в компонентах
- **Файлы:**
  - [`V1 MVP/app/app/pan-scaler.tsx#L13`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/pan-scaler.tsx#L13): `((targetDiameter * targetDiameter) / (sourceDiameter * sourceDiameter)).toFixed(2)`
  - [`V1 MVP/app/app/(tabs)/desserts.tsx#L46`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/desserts.tsx#L46): `Number(weightKg.toFixed(2))`
- **Нарушение:** Расчет коэффициента формы вычислен инлайн прямо в теле компонента без валидации деления на 0. Прямой вызов `.toFixed(2)` создает риски неточностей IEEE 754.
- **Регламент:** [`Rules/dry-and-code-reuse-rules.md#L50-L51`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/dry-and-code-reuse-rules.md#L50-L51): *«Все формулы вынесены в src/core/calculators/; защита от IEEE 754 через roundCurrency()»*.
- **Требуемое исправление:** Вынести расчет коэффициента в сервис `src/core/services/pan-scaler.ts`, для округления применять `roundCurrency`.

---

### WARNING-04: Расхождение базовой константы почасовой ставки кондитера (400 vs 450 ₽/ч)
- **Файл:** [`V1 MVP/app/src/core/bootstrap/bootstrap-service.ts#L51`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/bootstrap/bootstrap-service.ts#L51)
  ```typescript
  laborHourlyRateRub: 400.0,
  ```
- **Файл:** [`V1 MVP/app/src/core/database/migrator.ts#L31`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/database/migrator.ts#L31): `labor_hourly_rate_rub REAL DEFAULT 400`
- **Нарушение:** Дефолтная ставка кондитера установлена в `400` ₽/ч вместо утвержденного финансового стандарта `450` ₽/ч.
- **Регламент:** [`V1 MVP/GEMINI.md#L47`](file:///F:/Идеи%20и%20MVP/V1%20MVP/GEMINI.md#L47): *«Почасовая ставка: 450 ₽/час»*.
- **Требуемое исправление:** Привести значение по умолчанию к `450.0`.

---

### WARNING-05: Хардкод имени кондитера в карточке настроек
- **Файл:** [`V1 MVP/app/app/(tabs)/settings.tsx#L171-L174`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/settings.tsx#L171-L174)
- **Нарушение:** Имя «Анна Воронцова» зашито жестко в JSX карточки профиля, а не берется динамически из Zustand-стора через `useBakerySettingsStore(selectChefName)`. Пользователь не может изменить имя кондитера.
- **Регламент:** [`Screens/bakery-settings-screen.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/bakery-settings-screen.md).
- **Требуемое исправление:** Подключить селектор `selectChefName` и модальное окно редактирования имени шефа.

---

### WARNING-06: Пробелы в тестовом покрытии калькуляторов и состояний (Этап 4)
- **Нарушение:**
  - В `main` 230 тестов покрывают только Этапы 1–3 (`cascading-repricing`, `culinary-loss-engine`, `packaging-bundles`, `profit-simulator`, кладовая, настройки).
  - Полностью отсутствуют тесты для `PanScaler`, `WeightBuffer`, `QuoteRenderer`, `SbpQrGenerator`.
  - У компонентов экранов `OrdersScreen` и `QuoteScreen` нет тестов на все 4 состояния (Success, Empty, Loading, Error).
- **Регламент:** [`Skills/test-writer/SKILL.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/test-writer/SKILL.md): принцип *«Zero Untested Code»*.
- **Требуемое исправление:** Написать Vitest unit-тесты для калькуляторов и RNTL-тесты для компонентов с 4 обязательными состояниями.

---

## 4. 💡 Рекомендации и архитектурные улучшения (SUGGESTION)

1. **Мердж доработок из ветки `Phase-4` в `main`:**
   В ветке `Phase-4` уже разработаны модули `pan-scaler.ts`, `weight-buffer.ts`, `quote-renderer.ts`, `sbp-qr-generator.ts`, компонент `QuoteCardView.tsx`, модальное окно создания заказа и модалка взвешивания при выдаче (всего 308 тестов). Рекомендуется провести повторное ревью ветки `Phase-4`, устранить замечания по тач-таргетам и мерджить её в `main`.

2. **Вынос строковых литералов цветов Serene UI в токены Tailwind:**
   В коде экранов часто встречаются инлайн-цвета `text-[#34302B]`, `bg-[#FAF7F2]`, `text-[#4E8657]`. Рекомендуется использовать единые классы дизайн-системы: `text-kitchen-textPrimary`, `bg-kitchen-bgPrimary`, `text-kitchen-profitGreen`.

3. **Синхронизация реестра задач [`Develop/Plans/implemented-tasks-status.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Plans/implemented-tasks-status.md):**
   В файле статуса задач в некоторых таблицах указано, что задачи 09–12 реализованы в `app`, тогда как в ветке `main` они ещё не были смерджены. Необходимо актуализировать статус документа относительно ветки `main`.

---

## 5. Итоговый вердикт ревьюера

```text
================================================================================
❌ REVIEW FAILED: Ветка main содержит 5 критических несоответствий (BLOCKER)
и 6 предупреждений (WARNING), препятствующих выходу в релиз.
================================================================================
```

### План устранения выявленных дефектов:
1. Удалить элементы «Голосового ассистента» (`index.tsx`, `settings.tsx`).
2. Удалить несанкционированный мок-экран `app/(tabs)/calendar.tsx`.
3. Исправить тач-таргеты до нормативных $\ge 48 \times 48$ dp на главном дашборде и в календаре.
4. Влить проверенный функционал фичей `VF-007`..`VF-010` из `Phase-4` (сервисы, сметы PNG, QR СБП, модалка выдачи заказа, модалка создания заказа).
5. Заменить вызовы `new Date()` на `dayjs().toISOString()`.
6. Устранить 12 предупреждений ESLint.
7. Довести общее тестовое покрытие Vitest до $\ge 300$ тестов.
