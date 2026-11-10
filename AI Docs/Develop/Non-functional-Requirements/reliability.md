# Reliability and Fault Tolerance Requirements: «BakeCost Pro» (Full Ecosystem)

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platforms:** Cross-platform mobile app Android / iOS + Cloudflare Workers / R2 Storage  
> **Related Documents:**  
> * 📄 [Cloud Backup Architecture: Develop/Architecture/offline-sync-s3-backup.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)  
> * 📄 [Technology Stack: Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [Database Schema: Develop/Data Base/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/README.md)  
> * 📄 [Security Requirements: security.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/security.md)  
> * 📄 [Performance Requirements: performance.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/performance.md)  

---

## 1. Architectural Reliability Manifesto

In the full **BakeCost Pro** ecosystem, reliability is founded upon a hybrid principle: **100% sovereign local core functionality (Offline-First) + fault-tolerant backup storage in serverless edge cloud (Edge Cloud)**.

The application operates independently of a centralized monolithic server:
* In the complete absence of internet connectivity, all core features remain functional: costing calculator, pantry inventory, CRM client directory, timers, receipt OCR, and voice assistant;
* In the event of network disruption during cloud sync, zero data is lost; the backup request is enqueued with exponential backoff retry.

---

## 2. Key Reliability Indicators (SLO / SLA)

| Reliability Metric | Target Level | Description and Monitoring |
| :--- | :---: | :--- |
| **Crash-Free Session Rate** | **$\ge 99.9\%$** | No more than 1 crash per 1,000 user sessions across both Android and iOS |
| **Local Core Availability** | **100.0%** | Zero dependency on network connectivity or external cloud infrastructure |
| **Cloud Backup Availability (Cloudflare R2 / Workers)** | **$\ge 99.9\%$** | Globally distributed Cloudflare network with 99.9% uptime SLA |
| **Sync Failure Data Integrity (RPO)** | **0 seconds** | Local SQLite database remains the definitive source of truth at all times |
| **Background Kitchen Timer Reliability** | **$100\%$** | Native OS alarm schedulers via `expo-notifications` (Android AlarmManager / iOS APNs) |

---

## 3. Cloud Sync Fault Tolerance and Retry Pipeline

```mermaid
flowchart TD
    Start["Initialize Cloud S3 Backup"] --> NetCheck{"Active Internet Connection?"}
    NetCheck -- No --> Queue["Enqueue Task in Local SyncQueue\nAwaiting @react-native-community/netinfo Event"]
    NetCheck -- Yes --> Snapshot["Generate Atomic VACUUM Snapshot + Gzip + AES"]
    Snapshot --> RequestURL["Request Pre-Signed PUT URL from Cloudflare Worker"]
    RequestURL --> Upload{"Upload to Cloudflare R2"}
    Upload -- Error 5xx / Timeout --> Retry["Exponential Backoff Retry:\nAttempt 1: after 1s\nAttempt 2: after 2s\nAttempt 3: after 4s"]
    Retry --> Upload
    Upload -- Success 200 OK --> Commit["Commit Backup Metadata in Cloudflare KV"]
    Commit --> Done["Sync Completed: Green Cloud Icon in UI"]
```

### 3.1. Exponential Backoff with Jitter
During network interruptions while uploading database snapshots to Cloudflare R2, the client retries following:
$$t_{\text{wait}} = 2^{\text{attempt}} \times 1000\,\text{ms} + \text{random}(0, 500)\,\text{ms}$$
* **Retry Parameters:** Exactly **3 attempts** with intervals ~2 s $\rightarrow$ ~6 s $\rightarrow$ ~15 s.
* **Per-Request Network Timeout:** Strictly **30 seconds** (enforced by `AbortController`).
* **Behavior During Cloudflare / R2 Outage (HTTP 5xx or Timeout):**
  - The encrypted snapshot is held in the local persistent queue (`pending_backup.db.gz`);
  - Retry attempts are paused until stable connectivity is established (NetInfo: Wi-Fi / LTE);
  - The user interface displays a calm status indicator: *«Сохранено на устройстве. Облачная копия обновится при появлении стабильной связи»*.

### 3.2. Pre-Restore Rollback Guard
Prior to replacing the active local SQLite database with a downloaded cloud snapshot:
1. An `emergency-pre-restore.db.gz` file is created in local application storage;
2. Downloaded file integrity is verified via WebCrypto HMAC-SHA256 checksums;
3. If archive decompression fails or checksum mismatch occurs, automatic rollback restores the local database immediately.

---

## 4. Graceful Degradation of Subsystems

```mermaid
flowchart TD
    subgraph OCR ["Receipt OCR Fault Tolerance"]
        Scan["Camera Receipt Photo"] --> ML{"ML Kit / Vision Parsed?"}
        ML -- Yes --> Fuzzy["Fuzzy Match with «Кладовая»"]
        ML -- Poor Lighting / Reflections --> OCR_Degrade["Graceful Degradation:\nDisplay Receipt Preview + Quick Manual Entry Sheet"]
    end

    subgraph Voice ["Voice Assistant Fault Tolerance"]
        Mic["Kitchen Voice Input"] --> Noise{"Mixer Noise > 85 dB?"}
        Noise -- Clean Speech --> Parse["Parse Quantities"]
        Noise -- Low Confidence < 0.6 --> Voice_Degrade["Voice Response:\n«Не расслышала граммовку, повторите пожалуйста»"]
    end
```

### 4.1. Receipt Recognition Failures (OCR Fallback)
* If a receipt is crumpled, stained, suffers from glare, or is out of focus ($<50\%$ line items identified):
  - The application maintains stability and does not crash;
  - The compressed receipt photo ($\le 400$ KB) is retained in the local `receipts/` directory for up to 30 days, enabling manual line-item verification by the confectioner with pinch-to-zoom gestures ([F-037](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-037-async-receipt-queue.md)).

### 4.2. Voice Input Noise Resilience (Voice Noise Fallback)
* Under heavy background noise from stand mixers or kitchen exhaust fans:
  - If speech model confidence falls below the acceptance threshold (`confidence < 0.70`), the assistant refrains from mutating recipe formulations;
  - A subtle chime/haptic notification plays, and the assistant audibly requests clarification: *«Уточните граммовку»*;
  - The target input field on the calculator screen illuminates with a yellow border for quick manual adjustment.

---

## 5. Kitchen Timers Survival

1. **Threat:** The Android or iOS operating system may terminate the app in low-memory situations (Low Memory Killer) during lengthy sponge cake baking cycles (40–50 minutes).
2. **Architectural Solution:**
   * Baking timers are not registered via fragile JavaScript timers (`setTimeout` / `setInterval`), but via the native OS alarm scheduler `expo-notifications`.
   * When setting a timer, an absolute `targetTimestamp` is dispatched to native system alarm services.
   * System alarms fire with sound and vibration even when:
     - The application process is killed;
     - The smartphone is in deep sleep (Android Doze Mode);
     - The device was rebooted (supported by boot alarm re-registration).

---

## 6. Billing and Subscription Resilience (Subscription Grace Period)

* Subscription status (Free / PRO) is cached locally in high-performance `react-native-mmkv` with cryptographic signature verification.
* **Offline Grace Period:**
  * If a confectioner works in a basement workshop without reception on their subscription renewal date, PRO capabilities (cascade recalculations, FTS5 CRM) **are not abruptly revoked**.
  * A guaranteed **72-hour offline grace period** is granted, during which background jobs periodically attempt receipt validation against RuStore / App Store.
