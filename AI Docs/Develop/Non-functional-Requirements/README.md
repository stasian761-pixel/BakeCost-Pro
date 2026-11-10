# Non-Functional Requirements (NFR) Registry: «BakeCost Pro» (Target Architecture)

> **Status:** ✅ Approved Full Ecosystem NFR Specification  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements (Target Ecosystem)  
> **Target Platforms:** Cross-platform mobile app Android (RuStore / Google Play) and iOS (App Store) + Serverless Edge (Cloudflare Workers / Cloudflare R2 Storage)  
> **Related Documents:**  
> * 📄 [Product Concept: Marketing/Idea/idea-concept.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Idea/idea-concept.md)  
> * 📄 [Technology Stack: Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [Database Schema: Develop/Data Base/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/README.md)  
> * 📄 [Cloud Backup Architecture: Develop/Architecture/offline-sync-s3-backup.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)  
> * 📄 [Features Registry: Features/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/README.md)  
> * 📄 [Application Screens Map: Screens/Readme.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md)  

---

## 1. Target Ecosystem NFR Architectural Overview

The non-functional requirements (NFR) of the target **BakeCost Pro** ecosystem govern application quality, resilience, and security during scaling into a complete mobile assistant for confectioners, featuring encrypted S3 cloud backups, on-device AI capabilities, and cross-platform support across Android and iOS.

```mermaid
flowchart TD
    NFR["Non-Functional Requirements Registry (Target Architecture)"]
    NFR --> SEC["1. Security\nsecurity.md\n(AES-256-GCM S3, SecureStore, 152-FZ, QR)"]
    NFR --> PERF["2. Performance\nperformance.md\n(OCR <=2.0s, STT <=300ms, FTS5 <=15ms)"]
    NFR --> REL["3. Reliability\nreliability.md\n(Crash-free >=99.9%, S3 Retry, Timers)"]
    NFR --> DATA["4. Data Constraints\ndata-constraints.md\n(Up to 50k orders, S3 <=15MB, Zero Disk Audio)"]
    NFR --> ERGO["5. Kitchen Ergonomics\nusability-and-ergonomics.md\n(Hands-Free STT/TTS, Tablet Master-Detail)"]
    NFR --> COMP["6. Compatibility\ncompatibility-and-scalability.md\n(Android 8+, iOS 15+, Edge $0/mo)"]
    NFR --> MAINT["7. Maintainability\nmaintainability-and-observability.md\n(ai_telemetry_logs, Jest >=95%, EAS CI/CD)"]
```

---

## 2. Target Architecture NFR Document Master Registry

All specifications are modularized in accordance with the fundamental architectural rule [documentation-rules.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Rule/documentation-rules.md) ("One file — one topic/entity"):

| # | Specification File | NFR Domain | Key Requirements and Metrics |
|:---:|:---|:---|:---|
| **01** | [security.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/security.md) | **Security and Cryptography** | Zero-Knowledge client-side database snapshot encryption (AES-256-GCM), hardware enclave `expo-secure-store`, private Cloudflare R2 bucket, EXIF/GPS scrubbing from dessert photos, SBP QR spoofing protection, 152-FZ and GDPR compliance |
| **02** | [performance.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/performance.md) | **Performance and Resource Usage** | Cold start $<800$ ms, On-Device receipt OCR $\le 2.0$ s, Fuse.js fuzzy matching $\le 2$ ms, voice command parsing $\le 300$ ms, FTS5 CRM search $\le 15$ ms, cascade recalculation $\le 35$ ms, RAM footprint $\le 160$ MB |
| **03** | [reliability.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/reliability.md) | **Reliability and Fault Tolerance** | Crash-free sessions $\ge 99.9\%$, 100% offline local engine autonomy, exponential retry for S3 uploads, background kitchen timers via `expo-notifications`, 72-hour subscription offline grace period |
| **04** | [data-constraints.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/data-constraints.md) | **Data Constraints and Storage** | Capacity for up to 50,000 orders and 10,000 CRM clients, maximum S3 snapshot size $\le 15$ MB, 5-copy / 30-day rotation in Cloudflare R2, up to 5 photos per dessert ($\le 350$ KB), 0 disk bytes for voice audio streams |
| **05** | [usability-and-ergonomics.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/usability-and-ergonomics.md) | **Kitchen Ergonomics («Kitchen-First UX»)** | Hands-Free voice control with recognition in mixer background noise ($\ge 12$ dB SNR), floating $64 \times 64$ dp microphone widget, 1.5-meter distance readability (font size $\ge 28$ sp), dual-mode deadline calendar |
| **06** | [compatibility-and-scalability.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/compatibility-and-scalability.md) | **Compatibility and Scalability** | Android 8.0+ and iOS 15.0+, iPad / Android tablets with dual-pane Master-Detail layout, serverless autoscaling on Cloudflare Workers ($0/mo base tier), multi-billing via RuStore + StoreKit 2 |
| **07** | [maintainability-and-observability.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/maintainability-and-observability.md) | **Maintainability and Observability** | Local neural network performance ledger `ai_telemetry_logs`, Zero-PII Cloudflare Workers logging, 95% Jest test coverage, automated EAS Build CI/CD pipelines for Android and iOS |

---

## 3. Target Architecture Verification Criteria Matrix

| NFR Domain | Key Verification Metric | Verification Mechanism | Status |
| :--- | :--- | :--- | :---: |
| **On-Device Receipt OCR** | OCR parsing latency $\le 2.0$ s | Tested with real receipts from «Магнит», «Пятерочка», «Метро» | ✅ Approved |
| **CRM FTS5 Search** | Search across 10,000 contacts $\le 15$ ms | SQLite load benchmark on Android and iOS | ✅ Approved |
| **S3 Backup Encryption** | AES-256-GCM blob $\le 15$ MB in $\le 500$ ms | Cryptographic audit via WebCrypto API | ✅ Approved |
| **Kitchen Timers** | $100\%$ trigger rate with app in background/killed | Verification in Android Doze Mode and iOS Suspended states | ✅ Approved |
| **Server Costs** | **$0 / month** baseline infrastructure overhead | Quota auditing in Cloudflare Workers (100k req/day) and R2 (10 GB) | ✅ Approved |
| **Photo Privacy** | Complete removal of GPS geolocation tags | Automated metadata checker upon quote export | ✅ Approved |
| **Stability (Crash-Free)** | $\ge 99.9\%$ crash-free sessions | Release build monitoring in RuStore Console and App Store Connect | ✅ Approved |
| **S3 Resilience** | 3 retry attempts + 30s timeout + upload debouncing | Network Link Conditioner packet drop emulation | ✅ Approved |
| **OTP Delivery** | 0 ₽ cost (Email via Cloudflare MailChannels / Resend) | Verification of delivery and 10-minute TTL in Cloudflare KV | ✅ Approved |
| **Receipt Temp Files Cleanup** | 0 bytes retained after OCR completion | Inspection of `${FileSystem.cacheDirectory}` after scan | ✅ Approved |
| **API Security Headers** | HSTS, nosniff, DENY frame-options, CORS | Header validation on Cloudflare Workers responses via curl | ✅ Approved |
| **Tablet Layout** | Dual-pane Master-Detail mode on screens $\ge 10"$ | Verified on iPad 11" and Samsung Galaxy Tab S9 emulators | ✅ Approved |
