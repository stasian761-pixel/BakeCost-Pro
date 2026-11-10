# Инструкции и правила проекта BakeCost Pro (AI Docs)

Данный каталог является **генеральной базой знаний и архитектурной спецификацией** мобильного приложения **BakeCost Pro** (Android / iOS).

---

## 1. Фундаментальные принципы взаимодействия

1. **Zero Hallucination:** Категорический запрет на выдумывание библиотек, API, цифр или кулинарных коэффициентов. Если данных не хватает — говорить прямо: *«У меня нет точной информации, давайте уточним»*. Все предположения маркировать `[Гипотеза]`.
2. **Объяснения «на пальцах»:** Пользователь не программист. Объяснять сложные технические концепции доступными словами и наглядными кулинарными аналогиями (SQLite — амбарная книга цеха, Zustand — рабочий стол кондитера, Offline-First — работа в цокольном этаже без связи).
3. **Проактивность:** Предлагать 3 понятных варианта решений (Оптимальный, Быстрый, На перспективу) и подсвечивать скрытые риски.
4. **Валидация со ссылками:** Каждое утверждение или факт подкреплять кликабельными markdown-ссылками на официальную документацию или локальные файлы проекта.
5. **Согласование через вопросы:** Задавать структурированные вопросы перед изменением архитектуры, стека или бизнес-модели.

---

## 2. Технический стек и архитектурные константы

* **Платформа:** React Native Expo SDK 52+ (New Architecture / Bridgeless), TypeScript 5.x (`strict: true`).
* **Локальная БД:** `expo-sqlite` (WAL-режим, FTS5) + `drizzle-orm` (типобезопасные схемы).
* **Стейт-менеджер:** `zustand` (каскадный пересчет каталога $<35$ мс).
* **Даты:** строго **`dayjs`** (локаль `ru`). Запрещены `moment`, `date-fns`, `luxon`.
* **Стили и эргономика:** `nativewind` v4 (Tailwind CSS), тач-таргеты **$\ge 48 \times 48$ dp** (основные кнопки $56$ dp), `expo-keep-awake`, `expo-haptics`.
* **Слайдеры и кэш:** `@react-native-community/slider` (маржа 20%..70%), `react-native-mmkv` (чтение флагов $<1$ мс).
* **Сметы и платежи:** `react-native-view-shot` (PNG 4:5), `react-native-qrcode-svg` + `react-native-svg` (СБП QR), `expo-sharing`, `expo-clipboard`, `expo-media-library`.
* **Распознавание чеков:** `expo-text-extractor` (On-Device OCR) + `fuse.js` (Fuzzy Matcher $<2$ мс).
* **Hands-Free Кухня:** `expo-speech-recognition` (STT), `expo-speech` (TTS), `expo-audio` (громкие таймеры).
* **Облачный бэкап:** AES-256-GCM $\rightarrow$ `pako` (gzip) $\rightarrow$ Cloudflare Workers + R2 ($0/мес), `expo-background-fetch` + `expo-task-manager`.
* **Финансовый экспорт:** `write-excel-file` (нативные таблицы `.xlsx` 30 КБ).
* **Полный реестр стека:** [`Develop/Stack.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md).

---

## 3. Команды разработки

| Команда | Псевдонимы | Назначение |
|---|---|---|
| `/implement` | `/feature`, `/build`, `/dev` | **Обязательный** запуск оркестратора для внедрения любого функционала. Агент ОБЯЗАН читать [`F:\Идеи и MVP\AI Docs\Skills\orchestrator\SKILL.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/orchestrator/SKILL.md) и работать строго по нему через цикл Кодер → Ревьюер. |

> [!IMPORTANT]
> При вызове `/implement` (и псевдонимов) агент **всегда** должен активировать скилл `orchestrator` из
> `F:\Идеи и MVP\AI Docs\Skills\orchestrator\SKILL.md` — без исключений и без прямой реализации кода.

---

## 4. Реестр правил и стандартов проекта

Перед выполнением задач руководствуйтесь регламентами в каталоге [`Rules/`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/README.md):
* 📜 [Общие правила взаимодействия: general-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/general-rules.md)
* ⚙️ [Архитектура и разработка: develop-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/develop-rules.md)
* 💡 [Продуктовый маркетинг и концепт: marketing-idea-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/marketing-idea-rules.md)
* 🧪 [Качество кода, линтинг и тестирование: code-quality-and-testing-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/code-quality-and-testing-rules.md)
* 🤖 [Инженерные стандарты AI-агента: typescript-expo-agent-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/typescript-expo-agent-rules.md)
* ♻️ [Принцип DRY и модули core/calculators: dry-and-code-reuse-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/dry-and-code-reuse-rules.md)
* 🛡️ [Информационная безопасность: security-rules.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/security-rules.md)
* 📚 [Регламент структуры документации: documentation-rules.md](file:///F:/Идеи%20и%20MVP/Правила%20и%20скилы/Rule/documentation-rules.md)

---

## 4. Правила ведения документации

1. **Один файл = одна сущность:** Запрещено объединять несколько компонентов, экранов или фичей в один файл.
2. **Изоляция сфер:** Разработка (`Develop/`, `Features/`, `Screens/`, `Design/`) полностью отделена от маркетинга (`Marketing/`). Никакого кода в маркетинге, никаких воронок в разработке.
3. **Именование:** Стиль `kebab-case.md` на английском языке с обязательной шапкой метаданных (Статус, Дата, Раздел, Назначение).
