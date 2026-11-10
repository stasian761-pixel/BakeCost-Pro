# Реестр правил и стандартов проекта (AI Docs / Rules)

> **Статус:** ✅ Действующий реестр регламентов  
> **Дата:** Октябрь 2026  
> **Раздел:** Rules / Оглавление раздела правил  
> **Назначение:** Каталог регламентов взаимодействия, принципов фактчекинга, стандартов инженерной разработки, продуктового маркетинга, качества кода и оформления проектной документации экосистемы BakeCost Pro.

---

## Назначение раздела

Раздел `Rules/` содержит обязательные для всех участников команды и AI-ассистентов стандарты взаимодействия, разработки, фактчекинга, тестирования и проектирования документации для экосистемы **BakeCost Pro**.

---

## Список действующих регламентов

| Регламент | Ссылка на документ | Ключевая цель и назначение |
| :--- | :--- | :--- |
| **Общие правила взаимодействия и разработки** | 📜 [general-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/general-rules.md) | Принципы достоверности (Zero Hallucination), объяснения «на пальцах», предложение альтернативных решений, ссылки для валидации и протокол согласования решений. |
| **Правила разработки и архитектуры (Develop)** | ⚙️ [develop-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/develop-rules.md) | Стандарты инженерного стека (Expo SDK 52+, Drizzle, SQLite WAL), архитектура S3-бэкапа ($0/мес), 18 таблиц БД, соответствие 7 матрицам NFR. |
| **Правила продуктового маркетинга (Marketing/Idea)** | 💡 [marketing-idea-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/marketing-idea-rules.md) | Долгосрочная цель 50k–100k ₽/мес (250–500 подписчиков), модель Freemium (Free vs PRO 200 ₽/мес), Zero Hallucination в анализе рынка и конкурентов, изоляция от кода. |
| **Правило концепции проекта («BakeCost Pro»)** | 🎂 [project-concept-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/project-concept-rules.md) | Сводная концепция проекта: кулинарная математика (упёк 10%, срезка 12%, сет 280 ₽), каскадный пересчет, бизнес-модель, границы V1 MVP vs AI Docs и ссылки на первоисточники. |
| **Качество кода, линтинг и тестирование** | 🧪 [code-quality-and-testing-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/code-quality-and-testing-rules.md) | Общесистемный QA-стандарт: Biome (форматирование и базовый линт), Expo Lint (мобильный анализ), Vitest (100% точность расчетов), Maestro (E2E тесты на Android вместо Playwright). |
| **Инженерные правила AI-агента (TS + Expo)** | 🤖 [typescript-expo-agent-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/typescript-expo-agent-rules.md) | Стандарты написания кода TypeScript 5.x, Expo SDK 52+, Drizzle ORM, Zod, Biome и запрет веб-библиотек (DOM, Axios). |
| **Принцип DRY и повторное использование кода** | ♻️ [dry-and-code-reuse-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/dry-and-code-reuse-rules.md) | Стандарты DRY (Single Source of Truth из Drizzle/Zod, централизация калькуляторов в core/calculators, переиспользование Kitchen UI и хуков, баланс DRY/WET). |
| **Правила информационной безопасности** | 🛡️ [security-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/security-rules.md) | Сквозная безопасность экосистемы, Zero-Knowledge шифрование AES-256-GCM для S3/R2, защита Edge API, Serverless Key Vault OTP, изоляция коммерческой тайны, приватность On-Device AI/ML и 152-ФЗ/GDPR. |
| **Регламент структуры документации** | 📚 [documentation-rules.md](file:///F:/Идеи%20и%20MVP/Правила%20и%20скилы/Rule/documentation-rules.md) | Принцип «Один файл — одна сущность», изоляция разработки от маркетинга, правила маршрутизации файлов и чеклист перед сохранением. |

---

## Быстрые ссылки

* Главная страница экосистемы: [AI Docs README.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/README.md)
* Фокусное ядро первой версии: [V1 MVP README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/README.md)
* Технический стек проекта: [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md)
* Архитектура хранилища и бэкапа: [Develop/Architecture/offline-sync-s3-backup.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)
* Продуктовая концепция и PRD: [Marketing/Idea/idea-concept.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Marketing/Idea/idea-concept.md)
