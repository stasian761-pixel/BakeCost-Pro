# Task 01: Core Scaffolding, Mobile Stack & Kitchen UI Foundation

> **Статус:** Утверждено  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks (V1 MVP)  
> **Назначение:** Развертывание базового каркаса мобильного приложения на Expo SDK 52+, Expo Router v4, TypeScript 5.3+, NativeWind v4, конфигурирование всех нативных модулей и дизайн-системы Kitchen UI с увеличенными тач-таргетами ($\ge 48/56$ dp).  
> **Связанные документы:**  
> * 📄 [Технологический стек: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [Карта экранов приложения: Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md)  
> * 📄 [Требования к эргономике: Non-functional-Requirements/usability-and-ergonomics.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/usability-and-ergonomics.md)  
> * 📄 [Требования к производительности: Non-functional-Requirements/performance.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/performance.md)  
> * 📄 [Zero-Auth концепция: Features/VF-001-autonomous-guest-mode.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md)  

---

## 1. Цель и бизнес-контекст задачи

### 1.1. Назначение
Создать монолитный, высокопроизводительный native-каркас мобильного клиента BakeCost Pro для платформы Android (с полной кроссплатформенной поддержкой iOS). Приложение ориентировано на работу в экстремальных кухонных условиях: влажные или испачканные мукой руки, бликующий свет над рабочей поверхностью, плохой прием мобильной сети или работа в подвальных помещениях в режиме «В самолете».

### 1.2. Привязка к экранам и фичам
* **Все экраны V1 MVP (0.1–7.3):** Базовый лейаут, безопасные зоны отступов (Safe Area), дизайн-токены NativeWind.
* **Главный экран операций:** [daily-operations-dashboard-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md) — холодный старт за $<800$ мс без промежуточных экранов авторизации.
* **Калькулятор десертов:** [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md) — плавная интеграция слайдеров `@react-native-community/slider` и тактильного отклика `expo-haptics`.
* **Витрина сметы и экспорт:** [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md) — захват PNG-изображений через `react-native-view-shot`, векторный СБП QR-код через `react-native-qrcode-svg`, системный шаринг через `expo-sharing`.

---

## 2. Архитектурное решение и техническая спецификация

### 2.1. Конфигурация зависимостей `package.json`
Базовый каркас строится на Expo SDK 52 с включенной React Native New Architecture (Fabric + TurboModules).

```json
{
  "name": "bakecost-pro",
  "version": "1.0.0",
  "main": "expo-router/entry",
  "scripts": {
    "start": "expo start",
    "android": "expo run:android",
    "ios": "expo run:ios",
    "lint": "eslint . --ext .ts,.tsx",
    "type-check": "tsc --noEmit",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate"
  },
  "dependencies": {
    "@react-native-community/slider": "4.5.5",
    "clsx": "^2.1.1",
    "dayjs": "^1.11.13",
    "drizzle-orm": "^0.36.4",
    "expo": "~52.0.11",
    "lucide-react-native": "^0.460.0",
    "expo-constants": "~17.0.3",
    "expo-file-system": "~18.0.5",
    "expo-haptics": "~14.0.0",
    "expo-image": "~2.0.2",
    "expo-image-picker": "~16.0.3",
    "expo-image-manipulator": "~13.0.0",
    "expo-keep-awake": "~14.0.1",
    "expo-linking": "~7.0.3",
    "expo-router": "~4.0.9",
    "expo-sharing": "~13.0.0",
    "expo-sqlite": "~15.0.4",
    "expo-status-bar": "~2.0.0",
    "nativewind": "^4.1.23",
    "react": "18.3.1",
    "react-dom": "18.3.1",
    "react-native": "0.76.3",
    "react-native-qrcode-svg": "^6.3.12",
    "react-native-reanimated": "~3.16.1",
    "react-native-safe-area-context": "~5.0.0",
    "react-native-screens": "~4.4.0",
    "react-native-svg": "15.8.0",
    "react-native-view-shot": "4.0.3",
    "tailwind-merge": "^2.5.4",
    "zustand": "^5.0.1"
  },
  "devDependencies": {
    "@babel/core": "^7.25.2",
    "@types/react": "~18.3.12",
    "drizzle-kit": "^0.28.1",
    "tailwindcss": "3.4.14",
    "typescript": "~5.3.3"
  },
  "private": true
}
```

### 2.2. Конфигурация TypeScript (`tsconfig.json`)
Строгая типизация с поддержкой path-алиасов для чистой архитектуры:

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": [
    "**/*.ts",
    "**/*.tsx",
    ".expo/types/**/*.ts",
    "expo-env.d.ts",
    "nativewind-env.d.ts"
  ]
}
```

### 2.3. Конфигурация NativeWind & Tailwind CSS (`tailwind.config.js`)
Внедрение спецификации Kitchen UI: высококонтрастная цветовая палитра (теплые кондитерские оттенки какао, карамели, крема в сочетании со строгим сигнальным зеленым для прибыли и тревожным янтарным для инфляции), а также размеры тач-таргетов:

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        kitchen: {
          bg: "#F9FAFB",         // Фоновый холодный светлый (минимальный блик под лампами)
          surface: "#FFFFFF",    // Белая подложка карточек с четкой границей
          cardBorder: "#E5E7EB", // Контрастная граница для разделения блоков
          textPrimary: "#111827",// 100% читаемый контрастный угольный текст
          textSecondary: "#4B5563",
          accentCaramel: "#D97706", // Фирменная кондитерская карамель
          profitGreen: "#15803D",   // «В карман» — насыщенный зеленый (WCAG AAA)
          lossRed: "#B91C1C",       // Упёк / инфляция / списание
          warningAmber: "#B45309",  // Предупреждение о росте цен на сырье
          kitchenDark: "#1F2937",   // Фон плашек и статус-баров
        },
      },
      minHeight: {
        touchBase: "48px",  // Минимальный touch target по стандарту Google Material
        touchCore: "56px",  // Увеличенный touch target для ключевых CTA в перчатках
      },
      minWidth: {
        touchBase: "48px",
        touchCore: "56px",
      },
      borderRadius: {
        kitchen: "16px",
      },
    },
  },
  plugins: [],
};
```

