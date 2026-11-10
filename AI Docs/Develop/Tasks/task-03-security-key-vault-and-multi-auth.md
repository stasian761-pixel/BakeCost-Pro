# Task 03: Hardware Key Vault, Multi-Provider Authentication & Zero-Knowledge Security

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Implement hardware enclave key isolation with `expo-secure-store`, client-side AES-256-GCM database encryption, a serverless Cloudflare Key Vault with seedless OTP recovery, and multi-provider auth (VK, Yandex, Apple, Google, Phone OTP) with seamless zero-friction guest start.  
> **Related Documents:**  
> * 📄 [PRD F-001 (Multi-Auth & Guest Mode): Features/F-001-multi-auth-guest-mode.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode.md)  
> * 📄 [PRD F-089 (Zero-Knowledge Key Security): Features/F-089-zero-knowledge-encryption-hardware-key-security.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-089-zero-knowledge-encryption-hardware-key-security.md)  
> * 📄 [Backup Architecture: Develop/Architecture/offline-sync-s3-backup.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)  
> * 📄 [Table Spec 01 (Users): Develop/Data Base/01-users.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data Base/01-users.md)  
> * 📄 [Screen 0.1 (Onboarding & Auth): Screens/onboarding-auth-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)  

---

## 1. Goal & Business Context

In the pastry business, bakers treat their signature recipes, supplier pricing, and customer contact books as core intellectual property. Furthermore, past experience shows that 85% of non-technical users lose access to encrypted backups when forced to memorize or record 12-word mnemonic seed phrases.

Task 03 delivers a state-of-the-art security and identity foundation:
1. **Immediate Zero-Friction Guest Start (F-001):** On first launch, the baker enters the workspace in 0 seconds without mandatory registration walls or SMS prompts. A local identity is spawned instantly.
2. **Hardware Security Enclave:** Session tokens and the 256-bit symmetric encryption key $K_{db}$ are sealed within hardware security modules (iOS Keychain / Android KeyStore) via `expo-secure-store`.
3. **Client-Side AES-256-GCM Zero-Knowledge Encryption:** Database backups are encrypted locally before transmission. Neither Cloudflare Workers nor R2 storage ever see unencrypted culinary recipes or client records.
4. **Seedless Serverless Key Vault (F-089):** Seamless multi-device migration (e.g. Android to iOS) without mnemonic seed phrases. Key recovery is verified through 6-digit Email/SMS OTP via a serverless Edge Worker.
5. **Multi-Provider Account Linking:** Support for domestic Russian identity providers (VK ID, Yandex ID) alongside global standards (Apple ID, Google Sign-In) and SMS OTP with non-destructive guest data merging.

---

## 2. Architectural Solution & Technical Specification

### 2.1. Security Architecture Diagram

```mermaid
flowchart TD
    subgraph DEVICE ["Mobile Device (Hardware Isolated)"]
        UI["Auth & Backup UI"]
        GuestInit["Zero-Auth Guest Generator"]
        HSM["Hardware Enclave (iOS Keychain / Android KeyStore)"]
        CryptoEngine["WebCrypto API (crypto.subtle)"]
        PlainDB["Monolithic SQLite Snapshot (.db)"]
        EncBlob["Encrypted Snapshot (.enc)"]
    end

    subgraph CLOUD ["Serverless Edge (Cloudflare $0/mo)"]
        EdgeAuth["Worker Auth & Routing"]
        KVVault["Cloudflare Workers KV (Encrypted Vault)"]
        OTPService["Email (Resend) / SMS Gateway"]
        R2Storage["Cloudflare R2 Bucket (Zero Egress)"]
    end

    %% Guest flow
    UI -->|1st Launch| GuestInit
    GuestInit -->|Stores Guest JWT| HSM

    %% Encryption flow
    PlainDB --> CryptoEngine
    HSM -->|Extract K_db (256-bit)| CryptoEngine
    CryptoEngine -->|AES-256-GCM (12B IV + 128B Tag)| EncBlob
    EncBlob -->|Direct PUT (Pre-signed URL)| R2Storage

    %% Key Vault Backup & Restore flow
    HSM -.->|Wrapped Key Envelope| EdgeAuth
    EdgeAuth --> KVVault
    EdgeAuth <-->|Send / Verify 6-digit OTP| OTPService
```

