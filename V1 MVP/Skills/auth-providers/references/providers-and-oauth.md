# Справочник провайдеров и протоколов авторизации (OAuth2 / PKCE)

> **Назначение:** Полная техническая спецификация подключения внешних провайдеров аутентификации (Apple, Google, VK ID, Яндекс ID) в Expo SDK 52+ / React Native.  
> **Стандарт безопасности:** RFC 7636 (PKCE — Proof Key for Code Exchange) + OpenID Connect (OIDC).

---

## 1. Схема приложения и Deep Linking (`app.json`)

Для корректной работы возврата из внешних браузеров и нативных провайдеров в файл `app.json` добавляются scheme и универсальные ссылки:

```json
{
  "expo": {
    "name": "BakeCost Pro",
    "slug": "bakecost-pro",
    "scheme": "bakecost",
    "ios": {
      "bundleIdentifier": "pro.bakecost.app",
      "usesAppleSignIn": true
    },
    "android": {
      "package": "pro.bakecost.app"
    },
    "plugins": [
      "expo-apple-authentication",
      [
        "@react-native-google-signin/google-signin",
        {
          "iosUrlScheme": "com.googleusercontent.apps.YOUR_IOS_CLIENT_ID"
        }
      ]
    ]
  }
}
```

---

## 2. VK ID (OAuth2 + PKCE)

### Особенности архитектуры VK ID
VK ID строго требует использования **PKCE** (`code_challenge` / `code_verifier`). При редиректе после успешного согласия пользователя VK ID возвращает не только авторизационный `code`, но и критический параметр **`device_id`**. При последующем обмене кода на токен сервер VK ID отклонит запрос с ошибкой `invalid_grant`, если `device_id` не передан!

### Клиентский код:

```typescript
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';

WebBrowser.maybeCompleteAuthSession();

const VK_CLIENT_ID = process.env.EXPO_PUBLIC_VK_CLIENT_ID!; // ID приложения в кабинете VK Developers

export function useVkAuth() {
  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'bakecost',
    path: 'oauth/vk',
  });

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: VK_CLIENT_ID,
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
      codeChallengeMethod: AuthSession.CodeChallengeMethod.S256,
      scopes: ['vkid.personal_info'],
      extraParams: {
        // Дополнительные параметры локализации интерфейса VK
        lang_id: '0', // 0 = Русский
      },
    },
    {
      authorizationEndpoint: 'https://id.vk.com/oauth/authorize',
      tokenEndpoint: 'https://id.vk.ru/oauth2/auth',
    }
  );

  useEffect(() => {
    if (response?.type === 'success') {
      const { code, device_id } = response.params;
      const codeVerifier = request?.codeVerifier;

      if (!codeVerifier) {
        console.error('VK Auth Error: code_verifier отсутствует в request');
        return;
      }

      // Отправляем payload на наш защищенный Cloudflare Worker
      exchangeVkCodeOnBackend({
        code,
        codeVerifier,
        deviceId: device_id,
        redirectUri,
      });
    }
  }, [response]);

  return { request, promptAsync };
}

async function exchangeVkCodeOnBackend(payload: {
  code: string;
  codeVerifier: string;
  deviceId: string;
  redirectUri: string;
}) {
  const res = await fetch('https://api.bakecost.pro/api/v1/auth/vk/callback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  return data;
}
```

---

## 3. Яндекс ID (OAuth2 + PKCE)

### Спецификация Яндекс ID
* **Авторизационный эндпоинт:** `https://oauth.yandex.ru/authorize`
* **Эндпоинт обмена токенов:** `https://oauth.yandex.ru/token`
* **Разрешения (Scopes):** `login:email`, `login:info`, `login:avatar`

### Клиентский код:

```typescript
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';

WebBrowser.maybeCompleteAuthSession();

const YANDEX_CLIENT_ID = process.env.EXPO_PUBLIC_YANDEX_CLIENT_ID!;

export function useYandexAuth() {
  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'bakecost',
    path: 'oauth/yandex',
  });

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: YANDEX_CLIENT_ID,
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
      codeChallengeMethod: AuthSession.CodeChallengeMethod.S256,
      scopes: ['login:email', 'login:info', 'login:avatar'],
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

      exchangeYandexCodeOnBackend({
        code,
        codeVerifier: codeVerifier!,
        redirectUri,
      });
    }
  }, [response]);

  return { request, promptAsync };
}

async function exchangeYandexCodeOnBackend(payload: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
}) {
  const res = await fetch('https://api.bakecost.pro/api/v1/auth/yandex/callback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return await res.json();
}
```

---

## 4. Sign in with Apple (`expo-apple-authentication`)

### Правила Apple
1. **App Store Review Guideline 4.8:** Если в приложении используются сторонние входы (Google, VK, Яндекс), вход Apple обязан присутствовать.
2. Имя и email пользователя Apple передает **только один раз** — при первой авторизации. Их необходимо немедленно сохранить в локальной базе и на бэкенде.

```typescript
import * as AppleAuthentication from 'expo-apple-authentication';
import { Platform } from 'react-native';

export interface AppleAuthResult {
  userId: string;
  identityToken: string;
  email?: string | null;
  fullName?: string | null;
}

export async function authenticateWithApple(): Promise<AppleAuthResult | null> {
  if (Platform.OS !== 'ios') return null;

  const isAvailable = await AppleAuthentication.isAvailableAsync();
  if (!isAvailable) {
    throw new Error('APPLE_SIGNIN_UNAVAILABLE');
  }

  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });

    const fullName = credential.fullName
      ? [credential.fullName.givenName, credential.fullName.familyName].filter(Boolean).join(' ')
      : null;

    return {
      userId: credential.user,
      identityToken: credential.identityToken!,
      email: credential.email,
      fullName,
    };
  } catch (error: any) {
    if (error.code === 'ERR_REQUEST_CANCELED') {
      // Пользователь закрыл нативное окно Face ID
      return null;
    }
    throw error;
  }
}
```

---

## 5. Google Sign-In (`@react-native-google-signin/google-signin`)

### Особенности для Android и iOS
На Android используется нативный Google Play Services dialog. На iOS — нативный SDK Google с переходом по схеме URL.

```typescript
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';

export function configureGoogleSignIn() {
  GoogleSignin.configure({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID, // OAuth 2.0 Web Client ID из Google Cloud Console
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID, // iOS Client ID
    offlineAccess: true, // Позволяет получить serverAuthCode для обмена на refresh_token
    scopes: ['profile', 'email'],
  });
}

export async function authenticateWithGoogle() {
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const userInfo = await GoogleSignin.signIn();
    
    return {
      idToken: userInfo.data?.idToken,
      serverAuthCode: userInfo.data?.serverAuthCode,
      user: userInfo.data?.user,
    };
  } catch (error: any) {
    if (error.code === statusCodes.SIGN_IN_CANCELLED) {
      return null; // Пользователь вышел без выбора аккаунта
    }
    if (error.code === statusCodes.IN_PROGRESS) {
      return null; // Запрос уже обрабатывается
    }
    if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error('GOOGLE_PLAY_SERVICES_NOT_AVAILABLE');
    }
    throw error;
  }
}
```