### 2.4. Kitchen UI: базовые переиспользуемые компоненты
Для строгого соблюдения эргономики создаются базовые примитивы в `src/ui/`:

#### `src/ui/KitchenButton.tsx`
Кнопка с минимальной высотой $\ge 56$ dp, тактильным кликом `expo-haptics` и состоянием нажатия без задержки.

```typescript
import React from 'react';
import { Pressable, Text, ActivityIndicator } from 'react-native';
import * as Haptics from 'expo-haptics';

interface KitchenButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  size?: 'base' | 'large';
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
}

export const KitchenButton: React.FC<KitchenButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'large',
  disabled = false,
  loading = false,
  icon,
}) => {
  const handlePress = () => {
    if (disabled || loading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  const baseStyle = size === 'large' ? 'min-h-[56px] px-6 py-4' : 'min-h-[48px] px-4 py-3';
  
  const variantStyles = {
    primary: 'bg-amber-600 active:bg-amber-700 text-white',
    secondary: 'bg-gray-100 active:bg-gray-200 text-gray-900 border border-gray-300',
    danger: 'bg-red-600 active:bg-red-700 text-white',
    success: 'bg-green-700 active:bg-green-800 text-white',
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      className={`flex-row items-center justify-center rounded-2xl ${baseStyle} ${variantStyles[variant]} ${
        disabled ? 'opacity-40' : 'opacity-100'
      }`}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? '#111827' : '#FFFFFF'} />
      ) : (
        <>
          {icon ? <Text className="mr-2">{icon}</Text> : null}
          <Text
            className={`font-bold text-center ${
              size === 'large' ? 'text-lg' : 'text-base'
            } ${variant === 'secondary' ? 'text-gray-900' : 'text-white'}`}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
};
```

#### `src/ui/KitchenScreen.tsx`
Экранный контейнер с автоматическим учетом Safe Area, предотвращением сна экрана (Keep-Awake) и контрастным фоном:

```typescript
import React, { useEffect } from 'react';
import { View, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

interface KitchenScreenProps {
  children: React.ReactNode;
  keepAwake?: boolean;
  className?: string;
}

export const KitchenScreen: React.FC<KitchenScreenProps> = ({
  children,
  keepAwake = true,
  className = '',
}) => {
  useEffect(() => {
    if (keepAwake) {
      activateKeepAwakeAsync('KITCHEN_ACTIVE_SCREEN');
      return () => {
        deactivateKeepAwake('KITCHEN_ACTIVE_SCREEN');
      };
    }
  }, [keepAwake]);

  return (
    <SafeAreaView className={`flex-1 bg-kitchen-bg ${className}`} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
      <View className="flex-1 px-4 py-2">{children}</View>
    </SafeAreaView>
  );
};
```

---

## 3. Пошаговый план реализации

1. **Шаг 1: Инициализация шаблона проекта**
   - Выполнить генерацию базового скелета `npx create-expo-app@latest bakecost-pro --template blank-typescript`.
   - Зафиксировать версии пакетов согласно матрице стека (Expo SDK 52, React Native 0.76).
2. **Шаг 2: Установка зависимостей стека**
   - Установить библиотеки ядра: `expo-router`, `nativewind`, `tailwindcss`, `drizzle-orm`, `expo-sqlite`, `zustand`, `dayjs`.
   - Установить аппаратные модули: `@react-native-community/slider`, `expo-keep-awake`, `expo-haptics`, `expo-linking`, `lucide-react-native`.
   - Установить медиа и экспорт: `react-native-svg`, `react-native-qrcode-svg`, `react-native-view-shot`, `expo-image-picker`, `expo-image`, `expo-sharing`, `expo-file-system`.