---

### 2.2. Hardware Security Storage (`expo-secure-store`)

```typescript
// src/services/security/SecureVaultService.ts
import * as SecureStore from 'expo-secure-store';
import { getRandomBytesAsync } from 'expo-crypto';

const VAULT_KEYS = {
  DB_MASTER_KEY: 'bakecost_db_master_key_v1',
  AUTH_SESSION_TOKEN: 'bakecost_session_jwt_v1',
  DEVICE_INSTANCE_ID: 'bakecost_device_uuid_v1',
} as const;

export class SecureVaultService {
  /**
   * Retrieves or lazily creates a 256-bit AES master key inside hardware enclave
   */
  static async getOrCreateMasterDatabaseKey(): Promise<string> {
    let rawKey = await SecureStore.getItemAsync(VAULT_KEYS.DB_MASTER_KEY, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });

    if (!rawKey) {
      const randomBuffer = await getRandomBytesAsync(32); // 256 bits
      rawKey = Array.from(randomBuffer)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

      await SecureStore.setItemAsync(VAULT_KEYS.DB_MASTER_KEY, rawKey, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    }

    return rawKey;
  }

  static async setSessionToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(VAULT_KEYS.AUTH_SESSION_TOKEN, token, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }

  static async getSessionToken(): Promise<string | null> {
    return await SecureStore.getItemAsync(VAULT_KEYS.AUTH_SESSION_TOKEN, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }

  static async clearAllKeys(): Promise<void> {
    await SecureStore.deleteItemAsync(VAULT_KEYS.DB_MASTER_KEY);
    await SecureStore.deleteItemAsync(VAULT_KEYS.AUTH_SESSION_TOKEN);
  }
}
```

---

### 2.3. Client-Side AES-256-GCM Encryption Engine

```typescript
// src/services/security/CryptoEngineService.ts
import { SecureVaultService } from './SecureVaultService';

export class CryptoEngineService {
  private static async importKey(hexKey: string): Promise<CryptoKey> {
    const rawKey = new Uint8Array(
      hexKey.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16))
    );

    return await crypto.subtle.importKey(
      'raw',
      rawKey,
      { name: 'AES-GCM' },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypts plaintext database bytes with AES-256-GCM.
   * Format: [12 bytes IV] + [Ciphertext + 16 bytes Auth Tag]
   */
  static async encryptDatabaseSnapshot(plainBytes: Uint8Array): Promise<Uint8Array> {
    const masterHex = await SecureVaultService.getOrCreateMasterDatabaseKey();
    const cryptoKey = await this.importKey(masterHex);

    const iv = crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV
    const encryptedBuffer = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        tagLength: 128, // 16 bytes authentication tag
      },
      cryptoKey,
      plainBytes
    );

    const result = new Uint8Array(iv.length + encryptedBuffer.byteLength);
    result.set(iv, 0);
    result.set(new Uint8Array(encryptedBuffer), iv.length);
    return result;
  }

  /**
   * Decrypts encrypted blob using the master key.
   */
  static async decryptDatabaseSnapshot(encryptedPayload: Uint8Array): Promise<Uint8Array> {
    const masterHex = await SecureVaultService.getOrCreateMasterDatabaseKey();
    const cryptoKey = await this.importKey(masterHex);

    const iv = encryptedPayload.slice(0, 12);
    const ciphertextWithTag = encryptedPayload.slice(12);

    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        tagLength: 128,
      },
      cryptoKey,
      ciphertextWithTag
    );

    return new Uint8Array(decryptedBuffer);
  }
}
```

