# Task 14: Implementation of Kitchen Guard Screen Wake Lock and Heavy Haptics (VF-012)

> **Статус:** 📋 Готово к реализации  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks  
> **Связанная фича:** [VF-012: Kitchen Guard Screen Wake Lock](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)  
> **Целевые экраны:**  
> * [Все экраны приложения (Screens/Readme.md)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/Readme.md)  
> * [Screen 3: Калькулятор десерта («Единый чек»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * [Screen 5.1: Экспресс-скейлер форм Pan Scaler](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)  
> **Связанные таблицы БД:**  
> * [`bakery_settings`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/01-bakery-settings.md) (`enable_keep_awake`)  
> **Технический стек:**  
> * [`expo-keep-awake`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Stack.md)  
> * [`expo-haptics`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Stack.md)  
> **Назначение:** Предотвращение затухания экрана смартфона во время замеса и сборки десертов (`expo-keep-awake`) и обеспечение ощутимого виброотклика (`expo-haptics`) при работе в перчатках или испачканными руками.

---

## 1. Цель задачи и бизнес-ценность

Во время сборки торта и взбивания крема руки кондитера покрыты мукой, шоколадным ганашем или маслом. Стандартный таймаут засыпания экрана на Android и iOS составляет 30–60 секунд. Как только мастер поворачивается взвесить пудру, экран гаснет. Кондитер вынужден стучать по экрану костяшкой пальца, локтем или носом, пачкая стекло жирным кремом и сбиваясь с технологической карты.

Вторая проблема — работа в резиновых перчатках. Без физической отдачи кондитер не понимает, нажалась ли кнопка или сработал ли слайдер, что приводит к повторным нажатиям и ошибкам ввода.

**Идеальный конечный результат (ИКР):**
Смартфон стоит на подставке возле планетарного миксера с постоянно включенным экраном без затухания на рабочих экранах. Каждое действие подтверждается четким тактильным щелчком (Haptics), гарантирующим фиксацию ввода даже через плотные нитриловые перчатки. При сворачивании приложения экранный лок немедленно сбрасывается для экономии батареи.

---

## 2. Архитектурное решение

### 2.1. Контекстный хук управления экраном (`useKitchenGuard`)

```typescript
// src/core/hooks/useKitchenGuard.ts
import { useEffect, useRef } from 'react';
import { activateKeepAwakeAsync, deactivateKeepAwakeAsync } from 'expo-keep-awake';
import { AppState, AppStateStatus } from 'react-native';
import { useBakerySettingsStore } from '@/core/state/useBakerySettingsStore';

export const KITCHEN_GUARD_TAG = 'KITCHEN_ACTIVE_SESSION';

/**
 * Хук поддержания экрана во включенном состоянии.
 * Активируется только на производственных экранах (Калькулятор, Скейлер, Техкарта).
 * Учитывает настройку пользователя enable_keep_awake в БД.
 * Автоматически отключает подсветку при переходе приложения в фон.
 */
export function useKitchenGuard(isProductionScreen: boolean = true) {
  const isEnabledInSettings = useBakerySettingsStore((s) => s.settings.enableKeepAwake);
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    const shouldKeepAwake = isProductionScreen && isEnabledInSettings;

    if (!shouldKeepAwake) {
      deactivateKeepAwakeAsync(KITCHEN_GUARD_TAG);
      return;
    }

    // Активация удержания экрана
    activateKeepAwakeAsync(KITCHEN_GUARD_TAG);

    // Слушатель смены жизненного цикла приложения (foreground / background)
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (appStateRef.current.match(/inactive|background/) && nextAppState === 'active') {
        if (shouldKeepAwake) {
          activateKeepAwakeAsync(KITCHEN_GUARD_TAG);
        }
      } else if (nextAppState.match(/inactive|background/)) {
        // При сворачивании в фон — мгновенно освобождаем системный лок
        deactivateKeepAwakeAsync(KITCHEN_GUARD_TAG);
      }
      appStateRef.current = nextAppState;
    });

    return () => {
      subscription.remove();
      deactivateKeepAwakeAsync(KITCHEN_GUARD_TAG);
    };
  }, [isProductionScreen, isEnabledInSettings]);
}
```

### 2.2. Сервис тактильной отдачи (`KitchenHaptics`)

```typescript
// src/core/services/kitchen-haptics.ts
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export const KitchenHaptics = {
  /** Обычный тап по кнопке, чипу или строке списка (Medium impact) */
  tap: async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      // Игнорируем устройства без вибромотора
    }
  },

  /** Тяжелый тап по важным переключателям (Heavy impact) */
  heavyTap: async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch {}
  },

  /** Успешное завершение операции: расчет сметы, сохранение заказа (Success) */
  success: async () => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
  },

  /** Предупреждение: превышение квоты, невалидный вес (Warning) */
  warning: async () => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch {}
  },

  /** Тактильный щелчок слайдера маржи или упёка (Selection tick) */
  sliderTick: async () => {
    try {
      await Haptics.selectionAsync();
    } catch {}
  },
};
```

---

## 3. Пошаговый план реализации

### Шаг 1: Конфигурация модулей Expo SDK 52
- Убедиться в корректной установке `expo-keep-awake` и `expo-haptics`.
- В `app.json` проверить наличие необходимых плагинов и системных разрешений `android.permission.WAKE_LOCK` и `android.permission.VIBRATE`.

### Шаг 2: Создание хука `useKitchenGuard` и сервиса `KitchenHaptics`
- Создать файлы `src/core/hooks/useKitchenGuard.ts` и `src/core/services/kitchen-haptics.ts`.
- Проверить корректность освобождения тэга `KITCHEN_GUARD_TAG` при размонтировании экрана.

### Шаг 3: Внедрение хука в экраны производства
- Подключить `useKitchenGuard(true)` в:
  - `app/(tabs)/desserts.tsx` ([Калькулятор десерта](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md));
  - `app/(modals)/pan-scaler.tsx` ([Экспресс-скейлер форм](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/pan-scaler-screen.md)).
- На пассивных экранах (`index.tsx`, `orders.tsx`, `pantry.tsx`) вызывать `useKitchenGuard(false)`, сохраняя стандартный режим сна ОС Android для сбережения аккумулятора.

### Шаг 4: Обвязка UI тактильным виброоткликом
- В компоненте слайдера упёка и маржи: добавить вызов `KitchenHaptics.sliderTick` на событие `onValueChange`.
- В кнопках сохранения заказа и каскадного пересчета: добавить `KitchenHaptics.success`.
- В чипах выбора диаметров Pan Scaler: добавить `KitchenHaptics.tap`.
- В проверках превышения лимитов бесплатной версии: `KitchenHaptics.warning`.

### Шаг 5: Переключатель в настройках кондитерской
- В профиле настроек добавить тоггл:
  `[✓] Режим кухни: Не выключать экран во время расчетов и выпечки`
- Сохранять значение в `bakery_settings.enable_keep_awake` (SQLite).

---

## 4. Граничные случаи (Edge Cases)

1. **Режим энергосбережения Android (Battery Saver):** Некоторые оболочки Android (MIUI, EMUI) форсированно тушат экран даже при наличии wake-lock. Код обернут в `try/catch`, при сбое выбрасывается мягкий тост.
2. **Устройства без вибромотора (планшеты):** Все методы `Haptics` безопасно перехватывают ошибки и не приводят к падению приложения.
3. **Забытый открытый экран на ночь:** Если приложение остается активным, встроенный таймер неактивности через 60 минут непрерывного простоя переводит экран в щадящий режим для защиты AMOLED-матриц от выгорания.

---

## 5. Критерии приемки (Acceptance Criteria)

- **AC-1:** Нахождение на экране калькулятора или скейлера в течение 15 минут гарантирует отсутствие затухания или блокировки экрана.
- **AC-2:** Сворачивание приложения в фон немедленно снимает системный wake-lock.
- **AC-3:** Отключение тумблера «Режим кухни» в настройках возвращает стандартное поведение засыпания экрана ОС.
- **AC-4:** Задержка срабатывания виброотклика составляет $<10$ мс, обеспечивая четкое физическое ощущение нажатия.

---

## 6. Definition of Done (DoD)

- [ ] Хук `useKitchenGuard` протестирован на Android 8.0+ и 14+.
- [ ] Виброотклик работает стабильно на всех ключевых контролах кухни.
- [ ] Настройка персистентно сохраняется в SQLite `bakery_settings`.
- [ ] Нет утечек памяти и зависших подписок `AppState`.
