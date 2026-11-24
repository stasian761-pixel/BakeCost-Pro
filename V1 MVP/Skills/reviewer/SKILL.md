---
name: reviewer
description: >-
  Вызывает специализированного субагента-ревьюера (Senior Code Reviewer & QA Engineer) из
  'F:\Идеи и MVP\V1 MVP\Subagents' для проверки качества и корректности кода в проектах
  'F:\Идеи и MVP\V1 MVP' и 'F:\Идеи и MVP\AI Docs'. Принимает код и места его расположения.
  Если кода немного — запускает субагента reviewer напрямую. Если кода много — декомпозирует
  проверку на подзадачи и запускает субагентов reviewer для каждой задачи. Проверяет безопасность
  по security-rules.md, оптимизацию DRY и вынос компонентов по dry-and-code-reuse-rules.md,
  покрытие тестами всех компонентов и состояний (test-writer), и соответствие документации.
  Результат проверки выводится в чат (если не указаны другие инструкции).
  Вызывается командами /reviewer или /review.
---

# Навык: Reviewer (`/reviewer`, `/review`)

> **Назначение команды:** Запуск процесса ревью кода с делегированием субагенту «Ревьюер» (`reviewer`) из папки [`F:\Идеи и MVP\V1 MVP\Subagents`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Subagents).  
> **Алиасы вызова:** `/reviewer [код или пути]`, `/review [код или пути]`  
> **Инструкция субагента:** [`F:\Идеи и MVP\V1 MVP\Subagents\reviewer.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Subagents/reviewer.md)  
> **Регламент команды:** [`F:\Идеи и MVP\V1 MVP\Command\reviewer\SKILL.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Command/reviewer/SKILL.md)  
> **Обязательные регламенты проверки:**  
> - 🛡️ Безопасность: [`F:\Идеи и MVP\V1 MVP\Rules\security-rules.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/security-rules.md)  
> - ♻️ DRY и вынос кода: [`F:\Идеи и MVP\V1 MVP\Rules\dry-and-code-reuse-rules.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Rules/dry-and-code-reuse-rules.md)  
> - 🧪 Тестирование (все состояния): [`F:\Идеи и MVP\V1 MVP\Skills\test-writer\SKILL.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/test-writer/SKILL.md)  
> - 📚 Синхронизация документации: [`F:\Идеи и MVP\V1 MVP\Skills\doc-updater\SKILL.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/doc-updater/SKILL.md)

---

## 1. Порядок выполнения родительским агентом

При получении команды `/reviewer` или `/review`:

1. **Анализ входных данных:**
   - Извлечь переданный код или пути к файлам из сообщения пользователя.
   - Если пути не переданы — проверить измененные файлы через `git diff --name-only` или `git status` в `F:\Идеи и MVP\V1 MVP`. Если ничего не найдено — спросить у пользователя, что проверять.

2. **Оценка объёма:**
   - **Малый объём ($\le 2$ файлов, $< 150$ строк, изолированный компонент/калькулятор/багфикс):**
     Запустить **одного** субагента `reviewer` со всеми 4 направлениями аудита.
   - **Большой объём ($> 2$ файлов, $\ge 150$ строк, экран целиком, фича или модуль):**
     Разбить задачу на подзадачи (Security & Offline-First, DRY & Refactoring, Test Coverage & States, Docs Alignment) и запустить субагентов `reviewer` для каждой подзадачи.

3. **Запуск субагента через `invoke_subagent`:**
   ```typescript
   invoke_subagent({
     TypeName: "reviewer",
     Role: "Senior Code Reviewer & QA Engineer",
     Prompt: `Ты действуешь строго по регламенту: F:/Идеи и MVP/V1 MVP/Subagents/reviewer.md
   Рабочая директория: F:/Идеи и MVP/V1 MVP
   
   Проверяемый код / файлы:
   [Список файлов или код]
   
   Обязательные 4 блока проверки:
   1. БЕЗОПАСНОСТЬ (F:/Идеи и MVP/V1 MVP/Rules/security-rules.md):
      - 0% сетевых вызовов (100% Offline-First)
      - Изоляция SQLite в системной песочнице (${FileSystem.documentDirectory}SQLite/bakecost.db)
      - PRAGMA foreign_keys = ON, journal_mode = WAL, synchronous = NORMAL
      - 100% Drizzle ORM, параметризация, db.transaction для каскадов
      - Zod-валидация бэкапов, Path Traversal guard, Pre-Restore Guard аварийный снимок
      - Санитизация фото через expo-image-manipulator (удаление EXIF/GPS, <= 1200px, compress 0.8, <= 350 КБ)
      - Изоляция коммерческой тайны (DessertPublicQuoteDTO, запрет утечки себестоимости и маржи клиенту)
      - Защита ПДн клиентов (152-ФЗ — имена и телефоны строго локально)
   
   2. DRY И ВЫНОС КОДА (F:/Идеи и MVP/V1 MVP/Rules/dry-and-code-reuse-rules.md):
      - Единый источник типов из Drizzle schema ($inferSelect, $inferInsert), запрет ручных интерфейсов
      - Запрет инлайн-математики в экранах (формулы упёка 10%, срезки 12%, коробки 280 ₽, НПД 4%/6%, пересчета форм)
      - Защита от IEEE 754 через roundCurrency(), форматирование formatRub() с неразрывным пробелом
      - Переиспользование Kitchen UI Kit (кнопки >= 48dp / CTA 56dp, WeightStepper, CostRow)
      - Переиспользование хуков (usePantryIngredients, useRecipeRecalculator, useOrderCountdown)
      - Предложения по выносу повторяющегося кода в отдельные компоненты и чистые функции
      - Баланс DRY vs KISS (не допускать перегруженных мега-компонентов)
   
   3. ПОКРЫТИЕ ТЕСТАМИ ВСЕХ КОМПОНЕНТОВ И СОСТОЯНИЙ (test-writer):
      - Калькуляторы: 100% покрытие Vitest (включая 0 вес, деление на 0, IEEE 754)
      - Компоненты UI: тесты для ВСЕХ 4 состояний (Success, Empty state, Loading, Error)
      - Эргономика: кнопки >= 48x48 dp (CTA >= 56 dp), Haptics при тапе, KeepAwake на калькуляторе
      - Сторы Zustand: сброс в beforeEach, каскадный пересчет <= 35 мс
      - SQLite: каскадное удаление (ON DELETE CASCADE), внешние ключи
   
   4. СИНХРОНИЗАЦИЯ С ДОКУМЕНТАЦИЕЙ (doc-updater):
      - Соответствие реестру 12 фичей Features/VF-01 .. VF-12 (Zero Scope Creep)
      - Соответствие 7 экранам Screens/Readme.md
      - Соответствие модульной архитектуре Develop/architecture/ и стеку Develop/Stack.md
      - Перечислить все выявленные несоответствия и необходимые правки
   
   Выведи структурированный отчёт по шаблону из F:/Идеи и MVP/V1 MVP/Subagents/reviewer.md`
   });
   ```

4. **Вывод отчёта в чат:**
   - После получения отчёта (или объединения результатов всех подзадач) вывести результат проверки **напрямую в чат**.
   - Если пользователь в своём запросе указал иные инструкции (например, записать в файл или передать Кодеру на исправление) — выполнить указание пользователя.

---

## 2. Примеры использования

```text
/reviewer Проверь код компонента src/ui/KitchenButton.tsx
```

```text
/reviewer Проверь экран app/(tabs)/pantry.tsx и стор src/stores/usePantryStore.ts
```

```text
/review Проверь весь код фичи VF-01
```
