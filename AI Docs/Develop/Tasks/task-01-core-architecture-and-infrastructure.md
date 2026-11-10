# Task 01: Core Architecture, Offline-First Foundation & Cloud Infrastructure

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Build the foundational application runtime, file-based routing hierarchy, ultra-low-latency flag storage, and zero-cost disaster recovery backup pipeline to Cloudflare Workers and R2.  
> **Related Documents:**  
> * 📄 [Technical Stack Specification: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [Offline Sync & S3 Backup Architecture: Develop/Architecture/offline-sync-s3-backup.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)  
> * 📄 [Screens Master Specification: Screens/Readme.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/Readme.md)  
> * 📄 [PRD F-085 (Instant Cloud S3 Backup): Features/F-085-instant-cloud-s3-backup.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md)  
> * 📄 [PRD F-086 (Scheduled Auto Backup): Features/F-086-scheduled-cloud-backup-pro-guard.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-086-scheduled-cloud-backup-pro-guard.md)  
> * 📄 [PRD F-087 (Snapshots Rollback Guard): Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md)  

---

## 1. Goal & Business Context

BakeCost Pro is an Offline-First culinary ERP and financial calculator designed specifically for artisanal home bakers and pastry chefs. In kitchen environments—often located in basements, reinforced concrete buildings, or walk-in refrigerators—cellular connectivity is erratic or nonexistent. 

The core architectural mission of Task 01 is to establish:
1. **100% On-Device Autonomy:** Zero reliance on remote backend availability for core calculations, screen transitions, and state mutations. Latency for all UI actions must stay under 16 ms (60 FPS), with state reads under 1 ms.
2. **Zero Recurring Infrastructure Cost ($0/month baseline):** Eliminate continuous maintenance of dedicated relational database clusters (PostgreSQL/MySQL servers) by utilizing a hybrid model: embedded SQLite on device combined with Cloudflare Workers (Edge Serverless) and Cloudflare R2 Object Storage (10 GB free tier, zero egress fees).
3. **Resilient Disaster Recovery:** Automated background database snapshots compressed via `pako` (gzip) and encrypted with client-side **AES-256-GCM**, securely dispatched to Cloudflare R2 via pre-signed URLs.
4. **Immediate Boot Latency:** Synchronous state hydration and configuration lookups via `react-native-mmkv` (<1 ms) to eliminate screen flickers and avoid layout shifts during app cold starts.

### Feature & Screen Traceability
* **Features:** [F-085 (Instant Cloud S3 Backup)](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md), [F-086 (Scheduled Auto Backup)](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-086-scheduled-cloud-backup-pro-guard.md), [F-087 (Pre-Restore Snapshots)](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md), [F-088 (Local File DB Export)](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-088-offline-local-db-export-document-picker-restore.md).
* **Screens:** [Screen 0.1 (Onboarding Wizard)](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md), [Screen 1.1 (Operations Dashboard)](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 7.1 (Settings)](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 7.2 (Cloud Backup & Restore)](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/cloud-backup-screen.md).

---

## 2. Architectural Solution & Technical Specification

### 2.1. System Topology & Directory Structure

The project leverages **Expo SDK 52+** running on the **React Native New Architecture** (Bridgeless Mode enabled, TurboModules, Fabric C++ Renderer). Routing is handled by **Expo Router v4** using strict file-based routing.

```
app/
├── _layout.tsx               # Root application gateway: MMKV hydration, DB initialization, Keep-Awake
├── +not-found.tsx            # Fallback 404 handler
├── (onboarding)/             # Fullscreen onboarding stack
│   ├── _layout.tsx
│   ├── index.tsx             # Screen 0.1: Wizard & Setup
│   └── tour.tsx              # Screen 0.2: Feature Highlights Carousel
├── (tabs)/                   # 5-tab persistent bottom navigation
│   ├── _layout.tsx           # Custom accessible kitchen tab bar (min touch target: 48x48 dp)
│   ├── index.tsx             # Tab 1: Screen 1.1 (Dashboard)
│   ├── desserts.tsx          # Tab 2: Screen 2.1 (Desserts & Sub-recipes)
│   ├── pantry.tsx            # Tab 3: Screen 3.1 (Pantry & Inventory)
│   ├── orders.tsx            # Tab 4: Screen 4.1 (Orders Calendar & Production)
│   └── settings.tsx          # Tab 5: Screen 7.1 (Bakery Settings)
├── (modals)/                 # Presentation modals with card presentation
│   ├── dessert-calculator.tsx# Screen 2.2: Dessert Costing Builder
│   ├── dessert-edit.tsx      # Screen 2.3: Dessert Form
│   ├── sub-recipe-edit.tsx   # Screen 2.5: Sub-Recipe Tech Card
│   ├── ingredient-edit.tsx   # Screen 3.2: Pantry Item & Price History
│   ├── quick-price-update.tsx# Screen 3.3: OCR / Fast Batch Receipt
│   ├── order-edit.tsx        # Screen 4.2: Order Setup Form
│   ├── quote-preview.tsx     # Screen 5.2: Branded PNG Quote Generator
│   └── paywall.tsx           # Screen 7.3: PRO Subscription Paywall
├── guide/
│   └── index.tsx             # Screen 0.3: Help Hub & Interactive Walkthroughs
├── kitchen-mode/
│   └── index.tsx             # Screen 5.1: Hands-Free Voice Culinary Terminal
├── tools/
│   └── pan-scaler.tsx        # Screen 5.3: Pan Scaling Geometry Tool
└── backup/
    └── index.tsx             # Screen 7.2: S3 Cloud Backup & Snapshot Manager
```

### 2.2. High-Speed Flag Cache (`react-native-mmkv`)

`react-native-mmkv` provides direct C++ memory-mapped file access. Read and write operations occur synchronously in $<1$ ms, completely eliminating the asynchronous bridging delay of legacy `AsyncStorage`.

```typescript
// src/services/storage/mmkv.ts
import { MMKV } from 'react-native-mmkv';

export const appStorage = new MMKV({
  id: 'bakecost-core-storage',
  encryptionKey: 'bakecost-internal-mmkv-key',
});

export const StorageKeys = {
  ONBOARDING_COMPLETED: 'core.onboarding_completed',
  ACTIVE_USER_ID: 'core.active_user_id',
  IS_GUEST_MODE: 'core.is_guest_mode',
  SUBSCRIPTION_TIER: 'billing.subscription_tier',
  LAST_BACKUP_TIMESTAMP: 'backup.last_timestamp',
  SPOTLIGHT_STEP_COMPLETED: 'spotlight.completed_steps',
  KITCHEN_KEEP_AWAKE_ENABLED: 'settings.keep_awake_enabled',
} as const;

export class FastCacheService {
  static getOnboardingCompleted(): boolean {
    return appStorage.getBoolean(StorageKeys.ONBOARDING_COMPLETED) ?? false;
  }

  static setOnboardingCompleted(completed: boolean): void {
    appStorage.set(StorageKeys.ONBOARDING_COMPLETED, completed);
  }

  static getActiveUserId(): string | null {
    return appStorage.getString(StorageKeys.ACTIVE_USER_ID) ?? null;
  }

  static setActiveUserId(userId: string): void {
    appStorage.set(StorageKeys.ACTIVE_USER_ID, userId);
  }

  static isGuestMode(): boolean {
    return appStorage.getBoolean(StorageKeys.IS_GUEST_MODE) ?? true;
  }

  static setGuestMode(isGuest: boolean): void {
    appStorage.set(StorageKeys.IS_GUEST_MODE, isGuest);
  }

  static clearSession(): void {
    appStorage.delete(StorageKeys.ACTIVE_USER_ID);
    appStorage.set(StorageKeys.IS_GUEST_MODE, true);
  }
}
```

### 2.3. Root Application Gatekeeper (`app/_layout.tsx`)

The root layout manages synchronous theme loading, database bootstrapping, and initial route redirection based on MMKV flags:

```typescript
// app/_layout.tsx
import React, { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { FastCacheService } from '@/services/storage/mmkv';
import { DatabaseBootstrapService } from '@/database/bootstrap';
import '@/styles/global.css'; // NativeWind v4 initialization

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    async function initializeApp() {
      try {
        // 1. Initialize SQLite Database, Foreign Keys, and Migrations
        await DatabaseBootstrapService.initialize();

        // 2. Configure default screen keep-awake
        const keepAwake = FastCacheService.getOnboardingCompleted();
        if (keepAwake) {
          await activateKeepAwakeAsync('BAKECOST_CORE_SESSION');
        }
      } catch (error) {
        console.error('Fatal app initialization failure:', error);
      } finally {
        setIsReady(true);
      }
    }

    initializeApp();
  }, []);

  useEffect(() => {
    if (!isReady) return;

    const onboardingCompleted = FastCacheService.getOnboardingCompleted();
    const inOnboardingGroup = segments[0] === '(onboarding)';

    if (!onboardingCompleted && !inOnboardingGroup) {
      router.replace('/(onboarding)');
    } else if (onboardingCompleted && inOnboardingGroup) {
      router.replace('/(tabs)');
    }
  }, [isReady, segments]);

  if (!isReady) {
    return (
      <View className="flex-1 items-center justify-center bg-stone-900">
        <ActivityIndicator size="large" color="#F59E0B" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#1C1917" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#1C1917' },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
        <Stack.Screen
          name="(modals)"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen name="kitchen-mode/index" options={{ gestureEnabled: false }} />
        <Stack.Screen name="backup/index" options={{ presentation: 'card' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
```

### 2.4. Cloudflare Edge API and R2 Storage Architecture

Cloud disaster recovery bypasses monolithic servers. Backups are exported as an encrypted `.enc` blob directly from the device via a temporary Pre-Signed URL generated by a Cloudflare Edge Worker.

```
┌─────────────────┐       1. POST /api/v1/backup/presigned-url       ┌────────────────────────┐
│  Mobile App     │─────────────────────────────────────────────────►│ Cloudflare Edge Worker │
│  (Client)       │◄─────────────────────────────────────────────────│ (Zero VPS, $0/mo)      │
│                 │       2. { uploadUrl, key, expiresAt }           └────────────────────────┘
│                 │
│                 │       3. HTTP PUT (Raw Encrypted AES-256 Blob)   ┌────────────────────────┐
│                 │─────────────────────────────────────────────────►│ Cloudflare R2 Bucket   │
│                 │       4. 200 OK (Zero Egress Fees)               │ (Object Storage)       │
└─────────────────┘◄─────────────────────────────────────────────────└────────────────────────┘
```

#### Cloudflare Worker Implementation (`worker/index.ts`)
```typescript
import { AwsClient } from 'aws4fetch';

export interface Env {
  R2_BUCKET: R2Bucket;
  R2_ACCOUNT_ID: string;
  R2_ACCESS_KEY_ID: string;
  R2_SECRET_ACCESS_KEY: string;
  R2_BUCKET_NAME: string;
  JWT_SECRET: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
      });
    }

    if (url.pathname === '/api/v1/backup/presigned-url' && request.method === 'POST') {
      const authHeader = request.headers.get('Authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
      }

      const body = await request.json() as { userId: string; filename: string };
      const s3Client = new AwsClient({
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
        service: 's3',
        region: 'auto',
      });

      const key = `snapshots/${body.userId}/${Date.now()}_${body.filename}`;
      const r2Url = new URL(`https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${env.R2_BUCKET_NAME}/${key}`);

      const signed = await s3Client.sign(new Request(r2Url.toString(), { method: 'PUT' }), {
        aws: { signQuery: true },
      });

      return new Response(
        JSON.stringify({
          uploadUrl: signed.url,
          fileKey: key,
          expiresInSeconds: 900,
        }),
        {
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        }
      );
    }

    return new Response(JSON.stringify({ error: 'Not Found' }), { status: 404 });
  },
};
```

---

## 3. Step-by-Step Implementation Plan

### Step 1: Project Scaffolding & Native Engine Bootstrapping
- Initialize Expo SDK 52+ configuration inside `app.json` with `newArchEnabled: true`.
- Configure `metro.config.js` with NativeWind v4 integration and custom asset loaders (`.db`, `.wasm`, `.png`).
- Set up path aliases in `tsconfig.json`: `"@/*": ["./src/*"]`.

### Step 2: High-Speed Memory Storage (`react-native-mmkv`)
- Install and configure `react-native-mmkv`.
- Implement `FastCacheService` with typed keys, providing synchronous get/set accessors for flags (`onboarding_completed`, `active_user_id`, `guest_mode`).
- Create unit tests verifying $<1$ ms read/write benchmark performance.

### Step 3: Expo Router Navigation Topology
- Structure directory tree under `app/`: root `_layout.tsx`, `(tabs)`, `(modals)`, `(onboarding)`, `kitchen-mode/`, `tools/`, and `backup/`.
- Configure Kitchen UI tab bar styling in `app/(tabs)/_layout.tsx` guaranteeing minimum touch target dimensions $\ge 48 \times 48$ dp.
- Build safe redirection logic in root layout preventing unauthenticated access to tabs until onboarding completes.

### Step 4: Native Client Backup Pipeline Implementation
- Create `src/services/backup/BackupPipelineService.ts`.
- Implement atomic SQLite extraction using raw statement `VACUUM INTO 'cache/temp_export.db'`.
- Implement in-memory compression via `pako` (`pako.gzip`) in pure JS, compatible with the Hermes JS engine.
- Implement AES-256-GCM encryption with WebCrypto API (`crypto.subtle`).
- Wire HTTP upload to pre-signed URL with retry logic and progress callbacks.

### Step 5: Cloudflare Worker Gateway Deployment
- Create edge worker script utilizing `aws4fetch` to generate time-limited (15 min) pre-signed PUT and GET URLs.
- Bind worker to Cloudflare R2 bucket with automated 30-day lifecycle retention policies for historical backup pruning.

---

## 4. Edge Cases & Resilience Engineering

| Edge Case Scenario | Risk / Failure Mode | Engineering Mitigation |
| :--- | :--- | :--- |
| **Sudden app kill during `VACUUM INTO`** | Corrupt partial `.db` file left in cache directory; disk space exhaustion. | Pre-execution cleanup: before invoking `VACUUM INTO`, ensure any pre-existing `backup_temp.db` in `cacheDirectory` is unlinked. Path must strip `file://` prefix to prevent native SQLite C-API syntax errors. |
| **Active SQLite WAL write lock during backup** | Reader/Writer starvation; `VACUUM INTO` timeouts. | `VACUUM INTO` is natively non-blocking in SQLite WAL mode. It creates an independent read transaction, flushes memory pages, and commits changes atomically without freezing UI threads. |
| **Network disruption during R2 binary upload** | Orphaned snapshot record in UI; wasted bandwidth. | The client does not record a backup as successful in `mmkv` until the R2 HTTP PUT response returns HTTP `200 OK`. On network drop, the local `.enc` file in cache is pruned and exponential backoff retry is scheduled. |
| **OS clears cache directory mid-operation** | iOS/Android OS purge under low disk storage while compressing. | Files are processed in streaming chunks where possible. Intermediate `.db` and `.gz` buffers are cleaned up in a `finally` block immediately after upload completion. |
| **Device clock skew during pre-signed URL verification** | Request rejected by AWS S3 / Cloudflare R2 (`SignatureDoesNotExpireInTheFuture`). | The worker issues pre-signed URLs with a 15-minute validity window. Skew within 5 minutes is absorbed; critical client time offsets trigger a warning to synchronize device system time. |
| **Cold start race condition between MMKV and Router** | Flash of unstyled content (FOUC) or incorrect initial screen redirect. | Root `_layout.tsx` renders a lightweight splash view until `DatabaseBootstrapService` and `FastCacheService` report `isReady: true`. |

---

## 5. Acceptance Criteria & Definition of Done

### Acceptance Criteria
- [ ] **AC-1 (New Architecture Boot):** The app successfully boots on Android and iOS with Expo SDK 52+ in Bridgeless mode without native bridge deprecation warnings.
- [ ] **AC-2 (MMKV Latency):** Key lookups (`onboarding_completed`, `active_user_id`) via `FastCacheService` execute synchronously in $<1$ ms without async promises.
- [ ] **AC-3 (Navigation Flow):** Cold start on fresh install immediately navigates to `app/(onboarding)/index.tsx`. After setting `onboarding_completed = true`, subsequent launches bypass onboarding and land directly on `app/(tabs)/index.tsx`.
- [ ] **AC-4 (Kitchen UI Targets):** All navigation tabs and modal close buttons have touch targets strictly $\ge 48 \times 48$ dp.
- [ ] **AC-5 (Atomic Snapshot Creation):** Calling `createLocalSnapshot()` executes `VACUUM INTO`, strips `file://` scheme, and outputs a valid defragmented SQLite database file matching master schema checksums.
- [ ] **AC-6 (Hermes Compression):** Compression via `pako` reduces database footprint by $\ge 65\%$ without crashing the Hermes engine.
- [ ] **AC-7 (AES-256-GCM Encryption):** Snapshot payload is encrypted on-device before transmission. Network inspection confirms raw database bytes never leave device unencrypted.
- [ ] **AC-8 (Zero-Cost R2 Upload):** Cloudflare Worker successfully issues signed PUT URL and client uploads `.enc` file to Cloudflare R2 bucket with HTTP 200 OK response.

### Definition of Done (DoD)
1. TypeScript strict type checking passes with zero errors (`tsc --noEmit`).
2. Directory structure strictly matches Expo Router file tree conventions.
3. Automated integration test verifies the full backup sequence: SQLite WAL $\to$ `VACUUM INTO` $\to$ `pako.gzip` $\to$ WebCrypto AES-GCM $\to$ mock R2 upload.
4. Memory leaks and persistent cache bloat verified absent via automated test suite.
