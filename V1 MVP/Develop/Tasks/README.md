# Development Tasks Registry: «BakeCost Pro» (V1 MVP)

> **Статус:** Утверждено  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks (V1 MVP)  
> **Назначение:** Генеральный реестр и спецификация инженерных задач реализации V1 MVP мобильного приложения BakeCost Pro.  
> **Связанные документы:**  
> * 📄 [Технологический стек: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [Архитектура БД V1 MVP: Develop/Data Base/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/README.md)  
> * 📄 [Карта экранов: Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md)  
> * 📄 [Реестр фичей V1: Features/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md)  

---

## 1. Обзор инженерного плана реализации V1 MVP

Инженерный план V1 MVP разбит на атомарные задачи (Tasks), каждая из которых содержит:
1. Цель и бизнес-контекст с привязкой к экранам и пользовательским болям;
2. Архитектурное решение с исполняемым TypeScript-кодом, Drizzle-схемами и математическими формулами;
3. Пошаговый инженерный план разработки;
4. Анализ граничных случаев (Edge Cases);
5. Критерии приемки (Acceptance Criteria) и Definition of Done (DoD).

---

## 2. Полный реестр задач разработки

| # | Файл задачи | Название задачи | Ключевой стек / Фича | Статус |
|:---:|:---|:---|:---|:---:|
| **01** | [task-01-core-scaffolding-and-stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-01-core-scaffolding-and-stack.md) | Базовый каркас, стек библиотек и эргономика Kitchen UI | Expo SDK 52, NativeWind v4, тач-таргеты $\ge 48/56$ dp | ✅ Утверждено |
| **02** | [task-02-sqlite-schema-and-drizzle.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-02-sqlite-schema-and-drizzle.md) | Схема SQLite, Drizzle ORM модели и миграционный движок | 8 таблиц V1 MVP, WAL mode, `PRAGMA foreign_keys = ON` | ✅ Утверждено |
| **03** | [task-03-vf001-autonomous-guest-mode.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-03-vf001-autonomous-guest-mode.md) | Автономный гостевой старт Zero-Auth | VF-001, холодный старт $<800$ мс, синглтон настроек | ✅ Утверждено |
| **04** | [task-04-vf002-seed-pantry-database.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-04-vf002-seed-pantry-database.md) | Предзагруженная база цен сырья осени 2026 г. | VF-002, 30 позиций, защита Free-квоты (`is_custom = 0`) | ✅ Утверждено |
| **05** | [task-05-vf003-cascading-catalog-repricing.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-05-vf003-cascading-catalog-repricing.md) | Каскадный реактивный пересчет и защита цен заказов | VF-003, пересчет $<35$ мс, Order Snapshot Guard | ✅ Утверждено |
| **06** | [task-06-vf004-culinary-loss-shrinkage-presets.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-06-vf004-culinary-loss-shrinkage-presets.md) | Коэффициенты упёка (10%) и срезки (12%) | VF-004, `@react-native-community/slider`, Haptics | ✅ Утверждено |
| **07** | [task-07-vf005-packaging-bundle-presets.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-07-vf005-packaging-bundle-presets.md) | Готовый пресет комплекта упаковки (280 ₽) | VF-005, коробка d24 + подложка 3.2 мм + лента + пакет | ✅ Утверждено |
| **08** | [task-08-vf006-net-profit-tax-simulator.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-08-vf006-net-profit-tax-simulator.md) | Симулятор прибыли «В карман» и налог НПД (4%/6%) | VF-006, слайдер маржи 30%–70%, Sticky Footer | ✅ Утверждено |
| **09** | [task-09-vf007-handcrafted-weight-buffer.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-09-vf007-handcrafted-weight-buffer.md) | Технологический буфер ручной работы ($\pm 150$ г) | VF-007, доплата по фактическому весу, защита кондитера | ✅ Утверждено |
| **10** | [task-10-vf008-pan-scaler-ratio-engine.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-10-vf008-pan-scaler-ratio-engine.md) | Масштабирование кондитерских форм (Pan Scaler) | VF-008, формула $K = D_2^2 / D_1^2$, прямоугольные формы | ✅ Утверждено |
| **11** | [task-11-vf009-offline-max-png-quote-generator.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-11-vf009-offline-max-png-quote-generator.md) | Офлайн генератор графических смет Max (PNG) | VF-009, `react-native-view-shot`, карточка 4:5, шаринг | ✅ Утверждено |
| **12** | [task-12-vf010-dynamic-sbp-qr-deposit.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-12-vf010-dynamic-sbp-qr-deposit.md) | Динамический СБП QR-код для задатка 50% | VF-010, ГОСТ Р 56042-2014, `react-native-qrcode-svg` | ✅ Утверждено |
| **13** | [task-13-vf011-chronological-orders-calendar.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-13-vf011-chronological-orders-calendar.md) | Хронологический календарь дедлайнов заказов | VF-011, 8-стадийный статус-флоу, звонки в 1 тап | ✅ Утверждено |
| **14** | [task-14-vf012-kitchen-guard-screen-wake-lock.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-14-vf012-kitchen-guard-screen-wake-lock.md) | Защита от засыпания экрана Kitchen Guard | VF-012, `expo-keep-awake`, энергосбережение | ✅ Утверждено |
| **15** | [task-15-e2e-integration-and-release-validation.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-15-e2e-integration-and-release-validation.md) | Сквозная E2E-интеграция и релизная валидация | Smoke/E2E тестирование, профилирование, Android APK | ✅ Утверждено |
| **16** | [task-16-vf013-kitchen-voice-command-assistant.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-16-vf013-kitchen-voice-command-assistant.md) | Кухонный голосовой помощник и смысловой подбор команд | VF-013, `expo-speech-recognition`, `expo-speech`, SQLite FTS5 | ✅ Утверждено |
| **17** | [task-17-beta-extension-and-seamless-prod-migration.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-17-beta-extension-and-seamless-prod-migration.md) | Продление триала и бесшовный переход Beta ➔ Prod без потери БД | BetaAccess, экспорт/импорт `.bakecost`, upgrade поверх беты | 📋 Запланировано |
| **18** | [task-18-mvp-release-landing-and-apk-distribution.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Tasks/task-18-mvp-release-landing-and-apk-distribution.md) | Промо-лендинг для скачивания APK и рекламы релиза | Static Mobile-First Landing, Serene UI, инструкция Android | 📋 Запланировано |

---

## 3. Матрица связей между задачами

```mermaid
flowchart TD
    T01["Task 01: Scaffolding & Kitchen UI"] --> T02["Task 02: SQLite & Drizzle ORM"]
    T02 --> T03["Task 03: VF-001 Zero-Auth Init"]
    T03 --> T04["Task 04: VF-002 Seed Pantry"]
    T04 --> T05["Task 05: VF-003 Cascading Repricing"]
    T04 --> T06["Task 06: VF-004 Culinary Losses"]
    T04 --> T07["Task 07: VF-005 Packaging Presets"]
    T05 --> T08["Task 08: VF-006 Net Profit Simulator"]
    T06 --> T08
    T07 --> T08
    T08 --> T09["Task 09: VF-007 Weight Buffer"]
    T08 --> T10["Task 10: VF-008 Pan Scaler"]
    T08 --> T11["Task 11: VF-009 PNG Quote Generator"]
    T11 --> T12["Task 12: VF-010 Dynamic SBP QR"]
    T08 --> T13["Task 13: VF-011 Orders Calendar"]
    T01 --> T14["Task 14: VF-012 Kitchen Guard"]
    T09 & T10 & T11 & T12 & T13 & T14 --> T15["Task 15: E2E Release Validation"]
    T14 & T13 & T10 --> T16["Task 16: VF-013 Kitchen Voice Assistant"]
    T15 & T16 --> T17["Task 17: Trial Extension & Seamless Prod Migration"]
    T17 --> T18["Task 18: Release Promo Landing & APK Hub"]
```
