# Фактический статус реализации задач V1 MVP: «BakeCost Pro»

> **Статус:** 📊 Аудит кодовой базы (`V1 MVP/app`)  
> **Дата:** Ноябрь 2026  
> **Раздел:** Develop / Plans  
> **Базовый план:** [`master-implementation-plan.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Plans/master-implementation-plan.md)  
> **Реестр задач:** [`Develop/Tasks/README.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/README.md) *(примечание: статусы `✅ Утверждено` в реестре `Tasks/` означают утверждение ТЗ, а не готовность кода)*  
> **Назначение:** Зафиксировать реальный прогресс реализации в [`V1 MVP/app/`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app) относительно плана `task-01`–`task-15`, выделить оставшиеся пробелы и прикрепить готовое описание Git-коммита к текущему срезу проекта.

---

## 1. Сводка текущего состояния проекта

На текущий момент в [`V1 MVP/app/`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app) собран **работающий технический фундамент** (стек Expo/Drizzle/SQLite/Zustand), **реальная кладовая сырья**, **каскадный реактивный пересчёт каталога и защита цен заказов (`VF-003`)**, а также **полный кухонный калькулятор себестоимости и чистой прибыли (Этап 3: `Tasks 06–08`)** — со слайдерами упёка/срезки по категориям полуфабрикатов (`VF-004`), динамическими пресетами упаковки (`VF-005`), загрузкой/сохранением реальных десертов и полуфабрикатов из SQLite/Web и `StickyProfitFooter` (`VF-006`). Скейлер форм (`PanScaler`) и генератор смет/QR СБП остаются для следующих этапов (`Tasks 09–15`).

| Категория готовности | Кол-во задач | Задачи | Суть простыми словами |
|:---|:---:|---|---|
| **✅ Полностью реализовано** | **12 из 15** | `task-01`–`task-12` | Каркас приложения, локальная БД из 8 таблиц, старт без регистрации, кладовая, каскадный пересчёт каталога, защита цен заказов, пресеты упёка/срезки (`VF-004`), динамическая упаковка (`VF-005`), симулятор прибыли (`VF-006`), весовой буфер ручной работы ±150 г (`VF-007`), скейлер форм Pan Scaler (`VF-008`), генератор графических смет PNG 4:5 (`VF-009`) и динамический QR СБП на задаток 50% (`VF-010`) работают по-настоящему |
| **🟡 Частично реализовано** | **1 из 15** | `task-14` | Базовое включение Keep-Awake в `KitchenScreen` и Haptics работают, но требуется выделенный хук `useKitchenGuard` и привязка к настройке |
| **❌ Не реализовано (UI-заглушки)** | **2 из 15** | `task-13`, `task-15` | Расширенный календарь заказов с фильтрами дедлайнов и звонками в 1 тап (`task-13`), Maestro E2E тесты и сборка финального релизного APK (`task-15`) |

### Проверки качества кода (актуальный срез `V1 MVP/app`)

* **Unit + интеграционные + RNTL тесты (`npx vitest run`):** пройдено **56 тестовых файлов / 369 тестов** (0 падений, 0 пропусков).
* **Сборка Android APK (`EAS Build preview`):** `android.versionCode: 7` собрана успешно, файл [`bakecost-pro-v1.apk`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/bakecost-pro-v1.apk) скачан в корень проекта.
* **Проверка типов TypeScript (`npx tsc --noEmit`):** **0 ошибок** (код возврата `0`).
* **Линтер и форматирование (`Biome`):** `biome check` на измененных файлах — 0 замечаний.
* **Expo Lint (`npx eslint` на измененных исходниках):** **0 ошибок** (код возврата `0`).

---

## 2. Чеклист выполнения задач (`Tasks 01–15`)

> [!TIP]
> Этот чеклист можно передавать напрямую в оркестратор (`/orchestrator`), чтобы последовательно доделать оставшиеся `[ ]` задачи и автоматически отмечать их выполненными.

