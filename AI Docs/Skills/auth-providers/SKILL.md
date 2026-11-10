---
name: auth-providers
description: Комплексное руководство по мульти-аутентификации в Expo / React Native. Включает expo-auth-session (OAuth2/PKCE), expo-apple-authentication, @react-native-google-signin, VK ID, Яндекс ID, Email OTP и пароли, expo-secure-store (Keychain/KeyStore), обработку всех ошибок авторизации, гостевой режим (Zero-Auth) и бесшовную привязку аккаунтов. Вызывается командами /auth-guide, /auth-providers.
license: MIT
---

# auth-providers (Мульти-аутентификация и безопасность)

Комплексный регламент реализации аутентификации, авторизации, управления сессиями и безопасного хранения ключей в экосистеме Expo SDK 52+ / React Native.

Скилл объединяет официальные стандарты и практики библиотек:
* **`expo-auth-session`** — универсальный OAuth2 / OpenID Connect с защитой **PKCE** (`S256`) и эфемерными системными браузерами (`expo-web-browser`).
* **`expo-apple-authentication`** — нативная авторизация Sign in with Apple (iOS Face ID/Touch ID) с соблюдением App Store Review Guideline 4.8.
* **`@react-native-google-signin/google-signin`** — нативный Google Sign-In SDK для Android (Google Play Services) и iOS.
* **VK ID SDK / OAuth2** — нативный и web-based вход через VK ID с обязательной передачей `device_id` и `code_challenge`.
* **Яндекс ID SDK / OAuth2** — вход через Яндекс ID по стандарту RFC 7636 (PKCE).
* **Email OTP & Passwordless / Passwords** — беспарольный вход по одноразовым кодам (Resend / Cloudflare MailChannels, 0 ₽/мес) и стандарты безопасной работы с паролями (Argon2id, PBKDF2).
* **`expo-secure-store`** — изолированное хранение токенов сессий (JWT) и мастер-ключей в аппаратных анклавах ОС (**iOS Keychain** / **Android KeyStore**).
* **Autonomous Guest Mode & Account Linking (Zero-Auth)** — моментальный локальный старт без сети и последующая бесшовная миграция данных гостя в облачный аккаунт.

---

## 1. Архитектурный манифест аутентификации

1. **Zero-Friction & Offline-First:**
   При первом запуске приложение никогда не блокирует пользователя экраном принудительной авторизации. Инициируется локальная сессия гостя в SQLite за $<800$ мс ([F-001](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode.md), [VF-001](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md)).
2. **Только Authorization Code Flow с PKCE (RFC 7636):**
   Запрещены Implicit Grant (токены в URL) и хранение `client_secret` внутри клиентского мобильного бандла. Всегда используется `usePKCE: true` с хешированием `CodeChallengeMethod.S256`.
3. **Аппаратная изоляция секретов:**
   Никакие JWT, refresh-токены, пароли или мастер-ключи шифрования БД $K_{db}$ не сохраняются в незашифрованном виде (запрещено сохранять в MMKV, AsyncStorage или SQLite без шифрования). Только `expo-secure-store` с политикой `WHEN_UNLOCKED_THIS_DEVICE_ONLY`.
4. **Сохранение данных гостя (Seamless Account Linking):**
   При последующей привязке Email или OAuth-аккаунта локальные рецепты, ингредиенты и заказы гостя **не перезаписываются**, а связываются с новым профилем (`is_guest: false`) в единой транзакции SQLite.
5. **App Store Guideline 4.8:**
   Если в приложении на iOS предлагается сторонний вход (VK, Google, Яндекс), кнопка **Sign in with Apple** обязана присутствовать на равных или более заметных позициях.

---

## 2. Матрица провайдеров и технологий

