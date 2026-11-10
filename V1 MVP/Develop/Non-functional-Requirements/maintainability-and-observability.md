# Maintainability & Observability Requirements V1 MVP: «BakeCost Pro»

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platform:** Android Mobile App (React Native / Expo SDK 52+, Drizzle ORM)  
> **Related Documents:**  
> * 📄 [V1 MVP Technical Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [Documentation Regulations: Rule/documentation-rules.md](file:///F:/Идеи%20и%20MVP/Rule/documentation-rules.md)  
> * 📄 [Security Requirements: security.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/security.md)  

---

## 1. Observability Architectural Manifesto

In V1 MVP, a strict policy of **Absolute Local Autonomy (Zero External Trackers)** is enforced:
* **0 Third-Party Analytics SDKs:** No background telemetry agents such as Firebase Crashlytics, Yandex Metrica, Google Analytics, or Sentry;
* **0 Outbound Network Traffic:** Strict compliance with 152-FZ and complete privacy protection for the baker's recipes;
* **Local Auditing & Diagnostics:** Application exceptions are logged strictly to the smartphone's internal circular buffer, exportable manually by the user when requesting technical support.

---

## 2. Local Diagnostics Buffer

```mermaid
flowchart TD
    subgraph Events ["Application Events"]
        E1["React Error Boundary"]
        E2["SQLite Transaction Error"]
        E3["Zod Validation Failure"]
    end

    subgraph Logger ["Local Logger (Circular Buffer)"]
        Buffer["In-Memory / Cache Ring Buffer:\nMax 100 Recent Events\nAutomated FIFO Eviction"]
        Sanitize["Sanitization: Strip PII\n(Names, Phones, Amounts)"]
    end

    subgraph Support ["User Support"]
        Export["Button in Settings:\n«Экспорт отчета диагностики»"]
        Share["expo-sharing -> Dispatch file\nbakecost-diagnostics.txt to Developer"]
    end

    Events --> Logger
    Buffer --> Sanitize --> Export --> Share
```

### 2.1. Circular Buffer Structure
* Logs are accumulated in application memory and periodically flushed to private storage at `${FileSystem.cacheDirectory}diagnostics.log`.
* **Buffer Capacity:** strictly the **100 most recent events**. Older records are evicted using FIFO rotation.
* **Log Entry Schema:**
  ```json
  {
    "timestamp": "2026-10-07T12:30:15.120Z",
    "level": "ERROR",
    "category": "CALCULATION_ENGINE",
    "message": "Division by zero intercepted in margin calculation",
    "stack": "Error: ... at calculateRetailPrice (...)",
    "app_version": "1.0.0",
    "android_api": 34
  }
  ```

### 2.2. Log Sanitization (Privacy Safeguards)
* The logger strictly redacts personally identifiable information (PII): customer phone numbers, client names, and confidential recipe names are replaced with `[REDACTED]`.
* Only execution errors, stack traces, SQLite error codes, and JSON dump validation errors are preserved.

### 2.3. «Отправить диагностику» in Settings
* Pastry chefs can generate `bakecost-diagnostics.txt` in a single tap and share it directly to customer support via Telegram or WhatsApp.

---

## 3. Code Quality Standards & Architectural Modularity

1. **Strict TypeScript Typing (TypeScript Strict Mode):**
   * The `tsconfig.json` compiler flags enforce `"strict": true`, `"noImplicitAny": true`, `"strictNullChecks": true`.
   * The `any` type is completely prohibited in the mathematical food-costing calculation core.
2. **Decoupling Business Logic from UI (Clean Architecture):**
   * All mathematical formulas (baking shrinkage, dome trimming, Pan Scaler geometry scaling, NPD taxes) are housed as pure deterministic functions in `src/core/calculations/`.
   * React Native UI components handle layout exclusively and call pure functions without side effects.
3. **Documentation Standard («One File — One Entity»):**
   * Adherence to [documentation-rules.md](file:///F:/Идеи%20и%20MVP/Rule/documentation-rules.md).
   * Every database table, screen, and feature is captured in atomic markdown files formatted in `kebab-case.md`.

---

## 4. Database Migration Management (Drizzle Kit)

```mermaid
flowchart LR
    Schema["Drizzle Schemas\n(schema.ts)"] --> Gen["drizzle-kit generate"]
    Gen --> Migration["Versioned SQL Migrations:\n0000_initial_v1.sql\n0001_add_indexes.sql"]
    Migration --> Runner["Expo SQLite Migration Runner\n(Auto-applied on boot)"]
```

1. **Schema Versioning:**
   * All database schema alterations are generated via `drizzle-kit` as sequentially ordered SQL migration files.
   * Direct manual runtime DDL modifications are prohibited.
2. **Migration Atomicity:**
   * Migrations are executed within an atomic transaction on application boot.
   * If a migration fails, the transaction rolls back and the app starts with the previous stable schema version.

---

## 5. Build Engineering & Release Budgets

| Build Metric | Budget / Target Threshold | Verification Method |
| :--- | :---: | :--- |
| **Release APK Size** | $\le 35$ MB | Enable R8 / ProGuard code shrinking in `android/app/build.gradle` |
| **EAS Build Cold Compile Time** | $\le 8$ minutes | Cache Gradle and NPM dependencies in Expo Cloud |
| **Math Core Test Coverage** | $\ge 95\%$ | Jest unit test suites for all food-costing formulas and sliders |
| **Zero Vulnerabilities in Dependencies** | 0 High / Critical | Weekly `npm audit` scans |
