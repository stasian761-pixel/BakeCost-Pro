# Канонические шаблоны документов («AI Docs»)

> **Расположение каталога:** `F:\Идеи и MVP\AI Docs`  
> **Назначение:** Официальные эталонные шаблоны для создания и обновления файлов документации. Каждый новый документ должен строго следовать соответствующему шаблону.

---

## 1. Шаблон спецификации API (`Develop/api/[service-name]-api.md`)

```markdown
# [Название API-сервиса] Service Specification

> **Статус:** Черновик / На согласовании / ✅ Утверждено  
> **Дата:** [Месяц Год]  
> **Раздел:** Develop / api  
> **Назначение:** [Краткое описание назначения сервиса в одно предложение]  
> **Связанные сущности:** [`../../Data Base/0X-[таблица].md`](file:///...), [`../../Features/F-[номер].md`](file:///...)

---

## 1. Архитектурный контекст и назначение

[Описание назначения слоя API, потребители методов, место в конвейере вызовов. Обязательна Mermaid диаграмма взаимодействия.]

```mermaid
sequenceDiagram
    autonumber
    participant UI as React Native UI / Screen
    participant Store as Zustand Store
    participant Service as [Service API]
    participant DB as SQLite / Remote Service

    UI->>Store: Пользовательское действие
    Store->>Service: Вызов метода API
    Service->>DB: Запрос данных / Мутация
    DB-->>Service: Ответ / Ошибка
    Service-->>Store: Типизированный результат
    Store-->>UI: Обновление состояния
```

---

## 2. Интерфейсы и сигнатуры методов (TypeScript)

```typescript
export interface [ServiceName]Config {
  // Параметры конфигурации
}

export interface [MethodInputDTO] {
  // Входные поля
}

export interface [MethodOutputDTO] {
  // Выходные поля
}

export interface [ServiceName]Facade {
  [methodName](params: [MethodInputDTO]): Promise<[MethodOutputDTO]>;
}
```

---

## 3. Схемы валидации данных (Zod)

```typescript
import { z } from 'zod';

export const [MethodInputSchema] = z.object({
  id: z.string().uuid(),
  // правила валидации
});
```

---

## 4. Обработка ошибок и кодов сбоев

| Код ошибки | HTTP / Внутренний статус | Причина возникновения | Стратегия восстановления |
| :--- | :--- | :--- | :--- |
| `ERR_NOT_FOUND` | 404 | Сущность не найдена в SQLite | Вернуть пустой массив / fallback |
| `ERR_NETWORK_TIMEOUT` | 504 | Тайм-аут связи с S3/R2 | Поставить в очередь офлайн-синхронизации |

---

## 5. Offline-First поведение и устойчивость

- **Поведение без сети:** [Описать, как метод ведет себя при отсутствии интернета].
- **Кэширование:** [Политика кэширования в MMKV / Zustand].
- **Очередь повторов:** [Используется ли Exponential Backoff].

---

## 6. Пример использования в приложении

```typescript
// Пример вызова из хука или компонента
import { [serviceInstance] } from '@/services/[service-file]';

async function handleAction() {
  try {
    const result = await [serviceInstance].[methodName]({ ... });
    console.log(result);
  } catch (error) {
    // Обработка
  }
}
```
```

---

## 2. Шаблон архитектурного документа (`Develop/Architecture/[topic-name].md`)

```markdown
# [Название подсистемы] Architecture Specification

> **Статус:** ✅ Утверждено  
> **Дата:** [Месяц Год]  
> **Раздел:** Develop / Architecture  
> **Назначение:** [Краткое описание архитектурного решения]  

---

## 1. Архитектурный манифест и цели решения

1. **[Цель 1]:** [Описание]
2. **[Цель 2]:** [Описание]

---

## 2. Диаграмма потоков данных и компонентов

```mermaid
flowchart TD
    A[Источник данных] -->|Поток| B(Обработчик)
    B --> C{Решение}
    C -->|Да| D[Результат 1]
    C -->|Нет| E[Результат 2]
```

---

## 3. Пошаговые протоколы и алгоритмы

### 3.1. [Алгоритм А]
[Пошаговое описание протокола]

---

## 4. Требования к надежности и задержкам (SLA)

- **Бюджет задержки:** $< [X]$ мс
- **Потребление памяти:** $< [Y]$ МБ
- **Безопасность:** [Стандарты шифрования / изоляции]
```

---

## 3. Шаблон спецификации таблицы БД (`Develop/Data Base/[XX]-[table-name].md`)

```markdown
# Database Entity: `[table_name]`

> **Статус:** ✅ Утверждено  
> **Дата:** [Месяц Год]  
> **Раздел:** Develop / Data Base  
> **Назначение:** [Назначение таблицы в SQLite]  
> **Мастер-документ:** [`README.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/README.md)

---

## 1. SQL DDL Определение

```sql
CREATE TABLE IF NOT EXISTS [table_name] (
  id TEXT PRIMARY KEY NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_[table_name]_[column] ON [table_name]([column]);
```

---

## 2. Drizzle ORM Схема (TypeScript)

```typescript
import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const [tableName] = sqliteTable('[table_name]', {
  id: text('id').primaryKey(),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
});

export type [Entity] = typeof [tableName].$inferSelect;
export type New[Entity] = typeof [tableName].$inferInsert;
```

---

## 3. Спецификация полей таблицы

