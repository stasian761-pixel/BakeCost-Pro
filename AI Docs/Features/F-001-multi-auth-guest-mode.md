# [F-001] «Мульти-аутентификация и гостевой вход» (Multi-Provider Authentication & Offline Guest Mode)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** First Launch & Auth ([Экран 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)), Bakery Settings ([Экран 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md))  
> **Platforms:** Android / iOS  
> **Priority:** Critical (Primary entry portal and guardian of the Offline-First paradigm)

---

## Intent
Provides pastry chefs with flexible authentication options (free Email OTP without costly SMS gateways at 0 ₽/mo, Russian and global OAuth via VK ID, Yandex ID, Apple ID, Google ID), alongside an instant offline guest mode requiring no registration, guaranteeing zero cold-start friction and total kitchen independence from internet access.

---

## Flow

**Trigger:** User cold-starts the application after installation, resets storage, or initiates account binding from Settings ([Экран 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)).

---

### Scenario A: Email Login (Email OTP, $0/mo without paid SMS)
1. **User:** enters email address into the input field and taps **`[ Получить код на Email ]`**.
2. **System:** validates email format, activates a $60$-second anti-spam timer, and issues a 4-digit OTP code via free gateway (Cloudflare MailChannels / Resend Free Tier, 0 ₽).
3. **System:** opens a 4-cell OTP input modal sheet.
4. **User:** enters OTP digits from the incoming email.
5. **System:** validates OTP code via Cloudflare Worker, generates JWT tokens (`access_token`, `refresh_token`), secures them in `expo-secure-store`, and routes user to Step 1 of the Setup Wizard ([F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)).

---

### Scenario B: Social OAuth Login (VK ID, Yandex ID, Apple ID, Google ID)
1. **User:** taps one of the branded buttons: `[ 🌐 VK ID ]`, `[ 🟡 Яндекс ID ]`, `[ 🍏 Apple ID ]`, or `[ 🤖 Google ID ]`.
2. **System:** invokes the native OAuth SDK (or secure `expo-auth-session` web frame).
3. **User:** authorizes via biometrics (Face ID / Touch ID / fingerprint) or 1-tap system account selector.
4. **System:** retrieves profile credentials (UUID, name, avatar, email), links them with BakeCost Pro, and transitions to the Setup Wizard ([F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)).

---

### Scenario C: Instant Offline Guest Mode
1. **User:** opts out of registration or is in an offline kitchen environment and taps: **`[ 👤 Продолжить без регистрации (локально) ➔ ]`**.
2. **System:** issues zero remote network requests. Immediately initializes a local SQLite database instance with guest defaults (`isGuest: true`, unique `guest_uuid`).
3. **System:** triggers haptic confirmation and routes user straight to Step 1 of the Setup Wizard ([F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)) with unrestricted access to all local recipe calculators.

---

### Scenario D: Linking Guest Account to Permanent Profile
1. **User:** after creating recipes in guest mode, visits Settings ([Экран 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)) and taps `[ ☁️ Сохранить данные: Привязать Email или соцсеть ]`.
2. **System:** opens the authentication dialog (Scenarios A or B).
3. **User:** completes email verification or social OAuth.
4. **System:** seamlessly migrates local SQLite tables (recipes, ingredients, settings, orders) to the cloud profile, updates `isGuest: false`, and displays toast: *«Аккаунт успешно привязан! Включена облачная синхронизация»*.

---

**Error Paths:**
- Invalid email address format → field highlights red: *«Проверьте правильность адреса электронной почты»*.
- Incorrect 4-digit code entered → error haptic buzz, input cleared, helper text: *«Неверный код подтверждения. Попробуйте еще раз»*.
- OTP code expires (60s timer) → *«Отправить код повторно»* action button activates.
- Network failure during Email/OAuth handshake → dialog: *«Нет связи с сервером. Вы можете продолжить в офлайн-режиме без регистрации»* with 1-tap fallback to Guest Mode.
- User dismisses OAuth modal → silent return to auth landing without errors.

