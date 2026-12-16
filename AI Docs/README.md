# BakeCost Pro: Comprehensive Project Documentation Base (AI Docs)

> **Status:** ✅ Approved General Ecosystem Knowledge Base  
> **Updated:** October 2026  
> **Section:** Root Documentation Directory (`AI Docs`)  
> **Maintenance Protocol:** [documentation-rules.md](file:///F:/Идеи%20и%20MVP/Правила%20и%20скилы/Rule/documentation-rules.md)  
> **Purpose:** Single source of truth for the complete target ecosystem of the «BakeCost Pro» mobile app (all 100 features, 21 screens, architecture, marketing, design system, and expansion patch plans).

---

## 1. About the BakeCost Pro Project

**BakeCost Pro** is a specialized mobile assistant and dessert food costing engine designed for home pastry chefs, craft chocolatiers, and micro-bakeries.

Core system principles:
* **Kitchen First UX:** Interface optimized for harsh culinary conditions (flour dust, butter grease, wet fingers, rush) with large touch targets ($\ge 48$ dp), Always-On display wake lock, and "Hands-Free" voice control.
* **100% Offline-First:** Local execution powered by SQLite with zero network latency ($\le 35$ ms cascading recipe repricing) and secure cloud backup support to Cloudflare R2 / S3.
* **Margin Protection from Inflation:** Instant single-click cascading repricing across the entire dessert showcase whenever any raw material purchase price updates in «Кладовая».
* **Hidden Culinary Loss Tracking:** Embedded accounting for oven shrinkage (+10%), sponge crown trimming (+12%), packaging bundles (280 ₽), and baker hourly wages («В карман»).

---

## 2. Directory Structure of AI Docs

The catalog is strictly structured by domain of responsibility adhering to "One entity — one file" principles and strict separation of development from marketing:

| Section | Directory / Link | Description and Purpose |
| :--- | :--- | :--- |
| **Design** | 🎨 [Design/](file:///F:/Идеи%20и%20MVP/AI%20Docs/Design/Readme.md) | «Frosted Kitchen Ledger» (Serene UI) design system, OKLCH tokens, components, and design specifications across all 21 screens. |
| **Development** | 🛠️ [Develop/](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/README.md) | Expo 52+ technical stack, S3 serverless backup, SQLite database schema (18 tables), NFRs, and bug tracker. |
| **Features (PRD)** | ⚡ [Features/](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/README.md) | Full registry of 100 atomic feature specifications (F-001 — F-100) with User Stories and Acceptance Criteria (AC). |
| **Marketing** | 📈 [Marketing/](file:///F:/Идеи%20и%20MVP/AI%20Docs/Marketing/README.md) | Ideal customer profile (ICP), product concept, unit economics, Russian market research, and baker pain point mapping. |
| **Screens** | 📱 [Screens/](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/Readme.md) | Expo Router navigation architecture, master screen map, and detailed interface specifications with ASCII layouts. |
| **Patch Plans** | 🧩 [Task new patch/](file:///F:/Идеи%20и%20MVP/AI%20Docs/Task%20new%20patch/README.md) | Expansion roadmap v0.2–v0.5 following VKP/IFR methodology, FNS/OFD receipt sync, kitchen timers, and onboarding optimizations. |
| **Rules** | 📜 [Rules/](file:///F:/Идеи%20и%20MVP/AI%20Docs/Rules/README.md) | Общие правила взаимодействия, регламент фактчекинга (Zero Hallucination), простые объяснения и стандарты разработки. |

---

## 3. Subsection Navigation Map

```
F:\Идеи и MVP\AI Docs/
├── Design/                         # Serene UI standards and screen designs
│   ├── Readme.md                   # Design system master manifest and 21 screen registry
│   └── *-design.md                 # 21 screen design specification files
├── Develop/                        # Engineering documentation
│   ├── README.md                   # Technical section index
│   ├── Stack.md                    # Approved application technology stack
│   ├── Architecture/               # Offline storage & Cloudflare R2 / S3 backup architecture
│   ├── Data Base/                  # Expo SQLite + Drizzle ORM database schema (18 entities)
│   ├── Issues/                     # Issue tracker and known defects
│   └── Non-functional-Requirements/ # Non-functional requirements (NFR: security, speed, ergonomics)
├── Features/                       # Product features (PRD)
│   ├── README.md                   # Master matrix of 100 application features
│   ├── F-001..F-100-*.md           # Detailed atomic feature specifications
│   └── voice-kitchen-assistant.md  # Voice kitchen assistant USP
├── Marketing/                      # Market research
│   ├── README.md                   # Marketing documentation index
│   ├── Customer profile/           # Ideal customer profiles (ICP, Anna persona)
│   ├── Idea/                       # Product concept, USP, monetization, and tiers
│   ├── Market search/              # Hypothesis validation and Russian market customer reviews
│   └── Pain CA/                    # In-depth analysis of 6 target audience pains and hidden losses
├── Screens/                        # Navigation and application screens
│   ├── Readme.md                   # Expo Router master navigation map and screen catalog
│   └── *-screen.md                 # Specifications for all 21 screens with ASCII layouts
├── Rules/                          # Регламенты взаимодействия и стандарты разработки
│   ├── README.md                   # Реестр регламентов
│   └── general-rules.md            # Общие правила (Zero Hallucination, простые объяснения, фактчекинг)
└── Task new patch/                 # Expansion patch plans and roadmaps
    ├── README.md                   # Patch plan registry
    ├── advanced-vkp-features-patch-plan.md # Release roadmap v0.2–v0.5 (VKP 2.0 / IFR)
    ├── fns-ofd-receipt-sync-patch.md       # FNS/OFD receipt synchronization patch
    ├── kitchen-timers-live-activities-patch.md # Kitchen timers and background Live Activities
    ├── onboarding-optimizations-patch.md   # First-run onboarding funnel optimizations
    └── pantry-and-costing-alternatives-patch.md # Alternative raw material units and packaging patch
```

---

## 4. Relationship with Focus V1 MVP Scope

The directory [F:\Идеи и MVP\V1 MVP](file:///F:/Идеи%20и%20MVP/V1%20MVP/README.md) encapsulates the compact first release core:
* **Strictly 5 Kitchen UI screens** instead of 21 screens;
* **12 core features (VF-01 — VF-12)** instead of 100 features;
* **100% Zero-Auth** local launch under 800 ms;
* Assembly timeline: 3–5 days via AI agents for a 14-day field test with 15 pastry chefs;
* **External Alpha Club 15 Web Landing (`bakecost.ru`):** [alpha-landing-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/alpha-landing-design.md) ([Lovable mockup](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/routes/index.tsx)).