| Провайдер / Метод | Технология | Протокол / Стандарт | Платформы | Особенности реализации |
| :--- | :--- | :--- | :---: | :--- |
| **Sign in with Apple** | `expo-apple-authentication` | Apple Native ASAuthorizationController | iOS, iPadOS | Проверка `isAvailableAsync()`, получение `identityToken` и `authorizationCode`, обработка `ERR_REQUEST_CANCELED`. |
| **Google Sign-In** | `@react-native-google-signin/google-signin` | Google Play Services / OIDC | Android, iOS | Проверка `hasPlayServices()`, получение `idToken` и `serverAuthCode`, обработка `statusCodes.SIGN_IN_CANCELLED`. |
| **VK ID** | `expo-auth-session` | OAuth2 + PKCE (`S256`) | Android, iOS, Web | Эндпоинт `id.vk.com/oauth/authorize`. Обязательный возврат и пересылка `device_id` вместе с `code_verifier`. |
| **Яндекс ID** | `expo-auth-session` | OAuth2 + PKCE (`S256`) | Android, iOS, Web | Эндпоинт `oauth.yandex.ru/authorize`. Scopes: `login:email login:info login:avatar`. |
| **Email OTP (Без пароля)** | Cloudflare Worker + Resend API | 4-6 значный одноразовый код | Все | 60-сек таймер анти-спама, TTL кода 5 мин в Cloudflare KV, 0 ₽ затрат на SMS. |
| **Пароли / Учетные данные** | Crypto API + `expo-secure-store` | Argon2id / PBKDF2 (на сервере) | Все | Хранение учетных данных в Keychain, запрет открытых паролей, проверка сложности $\ge 8$ символов. |
| **Гостевой вход (Zero-Auth)** | `expo-sqlite` + Drizzle ORM | Локальный UUID v4 | 100% Offline | `users.is_guest = 1`, мгновенный старт без сети, бесконфликтное слияние при связывании. |

---

## 3. Быстрый старт: Инициализация провайдеров

### 3.1. Expo AuthSession + PKCE (VK ID & Яндекс ID)

```typescript
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';

// Обязательно закрывает системный браузер при получении редиректа
WebBrowser.maybeCompleteAuthSession();

const redirectUri = AuthSession.makeRedirectUri({
  scheme: 'bakecost',
  path: 'oauth',
});

export function useYandexAuth() {
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: process.env.EXPO_PUBLIC_YANDEX_CLIENT_ID!,
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
      codeChallengeMethod: AuthSession.CodeChallengeMethod.S256,
      scopes: ['login:email', 'login:info'],
    },
    {
      authorizationEndpoint: 'https://oauth.yandex.ru/authorize',
      tokenEndpoint: 'https://oauth.yandex.ru/token',
    }
  );

  useEffect(() => {
    if (response?.type === 'success') {
      const { code } = response.params;
      const codeVerifier = request?.codeVerifier;
      // Отправка code и codeVerifier на Cloudflare Worker для безопасного обмена на JWT
    }
  }, [response]);

  return { request, promptAsync };
}
```

---

### 3.2. Нативный Apple Sign-In

```typescript
import * as AppleAuthentication from 'expo-apple-authentication';
import { Platform } from 'react-native';

export async function signInWithApple() {
  if (Platform.OS !== 'ios') return;

  const isAvailable = await AppleAuthentication.isAvailableAsync();
  if (!isAvailable) {
    throw new Error('APPLE_AUTH_UNAVAILABLE');
  }

  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });

    // credential.identityToken — подписанный JWT от Apple
    // credential.user — постоянный уникальный ID пользователя в экосистеме Apple
    return credential;
  } catch (error: any) {
    if (error.code === 'ERR_REQUEST_CANCELED') {
      // Пользователь закрыл нативное окно Face ID / Touch ID — ошибку не показываем
      return null;
    }
    throw error;
  }
}
```

---

### 3.3. Нативный Google Sign-In

```typescript
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  offlineAccess: true,
});

export async function signInWithGoogle() {
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    return response.data; // Содержит idToken, serverAuthCode, user profile
  } catch (error: any) {
    if (error.code === statusCodes.SIGN_IN_CANCELLED) {
      return null; // Пользователь отменил выбор аккаунта
    }
    if (error.code === statusCodes.IN_PROGRESS) {
      return null; // Авторизация уже в процессе выполнения
    }
    if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error('GOOGLE_PLAY_SERVICES_OUTDATED');
    }
    throw error;
  }
}
```

---

## 4. Сводная карта ошибок авторизации и их обработка

