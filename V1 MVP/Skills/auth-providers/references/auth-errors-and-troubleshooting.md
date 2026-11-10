# Каталог ошибок авторизации и руководство по устранению неполадок

> **Назначение:** Полный реестр кодов ошибок всех используемых библиотек авторизации, стратегии их обработки, предотвращение крашей и шаблоны понятных сообщений для кондитера.

---

## 1. Унифицированная нормализация ошибок

В приложении все разнородные ошибки библиотек нормализуются в единую типизированную структуру:

```typescript
export type AuthErrorCode =
  | 'USER_CANCELED'             // Пользователь закрыл окно или отменил диалог
  | 'NETWORK_UNAVAILABLE'       // Нет связи с интернетом на кухне
  | 'PLAY_SERVICES_MISSING'     // На устройстве отсутствуют Google Play Services
  | 'APPLE_UNAVAILABLE'         // Apple Sign-In недоступен на данном устройстве
  | 'INVALID_CREDENTIALS'       // Неверный код OTP или пароль
  | 'OTP_EXPIRED'               // Истек срок действия одноразового кода
  | 'RATE_LIMITED'              // Слишком много попыток входа
  | 'INVALID_GRANT'             // Истек OAuth code или не совпал code_verifier
  | 'TOKEN_REFRESH_FAILED'      // Refresh токен отозван или устарел
  | 'KEYCHAIN_HARDWARE_ERROR'   // Ошибка доступа к аппаратному хранилищу KeyStore/Keychain
  | 'UNKNOWN_AUTH_ERROR';       // Непредвиденный сбой

export interface NormalizedAuthError {
  code: AuthErrorCode;
  rawError?: any;
  userMessage: string;
  isSilent: boolean; // Если true — UI не должен показывать модальных окон об ошибке
}
```

---

## 2. Матрица ошибок по библиотекам

### 2.1. Apple Authentication (`expo-apple-authentication`)

| Код ошибки (`error.code`) | Причина | Стратегия обработки | Сообщение пользователю |
| :--- | :--- | :--- | :--- |
| **`ERR_REQUEST_CANCELED`** | Пользователь смахнул шторку Face ID / Touch ID | `isSilent = true`. Сбросить индикатор загрузки. | *Не отображается* |
| **`ERR_REQUEST_FAILED`** | Сбой Apple ID, проблемы сети или неверный Bundle ID | Проверить интернет. Предложить повторить. | *«Не удалось выполнить вход через Apple. Попробуйте еще раз»* |
| **`ERR_INVALID_SCOPE`** | Передан некорректный scope (не `FULL_NAME` или `EMAIL`) | Ошибка конфигурации разработчика. | *«Системная ошибка авторизации»* |
| **`ERR_INVALID_RESPONSE`** | Некорректный ответ от серверов Apple | Очистить сессию, повторить запрос. | *«Сбой ответа Apple ID. Попробуйте позже»* |

---

### 2.2. Google Sign-In (`@react-native-google-signin/google-signin`)

| Код ошибки (`error.code`) | Причина | Стратегия обработки | Сообщение пользователю |
| :--- | :--- | :--- | :--- |
| **`statusCodes.SIGN_IN_CANCELLED`** | Пользователь закрыл модальное окно аккаунтов Google | `isSilent = true`. Тихий возврат в исходное состояние. | *Не отображается* |
| **`statusCodes.IN_PROGRESS`** | Повторный вызов `signIn()` до завершения предыдущего | Заблокировать повторные клики через `disabled={isLoading}`. | *Не отображается* |
| **`statusCodes.PLAY_SERVICES_NOT_AVAILABLE`** | Устройство без Google Play Services (Huawei, кастомные ROM) | Скрыть кнопку Google или предложить альтернативу (VK, Email). | *«Сервисы Google недоступны. Войдите через VK ID или Email»* |
| **`statusCodes.SIGN_IN_REQUIRED`** | Сессия пользователя в Google аккаунте сброшена | Повторный вызов полного диалога входа. | *«Требуется вход в аккаунт Google»* |

---

### 2.3. Expo AuthSession & OAuth2 (VK ID, Яндекс ID)

