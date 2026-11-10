# [F-089] «Сквозное шифрование AES-256-GCM и бессерверный сейф ключей с восстановлением по Email / Telegram» (End-to-End AES-256-GCM Encryption & Serverless Key Vault via Email / SMS OTP)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.2 (S3 Cloud Backup & Restore Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)  
> **Target Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 7.1 (Bakery Settings & Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 0.1 (Onboarding & Authentication)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)

---

## Intent
Enforces end-to-end symmetric AES-256-GCM encryption of the bakery SQLite database with hardware key isolation in Secure Enclave / KeyStore, solving device migration loss risks (Android ⇄ iOS) through a serverless Key Vault backed by 6-digit OTP verification via Email or SMS.

---

## Flow

**Trigger 1 (Cloud Backup Activation):** Enabling cloud backups on [ Экране 7.2 ] and linking an Email / SMS recovery channel.  
**Trigger 2 (New Device Onboarding):** First launch on a replacement phone requesting access to existing cloud backups.  
**Trigger 3 (Recovery Channel Update):** Updating the recovery Email or phone number in security settings.

**Happy Path 1 (Key generation & serverless vault enrollment):**
1. **User:** toggles scheduled cloud sync on [ Экране 7.2 ].
2. **System:** generates a 256-bit symmetric master key $K_{db}$ locally (`crypto.getRandomValues(32)`).
3. **System:** stores the master key inside the device's hardware enclave via `expo-secure-store` (iOS Keychain / Android KeyStore).
4. **System:** displays a recovery channel modal prompting for an Email address (e.g. `maria@pastry.ru`) or phone number.
5. **User:** enters Email/phone and taps `[ Получить код ]`.
6. **System (Cloudflare Worker):** generates a 6-digit OTP, dispatches it to the user, and encrypts $K_{db}$ using an isolated worker enclave secret (Wrapped Key).
7. **User:** inputs the 6-digit OTP.
8. **System:** binds the encrypted key vault to the user profile. Zero complex passphrases to remember!

**Happy Path 2 (Key recovery during cross-platform migration):**
1. **User:** launches BakeCost Pro on new iPhone, logs in, and opens [ Экране 7.2 ].
2. **System:** detects existing cloud archives in S3/R2 but notes $K_{db}$ is missing from the new device Keychain.
3. **System:** presents an OTP prompt: *"To unlock your cloud recipes, enter the 6-digit code sent to maria@pastry.ru / +7 (999) ..."*.
4. **System (Cloudflare Worker):** dispatches an OTP code via Email or SMS.
5. **User:** enters the 6-digit code.
6. **System (Cloudflare Worker):** verifies the OTP, decrypts the Wrapped Key, and returns $K_{db}$ over a TLS 1.3 channel.
7. **System:** writes $K_{db}$ into the new device Keychain and restores the latest SQLite database in 1 tap.

**Error Paths:**
- Incorrect OTP entered $\rightarrow$ System: shows warning *"Invalid code. 3 attempts remaining"*.
- Rate limit exceeded (brute-force protection) $\rightarrow$ System: triggers 60-second cooldown with timer.
- Mail/SMS gateway outage $\rightarrow$ System: offers failover channel (Email ⇄ SMS ⇄ Telegram Bot).
- Tampered cloud blob (GCM tag mismatch) $\rightarrow$ System: AES-GCM rejects corrupt file before execution.

**Post-conditions:**
- All cloud payloads in S3/R2 remain encrypted as `[12-byte IV] + [Ciphertext] + [16-byte Auth Tag]`.
- Device migration completes in under 15 seconds without password loss risks.
- Cloud hosting providers have zero access to plaintext records.

---

## Preconditions
- Active network connection.
- Valid Email address or mobile phone on file.
- Device supports `expo-secure-store`.

---

## Acceptance Criteria
- [ ] **AC-1 (Client-Side AES-256-GCM):** Database payloads are encrypted on-device before S3 transfer; plaintext files never leave the device.
- [ ] **AC-2 (Zero-Cost Serverless Stack):** Key vault endpoints and Pre-Signed URL distribution run on Cloudflare Workers (100,000 free daily requests) requiring zero dedicated server rentals.
- [ ] **AC-3 (Email / SMS OTP Recovery):** Confectioners are never burdened with 12-word seed phrases. Key recovery is driven strictly by 6-digit one-time codes.
- [ ] **AC-4 (Hardware Key Store):** Decrypted keys reside in secure storage flagged `WHEN_UNLOCKED_THIS_DEVICE_ONLY`.
- [ ] **AC-5 (Anti-Brute Force):** OTP expires in 5 minutes with a 5-attempt ceiling before session invalidation.
- [ ] **AC-6 (Cross-Platform Parity):** Key retrieval operates symmetrically across Android ➔ iOS, iOS ➔ Android, and same-OS hardware upgrades.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/cloud-backup-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
- Block 5: Encryption & Recovery Vault:
  - Shield/Padlock icon: `🔒 text-primary-600 dark:text-primary-400`.
  - Protection copy: `text-xs text-neutral-600 dark:text-neutral-400 mt-1`.
  - Linked contact: `text-xs font-semibold text-neutral-800 dark:text-neutral-200 mt-0.5`.
- OTP Entry Modal:
  - 6 individual square input cells `w-12 h-14 rounded-xl border border-neutral-300 dark:border-neutral-600 text-center font-bold text-xl` with auto-advance.
  - Action trigger *"Resend code in 59s"*.

---

## Data Contract

```typescript
// Request to send recovery OTP
export interface RequestKeyRecoveryOtpRequest {
  recoveryChannel: 'email' | 'sms' | 'telegram';
  destination: string;                // "maria@pastry.ru" or "+79991234567"
}

// Request to verify OTP and obtain wrapped key
export interface VerifyKeyRecoveryOtpRequest {
  destination: string;
  otpCode: string;                    // "482915"
  devicePlatform: 'ios' | 'android';
}

// Vault response containing unwrapped master key
export interface KeyVaultRecoveryResponse {
  success: boolean;
  masterKeyBase64?: string;           // 32-byte key for Keychain persistence
  cloudUserPrefix: string;            // "backups/usr_98af21/"
  errorMessage?: string;
  retryAfterSeconds?: number;
}
```

---

## Out of Scope
- Unencrypted open file export to local storage — covered in [F-088].
- Database snapshotting via `VACUUM INTO` — covered in [F-085].

---

## Technical Notes
- **Serverless Architecture:**
  - **Cloudflare Workers:** Acts as the lightweight Auth & Key Vault controller, storing master encryption secrets in `Environment Secrets`.
  - **Cloudflare R2:** S3-compatible blob storage with zero egress fees.
  - **Email Service:** Resend API / Brevo API (up to 300 emails/day free) dispatched via HTTPS fetch in worker.
  - **SMS / Messenger:** SMS.ru / Smsc.ru API or free Telegram Bot API (`sendMessage`) notifications.

---

## Related
- [`[F-085] Instant Encrypted S3 Cloud Database Backup Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md)
- [`[F-087] Cloud Snapshots History Rollback & Safety Pre-Restore Snapshot`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md)
- [Screen 7.2 (S3 Cloud Backup & Restore Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/cloud-backup-screen.md)
- [Screen 0.1 (Onboarding & Authentication)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)
