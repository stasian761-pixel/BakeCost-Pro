# Реестр субагентов ядра («V1 MVP»)

Каталог `V1 MVP/Subagents` содержит специализированные роли и инструкции для автономных субагентов разработки.

---

## Доступные субагенты

### 1. 💻 **Кодер ядра (Senior Coder / Developer)**
- **Файл инструкции:** [`coder.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Subagents/coder.md)
- **Команды вызова:** `/coder`, `/code`
- **Роль:** Разработка функционала, написание чистого TypeScript-кода, реализация UI-компонентов NativeWind v4, работа с SQLite/Drizzle и написание 100% тестов.
- **Используемые скиллы:**
  - [`dev-doc-guide`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/dev-doc-guide/SKILL.md) — обязательный предварительный аудит документации и NFR.
  - [`design-system`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/design-system/SKILL.md) — Frosted Kitchen Ledger, кухонная эргономика $\ge 48-56$ dp, запрет `#000000`.
  - [`expo-sqlite`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/expo-sqlite/SKILL.md) — локальная БД SQLite WAL, транзакции, Drizzle ORM.
  - [`test-writer`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/test-writer/SKILL.md) — Vitest (100% калькуляторы), RNTL и Maestro.
  - [`auth-providers`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/auth-providers/SKILL.md) — Zero-Auth гостевой старт и безопасное хранилище.
  - [`doc-updater`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/doc-updater/SKILL.md) — актуализация документации после изменений.

### 2. 🔍 **Ревьюер ядра (Senior Code Reviewer & QA Engineer)**
- **Файл инструкции:** [`reviewer.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Subagents/reviewer.md)
- **Команды вызова:** `/reviewer`, `/review`
- **Роль:** Статический анализ кода, запуск тестовых суитов (Vitest / RNTL / SQLite), выявление багов, нарушений Offline-First и Zero Scope Creep.
- **Запускается после:** Субагента «Кодер» как обязательный этап конвейера.
- **Вердикт:**
  - `✅ REVIEW PASSED` — итерация завершена, управление передаётся оркестратору.
  - `❌ REVIEW FAILED` — управление возвращается «Кодеру» для устранения BLOCKER.

---

## Порядок запуска субагентов (конвейер)

```mermaid
flowchart LR
    C["💻 Кодер"] -->|"Сводка изменений"| R["🔍 Ревьюер"]
    R -->|"REVIEW FAILED\n(BLOCKER-список)"| C
    R -->|"REVIEW PASSED"| O["✅ Оркестратор"]
```

> [!NOTE]
> Оркестрация (порядок запуска, количество итераций, условия остановки) описывается в отдельном скилле. Данный файл фиксирует только роли и их взаимодействие.

---

## Как вызвать субагента

1. **В чате Antigravity:** Введите слэш-команду `/coder <описание задачи>` или `/reviewer <описание задачи>`.
2. **В инструкциях родительского агента:** Через вызов `invoke_subagent` с `TypeName: "coder"` или `TypeName: "reviewer"`.