**Post-conditions:**
- User session established (cloud authenticated with JWT or offline guest with `isGuest = true`).
- Local SQLite `settings` table reflects authentication status.
- User transitions into the Bakery Setup Wizard ([F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)).

---

## Preconditions
- BakeCost Pro mobile app installed.
- For Email and OAuth: Active network connection (3G/LTE/Wi-Fi).
- For Guest Mode: Minimum 10 MB device storage for SQLite database; **no internet required**.

---

## Acceptance Criteria
- [ ] **AC-1 (Email Input & Validation):** Validates email format according to RFC 5322 standard.
- [ ] **AC-2 (Anti-Spam Rate Limit):** Disables OTP resend trigger for a strict $60$-second countdown window.
- [ ] **AC-3 (Native OTP Auto-fill):** Code entry modal supports rapid 4-digit OTP entry from clipboard or system auto-fill.
- [ ] **AC-4 (OAuth Providers):** Provides 1-tap social sign-in via:
  - **VK ID** (native brand button `#0077FF`);
  - **Яндекс ID** (native brand button `#FC3F1D`);
  - **Apple ID** (iOS native Face ID / Hide My Email);
  - **Google ID** (Android Google Sign-In SDK).
- [ ] **AC-5 (Instant Offline Guest Mode):** Tapping `[ 👤 Продолжить без регистрации (локально) ➔ ]` transitions in $\le 100$ ms with zero network calls and persists `isGuest: true`.
- [ ] **AC-6 (Seamless Guest Data Migration):** Subsequent account linkage via [Экран 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md) preserves all guest-created recipes and ingredients without data loss.
- [ ] **AC-7 (Secure Storage):** All authentication tokens are stored strictly within hardware-encrypted vaults (`iOS Keychain`, `Android Keystore / EncryptedSharedPreferences`).

---

## UI / UX Behavior
Screen: [AI Docs/Screens/onboarding-auth-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)
- Header with logo, pastry icon 🎂, and concise product tagline.
- Prominent guest mode banner highlighting «Офлайн-режим кондитерской».
- Bottom links for «Пользовательское соглашение» and «Политика конфиденциальности».
- Smooth slide-up bottom sheet for OTP verification with auto-focus on cell 1.

---

## Data Contract

```typescript
export type AuthProvider = 'email_otp' | 'vk_id' | 'yandex_id' | 'apple_id' | 'google_id' | 'guest';

export interface SendOtpRequest {
  email: string;                      // "baker@example.com"
}

export interface VerifyOtpRequest {
  email: string;
  code: string;                       // "1234"
}

export interface OAuthAuthRequest {
  provider: 'vk_id' | 'yandex_id' | 'apple_id' | 'google_id';
  authCode: string;
  identityToken?: string;
}

export interface AuthSessionResponse {
  success: boolean;
  isGuest: boolean;
  userId: string;                     // UUID
  accessToken?: string;               // JWT
  refreshToken?: string;
  userProfile?: {
    name?: string;
    avatarUrl?: string;
    email?: string;
  };
}

export interface LinkGuestAccountRequest {
  guestUserId: string;
  targetProvider: AuthProvider;
  credentialsToken: string;
}
```

---

## Out of Scope
- Classic username/password login (legacy friction pattern).
- Corporate SSO integrations (SAML / Active Directory).
- Security question account recovery.

---

## Technical Notes
- Token storage: `expo-secure-store`.
- Social OAuth: `expo-auth-session`, `@invertase/react-native-apple-authentication`, `@react-native-google-signin/google-signin`.
- Local database: `expo-sqlite` with automated migrations.

---

## Related
- [`[Экран 0.1] Стартовый экран авторизации и онбординга`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)
- [`[F-002] Мастер первичной настройки кондитерской и калибровки экономики`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)
- [`[Экран 7.1] Настройки и профиль кондитера`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