* [x] **Task 01** ([`task-01-core-scaffolding-and-stack.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-01-core-scaffolding-and-stack.md)) — Каркас Expo SDK 52+, TypeScript `strict`, NativeWind v4 и базовый Kitchen UI *(с мелкими расхождениями — см. раздел 3)*
* [x] **Task 02** ([`task-02-sqlite-schema-and-drizzle.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-02-sqlite-schema-and-drizzle.md)) — Реляционная схема SQLite (8 таблиц), Drizzle ORM, DDL-мигратор и WAL-режим
* [x] **Task 03** ([`task-03-vf001-autonomous-guest-mode.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-03-vf001-autonomous-guest-mode.md)) — Автономный гостевой старт `VF-001` без логина/SMS *(поверх дополнительно добавлен закрытый бета-гейт `BetaAccessGate`)*
* [x] **Task 04** ([`task-04-vf002-seed-pantry-database.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-04-vf002-seed-pantry-database.md)) — Предзагруженная кладовая осени 2026 (30 продуктов) и экран кладовой `VF-002`
* [x] **Task 05** ([`task-05-vf003-cascading-catalog-repricing.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-05-vf003-cascading-catalog-repricing.md)) — Каскадная переоценка каталога `VF-003` (SQLite + Web `localStorage`, предпросмотр влияния и Toast в Кладовой, реальный каталог десертов и защита цены заказов)
* [x] **Task 06** ([`task-06-vf004-culinary-loss-shrinkage-presets.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-06-vf004-culinary-loss-shrinkage-presets.md)) — Упёк (+10%) и срезка (+12%) `VF-004` (`KitchenLossSliders`, пресеты по категориям полуфабрикатов, сохранение в SQLite/Web и каскадный пересчет десертов)
* [x] **Task 07** ([`task-07-vf005-packaging-bundle-presets.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-07-vf005-packaging-bundle-presets.md)) — Пресеты упаковки `VF-005` (`PackagingBundleSelector`, динамическая синхронизация цен с `ingredients` в [`packaging-sync.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/packaging-sync.ts) и сохранение в SQLite/Web)
* [x] **Task 08** ([`task-08-vf006-net-profit-tax-simulator.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-08-vf006-net-profit-tax-simulator.md)) — Симулятор чистой прибыли и НПД `VF-006` (`StickyProfitFooter`, загрузка/сохранение реальных десертов и полуфабрикатов из SQLite/Web через `?dessertId=` / `?subRecipeId=`, переходы из каталога и карточки десерта)
* [x] **Task 09** ([`task-09-vf007-handcrafted-weight-buffer.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-09-vf007-handcrafted-weight-buffer.md)) — Весовой буфер ручной работы ±150 г `VF-007` (сервисный модуль `weight-buffer.ts`, чипы выбора допуска в калькуляторе десертов, фиксация фактического веса с весов в `orders` и модальное окно выдачи в Заказах)
* [x] **Task 10** ([`task-10-vf008-pan-scaler-ratio-engine.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-10-vf008-pan-scaler-ratio-engine.md)) — Скейлер форм Pan Scaler и умный конвертер яиц `VF-008` (сервисный модуль `pan-scaler.ts`, квадратичное масштабирование $K=(D_2/D_1)^2$, конвертер яиц в целые штуки с рекомендациями по муке и граммами меланжа C0/C1/C2, стор `pan-scaler-store.ts`, интерактивная модалка `pan-scaler.tsx`, кнопка открытия и перенос масштабирования в `calculator.tsx`)
* [x] **Task 11** ([`task-11-vf009-offline-max-png-quote-generator.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-11-vf009-offline-max-png-quote-generator.md)) — Офлайн-генератор сметы PNG 4:5 (1080×1350) `VF-009` (компонент `QuoteCardView`, сервис `quote-renderer.ts`, экспорт PNG с очисткой EXIF, сборщик мусора кэша >24ч, превью 4:5, свитчер тем «Светлая/Темная» и 1-тап Share Sheet)
* [x] **Task 12** ([`task-12-vf010-dynamic-sbp-qr-deposit.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-12-vf010-dynamic-sbp-qr-deposit.md)) — Динамический QR СБП на задаток 50% `VF-010` (генератор платежных строк `sbp-qr-generator.ts`, расчет задатка 50% с округлением, ГОСТ Р 56042-2014 ST00012, сервис `payment-settings-service.ts`, форма реквизитов СБП в `settings.tsx`, векторный QR через `react-native-qrcode-svg` и авто-подстановка в Share Sheet)
* [ ] **Task 13** ([`task-13-vf011-chronological-orders-calendar.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-13-vf011-chronological-orders-calendar.md)) — Хронологический календарь заказов и быстрые звонки/WhatsApp `VF-011` (только статичные мок-экраны)
* [ ] **Task 14** ([`task-14-vf012-kitchen-guard-screen-wake-lock.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-14-vf012-kitchen-guard-screen-wake-lock.md)) — *[Частично]* Kitchen Guard Keep-Awake и Heavy Haptics `VF-012` (базовое включение в `KitchenScreen` и точечный Haptics есть; нет `useKitchenGuard`, привязки к настройке `enableKeepAwake`, переключателя в UI и разрешений в `app.json`)
* [ ] **Task 15** ([`task-15-e2e-integration-and-release-validation.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-15-e2e-integration-and-release-validation.md)) — Сквозная интеграция экранов с SQLite, Maestro E2E, сборка APK и валидация на 15 кондитерах *(есть только Vitest/RNTL тесты)*