---

### 2.4. Serverless Key Vault & OTP Cloudflare Worker

```typescript
// worker/key-vault.ts
export interface VaultEnv {
  KEY_VAULT_KV: KVNamespace;
  RESEND_API_KEY: string;
  SERVER_WRAP_KEY: string; // 32-byte secret in Cloudflare environment
}

export async function handleVaultRecovery(request: Request, env: VaultEnv): Promise<Response> {
  const url = new URL(request.url);

  // 1. Send OTP Challenge
  if (url.pathname === '/api/v1/vault/request-otp' && request.method === 'POST') {
    const { contact } = await request.json() as { contact: string };
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store in KV with 5-minute TTL
    await env.KEY_VAULT_KV.put(`otp:${contact}`, otp, { expirationTtl: 300 });

    // Dispatch via Resend or SMS provider
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'BakeCost Pro Security <security@bakecost.pro>',
        to: contact,
        subject: `Код восстановления ключа: ${otp}`,
        text: `Ваш 6-значный код для восстановления доступа к базе данных BakeCost Pro: ${otp}. Действителен 5 минут.`,
      }),
    });

    return new Response(JSON.stringify({ success: true, message: 'OTP sent' }), { status: 200 });
  }

  // 2. Verify OTP & Return Wrapped Master Key
  if (url.pathname === '/api/v1/vault/verify-otp' && request.method === 'POST') {
    const { contact, code } = await request.json() as { contact: string; code: string };
    const cachedOtp = await env.KEY_VAULT_KV.get(`otp:${contact}`);

    if (!cachedOtp || cachedOtp !== code) {
      return new Response(JSON.stringify({ error: 'Invalid or expired OTP code' }), { status: 403 });
    }

    // Retrieve encrypted key envelope
    const wrappedKey = await env.KEY_VAULT_KV.get(`vault:${contact}`);
    await env.KEY_VAULT_KV.delete(`otp:${contact}`); // Burn on use

    return new Response(JSON.stringify({ success: true, wrappedKey }), { status: 200 });
  }

  return new Response('Not Found', { status: 404 });
}
```

---

### 2.5. Multi-Provider Authentication Service

```typescript
// src/services/auth/AuthService.ts
import { FastCacheService } from '@/services/storage/mmkv';
import { SecureVaultService } from '@/services/security/SecureVaultService';
import { DatabaseBootstrapService } from '@/database/bootstrap';
import { usersTable } from '@/database/schema';
import { eq } from 'drizzle-orm';

export type AuthProviderType = 'guest' | 'vk' | 'yandex' | 'apple' | 'google' | 'phone_otp';

export class AuthService {
  /**
   * Initializes autonomous guest session on first cold start
   */
  static async initializeGuestSession(): Promise<string> {
    let activeId = FastCacheService.getActiveUserId();
    if (activeId) return activeId;

    const db = await DatabaseBootstrapService.initialize();
    const guestId = crypto.randomUUID();

    await db.insert(usersTable).values({
      id: guestId,
      authProvider: 'guest',
      subscriptionTier: 'free',
    });

    FastCacheService.setActiveUserId(guestId);
    FastCacheService.setGuestMode(true);
    return guestId;
  }

  /**
   * Seamlessly links external OAuth profile to active guest account without data loss
   */
  static async linkProvider(provider: AuthProviderType, externalId: string, emailOrPhone: string): Promise<void> {
    const db = await DatabaseBootstrapService.initialize();
    const activeId = FastCacheService.getActiveUserId();
    if (!activeId) throw new Error('No active local user to link');

    await db
      .update(usersTable)
      .set({
        authProvider: provider,
        email: emailOrPhone.includes('@') ? emailOrPhone : undefined,
        phone: !emailOrPhone.includes('@') ? emailOrPhone : undefined,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(usersTable.id, activeId));

    FastCacheService.setGuestMode(false);
  }
}
```

