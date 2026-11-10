# Reliability & Fault Tolerance Requirements V1 MVP: «BakeCost Pro»

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platform:** Android Mobile App (React Native / Expo SDK 52+, SQLite Offline)  
> **Related Documents:**  
> * 📄 [V1 MVP Technical Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [V1 MVP Database Schema: Develop/Data Base/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/README.md)  
> * 📄 [Security Requirements: security.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/security.md)  
> * 📄 [Performance Requirements: performance.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/performance.md)  

---

## 1. Architectural Context & Reliability Philosophy

The primary driver behind pastry chefs abandoning legacy mobile applications (BakeMaster, CakeCalc) is **catastrophic data loss**:
* Loss of formulations during remote server outages or network dropouts;
* Frozen calculator interfaces during incoming calls or sudden battery drain;
* SQLite database file corruption due to non-transactional process termination.

In **BakeCost Pro (V1 MVP)**, an uncompromising reliability standard is enforced: **the application must guarantee 100% persistence of every ingredient weight entered, even under unexpected device power loss.**

---

## 2. Reliability KPIs and Service Level Objectives (KPI & SLO)

| Metric | Target Objective | Verification / Enforcement Method |
| :--- | :---: | :--- |
| **Crash-Free Sessions** | $\ge 99.8\%$ | Top-level unhandled exception trapping via React Error Boundary |
| **Offline Availability** | **100.0%** | Zero-Backend architecture: core calculations contain zero blocking network calls |
| **Recovery Point Objective (RPO)** | **0 seconds** | Immediate SQLite persistence via WAL journal mode and `PRAGMA synchronous = NORMAL` |
| **Recovery Time Objective (RTO)** | $\le 800$ ms | Automatic rollback of uncommitted frames via native SQLite engine on restart |
| **Backup Import Accuracy** | $100\%$ | Pre-flight validation against runtime `Zod` schema + automated pre-restore snapshot |

---

## 3. SQLite Data Integrity & Power Outage Protection

```mermaid
flowchart TD
    subgraph Action ["Action: Save or Recalculate"]
        Start["Update Ingredient Price / Recipe"]
    end

    subgraph TX ["Atomic SQLite Transaction"]
        Begin["BEGIN IMMEDIATE TRANSACTION"]
        WAL["Write pages to bakecost.db-wal"]
        Step1["1. Update ingredient"]
        Step2["2. Cascade recalculate sub_recipes"]
        Step3["3. Cascade recalculate desserts"]
    end

    subgraph Failover ["Kitchen Power Loss Scenario"]
        Cutoff["Abrupt Phone Shutdown / Dead Battery"]
        Restart["Restart Application"]
        Recovery["SQLite WAL Recovery: rollback incomplete frame"]
        Clean["Database in Consistent Pre-Transaction State"]
    end

    Start --> Begin
    Begin --> WAL
    WAL --> Step1 --> Step2 --> Step3
    Step2 -.->|POWER OUTAGE| Cutoff
    Cutoff --> Restart
    Restart --> Recovery
    Recovery --> Clean
```

### 3.1. ACID Compliance & WAL Journaling Mode
* On database connection initialization, the following directives are executed unconditionally:
  ```sql
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA foreign_keys = ON;
  ```
* Mutations are appended directly to the Write-Ahead Log (`bakecost.db-wal`).
* In the event of battery exhaustion or sudden hardware shutdown, the primary database file `bakecost.db` remains completely uncorrupted. Upon subsequent boot, SQLite automatically recovers a consistent state.

### 3.2. Atomicity of Cascading Recalculations
* All multi-table updates (re-costing desserts after ingredient changes, duplicating recipe cards) are wrapped in Drizzle ORM transactions:
  ```typescript
  await db.transaction(async (tx) => {
    // If any step throws an error, the entire operation is rolled back
  });
  ```
* This prevents inconsistent partial calculation states where some items reflect new ingredient costs while others retain legacy numbers.

---

## 4. Fault-Tolerant Backup & Restore

```mermaid
sequenceDiagram
    autonumber
    participant Baker as Pastry Chef
    participant App as Application
    participant Zod as Zod Schema
    participant FS as File System
    participant DB as SQLite DB

    Baker->>App: Restore from .json file
    App->>FS: Read backup file
    App->>Zod: Parse & validate signature
    alt Malformed or Corrupted File
        Zod-->>App: Validation error (ZodError)
        App-->>Baker: Error message (Original database untouched)
    else Schema Fully Valid
        App->>FS: Create snapshot emergency-pre-restore-backup.json
        App->>DB: Execute transaction: purge & populate new data
        alt SQLite Write Failure
            DB-->>App: Transaction exception
            App->>DB: ROLLBACK
            App->>FS: Auto-restore from emergency-pre-restore-backup.json
            App-->>Baker: Alert: «Сбой импорта, база возвращена к исходной»
        else Write Success
            DB-->>App: COMMIT
            App->>FS: Remove emergency snapshot
            App-->>Baker: Notification: «Данные успешно восстановлены»
        end
    end
```

### 4.1. Safety Pre-Restore Snapshot
* No database restore operation executes directly over live data without first writing a protective snapshot `emergency-pre-restore-backup.json` to local app storage `${FileSystem.documentDirectory}`.
* If the write operation encounters a failure, the app immediately reloads the pre-restore snapshot, preventing catastrophic database wipeouts.

### 4.2. Schema Version Isolation
* Backup dumps embed an explicit `version: number` attribute.
* Attempting to import a backup generated by a newer schema version safely aborts with a prompt recommending an app update via RuStore.

---

## 5. Graceful UI Degradation

1. **React Error Boundary:**
   * All primary navigation screens are wrapped with an `ErrorBoundary` component.
   * Unhandled rendering exceptions avoid crashes to the home screen, presenting a graceful fallback screen instead:
     > *«Произошла непредвиденная ошибка в калькуляторе. Ваши данные надежно сохранены в базе. Нажмите [Перезагрузить экран]»*.
2. **RuStore Billing Resilience & Offline License Caching:**
   * Network outages or RuStore server errors (timeouts $\ge 10$ s, HTTP 5xx) do not revoke existing PRO capabilities.
   * License tokens and purchase receipts are cached in secure local storage with an offline **72-hour Grace Period**, allowing uninterrupted PRO access while disconnected.
   * If a purchase handshake fails, the app provides a reassuring alert: *«Сервис оплаты временно недоступен. Попробуйте позже — данные ваших десертов не пострадали»*.
3. **Hardware Permission Handling (Camera & Gallery):**
   * If photo library permissions (`CAMERA` / `READ_MEDIA_IMAGES`) are denied, the app does not crash. A helpful banner surfaces with a direct shortcut to system settings (`Linking.openSettings()`). All costing calculations remain fully functional using default placeholder imagery.
4. **Resilience to Incomplete Inputs:**
   * Missing ingredient purchase prices (0 ₽) do not block calculation runs; the affected row is badged with an advisory tag: *«Не заполнена цена»*.
   * Incomplete mold parameters fall back to safe defaults (18 cm diameter, 10 cm height).
   * Division-by-zero risks in margin calculations are guarded via `Math.max(1, 100 - margin - tax)`.

---

## 6. Kitchen Hardware Fault Tolerance

1. **Keep-Awake Guard ([VF-012](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)):**
   * Screen wake lock (`expo-keep-awake`) is active on formulation cards and the dessert calculator.
   * App lifecycle transitions (`AppState`) release the wake lock whenever the app moves to the background, conserving battery in apron pockets.
2. **Haptic Fallback Resilience (`expo-haptics`):**
   * On ultra-budget Android devices lacking vibration actuators or where haptic permissions are disabled, `Haptics.impactAsync` calls are wrapped in `try-catch` blocks to prevent runtime exceptions.
3. **PNG Quote Rendering Fallback (`react-native-view-shot`):**
   * If low GPU memory causes rasterization failures at $1080 \times 1350$ px, the renderer retries automatically at a reduced scale of $720 \times 900$ px.
   * If secondary rendering also crashes, an emergency fallback generates formatted plain text for WhatsApp/Telegram and copies it to the clipboard with the notification: *«Не удалось создать картинку. Текст сметы скопирован в буфер для отправки клиенту»*.