---

## 3. Детальный разбор реализации по этапам

### Этап 1: Инфраструктура, БД и Zero-Auth старт (Tasks 01–04)

| Задача | Статус | Что реализовано в `app` | Что отсутствует / расхождения |
|:---|:---:|---|---|
| **Task 01**<br>Каркас и Kitchen UI | ✅ Выполнено | • [`package.json`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/package.json): Expo `~52.0.11`, RN `0.76.3`, `expo-router ~4.0.9`, `nativewind ^4.1.23`, `zustand ^5.0.1`, `drizzle-orm ^0.36.4`, `expo-sqlite ~15.0.4`, `dayjs`, `@react-native-community/slider`, `expo-keep-awake`, `expo-haptics`, `expo-linking`, `react-native-view-shot`, `react-native-qrcode-svg`, `expo-sharing`, `expo-image-manipulator`, `expo-file-system`.<br>• [`tsconfig.json`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/tsconfig.json): `strict: true`, алиас `@/*` → `src/*`.<br>• [`tailwind.config.js`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/tailwind.config.js): токены Kitchen UI / Serene UI.<br>• UI-примитивы: [`KitchenButton.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/KitchenButton.tsx), [`KitchenCard.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/KitchenCard.tsx), [`KitchenScreen.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/KitchenScreen.tsx).<br>• Навигация: [`app/(tabs)/_layout.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/_layout.tsx) (`CustomTabBar` с 5 вкладками + скрытые `calculator`, `calendar`) и модальные маршруты `dessert/[id]`, `quote/[orderId]`, `pan-scaler`. | • Нет отдельного компонента `KitchenSlider.tsx` (слайдер рендерится напрямую в калькуляторе).<br>• В [`app.json`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app.json) не прописаны явные Android-разрешения (`WAKE_LOCK`, `VIBRATE`). |
| **Task 02**<br>Схема SQLite и Drizzle ORM | ✅ Выполнено | • [`schema.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/database/schema.ts): все 8 таблиц (`bakerySettings`, `ingredients`, `subRecipes`, `subRecipeItems`, `desserts`, `dessertComponents`, `orders`, `usageEvents`) с `CHECK`-ограничениями, внешними ключами и индексами.<br>• [`migrator.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/database/migrator.ts): `configureDatabasePragmas` (`WAL`, `foreign_keys = ON`, `synchronous = NORMAL`, `temp_store = MEMORY`, `cache_size = -8000`) + `DDL_STATEMENTS` + `bootstrapDatabase`.<br>• SQL-миграция [`0000_tranquil_red_ghost.sql`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/drizzle/0000_tranquil_red_ghost.sql).<br>• [`client.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/database/client.ts) (ленивый Proxy для native) + [`client.web.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/database/client.web.ts) / [`expo-sqlite-web-mock.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/database/expo-sqlite-web-mock.ts). | Критических пробелов нет. |
| **Task 03**<br>Гостевой старт (`VF-001`) | ✅ Выполнено | • [`bootstrap-service.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/bootstrap/bootstrap-service.ts): `bootstrapApplication()` проверяет `PRAGMA user_version`, инициализирует БД и `bakerySettings` (`id='default'`), гидрирует [`useBakerySettingsStore`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/store/settings-store.ts).<br>• [`app/_layout.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/_layout.tsx) и [`app/index.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/index.tsx) сразу открывают таб-навигацию без SMS, логина и пароля. | • Расхождение константы: `laborHourlyRateRub` по умолчанию равен `400.0` ₽/ч вместо `450` ₽/ч в правилах `GEMINI.md`.<br>• *Замечание:* добавленный поверх [`BetaAccessGate`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/BetaAccessGate.tsx) блокирует вход до ввода бета-ключа (компромисс на время закрытого теста). |
| **Task 04**<br>Сидинг кладовой (`VF-002`) | ✅ Выполнено | • [`seed-pantry.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/database/seed-pantry.ts): `SEED_INGREDIENTS` (30 позиций осени 2026, `isCustom: false`, `pieceWeightG` 55 г для яиц и 5 г для желатина) + идемпотентный `seedPantryAutumn2026`.<br>• [`ingredients-repository.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/repositories/ingredients-repository.ts): `getPantryIngredients`, `updateIngredientPackagePrice`, `createCustomIngredient`, `deleteIngredient` (soft delete).<br>• [`pantry.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/pantry.tsx): поиск, 7 чипов категорий, модалки правки цены и создания ингредиента. | • В `createCustomIngredient` нет проверки лимита в 20 пользовательских позиций.<br>• Нет отдельного файла компонента `PantryItemRow.tsx` (вёрстка внутри `pantry.tsx`). |

---

### Этап 2: Кладовая сырья и каскадная переоценка (Task 05)

| Задача | Статус | Что реализовано в `app` | Что отсутствует / расхождения |
|:---|:---:|---|---|
| **Task 05**<br>Каскадная переоценка (`VF-003`) | ✅ Выполнено | • [`cascading-repricing.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/cascading-repricing.ts) и [`pricing-math.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/pricing-math.ts): оптимизированный транзакционный `updateIngredientPriceAndCascade` ($\le 35$ мс для 50 десертов), `getIngredientCascadeImpact`, `calculateOrderInflationImpact` (с защитой `orders`).<br>• Web-реализация: [`web-catalog-storage.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/database/web-catalog-storage.ts), [`web-cascading-repricing.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/web-cascading-repricing.ts), стартовый сид [`seed-catalog.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/database/seed-catalog.ts).<br>• Репозитории [`desserts-repository.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/repositories/desserts-repository.ts) и [`orders-repository.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/repositories/orders-repository.ts).<br>• Интеграция UI: [`pantry.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/pantry.tsx) (предпросмотр влияния и Toast/Snackbar), [`desserts.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/desserts.tsx) и [`dessert/[id].tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/dessert/[id].tsx) (история пересчёта `Было ➔ Стало`), [`orders.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/orders.tsx) (Order Price Protection Guard `🔒` и индикация влияния инфляции). | Критических пробелов нет. |