| Ответ / Ошибка | Причина | Стратегия обработки | Сообщение пользователю |
| :--- | :--- | :--- | :--- |
| **`response.type === 'dismiss'`** | Пользователь нажал "Готово" или крестик в системном браузере | `isSilent = true`. Снять спиннер загрузки. | *Не отображается* |
| **`response.type === 'cancel'`** | Системный вызов отменен операционной системой | `isSilent = true`. | *Не отображается* |
| **`error === 'access_denied'`** | Пользователь нажал «Запретить доступ» на странице VK / Яндекс | Сохранить гостевой режим. Предложить продолжить локально. | *«Вы отклонили авторизацию. Можно продолжить в гостевом режиме»* |
| **`error === 'invalid_grant'`** | Авторизационный код уже был использован или истек (обычно $>5$ мин) | Инициировать авторизацию заново, очистив `request`. | *«Время сессии истекло. Пожалуйста, войдите снова»* |
| **`error === 'invalid_request'`** | Не совпал `code_challenge`, отсутствует `device_id` (VK) или `redirect_uri` | Проверить параметры вызова `useAuthRequest`. | *«Ошибка параметров авторизации»* |
| **`error === 'server_error'`** | Сбой на стороне серверов провайдера (VK / Яндекс) | Логировать ошибку. Предложить альтернативный провайдер. | *«Сервис временно недоступен. Попробуйте другой способ»* |

---

### 2.4. Беспарольный Email OTP Gateway

| Код ошибки бэкенда | Причина | Стратегия обработки | Сообщение пользователю |
| :--- | :--- | :--- | :--- |
| **`OTP_INVALID_CODE`** | Кондитер опечатался при вводе 4-значного кода | Вызвать виброотклик ошибки (`expo-haptics`), очистить ячейки ввода. | *«Неверный код. Попробуйте еще раз»* |
| **`OTP_EXPIRED`** | Код старше 5 минут (TTL в Cloudflare KV истек) | Заблокировать кнопку подтверждения, подсветить кнопку повтора. | *«Срок действия кода истек. Запросите новый код»* |
| **`RATE_LIMIT_EXCEEDED`** | Более 3 попыток запроса кода за 15 минут | Заблокировать отправку, запустить обратный таймер ожидания. | *«Слишком много запросов. Подождите 15 минут»* |
| **`INVALID_EMAIL_FORMAT`** | Ошибка в синтаксисе почты (не соответствует RFC 5322) | Подсветить инпут красным до отправки сетевого запроса. | *«Проверьте правильность адреса электронной почты»* |
| **`MAIL_DELIVERY_FAILED`** | Почтовый ящик не существует или отклонил письмо | Логировать статус провайдера (Resend). | *«Не удалось доставить письмо. Проверьте адрес или выберите соцсеть»* |

---

### 2.5. Сетевые ошибки и Keychain (`expo-secure-store`)

| Исключение | Причина | Стратегия обработки | Сообщение пользователю |
| :--- | :--- | :--- | :--- |
| **`Network request failed`** | Кухня в подвале, обрыв Wi-Fi или режим «В самолете» | Мгновенно предложить: «Продолжить без интернета в гостевом режиме». | *«Нет подключения к сети. Вы можете работать автономно»* |
| **`KeyPermanentlyInvalidatedException`** | На Android сменился PIN-код или отпечаток пальца — KeyStore сбросил ключ | Поймать исключение, запросить восстановление ключа через Key Vault OTP. | *«Настройки безопасности устройства изменились. Требуется подтверждение по Email»* |

---

## 3. Обработчик ошибок в приложении (Error Normalizer)

```typescript
import * as AppleAuthentication from 'expo-apple-authentication';
import { statusCodes } from '@react-native-google-signin/google-signin';
import * as Haptics from 'expo-haptics';

export function normalizeAuthError(error: any): NormalizedAuthError {
  // 1. Отмена пользователем (тихий возврат)
  if (
    error?.code === 'ERR_REQUEST_CANCELED' ||
    error?.code === statusCodes.SIGN_IN_CANCELLED ||
    error?.type === 'dismiss' ||
    error?.type === 'cancel'
  ) {
    return {
      code: 'USER_CANCELED',
      rawError: error,
      userMessage: '',
      isSilent: true,
    };
  }

  // Тактильный отклик ошибки при реальных сбоях
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

  // 2. Ошибки Google Play Services
  if (error?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
    return {
      code: 'PLAY_SERVICES_MISSING',
      rawError: error,
      userMessage: 'Сервисы Google недоступны. Войдите через VK ID или Email.',
      isSilent: false,
    };
  }

  // 3. Сетевые проблемы
  if (error?.message?.includes('Network request failed') || error?.name === 'TypeError') {
    return {
      code: 'NETWORK_UNAVAILABLE',
      rawError: error,
      userMessage: 'Нет связи с сервером. Вы можете продолжить работу офлайн.',
      isSilent: false,
    };
  }

  // 4. Ошибки валидации OTP
  if (error?.code === 'OTP_EXPIRED') {
    return {
      code: 'OTP_EXPIRED',
      rawError: error,
      userMessage: 'Срок действия кода истек. Запросите новый код.',
      isSilent: false,
    };
  }

  // 5. Непредвиденная ошибка
  return {
    code: 'UNKNOWN_AUTH_ERROR',
    rawError: error,
    userMessage: 'Произошла ошибка авторизации. Попробуйте еще раз или продолжите без регистрации.',
    isSilent: false,
  };
}
```
