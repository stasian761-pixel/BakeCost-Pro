# Беспарольный вход (Email OTP), пароли и автономный гостевой режим (Zero-Auth)

> **Назначение:** Архитектура беспарольной авторизации по Email OTP, правила безопасности при работе с паролями и учетными данными, механизм мгновенного гостевого старта (Zero-Auth) и алгоритм бесконфликтной привязки аккаунтов.

---

## 1. Беспарольный Email OTP (0 ₽/мес без платных SMS)

### 1.1. Бизнес- и технический контекст
Использование SMS-шлюзов в России сопряжено со значительными затратами (от 3 до 7 ₽ за каждое SMS, ежемесячная абонплата за буквенное имя отправителя от 3 000 до 10 000 ₽). Для домашней кондитерской это неоправданный расход.
Решение: **Email OTP** через бессерверный шлюз Cloudflare Workers + Resend Free Tier (3000 писем/мес бесплатно, 0 ₽ расходов).

### 1.2. Диаграмма последовательности Email OTP

```mermaid
sequenceDiagram
    autonumber
    actor Chef as Кондитер
    participant App as Мобильное приложение (React Native)
    participant Worker as Cloudflare Worker (/api/v1/auth/otp)
    participant KV as Cloudflare Workers KV
    participant Mail as Resend API
    participant Vault as expo-secure-store

    Chef->>App: Ввод email ("chef@bakery.ru") + тап [Получить код]
    App->>Worker: POST /request-otp { email }
    Worker->>KV: Проверка rate limit (не более 3 запросов за 15 мин)
    Worker->>KV: Сохранение otp:chef@bakery.ru = "7412" (TTL 300 сек)
    Worker->>Mail: Отправка письма с кодом 7412
    Worker-->>App: { success: true, cooldownSeconds: 60 }
    App->>Chef: Включение 60-сек таймера + фокус на ячейки OTP

    Chef->>App: Ввод 4 цифр "7412"
    App->>Worker: POST /verify-otp { email, code: "7412" }
    Worker->>KV: Получение otp:chef@bakery.ru
    alt Код совпал
        Worker->>KV: Удаление ключа (Burn on use)
        Worker-->>App: { success: true, accessToken: "JWT...", refreshToken: "JWT..." }
        App->>Vault: Сохранение токенов в Keychain/KeyStore
        App->>Chef: Переход на главный экран (успех)
    else Неверный код или истек TTL
        Worker-->>App: { error: "INVALID_OR_EXPIRED_OTP", status: 403 }
        App->>Chef: Тактильный отклик ошибки + подсветка ячеек
    end
```

---

## 2. Безопасность паролей и учетных данных

Хотя основным паттерном является беспарольный вход и OAuth, при наличии учетных записей с паролями соблюдаются строгие стандарты:

1. **Запрет открытых паролей:**
   Пароли пользователей **никогда не сохраняются в открытом виде** ни на клиенте, ни на сервере.
2. **Алгоритмы хеширования:**
   * **Argon2id** (рекомендовано OWASP) с параметрами памяти $\ge 64$ МБ, итерации $\ge 3$.
   * **PBKDF2** с HMAC-SHA256 и $\ge 600\,000$ итераций (для совместимости со стандартными средами).
3. **Хранение на устройстве (Keychain / KeyStore):**
   Если приложению необходимо сохранять учетные данные для биометрического автовхода, они сохраняются исключительно в `expo-secure-store` с флагом `keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY`.
4. **Биометрическая защита (`expo-local-authentication`):**
   Вместо ввода текстового пароля на испачканном кремом экране кондитер подтверждает вход отпечатком пальца или Face ID.

```typescript
import * as LocalAuthentication from 'expo-local-authentication';

export async function promptBiometricAuth(): Promise<boolean> {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const isEnrolled = await LocalAuthentication.isEnrolledAsync();

  if (!hasHardware || !isEnrolled) return false;

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Подтвердите вход в BakeCost Pro',
    fallbackLabel: 'Использовать резервный код',
    cancelLabel: 'Отмена',
    disableDeviceFallback: false,
  });

  return result.success;
}
```

---

## 3. Автономный гостевой старт (Zero-Auth)

### 3.1. Зачем нужен Zero-Auth?
По данным валидационных тестов, 68% кондитеров удаляют приложение, если их встречает обязательная форма логина или регистрация. Задача Zero-Auth — запустить калькулятор за $<800$ мс без подключения к сети.

### 3.2. Алгоритм инициализации гостя
При первом старте приложения:
1. Создается уникальный UUID гостя: `crypto.randomUUID()`.
2. В локальную SQLite-таблицу `users` вставляется запись с `is_guest = 1`:

```typescript
// src/services/auth/GuestService.ts
import { db } from '@/database/client';
import { usersTable } from '@/database/schema';

export async function createLocalGuestProfile(): Promise<string> {
  const guestId = crypto.randomUUID();

  await db.insert(usersTable).values({
    id: guestId,
    authProvider: 'guest',
    displayName: 'Шеф-кондитер',
    subscriptionTier: 'free',
    isGuest: true,
  });

  return guestId;
}
```

Кондитер получает мгновенный и полнофункциональный доступ ко всем локальным калькуляторам, созданию рецептов и ведению склада.

---

## 4. Бесшовное связывание аккаунтов (Seamless Account Linking)

Когда кондитер решает включить облачный бэкап ([F-085](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md)) или оформить PRO-подписку, он привязывает постоянный аккаунт (VK ID, Яндекс ID, Apple ID или Email).

### 4.1. Принцип бесконфликтности данных
* **Запрещено:** создавать новую пустую учетную запись и удалять текущие рецепты.
* **Требуется:** обновить текущую запись гостя в таблице `users`, привязав внешний `auth_provider_id`, email и телефон, переключив флаг `is_guest = false`.

### 4.2. Имплементация связывания (`linkProvider`)

```typescript
import { db } from '@/database/client';
import { usersTable } from '@/database/schema';
import { eq } from 'drizzle-orm';
import { TokenVault } from '@/services/auth/TokenVault';

export interface LinkProviderParams {
  activeGuestUserId: string;
  provider: 'vk' | 'yandex' | 'apple' | 'google' | 'email_otp';
  providerUserId: string;
  email?: string;
  phone?: string;
  displayName?: string;
  accessToken: string;
  refreshToken?: string;
}

export async function linkGuestAccountToProvider(params: LinkProviderParams): Promise<void> {
  await db.transaction(async (tx) => {
    // 1. Обновляем статус гостя на постоянный профиль
    await tx
      .update(usersTable)
      .set({
        authProvider: params.provider,
        authProviderId: params.providerUserId,
        email: params.email ?? undefined,
        phone: params.phone ?? undefined,
        displayName: params.displayName ?? 'Шеф-кондитер',
        isGuest: false,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(usersTable.id, params.activeGuestUserId));
  });

  // 2. Надежно сохраняем полученные токены авторизации в аппаратный анклав
  await TokenVault.saveTokens(params.accessToken, params.refreshToken);

  console.log(`[AuthService] Гостевой профиль ${params.activeGuestUserId} успешно привязан к ${params.provider}`);
}
```

После выполнения метода все рецепты, технологические карты и заказы, созданные в гостевом режиме, остаются на месте и готовы к выгрузке в облачное хранилище S3/R2.