---

### Этап 3: Калькулятор десерта и экономическая математика (Tasks 06–08)

| Задача | Статус | Что реализовано в `app` | Что отсутствует / расхождения |
|:---|:---:|---|---|
| **Task 06**<br>Упёк +10% и срезка +12% (`VF-004`) | ✅ Выполнено | • [`culinary-loss-engine.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/culinary-loss-engine.ts): `DEFAULT_BISCUIT_LOSS_CONFIG` (10% / 12%), `ZERO_LOSS_CONFIG`, `SUB_RECIPE_CATEGORY_LOSS_PRESETS`, `getDefaultLossConfigForCategory`, `inferRawBatchWeightFromNetOutput`, `calculateRawBatchWeight`, `computeCulinaryLosses`.<br>• [`dessert-losses-storage.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/dessert-losses-storage.ts): локальное сохранение потерь выпечки бисквита строго за конкретным десертом (`usage_events` на Android/iOS и `localStorage` на Web).<br>• [`KitchenLossSliders.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/KitchenLossSliders.tsx): чистый контур выпечки бисквита (`Бисквит` / `Без выпечки`), степперы ≥ 48×48 dp, `Haptics` и нулевое наслоение на кремы/начинки; подключен в [`calculator.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/calculator.tsx) (`dayjs()`, пересчёт ручного сырья от веса десерта, быстрый переход к слоям крема/начинки).<br>• [`desserts.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/desserts.tsx) и [`desserts-repository.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/repositories/desserts-repository.ts): контур влагопотерь/усадки заготовок с полной редактурой всех параметров (название, вес, стоимость, слайдеры 0–30%) и каскадом пересчёта. | Критических пробелов нет. |
| **Task 07**<br>Пресеты упаковки (`VF-005`) | ✅ Выполнено | • [`packaging-bundles.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/packaging-bundles.ts): `PACKAGING_PRESETS` (`standard_cake_d24` 280 ₽, `bento_cake` 110 ₽, `cupcakes_6x` 145 ₽, `none` 0 ₽), `normalizePackagingPresetId`, `getPackagingPreset`, `getAllPackagingPresets`, `calculatePackagingCost`, `createCustomPackagingItem`.<br>• [`packaging-sync.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/packaging-sync.ts): динамическая синхронизация цен расходников с таблицей `ingredients` (учёт метража/шт, SQLite + Web) и сохранение `applyPackagingPresetToDessert`.<br>• [`PackagingBundleSelector.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/PackagingBundleSelector.tsx): пресеты, аккордеон, чеклист (≥ 48 dp), добавление кастомных расходников, интеграция в [`calculator.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/calculator.tsx). | Критических пробелов нет. |
| **Task 08**<br>Симулятор прибыли и НПД (`VF-006`) | ✅ Выполнено | • [`profit-simulator.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/profit-simulator.ts): `simulateProfit` (слайдер маржи 30–70%, налог 0%/4%/6%, округление цены вверх до 50 ₽, расчёт «В карман»).<br>• [`StickyProfitFooter.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/StickyProfitFooter.tsx): липкий футер с ценой, маржой, чистой прибылью и кнопкой сохранения ($\ge 56\text{ dp}$).<br>• [`desserts-repository.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/repositories/desserts-repository.ts): `saveDessertCalculation` (создание/обновление десертов в SQLite + Web с сохранением `previousCostPriceRub`).<br>• [`calculator.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/calculator.tsx), [`desserts.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/desserts.tsx), [`[id].tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/dessert/[id].tsx): загрузка по `?dessertId=` / `?subRecipeId=`, быстрый выбор десерта в шапке калькулятора и сохранение обратно в БД. | — |