| Колонка | Тип SQLite | Drizzle тип | Nullable | По умолчанию | Описание и бизнес-правила |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | `TEXT` | `text` | ❌ Нет | UUID v4 | Первичный ключ |
| `created_at` | `TEXT` | `text` | ❌ Нет | `datetime('now')` | ISO 8601 дата создания |

---

## 4. Связи и внешние ключи (Relationships)

- `belongsTo`: [`[other_table]`](file:///...) через `foreign_key_id` (`ON DELETE CASCADE`).

---

## 5. Индексы и оптимизация производительности

- `idx_[table]_[col]`: B-tree индекс для ускорения фильтрации по `[col]`.
```

---

## 4. Шаблон спецификации фичи (`Features/F-[XXX]-[feature-name].md`)

```markdown
# Feature Specification: F-[XXX] [Название фичи]

> **Статус:** ✅ Утверждено  
> **Дата:** [Месяц Год]  
> **Раздел:** Features  
> **Назначение:** [Назначение фичи для кондитера]  
> **Связанные экраны:** [`../../Screens/[screen].md`](file:///...)  
> **Связанные таблицы:** [`../../Develop/Data Base/[table].md`](file:///...)

---

## 1. Продуктовая концепция и User Story

- **Как:** [Кондитер / Владелец цеха]
- **Я хочу:** [Действие]
- **Чтобы:** [Ценность / Выгода]

---

## 2. Пошаговый сценарий взаимодействия (User Flow)

1. Пользователь открывает экран `[...]`.
2. Нажимает на кнопку `[...]`.
3. Система производит расчет по формуле `[...]`.
4. Результат сохраняется в SQLite и отображается на карточке `<Glass>`.

---

## 3. Математические формулы и бизнес-правила

$$K = \frac{D_2^2}{D_1^2}$$

[Пояснение переменных формулы]

---

## 4. Граничные случаи и обработка ошибок (Edge Cases)

- **Граничный случай 1:** [Поведение]
- **Граничный случай 2:** [Поведение]

---

## 5. Критерии приемки (Acceptance Criteria)

- [ ] **AC-1:** [Четкий проверяемый критерий]
- [ ] **AC-2:** [Четкий проверяемый критерий]
```

---

## 5. Шаблон спецификации экрана (`Screens/[screen-name]-screen.md`)

```markdown
# Screen Specification: [Название экрана]

> **Статус:** ✅ Утверждено  
> **Дата:** [Месяц Год]  
> **Раздел:** Screens  
> **Маршрут Expo Router:** `app/[path].tsx`  
> **Назначение:** [Назначение экрана]  
> **Дизайн-спецификация:** [`../Design/[screen]-design.md`](file:///...)

---

## 1. Назначение и контекст в навигации

- **Тип экрана:** Вкладка таб-бара / Модальное окно / Детальный экран.
- **Точки входа:** [Откуда переходят].
- **Точки выхода:** [Куда ведут CTA кнопки].

---

## 2. Иерархия компонентов и структура интерфейса

- `<AppHeader>` — Заголовок с кнопкой «Назад» и бейджем статуса.
- `<Glass>` — Контейнер основной формы.
- `<Field>` — Инпуты ввода параметров.
- `<BottomBar>` — Фиксированная нижняя панель с кнопкой CTA ($56$ dp).

---

## 3. Интеграция с состоянием (Zustand & DB)

- **Хранилище:** `use[Name]Store`
- **Запросы:** `get[Entity]ById`, `update[Entity]`
- **События экрана:**
  - `onFocus`: Активация `expo-keep-awake` (если применимо).
  - `onBlur`: Автоматический коммит черновика в SQLite.
```

---

## 6. Шаблон дизайн-спецификации экрана (`Design/[screen-name]-design.md`)

```markdown
# Screen Design Specification: [Название экрана]

> **Статус:** ✅ Утверждено  
> **Дата:** [Месяц Год]  
> **Раздел:** Design  
> **Маршрут Expo Router:** `app/[path].tsx`  
> **Назначение:** Визуальная спецификация экрана по стандартам Serene UI

---

## 1. ASCII-макет экрана и компоновка

```
+------------------------------------------+
|  [< Назад]     Название экрана    [Инфо] |
+------------------------------------------+
|  +-- Карточка <Glass> -----------------+ |
|  | Поле ввода 1: [ 1 500 ₽           ] | |
|  | Поле ввода 2: [ 20 см             ] | |
|  +-------------------------------------+ |
|                                          |
|  [ Главная кнопка действия (56 dp)     ] |
+------------------------------------------+
```

---

## 2. Применяемые токены Serene UI

- **Фон:** `bg-background` (`#FAF7F2`)
- **Текст:** `text-foreground` (`#34302B`)
- **Шрифт цифр и сумм:** `font-display` (Sora, `font-bold`)
- **Шрифт подписей:** `font-sans` (Manrope, `font-medium`)
- **Скругления:** Карточка `rounded-lg` (8 px), инпуты `rounded-md` (6 px).

---

## 3. Кухонная эргономика и тактильность

- **Высота инпутов:** $48$ dp (`h-12`).
- **Высота CTA:** $56$ dp (`h-14`).
- **Безопасные отступы:** gap $\ge 12$ px.
- **Haptics:** `active:scale-[0.98]` + `Haptics.impactAsync(Light)`.
```
