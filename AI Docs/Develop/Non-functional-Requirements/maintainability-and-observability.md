# Maintainability, Observability, and Telemetry Requirements: «BakeCost Pro» (Full Ecosystem)

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platforms:** Cross-platform mobile app Android / iOS + Cloudflare Workers  
> **Related Documents:**  
> * 📄 [Technology Stack: Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [Database Schema: Develop/Data Base/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/README.md)  
> * 📄 [Documentation Regulations: Rule/documentation-rules.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Rule/documentation-rules.md)  
> * 📄 [Security Requirements: security.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/security.md)  

---

## 1. Observability and Telemetry Architectural Manifesto

The **BakeCost Pro** ecosystem implements a hybrid approach to observability:
1. **Strict Anonymity and 152-FZ / GDPR Compliance:** Custom recipe formulations, markup rates, and client records **never leave user hardware in unencrypted form**;
2. **Local AI/ML Model Quality Auditing:** Inference accuracy for receipt OCR and speech parsing is recorded within the local `ai_telemetry_logs` table;
3. **Serverless Edge Monitoring:** Cloudflare Workers health and latency metrics are tracked via native edge logging without operating dedicated Elastic/Prometheus clusters.

---

## 2. Local AI Telemetry (On-Device Model Quality Logging)

```mermaid
flowchart TD
    subgraph AI_Event ["On-Device AI Event"]
        OCR["Retail Store Receipt OCR"]
        Voice["Voice Assistant Kitchen Command"]
    end

    subgraph Logger ["Local Telemetry Engine"]
        Telemetry["Record to ai_telemetry_logs table:\n• feature_type ('ocr_scan' / 'voice_stt')\n• execution_time_ms\n• confidence_score\n• status ('success' / 'fallback')\n• error_code (Nullable)"]
        Sanitize["Complete exclusion of PII and recipe names"]
    end

    subgraph Diagnostics ["Support Diagnostics Export"]
        Report["Aggregated Recognition Accuracy Report"]
    end

    AI_Event --> Telemetry --> Sanitize --> Report
```

### 2.1. `ai_telemetry_logs` Record Structure
Each invocation of ML Kit OCR or the voice assistant is recorded in local SQLite:
```sql
CREATE TABLE ai_telemetry_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    feature_type TEXT NOT NULL, -- 'ocr_receipt_scan' | 'voice_command'
    model_name TEXT NOT NULL,   -- 'google_mlkit_v16' | 'apple_vision_v3'
    execution_time_ms INTEGER NOT NULL,
    confidence_score REAL,      -- from 0.0 to 1.0
    items_extracted_count INTEGER,
    status TEXT NOT NULL,       -- 'success' | 'low_confidence' | 'error'
    error_code TEXT,
    created_at TEXT NOT NULL
);
```

### 2.2. Privacy Protection
* Storing recognized receipt text, raw photos, audio buffers, or client names in logs is **strictly prohibited**.
* Only technical performance parameters are retained: execution latency in milliseconds, extracted item count, and model confidence scores.

---

## 3. Serverless Cloud Edge Analytics (Cloudflare Edge Analytics)

The Cloudflare Workers edge gateway tracks real-time performance indicators via native edge telemetry dashboards:
* **HTTP Status Code Distribution:** Ratio of 2xx (success), 4xx (validation errors / Rate Limit 429), and 5xx (gateway faults);
* **Latency Percentiles:** $p50 \le 30$ ms, $p95 \le 50$ ms, $p99 \le 120$ ms;
* **R2 Storage Load:** Frequency of Class A (Pre-Signed PUT) and Class B (Pre-Signed GET) operations;
* **Free Tier Quota Monitoring ($0/mo threshold):**
  - Alert triggered when daily request volume nears 80,000 (free tier threshold: 100,000 req/day);
  - Alert triggered when R2 storage bucket nears 8 GB (free tier threshold: 10 GB).

---

## 4. Codebase Quality and Modularity Standards (Maintainability)

1. **100% Strict Type Safety (Strict TypeScript):**
   * All Drizzle database schemas, API DTOs, and Zustand state models are strictly typed.
   * Zero tolerance for `any` or `@ts-ignore` in production code.
2. **Architectural Service Facades:**
   * Platform-specific integrations are decoupled through abstract interfaces:
     - `IOcrService` — abstracts Google ML Kit and Apple Vision;
     - `IVoiceService` — abstracts Android SpeechRecognizer and iOS SFSpeechRecognizer;
     - `ISubscriptionService` — abstracts RuStore Billing and RevenueCat.
3. **Core Mathematical Unit Testing (Jest):**
   * Unit test coverage for food costing algorithms, bake shrinkage, dome trimming, and Pan Scaler: **at least 95%**.
   * Automated test execution enforces clean builds before release packaging.

---

## 5. CI/CD Pipeline and Build Engineering

```mermaid
flowchart LR
    Push["Git Push to main"] --> Lint["ESLint + Prettier + TypeCheck"]
    Lint --> Tests["Jest Unit Tests (food-costing & formulas)"]
    Tests --> Build["Expo EAS Build (Cloud)"]
    Build --> Android["Android AAB / APK -> RuStore"]
    Build --> iOS["iOS IPA -> TestFlight / App Store"]
    Tests --> DeployWorker["Wrangler Deploy -> Cloudflare Worker"]
```

| CI/CD Parameter | Standard | Tooling |
| :--- | :--- | :--- |
| **Automated PR Validation** | Linting, type check, 100% test pass rate | GitHub Actions / Pre-commit hooks |
| **Android Client Build** | Production-optimized AAB / APK artifact | Expo Application Services (EAS Build) |
| **iOS Client Build** | Cloud-based IPA compilation without local Mac | EAS Build (iOS Profile) |
| **Serverless API Deployment** | Atomic zero-downtime deployment in $\le 10$ seconds | Cloudflare Wrangler CLI (`wrangler deploy`) |
| **Release Bundle Size** | $\le 45$ MB (including native ML Kit / Vision models) | R8 / ProGuard code shrinking |
