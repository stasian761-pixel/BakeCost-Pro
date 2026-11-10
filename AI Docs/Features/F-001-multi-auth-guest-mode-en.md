# [F-001] Multi-Provider Authentication & Offline Guest Mode

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** First Launch & Auth ([Screen 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen-en.md)), Bakery Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md))  
> **Platforms:** Android / iOS  
> **Priority:** Critical (Primary entry portal and guardian of the Offline-First paradigm)

---

## Intent
Provides pastry chefs with frictionless authentication pathways (SMS OTP phone verification, Russian & international OAuth via VK ID, Yandex ID, Apple ID, Google ID), alongside an instant offline guest mode requiring no registration, guaranteeing zero cold-start friction and total kitchen independence from internet access.

---

## Flow

**Trigger:** User cold-starts the application after installation, resets storage, or initiates account binding from Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)).

---

### Scenario A: Phone Number Login (SMS OTP)
1. **User:** enters mobile phone number in the masked field `+7 (XXX) XXX-XX-XX` and taps **`[ Send Verification Code via SMS ]`**.
2. **System:** validates format, activates a $60$-second anti-spam timer, and issues a 4-digit code via SMS gateway.
3. **System:** opens a 4-cell OTP input modal.
4. **User:** enters OTP digits (or native auto-fill activates via Android SMS Retriever / iOS code autofill).
5. **System:** validates credentials against the auth server, generates JWT tokens (`access_token`, `refresh_token`), secures them in `expo-secure-store`, and routes user to Step 1 of the Setup Wizard ([F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard-en.md)).

---

### Scenario B: Social OAuth Login (VK ID, Yandex ID, Apple ID, Google ID)
1. **User:** taps one of the branded buttons: `[ 🌐 VK ID ]`, `[ 🟡 Yandex ID ]`, `[ 🍏 Apple ID ]`, or `[ 🤖 Google ID ]`.
2. **System:** invokes the native OAuth SDK (or `expo-auth-session`).
3. **User:** authorizes via biometrics (Face ID / Touch ID / fingerprint) or 1-tap system account selector.
4. **System:** retrieves profile credentials (UUID, name, avatar, email/phone), links them with BakeCost Pro, and transitions to the Setup Wizard ([F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard-en.md)).

---

### Scenario C: Instant Offline Guest Mode
1. **User:** opts out of registration or is in an offline kitchen environment and taps: **`[ 👤 Continue without registration (Local) ➔ ]`**.
2. **System:** issues zero remote network requests. Immediately initializes a local SQLite database instance with guest defaults (`isGuest: true`, unique `guest_uuid`).
3. **System:** triggers haptic confirmation and routes user straight to Step 1 of the Setup Wizard ([F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard-en.md)) with unrestricted access to all local recipe calculators.

---

### Scenario D: Linking Guest Account to Permanent Profile
1. **User:** after creating recipes in guest mode, visits Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)) and taps `[ ☁️ Save Data: Link Phone or Social Account ]`.
2. **System:** opens the authentication dialog (Scenarios A or B).
3. **User:** completes phone verification or social OAuth.
4. **System:** seamlessly migrates local SQLite tables (recipes, ingredients, settings, orders) to the cloud profile, updates `isGuest: false`, and displays toast: *«Account linked successfully! Cloud sync enabled»*.

---

**Error Paths:**
- Invalid phone number format → field highlights red: *«Please enter a valid phone number»*.
- Incorrect OTP code entered → error haptic buzz, input cleared, helper text: *«Invalid code. Please try again»*.
- OTP code expires (60s timer) → *«Resend code»* action button activates.
- Network failure during SMS/OAuth handshake → dialog: *«Server unreachable. You can continue offline in Guest Mode»* with 1-tap fallback.
- User dismisses OAuth modal → silent return to auth landing without errors.

**Post-conditions:**
- User session established (cloud authenticated with JWT or offline guest with `isGuest = true`).
- SQLite `settings` table reflects authentication status.
- User transitions into the Bakery Setup Wizard ([F-002](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard-en.md)).

---

## Preconditions
- BakeCost Pro mobile app installed.
- Scenarios A & B: Active network connection (3G/LTE/Wi-Fi).
- Scenario C (Guest Mode): Minimum 10 MB device storage for SQLite database; **no internet required**.

---

## Acceptance Criteria
- [ ] **AC-1 (Phone Masking):** Formats mobile phone input with `+7 (XXX) XXX-XX-XX` mask and supports CIS country codes (`+375`, `+77`, `+998`).
- [ ] **AC-2 (Anti-Spam Rate Limit):** Disables OTP resend trigger for a strict $60$-second countdown window.
- [ ] **AC-3 (Native OTP Auto-fill):** Integrates Android SMS Retriever API and iOS `textContentType="oneTimeCode"` for automatic SMS code entry.
- [ ] **AC-4 (OAuth Providers):** Provides 1-tap social sign-in via:
  - **VK ID** (brand color `#0077FF`);
  - **Yandex ID** (brand color `#FC3F1D`);
  - **Apple ID** (iOS native Face ID / Hide My Email);
  - **Google ID** (Android Google Sign-In SDK).
- [ ] **AC-5 (Instant Offline Guest Mode):** Tapping `[ 👤 Continue without registration (Local) ➔ ]` transitions in $\le 100$ ms with zero network calls and persists `isGuest: true`.
- [ ] **AC-6 (Seamless Guest Data Migration):** Subsequent account linkage via [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md) preserves all guest-created recipes and ingredients without data loss.
- [ ] **AC-7 (Secure Storage):** All authentication tokens are stored strictly within hardware-encrypted vaults (`iOS Keychain`, `Android Keystore / EncryptedSharedPreferences`).

---

## UI / UX Behavior
Screen: [AI Docs/Screens/onboarding-auth-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen-en.md)
- Header with logo, pastry icon 🎂, and concise product tagline.
- Prominent guest mode banner highlighting "Offline Kitchen Mode".
- Bottom links for "Terms of Service" and "Privacy Policy".
- Smooth slide-up bottom sheet for OTP verification with auto-focus on cell 1.

---

## Data Contract

```typescript
export type AuthProvider = 'phone_otp' | 'vk_id' | 'yandex_id' | 'apple_id' | 'google_id' | 'guest';

export interface SendOtpRequest {
  phone: string;                      // "+79991234567"
}

export interface VerifyOtpRequest {
  phone: string;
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
  userId: string;                     // Master UUID
  accessToken?: string;               // JWT
  refreshToken?: string;
  userProfile?: {
    name?: string;
    avatarUrl?: string;
    phone?: string;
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
- Legacy username/password authentication (high kitchen entry friction).
- Enterprise SAML / LDAP single sign-on.
- Security challenge questions.

---

## Technical Notes
- Token Storage: `expo-secure-store`.
- Social Authentication: `expo-auth-session`, `@invertase/react-native-apple-authentication`, `@react-native-google-signin/google-signin`.
- Local Storage: `expo-sqlite` with atomic database migration schemas.

---

## Related
- [`[Screen 0.1] Onboarding, Auth & Setup Wizard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen-en.md)
- [`[F-002] Bakery Setup Calibration Wizard & Seed Pantry`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard-en.md)
- [`[Screen 7.1] Bakery Profile & Settings`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)