3. **Шаг 3: Настройка NativeWind v4**
   - Создать `metro.config.js` с интеграцией `withNativeWind`.
   - Настроить `babel.config.js` с плагинами Reanimated и NativeWind.
   - Создать файл глобальных стилей `global.css` и подключить в корневом `app/_layout.tsx`.
4. **Шаг 4: Структура каталогов Expo Router v4**
   - Развернуть структуру `app/`:
     ```
     app/
     ├── _layout.tsx           # Корневой Root Provider (KeepAwake, DB Provider, Zustand)
     ├── index.tsx             # Редирект / вход на Dashboard (VF-001)
     ├── (tabs)/               # Нижняя навигация
     │   ├── index.tsx         # Экран 1: Дашборд
     │   ├── pantry.tsx        # Экран 2: Кладовая
     │   ├── calculator.tsx    # Экран 3: Калькулятор себестоимости
     │   └── calendar.tsx      # Экран 4: Календарь заказов
     ├── dessert/
     │   └── [id].tsx          # Карточка десерта
     ├── quote/
     │   └── [orderId].tsx     # Экран 5: Генератор и шеринг сметы
     └── pan-scaler.tsx        # Экран 6: Пересчет форм
     ```
5. **Шаг 5: Реализация базового дизайн-кита Kitchen UI**
   - Создать `src/ui/KitchenButton.tsx`, `src/ui/KitchenCard.tsx`, `src/ui/KitchenScreen.tsx`, `src/ui/KitchenSlider.tsx`.
   - Проверить размеры тач-таргетов через React Native Inspector (минимальный размер кликабельной области $48\times 48$ dp, основных кнопок $56$ dp).
6. **Шаг 6: Проверка холодного старта и сборки Android**
   - Выполнить сборку и тестовый запуск на Android эмуляторе / устройстве.
   - Замерить время инициализации JS-бандла: целевой показатель $<500$ мс до монтирования `app/_layout.tsx`.

---

## 4. Граничные случаи и обработка ошибок (Edge Cases)

* **EC-1: Разнородные вырезы экранов (Notch / Dynamic Island / Navigation Bar):** Использование `SafeAreaView` из `react-native-safe-area-context` с явным разделением `edges={['top', 'left', 'right']}` для экранов и отдельным контролем нижнего отступа (Bottom Inset), чтобы Sticky Footer калькулятора не перекрывался системными жестами Android.
* **EC-2: Отсутствие вибромотора на бюджетных планшетах / Android-устройствах:** Обертка вокруг `expo-haptics` перехватывает ошибки через `try/catch` или безопасный фоллбек, предотвращая падение приложения при вызове `impactAsync` на устройствах без виброотклика.
* **EC-3: Системное масштабирование шрифтов (Accessibility Font Scale):** При установке пользователем в настройках Android масштаба 1.5x верстка кнопок и карточек не должна ломаться. Использовать `allowFontScaling={true}` с ограничением максимального коэффициента `maxFontSizeMultiplier={1.25}` для компактных индикаторов.
* **EC-4: Отсутствие разрешений на доступ к галерее:** Компонент выбора фото `expo-image-picker` проверяет статус пермишена `requestMediaLibraryPermissionsAsync()`. Если кондитер нажал «Запретить», интерфейс не блокируется, а отображает дефолтный нейтральный SVG-плейсхолдер торта.

---

## 5. Критерии приемки (Acceptance Criteria) и Definition of Done

### Критерии приемки:
* **AC-1:** Проект успешно компилируется и запускается через `npx expo start --android` без предупреждений об отсутствующих нативных зависимостях.
* **AC-2:** Все 14 указанных библиотек (`@react-native-community/slider`, `expo-keep-awake`, `expo-haptics`, `zustand`, `lucide-react-native`, `dayjs`, `expo-linking`, `react-native-svg`, `react-native-qrcode-svg`, `react-native-view-shot`, `expo-image-picker`, `expo-image`, `expo-sharing`, `expo-file-system`) подключены и импортируются без ошибок резолвинга.
* **AC-3:** Корневой роутер Expo Router v4 монтирует каркас приложения.
* **AC-4:** Все базовые кнопки Kitchen UI имеют высоту $\ge 48$ dp (основные действия $\ge 56$ dp).
* **AC-5:** Модуль `expo-keep-awake` удерживает экран включенным при нахождении в фокусе экранов готовки и калькулятора.
* **AC-6:** Цветовой контраст текста и фона карточек соответствует стандарту WCAG AAA ($\ge 7:1$).

### Definition of Done (DoD):
1. Код каркаса компилируется TypeScript без ошибок (`tsc --noEmit` завершается с кодом 0).
2. Линтер ESLint проходит без критических ошибок.
3. Проверена работа горячей перезагрузки Fast Refresh в Expo Go и Development Build.
4. Документ утвержден и зафиксирован в репозитории проекта.