---

## 3. Step-by-Step Implementation Plan

### Step 1: Secure Hardware Enclave Integration
- Install and configure `expo-secure-store` with iOS Keychain sharing entitlements.
- Implement `SecureVaultService` guaranteeing that `WHEN_UNLOCKED_THIS_DEVICE_ONLY` policy is active.

### Step 2: WebCrypto AES-256-GCM Pipeline
- Implement `CryptoEngineService` using standard `crypto.subtle`.
- Add test encrypting a 2 MB mock database buffer and verifying authenticated tag validation on decryption.

### Step 3: Cloudflare Worker Key Vault Endpoint
- Deploy `/api/v1/vault/request-otp` and `/api/v1/vault/verify-otp` worker endpoints with KV rate limiting.
- Integrate Resend API for transactional email delivery.

### Step 4: Multi-Auth Adapters (VK ID, Yandex ID, Apple)
- Implement `expo-apple-authentication` for iOS App Store compliance.
- Implement `expo-auth-session` OAuth2 wrappers for VK ID and Yandex ID.
- Build seamless guest migration method in `AuthService.linkProvider()`.

---

## 4. Edge Cases & Resilience Engineering

| Edge Case Scenario | Risk / Failure Mode | Engineering Mitigation |
| :--- | :--- | :--- |
| **Android KeyStore invalidate on lockscreen change** | User changes PIN/fingerprint; Android OS invalidates KeyStore keys; database permanently unreadable. | When KeyStore reports `KeyPermanentlyInvalidatedException`, app catches error, alerts user, and prompts recovery via Serverless Key Vault OTP challenge. |
| **Network unavailable during first guest launch** | User blocked by spinning auth loader in offline kitchen. | Guest initialization is 100% synchronous on-device via SQLite + MMKV. Zero remote network calls are attempted on first start. |
| **OTP brute force attacks on Key Vault** | Attacker floods 6-digit codes to steal key envelopes. | Cloudflare Worker enforces strict KV rate limits: max 3 attempts per 15-minute window per IP/contact; OTP destroyed immediately on 3rd failure. |
| **AES Auth Tag mismatch during DB restore** | Ciphertext corrupted in transit; potential database corruption if unmarshalled. | `crypto.subtle.decrypt` natively validates the 128-bit authentication tag. If tampered by a single bit, decryption throws an exception before writing to disk. |
| **User switches account with unsynced local data** | Overwriting active pastry chef recipes with empty or other user data. | App prompts confirmation dialog: *"Объединить текущие рецепты с новым аккаунтом или создать отдельный профиль?"* preserving existing data. |

---

## 5. Acceptance Criteria & Definition of Done

### Acceptance Criteria
- [ ] **AC-1 (Zero-Auth Guest Startup):** On fresh install without internet connection, the application launches into the main workspace in $<1.5$ seconds with a valid local `users` row.
- [ ] **AC-2 (Hardware Key Sealing):** Master key $K_{db}$ is stored in `expo-secure-store` and never written to standard MMKV or unencrypted device storage.
- [ ] **AC-3 (AES-256-GCM Integrity):** Snapshot encryption and decryption cycle succeeds with zero byte discrepancy. Tampering with a single ciphertext byte results in immediate decryption rejection.
- [ ] **AC-4 (Key Vault OTP Flow):** Requesting OTP dispatches a 6-digit code via Resend/SMS, and verification returns the wrapped key envelope in $<2$ seconds.
- [ ] **AC-5 (OAuth Linking):** Linking VK ID or Apple ID preserves all previously created guest ingredients and recipes without ID re-generation.

### Definition of Done (DoD)
1. Security suite passes 100% automated encryption/decryption unit tests.
2. Zero cleartext credentials or sensitive database tokens exposed in logs.
3. Apple Sign-In and VK ID SDKs verified on both Android and iOS targets.
