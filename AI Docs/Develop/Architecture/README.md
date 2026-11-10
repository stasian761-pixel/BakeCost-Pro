# Storage & Cloud Sync Architecture (Architecture): «BakeCost Pro»

> **Status:** ✅ Approved Architectural Specification  
> **Updated:** October 2026  
> **Section:** Develop / Architecture (AI Docs)  
> **Related Screens:** [Screen 7.2 («Резервное копирование и облачный бэкап S3»)](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/cloud-backup-screen.md), [Screen 7.1 («Настройки кондитерской»)](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> **Related Features:** [F-085](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-085-instant-cloud-s3-backup.md), [F-086](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-086-scheduled-cloud-backup-pro-guard.md), [F-087](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-087-cloud-snapshots-rollback-pre-restore-guard.md), [F-088](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-088-offline-local-db-export-document-picker-restore.md), [F-089](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-089-zero-knowledge-encryption-hardware-key-security.md)  
> **Purpose:** Detailed documentation of the Zero-Backend / Serverless Offline-First paradigm, SQLite database backup mechanisms into Cloudflare R2, and client-side cryptographic security.

---

## 1. Architectural Context

**BakeCost Pro** strictly foregoes expensive traditional database backend servers. All cost calculations and inventory management execute locally on the user's mobile device.

Core architectural engineering choices:
1. **100% Offline-First:** Local SQLite database in WAL mode on the pastry chef's device serves as the single primary source of truth.
2. **Zero Server Maintenance Cost ($0/month):** Cloudflare Workers (100k free requests/day) + Cloudflare R2 Object Storage (10 GB free tier, $0 egress fees).
3. **Client-Side AES-256-GCM Encryption:** Database snapshots are encrypted on-device using a master key isolated inside the hardware security enclave (Android KeyStore / iOS Keychain).
4. **Data Loss Guard (Pre-Restore Snapshot):** Prior to each database rollback or restore, an atomic `emergency-pre-restore.db.gz` local snapshot is captured, enabling 1-tap undo rollback.
5. **Serverless Key Vault:** Master key recovery upon device replacement via verified OTP without requiring memorization of mnemonic seed phrases.

---

## 2. Directory Content

| Document | Link | Description |
| :--- | :--- | :--- |
| **offline-sync-s3-backup.md** | [offline-sync-s3-backup.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md) | Comprehensive engineering specification: offline storage, `VACUUM INTO` execution, `gzip` streaming, `WebCrypto API` encryption, Cloudflare R2 snapshot rotation, and Cloudflare Worker endpoints. |
| **offline-sync-s3-backup.md** | [offline-sync-s3-backup.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md) | Storage, Cloud S3 Backup & Serverless Key Vault Architecture Specification in English. |