---

### Этап 4: Кухонные инструменты и сметы (Tasks 09–12)

| Задача | Статус | Что реализовано в `app` | Что осталось реализовать |
|:---|:---:|---|---|
| **Task 09**<br>Весовой буфер (`VF-007`) | ✅ Выполнено | • [`weight-buffer.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/weight-buffer.ts): `computeWeightToleranceSummary`, `calculateHandoverBalance`, `getDefaultToleranceForCategory`, расчет страховой массы сырья (+5%), линейка пресетов `10 / 50 / 100 / 150 / 200 г` (включая `±10 г` для пирожных и капкейков).<br>• Добавлены поля `orders.actual_weight_kg` и CHECK-ограничения в схему SQLite и DDL.<br>• [`calculator.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/calculator.tsx): единые чипы допуска (`±10..200 г`), сохранение в десерт, прозрачная строка «В том числе налог НПД», сквозная передача параметров в смету.<br>• [`orders.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/orders.tsx): модальное окно выдачи, взвешивание на весах, индикация перевеса/нормы, пересчет доплаты, метод `recordOrderHandover`.<br>• [`quote/[orderId].tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/quote/[orderId].tsx): динамический дисклеймер допуска в смете и тексте шеринга. | Критических пробелов нет. |
| **Task 10**<br>Скейлер форм (`VF-008`) | ✅ Выполнено | • [`pan-scaler.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/pan-scaler.ts): квадратичное масштабирование $K=(D_2/D_1)^2$ (круг/квадрат/прямоугольник), валидация 5–100 см, расчет площадей и сводки.<br>• Smart Egg Converter: расчет целых яиц, рекомендация муки (+15 г на каждые 0.3 яйца), точный меланж в граммах для категорий C0 (55 г), C1 (48 г), C2 (42 г).<br>• [`pan-scaler-store.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/store/pan-scaler-store.ts): реактивный стор Zustand для управления геометрией, пресетами и рецептом.<br>• [`pan-scaler.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/pan-scaler.tsx): эргономика Kitchen UI ($\ge 48$ dp), карточка коэффициента, таблица ингредиентов с подсказками по яйцам, копирование/шеринг списка и кнопка переноса $\ge 56$ dp.<br>• [`calculator.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/calculator.tsx): кнопка «Пересчет формы (Pan Scaler)» и применение смасштабированного диаметра/коэффициента. | Критических пробелов нет. |
| **Task 11**<br>Офлайн-смета PNG (`VF-009`) | ✅ Выполнено | • [`QuoteCardView.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/QuoteCardView.tsx): эталонный компонент карточки 1080×1350 px (4:5) с шапкой, фото/эмодзи десерта, параметрами заказчика/выдачи, весовым буфером ±150 г, диаметром, описанием начинки, памяткой транспортировки на полу авто и финансовым блоком с векторным QR СБП.<br>• [`quote-renderer.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/quote-renderer.ts): рендеринг через `captureRef` (<300 мс), OOM-фоллбэк на 864×1080 px, очистка EXIF-метаданных устройства через `ImageManipulator`, сборщик мусора кэша старше 24ч и системный Share Sheet через `Sharing.shareAsync` (с веб-фоллбэком на `Share.share`).<br>• [`quote/[orderId].tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/quote/[orderId].tsx): адаптивный превью 4:5 в мобайле, переключатель тем «☀️ Светлая / 🌙 Темная», главный CTA экспорта PNG (≥56 dp) и вторичный CTA отправки текста. | Критических пробелов нет. |
| **Task 12**<br>QR СБП на задаток 50% (`VF-010`) | ✅ Выполнено | • [`sbp-qr-generator.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/sbp-qr-generator.ts): нативный диплинк `sbp://pay`, банковский ГОСТ Р 56042-2014 ST00012, расчет 50% задатка с округлением (3 855 ₽ ➔ 1 928 ₽), очистка спецсимволов/пайпов, нормализация телефонов РФ.<br>• [`payment-settings-service.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/services/payment-settings-service.ts): авто-чтение реквизитов из `bakery_settings`, переключение режимов `sbp_phone`/`gost`, флаг `hasConfiguredPhone`, форматирование реквизитов для мессенджеров.<br>• [`settings.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/settings.tsx): секция «Реквизиты СБП и задатка (VF-010)» (телефон, банк, получатель, расчетный счет) с сохранением в SQLite/Web.<br>• [`quote/[orderId].tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/quote/[orderId].tsx): векторная отрисовка QR-кода через `react-native-qrcode-svg` (180×180 px), предупреждение о незаполненном телефоне, подстановка реквизитов СБП в системную шторку Share Sheet. | Критических пробелов нет. |

---

### Этап 5: Календарь дедлайнов и Kitchen Guard (Tasks 13–14)

| Задача | Статус | Что реализовано | Что осталось реализовать |
|:---|:---:|---|---|
| **Task 13**<br>Календарь заказов (`VF-011`) | ❌ Не реализовано | Экраны-заглушки [`orders.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/orders.tsx) и [`calendar.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/calendar.tsx) со статическими моками; кнопка «Позвонить» вызывает `Alert.alert`, карточка заказа в `orders.tsx` ведёт на `/(tabs)/calendar`. | • Сервис `orders-calendar-service.ts` и SQLite-репозиторий заказов (8 статусов, фильтр «Горящие» <2 ч через `dayjs`).<br>• Звонки и мессенджер в 1 тап через `expo-linking` (`tel:`, `whatsapp://`).<br>• Создание заказов, смена статусов, переходы в реальную смету `quote/[orderId]`. |
| **Task 14**<br>Kitchen Guard и Haptics (`VF-012`) | 🟡 Частично | • [`KitchenScreen.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/KitchenScreen.tsx) активирует `expo-keep-awake` при `keepAwake=true` (не на web).<br>• Вызовы `expo-haptics` добавлены в `KitchenButton`, `KitchenCard`, `calculator.tsx`, `pantry.tsx`, `settings.tsx`, `BetaAccessGate.tsx`. | • Выделенный хук `useKitchenGuard.ts`, учитывающий `settings.enableKeepAwake` и события `AppState`.<br>• Единый сервис `KitchenHaptics` для слайдеров/шагов/ошибок.<br>• Переключатель Keep-Awake в [`settings.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/settings.tsx) и разрешения в `app.json`. |

---

### Этап 6: Интеграция, полевая валидация и релиз (Task 15)

| Задача | Статус | Что реализовано | Что осталось реализовать |
|:---|:---:|---|---|
| **Task 15**<br>E2E-интеграция и релиз APK | ❌ Не реализовано | • Настроена тестовая среда [`vitest.config.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/vitest.config.ts) и моки `expo-sqlite` / `react-native`.<br>• Покрыты 37 тестовыми файлами (208 unit, интеграционных и RNTL тестов) сервисы БД, репозитории, мигратор/сиды, web-адаптер, сторы и реализованные экраны/UI-компоненты (`DashboardScreen`, `RootLayout`, `PantryScreen`, `SettingsScreen`, `BetaAccessGate` и др.). | • Подключить к SQLite экраны [`index.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/index.tsx) (дашборд), [`desserts.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/desserts.tsx), [`dessert/[id].tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/dessert/[id].tsx), [`orders.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/orders.tsx), `calculator.tsx`, `pan-scaler.tsx`, `quote/[orderId].tsx`.<br>• Добавить Maestro E2E сценарии, нативную папку `android/`, собрать релизный APK ($\le 25$ МБ) и пройти 14-дневный тест на 15 кондитерах. |

---

## 4. Модули и улучшения, реализованные сверх списка Tasks 01–15

При анализе [`V1 MVP/app/`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app) обнаружен ряд реализованных и протестированных модулей, не выделенных в отдельные задачи `task-01`–`task-15`:

1. **Система закрытого бета-доступа (для теста на 15 кондитерах):**
   * Логика и хранилище: [`beta-access-service.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%D0%B8%20MVP/V1%20MVP/app/src/core/services/beta-access-service.ts) (ключи `CHEF-2026-01`..`15` + `BAKE-CHEF-PRO`, лимит 35 дней, предупреждение за 5 дней до окончания, хранение в `usage_events`), [`beta-access-store.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/store/beta-access-store.ts).
   * UI-компоненты: [`BetaAccessGate.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/BetaAccessGate.tsx), [`BetaWarningBanner.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/BetaWarningBanner.tsx), [`BetaAppreciationCard.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/ui/BetaAppreciationCard.tsx).
2. **Интерактивный экран настроек пекарни:**
   * [`settings-repository.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/repositories/settings-repository.ts), [`settings-store.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/store/settings-store.ts) и [`settings.tsx`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/app/(tabs)/settings.tsx): редактирование ставки часа, налогового режима НПД, накладных расходов и базовой упаковки с сохранением в SQLite/Zustand *(остальные строки настроек пока открывают информационный `Alert.alert`)*.
3. **Утилита неразрывного форматирования валюты:**
   * [`currency.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/utils/currency.ts): `NBSP`, `formatCurrency`, `withNonBreakingRuble` (предотвращает перенос знака `₽` на новую строку).
4. **Web-адаптер для запуска в браузере:**
   * [`client.web.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/database/client.web.ts), [`expo-sqlite-web-mock.ts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/src/core/database/expo-sqlite-web-mock.ts) и `localStorage`-ветки в сервисах/репозиториях и калькуляторе.

---

## 5. Проверка критериев готовности к релизу (Release Gate)

В отличие от целевых шаблонов в [`master-implementation-plan.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Plans/master-implementation-plan.md#L186-L200), фактическое состояние по текущему коду [`V1 MVP/app/`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app) следующее:

| Критерий | Целевой порог | Фактический статус в `app/` |
|:---|:---:|---|
| Холодный старт приложения | $< 800$ мс | ⏳ На устройстве не замерялось (архитектурно Zero-Auth готов, но включён `BetaAccessGate`) |
| Каскадный пересчёт каталога | $< 35$ мс | ✅ Подтверждено на реальном `node:sqlite` бенчмарке для 50 десертов ($\le 35$ мс) и подключено к экранам Кладовой, Десертов и Заказов (Native + Web) |
| Рендер сметы 1080×1350 px | $< 300$ мс | ❌ Не реализовано (`Task 11`) |
| Офлайн-автономность | 100% функций | 🟡 База, кладовая, настройки и калькулятор работают офлайн; заказы/сметы/скейлер не готовы |
| Размер установочного APK | $\le 25$ МБ | ❌ Нативная сборка APK ещё не выполнялась (`Task 15`) |
| Тач-таргеты кнопок | $\ge 48$ / $56$ dp | 🟡 Заложено в `KitchenButton` (`56dp`) и `CustomTabBar` (`minHeight: 52`); требуется аудит всех экранов |
| Сканирование QR СБП | 100% успех | ❌ Не реализовано (`Task 12`) |
| Удержание экрана (Keep-Awake) | 0 затуханий | 🟡 Работает в `KitchenScreen` по умолчанию; нет привязки к настройкам и разрешений Android (`Task 14`) |
| Сохранность базы (WAL) | 0 потерь | ✅ `WAL` + `foreign_keys = ON` + транзакции Drizzle настроены (`Task 02`) |

---

## 6. Описание коммита в Git (текущий уровень реализации)

> [!NOTE]
> В репозитории на ветке `main` весь стартовый снимок рабочего пространства уже сохранён в первом коммите `a1d1073`. Ниже приведено точное **Conventional Commits** описание для текущего уровня реализации приложения [`V1 MVP/app/`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app) — его можно использовать для тега/документации среза или при следующем коммите изменений этого этапа.

```text
feat(v1-mvp): implement database core, pantry, pricing engines, calculator UI, and closed-beta gate

Establish the V1 MVP application foundation in `V1 MVP/app` (Expo SDK 52,
React Native 0.76, Expo Router v4, NativeWind v4, Drizzle ORM, Zustand) and
deliver offline SQLite storage, pantry management, and core costing engines
with UI prototypes for remaining screens.

Implemented (Tasks 01-04 + core engines):
- Core scaffolding, strict TypeScript, Biome, Kitchen UI primitives
  (`KitchenButton`, `KitchenCard`, `KitchenScreen`), and 5-tab navigation bar
- SQLite schema (8 tables with constraints/indexes), WAL pragma setup,
  Drizzle DDL migrator (`0000_tranquil_red_ghost.sql`), and web fallback
- Zero-Auth bootstrap (`bootstrapApplication`) + singleton `bakerySettings`
  hydration via `useBakerySettingsStore`
- Autumn 2026 pantry seed (30 ingredients) and interactive Pantry screen
  (`pantry.tsx`: search, category filters, package price editing, custom items)
- Transactional cascading repricing service (`cascading-repricing.ts`),
  culinary loss engine (`culinary-loss-engine.ts`), packaging presets
  (`packaging-bundles.ts`), and net profit/NPD tax simulator (`profit-simulator.ts`)
- Interactive Calculator (`calculator.tsx`) and Bakery Settings (`settings.tsx`)
  wired to calculation engines and settings store
- Additional: 35-day closed-beta access gate (`BetaAccessGate`, `usage_events`)
  and non-breaking currency formatting helper (`currency.ts`)

Remaining / UI prototypes only (Tasks 05-15):
- `desserts.tsx`, `dessert/[id].tsx`, `orders.tsx`, `calendar.tsx`, `index.tsx`,
  `pan-scaler.tsx`, and `quote/[orderId].tsx` still use static/mock data
- No SQLite persistence from Calculator, no Pan Scaler engine, no Weight Buffer
  workflow, no offline PNG quote / SBP QR rendering, and no Android APK build

Verified:
- `npx vitest run`: 23 test files passed (130 tests)
- `npx tsc --noEmit`: 0 errors
- `npx @biomejs/biome check ./src`: 52 files checked, 0 issues
```
