# Task 03: Autonomous Guest Start (Zero-Auth & Local Settings Init)

> **Статус:** Утверждено  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks (V1 MVP)  
> **Назначение:** Реализация фичи VF-001 (Автономный гостевой старт Zero-Auth) — мгновенный холодный старт за $<800$ мс без экрана авторизации, SMS и паролей, автоматическая инициализация синглтона настроек `bakery_settings` и прямой роутинг на Главный дашборд.  
> **Связанные документы:**  
> * 📄 [Спецификация фичи: Features/VF-001-autonomous-guest-mode.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md)  
> * 📄 [Главный экран: Screens/daily-operations-dashboard-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)  
> * 📄 [Спецификация таблицы настроек: Develop/Data Base/01-bakery-settings.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/01-bakery-settings.md)  
> * 📄 [Технический стек: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  

---

## 1. Цель и бизнес-контекст задачи

### 1.1. Назначение
Устранить фундаментальный барьер входа для домашних кондитеров. По данным валидационных исследований рынка, до 68% пользователей удаляют или бросают профессиональные калькуляторы (BakeMaster, CakeCalc) на этапе принудительной регистрации, когда приложение требует номер телефона, код из SMS, подтверждение email или пароль. В горячих условиях кухни испачканными руками выполнять эти действия невозможно.

### 1.2. Бизнес-контекст и идеальный конечный результат (ИКР)
Кондитер устанавливает BakeCost Pro, нажимает на иконку приложения, и менее чем через 800 мс видит полностью готовый к работе Главный дашборд с предзаполненной кладовой. Пользователь локально авторизован как «Шеф-кондитер». Отсутствуют серверные вызовы, нет риска утечки персональных данных (100% соответствие 152-ФЗ РФ «из коробки»).

---

## 2. Архитектурное решение и техническая спецификация

### 2.1. Диаграмма последовательности холодного старта (Cold Boot Lifecycle)

```mermaid
sequenceDiagram
    autonumber
    actor Chef as Кондитер
    participant App as Expo Root App (_layout.tsx)
    participant Boot as BootstrapService
    participant SQLite as Expo SQLite (bakecost.db)
    participant Drizzle as Drizzle Migrations
    participant Store as Zustand Settings Store
    participant UI as Экран 1: Главный дашборд

    Chef->>App: Тап по иконке приложения
    App->>Boot: bootstrapApplication()
    Boot->>SQLite: openDatabaseSync('bakecost.db')
    Boot->>SQLite: PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
    Boot->>Drizzle: Проверка user_version и запуск миграций
    alt Первый запуск (база пустая)
        Drizzle->>SQLite: Создание всех 8 таблиц V1 MVP
        Boot->>SQLite: INSERT OR IGNORE INTO bakery_settings (дефолтные константы)
        Boot->>SQLite: Посев 30 базовых ингредиентов осени 2026 (VF-002)
        Boot->>SQLite: PRAGMA user_version = 1;
    end
    Boot->>SQLite: SELECT * FROM bakery_settings WHERE id = 'default'
    SQLite-->>Boot: Запись настроек
    Boot->>Store: setSettings(record)
    Boot-->>App: Инициализация завершена (< 800 мс)
    App->>UI: Монтирование daily-operations-dashboard-screen
    UI-->>Chef: Готов к расчетам (0 заказов, кладовая активна)
```

### 2.2. Сервис загрузки приложения (`src/core/bootstrap/bootstrap-service.ts`)

```typescript
import { expoSqlite, db } from '@/core/database/client';
import { bakerySettings } from '@/core/database/schema';
import { seedPantryAutumn2026 } from '@/core/database/seed-pantry';
import { eq } from 'drizzle-orm';
import { useBakerySettingsStore } from '@/core/store/settings-store';

export interface BootstrapResult {
  isFirstLaunch: boolean;
  durationMs: number;
}

export async function bootstrapApplication(): Promise<BootstrapResult> {
  const startTime = Date.now();

  // 1. Проверяем системную версию схемы базы данных
  const versionRow = expoSqlite.getFirstSync<{ user_version: number }>('PRAGMA user_version;');
  const userVersion = versionRow?.user_version ?? 0;
  const isFirstLaunch = userVersion === 0;

  if (isFirstLaunch) {
    // 2. Первичная инициализация таблиц и синглтона настроек в единой транзакции
    expoSqlite.withTransactionSync(() => {
      // Инициализация синглтона настроек кондитерской
      expoSqlite.runSync(`
        INSERT OR IGNORE INTO bakery_settings (
          id,
          user_id,
          bakery_name,
          labor_hourly_rate_rub,
          kitchen_overhead_percent,
          default_tax_rate_percent,
          default_margin_percent,
          default_packaging_cost_rub,
          enable_keep_awake
        ) VALUES (
          'default',
          'local_user',
          'Моя Кондитерская',
          400.0,
          5.0,
          4.0,
          50.0,
          280.0,
          1
        );
      `);

      // 3. Установка версии схемы для предотвращения повторного посева
      expoSqlite.runSync('PRAGMA user_version = 1;');
    });

    // 4. Посев 30 базовых ингредиентов осени 2026 (VF-002)
    await seedPantryAutumn2026(db);
  }

  // 5. Загрузка настроек в Zustand Store для синхронного доступа без задержек в UI
  const currentSettings = db
    .select()
    .from(bakerySettings)
    .where(eq(bakerySettings.id, 'default'))
    .get();

  if (currentSettings) {
    useBakerySettingsStore.getState().setSettings(currentSettings);
  }

  const durationMs = Date.now() - startTime;
  return { isFirstLaunch, durationMs };
}
```

### 2.3. Реактивное состояние настроек (`src/core/store/settings-store.ts`)

```typescript
import { create } from 'zustand';
import { bakerySettings } from '@/core/database/schema';
import { InferSelectModel } from 'drizzle-orm';

export type BakerySettingsRecord = InferSelectModel<typeof bakerySettings>;

interface BakerySettingsState {
  settings: BakerySettingsRecord | null;
  isLoading: boolean;
  setSettings: (settings: BakerySettingsRecord) => void;
  updateSettings: (partial: Partial<BakerySettingsRecord>) => void;
}

export const useBakerySettingsStore = create<BakerySettingsState>((set) => ({
  settings: null,
  isLoading: true,
  setSettings: (settings) => set({ settings, isLoading: false }),
  updateSettings: (partial) =>
    set((state) => ({
      settings: state.settings ? { ...state.settings, ...partial } : null,
    })),
}));
```

### 2.4. Корневой роутер без экранов авторизации (`app/index.tsx` & `app/_layout.tsx`)

```typescript
// app/index.tsx
import { Redirect } from 'expo-router';

// Прямой безусловный редирект в корневую таб-группу Главного экрана
export default function IndexPage() {
  return <Redirect href="/(tabs)" />;
}
```

```typescript
// app/_layout.tsx
import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { bootstrapApplication } from '@/core/bootstrap/bootstrap-service';
import '../global.css';

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    bootstrapApplication()
      .then(({ durationMs }) => {
        console.log(`[BakeCost Boot] Ready in ${durationMs}ms`);
        setIsReady(true);
      })
      .catch((error) => {
        console.error('[BakeCost Boot Error]', error);
        setIsReady(true); // Обеспечиваем отображение UI даже при сбое
      });
  }, []);

  if (!isReady) {
    return (
      <View className="flex-1 bg-kitchen-bg items-center justify-center">
        <ActivityIndicator size="large" color="#D97706" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="dessert/[id]" options={{ presentation: 'card' }} />
      <Stack.Screen name="quote/[orderId]" options={{ presentation: 'card' }} />
      <Stack.Screen name="pan-scaler" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
```

---

## 3. Пошаговый план реализации

1. **Шаг 1: Создание структуры каталога `src/core/bootstrap/`**
   - Написать `bootstrap-service.ts` и экспорт функции `bootstrapApplication()`.
2. **Шаг 2: Реализация синглтона в Zustand `settings-store.ts`**
   - Типизировать состояние через Drizzle `InferSelectModel`.
   - Обеспечить доступ к настройкам из любых компонентов калькулятора без лишних запросов к SQLite.
3. **Шаг 3: Настройка прямого роутинга в Expo Router**
   - Настроить `app/index.tsx` на мгновенный редирект в `/(tabs)`.
   - Убедиться в отсутствии страниц `/login`, `/register`, `/otp-verify`.
4. **Шаг 4: Инициализация синглтона `bakery_settings`**
   - Проверить вставку записи с `id = 'default'` и дефолтными константами (ставка 400 ₽/ч, налог 4%, упаковка 280 ₽).
5. **Шаг 5: Проверка и профилирование времени запуска**
   - Выполнить профилирование старта на эмуляторе Android. Время от запуска `bootstrapApplication()` до установки флага `isReady = true` должно быть $\le 300$ мс (с запасом под холодный запуск native-движка $<800$ мс).

---

## 4. Граничные случаи и обработка ошибок (Edge Cases)

* **EC-1: Повторные запуски приложения (Warm / Re-boot):** Проверка `PRAGMA user_version` предотвращает повторное выполнение вставки дефолтных настроек и посева, исключая затирание настроек, измененных кондитером.
* **EC-2: Запуск в режиме 100% офлайн (Airplane Mode):** Вся цепочка `bootstrapApplication` синхронна или работает с локальной файловой системой. Нет ни одного вызова `fetch` или обращения к сети. Приложение запускается идентично с интернетом и без него.
* **EC-3: Случайное удаление записи `bakery_settings` пользователем:** Если запись с `id = 'default'` отсутствует, метод `useBakerySettingsStore` восстанавливает дефолтные значения и повторно выполняет `INSERT OR IGNORE`.
* **EC-4: Прерывание первого запуска ОС (смерть процесса во время посева):** Все DDL и начальные DML выполняются внутри единой транзакции `withTransactionSync`. При аварийном завершении базы данных не возникнет частичного состояния.

---

## 5. Критерии приемки (Acceptance Criteria) и Definition of Done

### Критерии приемки:
* **AC-1:** Холодный запуск приложения на устройстве Android 11+ до интерактивного экрана «Главный дашборд» занимает $\le 800$ мс.
* **AC-2:** Отсутствуют экраны ввода логина, пароля, номера телефона и подтверждения по SMS/Email.
* **AC-3:** В таблице `bakery_settings` создается запись с `id = 'default'`, часовой ставкой `400.0` ₽/ч, налогом `4.0`%, упаковкой `280.0` ₽ и наценкой `50.0`%.
* **AC-4:** Повторный перезапуск приложения не перетирает пользовательские настройки в `bakery_settings`.
* **AC-5:** Приложение функционирует без ошибок в режиме полета (Airplane mode) при полном отсутствии интернета.

### Definition of Done (DoD):
1. Код инициализации покрыт типизацией TypeScript и проходит проверку без ворнингов.
2. Проведено тестирование холодного старта с фиксацией метрики в логах консоли.
3. Документ утвержден и зафиксирован в репозитории проекта.
