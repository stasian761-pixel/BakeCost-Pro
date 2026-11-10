# Engineering Development (Develop): «BakeCost Pro»

> **Status:** ✅ Approved Technical Documentation  
> **Updated:** October 2026  
> **Section:** Develop (AI Docs)  
> **Purpose:** Comprehensive technical documentation suite defining technology stack, storage architecture, relational SQLite database schema, non-functional requirements (NFR), and issue tracker.

---

## 1. Technical Section Overview

The **Develop** section forms the engineering foundation of the application. The system is designed following the **Serverless Offline-First / Zero-Backend** paradigm:
1. All dessert food costing calculations, raw material unit conversions, and order scheduling execute locally on the pastry chef's smartphone via embedded SQLite with zero network latency.
2. Data synchronization and disaster-recovery backups leverage Cloudflare serverless infrastructure (Workers + R2 Object Storage) with zero ongoing baseline costs ($0/month).
3. Built on a fully strictly typed stack using TypeScript, React Native (Expo SDK 52+), and Drizzle ORM.

---

## 2. Directory Map and Core Files

| Entity | Type | Link | Description and Purpose |
| :--- | :---: | :--- | :--- |
| **Stack.md** | 📄 File | [Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md) | Approved technology stack: Expo SDK 52+, Expo Router v4, NativeWind v4, Expo SQLite, Drizzle ORM, Zustand, MMKV, community sliders, ViewShot PNG, SBP QR, On-Device OCR, STT/TTS, S3 Cloud Backup, write-excel-file. |
| **api** | 📁 Folder | [api/](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/api/README.md) | API interface specifications: DAL facade, S3/R2 cloud backup, billing, SBP QR, and receipt OCR sync. |
| **Architecture** | 📁 Folder | [Architecture/](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Architecture/README.md) | Offline-First storage architecture, S3/R2 cloud backup with AES-256-GCM client-side encryption, and Serverless Key Vault. |
| **Data Base** | 📁 Folder | [Data Base/](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/README.md) | Relational database schema: 18 tables, Mermaid ER diagrams, Drizzle topological migration order, and per-entity specifications. |
| **Issues** | 📁 Folder | [Issues/](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Issues/README.md) | Centralized hub logging and prioritizing technical issues, known bugs, and ecosystem bottlenecks. |
| **Non-functional-Requirements** | 📁 Folder | [Non-functional-Requirements/](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Non-functional-Requirements/README.md) | Registry of 7 Non-Functional Requirements (NFR) specifications: security, performance, reliability, data constraints, Kitchen UX, compatibility, and observability. |

---

## 3. Directory Navigation Tree

```
F:\Идеи и MVP\AI Docs\Develop/
├── README.md                           # This navigation index
├── Stack.md                            # Technology stack and library rationale
├── api/                                # API specifications and service facades
│   └── README.md                       # API registry
├── Architecture/                       # System architecture
│   ├── README.md                       # Architecture subsection index
│   ├── offline-sync-s3-backup.md       # Offline-First, S3 backup, and client encryption spec
│   └── offline-sync-s3-backup-en.md    # Storage Architecture Specification (EN)
├── Data Base/                          # Relational database schema
│   ├── README.md                       # General database spec and ER diagrams
│   └── 01-users.md ... 18-*.md         # Per-table specifications (Drizzle schemas)
├── Issues/                             # Issue and defect registry
│   └── README.md                       # Defect log and known bugs
└── Non-functional-Requirements/      # Quality standard specifications (NFR)
    ├── README.md                       # Summary NFR matrix and verification table
    ├── security.md                     # Data protection and privacy (152-FZ, AES-256)
    ├── performance.md                  # Latency metrics (cold start <800 ms, cascade <35 ms)
    ├── reliability.md                  # Fault tolerance and background timers
    ├── data-constraints.md             # Storage capacity, limits, and quotas
    ├── usability-and-ergonomics.md     # Kitchen First ergonomics
    ├── compatibility-and-scalability.md# Android/iOS support and scalability
    └── maintainability-and-observability.md # Testing and Zero-PII telemetry
```
