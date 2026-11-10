# Non-Functional Requirements Registry (NFR): «BakeCost Pro» (V1 MVP Architecture)

> **Status:** ✅ Approved V1 MVP NFR Specification  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements (V1 MVP)  
> **Target Platform:** Android Mobile App (React Native / Expo SDK 52+, 100% Offline-First)  
> **Related Documents:**  
> * 📄 [V1 MVP Concept: Marketing/Idea/idea-concept.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Idea/idea-concept.md)  
> * 📄 [V1 MVP Technical Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [V1 MVP Database Schema: Develop/Data Base/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Data%20Base/README.md)  
> * 📄 [Core Features Registry: Features/README.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/README.md)  
> * 📄 [V1 MVP Screens Map: Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md)  

---

## 1. V1 MVP NFR Architectural Overview

The Non-Functional Requirements (NFR) for version **V1 MVP** establish engineering standards for quality, speed, fault tolerance, and kitchen ergonomics for the initial autonomous release of **BakeCost Pro**.

The primary objective is to guarantee seamless calculator operation under demanding kitchen conditions (flour-dusted hands, gloves, steam, extreme rush) on budget Android smartphones with zero server expenses ($0/month) and complete data sovereignty for the pastry chef.

```mermaid
flowchart TD
    NFR["Non-Functional Requirements Registry (NFR V1 MVP)"]
    NFR --> SEC["1. Security\nsecurity.md\n(Sandbox isolation, 0 trackers, EXIF strip)"]
    NFR --> PERF["2. Performance\nperformance.md\n(Cold start <800 ms, cascade <35 ms, 60 FPS)"]
    NFR --> REL["3. Reliability\nreliability.md\n(WAL mode, Crash-free >=99.8%, ACID)"]
    NFR --> DATA["4. Data Constraints\ndata-constraints.md\n(Free vs PRO quotas, Zod, <350 KB photos)"]
    NFR --> ERGO["5. Kitchen Ergonomics\nusability-and-ergonomics.md\n(Touch >=48dp, Keep-Awake, Haptics)"]
    NFR --> COMP["6. Compatibility\ncompatibility-and-scalability.md\n(Android 8.0+, migration bridge)"]
    NFR --> MAINT["7. Maintainability\nmaintainability-and-observability.md\n(TypeScript Strict, Drizzle Kit, crash logger)"]
```

---

## 2. NFR V1 MVP Master Registry

In compliance with [documentation-rules.md](file:///F:/Идеи%20и%20MVP/Rule/documentation-rules.md), each requirement category is recorded in an atomic specification file:

| # | Specification File | NFR Category | Core Architectural Focus |
|:---:|:---|:---|:---|
| **01** | [security.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/security.md) | **Security & Data Protection** | Zero-Backend, Android sandbox isolation, GPS/EXIF sanitization from dessert photos, prime cost isolation in customer quotes, SBP QR protection |
| **02** | [performance.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/performance.md) | **Performance & Resource Utilization** | Cold start $<800$ ms, cascading recalculation $<35$ ms, PNG quote card render $<280$ ms, RAM footprint $\le 120$ MB, 60 FPS animations |
| **03** | [reliability.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/reliability.md) | **Reliability & Fault Tolerance** | Crash-free sessions $\ge 99.8\%$, WAL journal mode, data protection during abrupt power loss, pre-restore database backup snapshots |
| **04** | [data-constraints.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/data-constraints.md) | **Data Constraints & Storage** | Free tier limits (up to 20 ingredients, up to 5 desserts) vs PRO (unlimited), runtime Zod validation, photo compression $\le 350$ KB, automated cache eviction |
| **05** | [usability-and-ergonomics.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/usability-and-ergonomics.md) | **Kitchen Ergonomics («Kitchen Guard»)** | Touch targets $\ge 48 \times 48$ dp (core actions $\ge 56 \times 56$ dp), Always-On screen wake lock (Keep-Awake), custom NumPad, tactile haptics |
| **06** | [compatibility-and-scalability.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/compatibility-and-scalability.md) | **Compatibility & Scalability** | Android 8.0+ (API 26..35), screen sizes 4.7"..8.5", scaling up to 500 ingredients and 2000 orders, migration bridge to AI Docs |
| **07** | [maintainability-and-observability.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Non-functional-Requirements/maintainability-and-observability.md) | **Maintainability & Monitoring** | Zero-tracking privacy policy, local 100-event ring-buffer crash logger, diagnostic exports, Drizzle Kit schema migrations |

---

## 3. Verification Criteria Matrix for V1 MVP

| NFR Area | Benchmark Metric | Verification Method | Status |
| :--- | :--- | :--- | :---: |
| **App Startup** | Cold Start $\le 800$ ms, Warm $\le 200$ ms | Android Studio Profiler on baseline Redmi 9A | ✅ Approved |
| **Dessert Calculator** | Cascading recalculation across 50 items $\le 35$ ms | Jest benchmark in React Native Hermes runtime | ✅ Approved |
| **Memory (RAM)** | Peak consumption $\le 120$ MB | Continuous rendering test of 20 PNG quote cards | ✅ Approved |
| **Kitchen Touch Targets** | Buttons $\ge 56$ dp, inter-element spacing $\ge 12$ dp | NativeWind Tailwind markup and layout audit | ✅ Approved |
| **Screen Wake Lock** | Display remains illuminated throughout preparation | Lifecycle test of `expo-keep-awake` | ✅ Approved |
| **Database Integrity** | 0 corrupt transactions during power drop | Power interruption stress test via `kill -9` during write | ✅ Approved |
| **Billing Resilience** | 72-hour offline Grace Period on RuStore timeout | Network disconnection simulation with active PRO license | ✅ Approved |
| **Photo Privacy** | 0 GPS coordinates in exported quote image | EXIF analysis via `exiftool` following `expo-image-manipulator` | ✅ Approved |
| **Cache Cleanup** | 0 bytes leftover temporary PNG files after dispatch | Inspection of `${FileSystem.cacheDirectory}` after sharing | ✅ Approved |
| **UI Debounce Protection** | 300 ms debounce on calculation action triggers | Multi-tap touch event stress test | ✅ Approved |
| **Distribution Footprint** | APK size $\le 35$ MB | Artifact size audit of EAS Build RuStore release | ✅ Approved |
| **Server Costs** | **0.00 ₽ / month** ($0 Backend) | Architectural audit verifying zero external API calls | ✅ Approved |
