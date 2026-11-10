# Лучшие практики безопасности, хранилище Keychain и жизненный цикл сессий

> **Назначение:** Архитектурные стандарты защиты данных, предотвращение мерцания интерфейса (Hydration Gating), ротация токенов и соответствие нормативным требованиям (Apple App Store Guideline 4.8, 152-ФЗ РФ).

---

## 1. Защита токенов в аппаратном анклаве (`expo-secure-store`)

### 1.1. Настройки безопасности ОС
Для хранения чувствительных параметров (JWT access/refresh tokens, мастер-ключ локальной БД $K_{db}$) используется библиотека `expo-secure-store`.
* **iOS Keychain:** используется атрибут доступности `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`. Данные расшифровываются исключительно тогда, когда устройство разблокировано владельцем, и **не переносятся** в резервные копии iCloud/iTunes на другие телефоны.
* **Android KeyStore:** использует `EncryptedSharedPreferences` с аппаратным чипом безопасности (TEE / StrongBox).

### 1.2. Реализация хранилища (SecureVaultService)

```typescript
import * as SecureStore from 'expo-secure-store';

const STORAGE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export class SecureVaultService {
  private static readonly KEYS = {
    ACCESS_TOKEN: 'bakecost_auth_access_token_v1',
    REFRESH_TOKEN: 'bakecost_auth_refresh_token_v1',
    DB_MASTER_KEY: 'bakecost_db_master_key_v1',
  } as const;

  static async setTokens(accessToken: string, refreshToken?: string): Promise<void> {
    await SecureStore.setItemAsync(this.KEYS.ACCESS_TOKEN, accessToken, STORAGE_OPTIONS);
    if (refreshToken) {
      await SecureStore.setItemAsync(this.KEYS.REFRESH_TOKEN, refreshToken, STORAGE_OPTIONS);
    }
  }

  static async getAccessToken(): Promise<string | null> {
    return await SecureStore.getItemAsync(this.KEYS.ACCESS_TOKEN, STORAGE_OPTIONS);
  }

  static async getRefreshToken(): Promise<string | null> {
    return await SecureStore.getItemAsync(this.KEYS.REFRESH_TOKEN, STORAGE_OPTIONS);
  }

  static async clearAll(): Promise<void> {
    await SecureStore.deleteItemAsync(this.KEYS.ACCESS_TOKEN, STORAGE_OPTIONS);
    await SecureStore.deleteItemAsync(this.KEYS.REFRESH_TOKEN, STORAGE_OPTIONS);
    await SecureStore.deleteItemAsync(this.KEYS.DB_MASTER_KEY, STORAGE_OPTIONS);
  }
}
```

---

## 2. Предотвращение мерцания маршрутов (Hydration Gating в `_layout.tsx`)

### 2.1. Проблема Auth Flash
Если интерфейс рендерится до того, как из `expo-secure-store` или SQLite прочитан статус авторизации, пользователь видит секундное мигание экрана входа перед переходом на рабочий дашборд.

### 2.2. Решение: Удержание Splash Screen (Expo SplashScreen)

```tsx
// app/_layout.tsx
import { useEffect, useState } from 'react';
import { SplashScreen, Stack } from 'expo-router';
import { useAuthStore } from '@/core/store/auth-store';

// Предотвращаем автоматическое скрытие сплэш-скрина до завершения гидратации
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [isHydrated, setIsHydrated] = useState(false);
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  useEffect(() => {
    async function prepare() {
      try {
        // Читаем сессию из SecureStore и SQLite
        await initializeAuth();
      } catch (e) {
        console.warn('Ошибка гидратации сессии:', e);
      } finally {
        setIsHydrated(true);
        // Скрываем сплэш-скрин только после того, как роутер готов
        await SplashScreen.hideAsync();
      }
    }

    prepare();
  }, []);

  if (!isHydrated) {
    return null; // Держим нативный сплэш-скрин без мерцания
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="auth" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
```

---

## 3. Ротация Refresh-токенов и автопродление сессии

Refresh-токен должен быть одноразовым (Token Rotation). При каждом получении новой пары `access_token` и `refresh_token` старый refresh-токен немедленно инвалидируется.

```typescript
import { SecureVaultService } from './SecureVaultService';

let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: any) => void }> = [];

export async function refreshAccessToken(): Promise<string> {
  const oldRefreshToken = await SecureVaultService.getRefreshToken();
  if (!oldRefreshToken) {
    throw new Error('NO_REFRESH_TOKEN');
  }

  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      failedQueue.push({ resolve, reject });
    });
  }

  isRefreshing = true;

  try {
    const response = await fetch('https://api.bakecost.pro/api/v1/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: oldRefreshToken }),
    });

    if (!response.ok) {
      // Refresh токен отозван или устарел — принудительный логаут
      await SecureVaultService.clearAll();
      throw new Error('SESSION_EXPIRED');
    }

    const { accessToken, refreshToken: newRefreshToken } = await response.json();
    await SecureVaultService.setTokens(accessToken, newRefreshToken);

    failedQueue.forEach((prom) => prom.resolve(accessToken));
    failedQueue = [];
    return accessToken;
  } catch (error) {
    failedQueue.forEach((prom) => prom.reject(error));
    failedQueue = [];
    throw error;
  } finally {
    isRefreshing = false;
  }
}
```

---

## 4. Юридическое соответствие и стандарты платформ

### 4.1. 152-ФЗ РФ «О персональных данных»
* В гостевом режиме (Zero-Auth) персональные данные пользователя **не покидают смартфон** (база SQLite физически хранится в памяти устройства).
* При включении облачного бэкапа база шифруется локально по алгоритму AES-256-GCM ключом $K_{db}$, находящимся в Keychain. На сервера Cloudflare R2 отправляется шифротекст с нулевым разглашением (Zero-Knowledge). Сервер не имеет доступа к телефонным номерам клиентов и рецептам.

### 4.2. Apple App Store Review Guideline 4.8
* Если приложение использует любой сторонний сервис авторизации (Google, VK, Яндекс), разработчик обязан предоставить **Sign in with Apple**.
* Кнопка Sign in with Apple должна использовать официальные стили Apple (`AppleAuthenticationButtonType.SIGN_IN`, темный/светлый фон в зависимости от темы) и не уступать по размеру другим кнопкам.
