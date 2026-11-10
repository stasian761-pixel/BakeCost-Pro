# Compatibility and Scalability Requirements: «BakeCost Pro» (Full Ecosystem)

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platforms:** Cross-platform mobile app Android (RuStore / Google Play) and iOS (App Store) + Cloudflare Workers / R2  
> **Related Documents:**  
> * 📄 [Technology Stack: Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [Cloud Backup Architecture: Develop/Architecture/offline-sync-s3-backup.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Architecture/offline-sync-s3-backup.md)  
> * 📄 [Database Schema: Develop/Data Base/README.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/README.md)  
> * 📄 [Security Requirements: security.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Non-functional-Requirements/security.md)  

---

## 1. Cross-Platform Architectural Context

The target **BakeCost Pro** ecosystem is architected for simultaneous deployment across two primary mobile ecosystems: **Android** (the dominant platform among pastry chefs across Russian regions) and **iOS** (heavily utilized in the artisan custom cake tier across Moscow and Saint Petersburg), as well as kitchen tablets (iPad / Android Tablets) and foldable devices (Foldables).

---

## 2. Mobile Platform Compatibility Matrix

```mermaid
flowchart TD
    subgraph Mobile ["Mobile Clients (Expo SDK 52+ New Architecture)"]
        Android["Android 8.0+ (API 26..35)\nRuStore Billing / Google Play"]
        iOS["iOS 15.0+ (iPhone & iPad)\nStoreKit 2 / RevenueCat"]
    end
    subgraph FormFactors ["Form Factors"]
        Phones["Smartphones (4.7 – 6.8 inches)"]
        Foldables["Foldable Devices (Foldables)"]
        Tablets["Tablets (iPad / Android 10+ inches)\nDual-Pane Master-Detail UI"]
    end
    Mobile --> FormFactors
```

| Platform / Environment | Minimum Version | Target Version | Distribution Channels |
| :--- | :---: | :---: | :--- |
| **Android** | Android 8.0 (API 26) | Android 14 (API 34) / 15 (API 35) | RuStore (priority for Russia), Google Play |
| **iOS** | iOS 15.0 | iOS 18+ | Apple App Store (Russia and Global) |
| **Tablets (iPad / Android)** | iPadOS 15.0 / Android 9.0 | Current OS releases | App Store / RuStore |
| **Foldables** | API 30+ (Android Foldables) | API 34 | Dynamic viewport rearrangement on unfold |

---

## 3. Tablet Responsiveness and Dual-Pane Kitchen Layout

On tablets (screen diagonal $\ge 10$ inches), the mobile UI automatically adapts to a specialized split mode (**Master-Detail Kitchen Split**):

```mermaid
flowchart LR
    subgraph Tablet ["Pastry Chef Tablet (Dual-Pane Mode)"]
        Left["Left Column (35% width):\n• Dessert Catalog\n• Ingredients Inventory\n• Deadline Calendar"]
        Right["Right Column (65% width):\n• Active Dessert Calculator\n• Layer-by-Layer Assembly\n• PNG Quote Preview & SBP QR"]
    end
```

* **Kitchen Advantage:** The pastry chef concurrently views the daily order queue alongside the active tech card without switching views.

---

## 4. Serverless Edge Scalability ($0/month)

```mermaid
flowchart LR
    Users["1,000 – 10,000 Confectioners"] --> DNS["Cloudflare Anycast DNS"]
    DNS --> Workers["Cloudflare Workers (Edge)\n300+ Edge Locations Worldwide\nInstant Autoscaling"]
    Workers --> R2["Cloudflare R2 Storage\nS3-Compatible Object Storage\nZero Egress Fees ($0 egress)"]
```

1. **Serverless Autoscaling:**
   * Cloudflare Workers run within lightweight V8 isolates. The architecture requires no dedicated server provisioning or Kubernetes infrastructure.
   * Seasonal traffic peaks (International Women's Day on March 8, Knowledge Day on September 1, New Year) are absorbed automatically with zero cold-start delay.
2. **Free Tier Financial Profile ($0/month):**
   * **Cloudflare Workers:** 100,000 free requests per day (3,000,000 requests monthly);
   * **Cloudflare R2:** 10 GB free object storage monthly with unlimited zero-egress data transfer;
   * Cloud backup synchronization incurs $0 in operational costs up to **500–1,000 paying subscribers**.

---

## 5. Multi-Platform Billing and Monetization

The `SubscriptionService` architectural facade encapsulates interactions across payment providers:

| Market / Platform | Payment Engine | Supported Payment Methods |
| :--- | :--- | :--- |
| **Android (Russia)** | `react-native-rustore-billing` | Fast Payment System (СБП), Mir / Visa / Mastercard issued by Russian banks, carrier mobile billing |
| **iOS (Russia & CIS)** | Apple StoreKit 2 (`react-native-iap` / RevenueCat) | Mobile operator balance (МТС, Beeline), App Store gift cards |
| **iOS / Android (Global)** | StoreKit 2 + Google Play Billing | International credit/debit cards, Apple Pay, Google Pay |

---

## 6. Internationalization and Localization Readiness (i18n Readiness)

While the initial launch targets Russian-speaking culinary markets in Russia and the CIS, the codebase is structured for internationalization:
* **Currency Formatting:** Dynamic currency symbol selection (`₽`, `₸`, `Br`, `$`, `€`) in bakery settings;
* **Unit Systems:** Metric units (g, kg, ml, l, cm) with conversion readiness for imperial units (oz, lb, fl oz, inches);
* **Date Localization:** The `dayjs` utility featuring modular locale packages (`ru`, `en`, `kk`).

---

## 7. Background Task Queues and Load Coalescing

1. **Client-Side Sync Queue:**
   * All cloud backup events enter a local FIFO queue (Concurrency = 1).
   * **Task Coalescing (Drop Outdated):** If an offline confectioner executes multiple edits (e.g. updating 5 ingredient prices over 10 minutes), 5 separate files are not enqueued. When internet connectivity returns, strictly **one final consolidated database snapshot** is dispatched (`drop outdated tasks`).
2. **Backpressure and Rate Limiting (HTTP 429):**
   * Upon receiving `429 Too Many Requests` from Cloudflare Workers, the client parses the `Retry-After` header and halts synchronization for the specified delay.
   * Client-side debouncing limits backups to at most 1 upload per 5-minute interval during active calculator sessions.

---

## 8. FinOps External Service Cost Breakdown (Cost per User)

The ecosystem is architected around **minimal marginal expansion expense**:

| Subsystem / Service | Provider | Pricing Tier | Monthly Cost per Active User |
| :--- | :--- | :--- | :---: |
| **Edge API Compute** | Cloudflare Workers | 100,000 free req/day ($0) | **0.00 ₽** (up to 1,000 MAU) / $\approx 0.05$ ₽ at scale |
| **Backup Storage** | Cloudflare R2 | 10 GB free, Zero Egress | **0.00 ₽** (up to 2,000 MAU) / $\approx 0.10$ ₽ at scale |
| **On-Device AI (OCR & Voice)** | Google ML Kit / Apple Vision | Mobile device silicon | **0.00 ₽** always |
| **Recovery OTP Delivery** | Cloudflare MailChannels / Resend | Free Email tier (3,000 emails/mo) | **0.00 ₽** |
| **TOTAL Infrastructure Overhead** | — | — | **0.00 ₽** initially ($\le 0.50$ ₽ at 5,000 MAU) |
