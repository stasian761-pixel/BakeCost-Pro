# Реестр правил и стандартов разработки (V1 MVP / Rules)

> **Статус:** ✅ Действующий реестр регламентов  
> **Дата:** Октябрь 2026  
> **Раздел:** Rules / Оглавление раздела правил V1 MVP  
> **Назначение:** Каталог правил взаимодействия, стандартов разработки, критериев качества, кулинарной математики и быстрой сборки ядра первой версии BakeCost Pro (v0.1).

---

## Назначение раздела

Раздел `Rules/` внутри фокусного ядра **V1 MVP** фиксирует обязательные стандарты совместной работы пользователя и AI-ассистента для безопасной, быстрой (3–5 дней) и надежной реализации первых 5 экранов и 12 базовых фичей приложения без распыления ресурсов.

---

## Регламенты раздела

| Регламент | Ссылка на документ | Ключевая цель и назначение |
| :--- | :--- | :--- |
| **Общие правила взаимодействия и сборки V1 MVP** | 📜 [general-rules.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/general-rules.md) | Принципы Zero Hallucination, объяснения «на пальцах», предложение неочевидных кулинарных и инженерных решений, кликабельные ссылки на документацию и протокол согласования шагов. |
| **Правила разработки ядра V1 MVP (Develop)** | ⚙️ [develop-rules.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/develop-rules.md) | Защита периметра (строго 12 фичей и 5 экранов), 100% Offline-First, Zero-Auth, холодный старт <800 мс, каскадный пересчет <35 мс, кухонная эргономика Kitchen First. |
| **Правила продуктового концепта (Marketing/Idea)** | 💡 [marketing-idea-rules.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/marketing-idea-rules.md) | Фокус на 15 пилотных кондитерах, математика упёка (10%), срезки (12%), упаковки (280 ₽), налога НПД (4%/6%), тарифы Starter vs PRO (200 ₽/мес), изоляция от кода. |
| **Правило концепции проекта («BakeCost Pro»)** | 🎂 [project-concept-rules.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/project-concept-rules.md) | Сводная концепция проекта: кулинарная математика (упёк 10%, срезка 12%, сет 280 ₽), каскадный пересчет, бизнес-модель, границы V1 MVP vs AI Docs и ссылки на первоисточники. |
| **Качество кода, линтинг и тестирование** | 🧪 [code-quality-and-testing-rules.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/code-quality-and-testing-rules.md) | QA-матрица: Biome (форматирование и базовый линт), Expo Lint (мобильный статический анализ), Vitest (расчеты и стейт), Maestro (нативный мобильный E2E вместо Playwright). |
| **Инженерные правила AI-агента (TS + Expo)** | 🤖 [typescript-expo-agent-rules.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/typescript-expo-agent-rules.md) | Стандарты написания кода на TypeScript 5.x, Expo SDK 52+, Drizzle ORM, Zod, Biome и запрет веб-библиотек (DOM, Axios). |
| **Принцип DRY и повторное использование кода** | ♻️ [dry-and-code-reuse-rules.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/dry-and-code-reuse-rules.md) | Стандарты DRY (Single Source of Truth из Drizzle/Zod, централизация калькуляторов в core/calculators, переиспользование Kitchen UI и хуков, баланс DRY/KISS). |
| **Правила безопасности ядра V1 MVP** | 🛡️ [security-rules.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/security-rules.md) | Безопасность 100% Offline-First / Zero-Backend, песочница SQLite, Zod-валидация бэкапов, очистка EXIF/GPS с фото, изоляция коммерческой тайны (Public DTO), СБП QR и кухонный Guard. |
| **Регламент структуры документации** | 📚 [documentation-rules.md](file:///F:/Идеи%20и%20MVP/Правила%20и%20скилы/Rule/documentation-rules.md) | Общесистемный стандарт «Один файл — одна сущность», изоляция кода от маркетинга и правила именования файлов. |

---

## Навигация по разделам V1 MVP

* Корневой манифест ядра: [V1 MVP README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/README.md)
* Технический стек V1: [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)
* Раздел разработки: [Develop/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/README.md)
* Продуктовая концепция: [Marketing/Idea/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Idea/README.md)
* Реестр 12 базовых фичей: [Features/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md)
* Карта 5 экранов Kitchen UI: [Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md)
* Протокол полевых тестов (15 кондитеров): [Validation/validation-protocol.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Validation/validation-protocol.md)