| Код ошибки | Библиотека | Причина возникновения | Реакция системы (Best Practice) |
| :--- | :--- | :--- | :--- |
| `ERR_REQUEST_CANCELED` | `expo-apple-authentication` | Пользователь смахнул или отменил диалог Apple | **Тихий возврат (Silent abort).** Не спамить alert-окнами. |
| `SIGN_IN_CANCELLED` | Google Sign-In | Пользователь закрыл окно выбора Google аккаунта | **Тихий возврат.** Оставить форму в исходном состоянии. |
| `type === 'dismiss'` | `expo-auth-session` | Закрыто окно браузера до завершения редиректа | **Сброс состояния загрузки (spinner off).** |
| `PLAY_SERVICES_NOT_AVAILABLE` | Google Sign-In | На бюджетном/китайском Android нет сервисов Google | Показать сообщение: *«Обновите сервисы Google или войдите через VK/Email»*. |
| `invalid_grant` | VK ID / Яндекс ID | Истек срок действия `code` или не совпал `code_verifier`/`device_id` | Запросить авторизацию повторно. Очистить старый `request`. |
| `OTP_EXPIRED` | Email OTP Gateway | Прошло более 5 минут с момента генерации кода | Подсветить поле красным: *«Код устарел. Нажмите "Отправить повторно"»*. |
| `RATE_LIMIT_EXCEEDED` | Cloudflare Worker KV | Запрос более 3 OTP кодов подряд | Включить таймер блокировки на 15 минут. |
| `NETWORK_ERROR` | Любой провайдер | Отсутствует интернет на кухне | Предложить: *«Нет сети. Продолжить в автономном режиме без регистрации»*. |

---

## 5. Защищенное хранение ключей и сессий (`expo-secure-store`)

```typescript
import * as SecureStore from 'expo-secure-store';

const SECURE_KEYS = {
  ACCESS_TOKEN: 'bakecost_jwt_access_v1',
  REFRESH_TOKEN: 'bakecost_jwt_refresh_v1',
  DB_MASTER_KEY: 'bakecost_db_master_key_v1',
} as const;

export class TokenVault {
  static async saveTokens(access: string, refresh?: string): Promise<void> {
    const options: SecureStore.SecureStoreOptions = {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    };
    await SecureStore.setItemAsync(SECURE_KEYS.ACCESS_TOKEN, access, options);
    if (refresh) {
      await SecureStore.setItemAsync(SECURE_KEYS.REFRESH_TOKEN, refresh, options);
    }
  }

  static async getAccessToken(): Promise<string | null> {
    return await SecureStore.getItemAsync(SECURE_KEYS.ACCESS_TOKEN);
  }

  static async clearSession(): Promise<void> {
    await SecureStore.deleteItemAsync(SECURE_KEYS.ACCESS_TOKEN);
    await SecureStore.deleteItemAsync(SECURE_KEYS.REFRESH_TOKEN);
  }
}
```

---

## 6. Навигация по детальным руководствам (References)

Для глубокого изучения и точной реализации обратитесь к специализированным документам:
* [**`providers-and-oauth.md`**](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/auth-providers/references/providers-and-oauth.md) — Полная настройка VK ID (с `device_id`), Яндекс ID, Apple ID и Google Sign-In с детальными параметрами схемы `app.json`.
* [**`auth-errors-and-troubleshooting.md`**](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/auth-providers/references/auth-errors-and-troubleshooting.md) — Исчерпывающий каталог ошибок всех библиотек с типами TypeScript, стратегиями повтора (retry) и дружелюбными текстами для кондитера.
* [**`passwords-otp-and-guest.md`**](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/auth-providers/references/passwords-otp-and-guest.md) — Регламент Email OTP без платных SMS, политики работы с паролями, Zero-Auth гостевой режим и алгоритм бесшовного слияния данных (`linkProvider`).
* [**`best-practices-and-secure-storage.md`**](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/auth-providers/references/best-practices-and-secure-storage.md) — Аппаратные анклавы Keychain/KeyStore, предотвращение мигания роутинга (hydration gating), безопасность 152-ФЗ и App Store Guideline 4.8.
