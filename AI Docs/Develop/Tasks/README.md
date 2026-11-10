# Реестр задач разработки (Tasks Registry): «BakeCost Pro» (AI Docs)

> **Статус:** Действующий реестр инженерных задач  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks (AI Docs)  
> **Назначение:** Полный каталог из 21 декомпозированной технической задачи реализации экосистемы BakeCost Pro (100 фичей F-001–F-100 и эволюционные релизы v0.2–v0.5)  
> **Основной план реализации:** [master-implementation-plan.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Plans/master-implementation-plan.md)

---

## 1. Архитектурная карта задач

```mermaid
flowchart TD
    subgraph S1 ["Этап 1: Архитектура, БД и Безопасность"]
        T01["Task 01: Core Architecture & Infra"]
        T02["Task 02: Full 18-Table SQLite Schema & FTS5"]
        T03["Task 03: Key Vault & Multi-Auth"]
    end

    subgraph S2 ["Этап 2: Онбординг"]
        T04["Task 04: Onboarding, Tour & Sandbox"]
    end

    subgraph S3 ["Этап 3: Кладовая и OCR"]
        T05["Task 05: Pantry Inventory & Cascading"]
        T06["Task 06: On-Device OCR & Fuzzy Matching"]
    end

    subgraph S4 ["Этап 4: Полуфабрикаты и Конструктор Десерта"]
        T07["Task 07: Sub-Recipes Matrix & Shrinkage"]
        T08["Task 08: Composite Costing Engine"]
        T09["Task 09: Media Gallery & Flavor Storyteller"]
    end

    subgraph S5 ["Этап 5: Кухонные инструменты и Голос"]
        T10["Task 10: Hands-Free Voice Assistant"]
        T11["Task 11: Pan Scaler & Conversions"]
        T12["Task 12: Kitchen UI & Timers"]
    end

    subgraph S6 ["Этап 6: Сметы и Логистика"]
        T13["Task 13: Max Graphic Quote Generator"]
        T14["Task 14: SBP Deposit & Logistics Engine"]
    end

    subgraph S7 ["Этап 7: Календарь и CRM"]
        T15["Task 15: Production Calendar & Lifecycle"]
        T16["Task 16: Client CRM & Retention Radar"]
        T17["Task 17: Allergen Passports & Preferences"]
    end

    subgraph S8 ["Этап 8: Облако, Отчеты и Монетизация"]
        T18["Task 18: Cloud S3 Backup & Recovery"]
        T19["Task 19: Excel/CSV Financial Export"]
        T20["Task 20: RuStore & In-App Monetization"]
    end

    subgraph S9 ["Этап 9: Эволюционные Патчи"]
        T21["Task 21: VKP Evolution Patches v0.2–v0.5"]
    end

    S1 --> S2 --> S3 --> S4 --> S5 --> S6 --> S7 --> S8 --> S9
```

---

## 2. Сводная таблица задач

| ID задачи | Файл спецификации | Покрываемые фичи | Целевые экраны | Ключевой стек и назначение |
| :---: | :--- | :---: | :---: | :--- |
| **Task 01** | [task-01-core-architecture-and-infrastructure.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-01-core-architecture-and-infrastructure.md) | Архитектура ядра | Все экраны | React Native Expo SDK 52+, Bridgeless, Cloudflare R2, MMKV |
| **Task 02** | [task-02-complete-database-schema-and-migrations.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-02-complete-database-schema-and-migrations.md) | Модели данных | Все экраны | 18 таблиц SQLite, Drizzle ORM, FTS5 virtual tables (<15 мс) |
| **Task 03** | [task-03-security-key-vault-and-multi-auth.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-03-security-key-vault-and-multi-auth.md) | F-001, F-089 | Screen 0.1, 7.2 | SecureStore, AES-256-GCM, Cloudflare Worker OTP Key Vault |
| **Task 04** | [task-04-onboarding-wizard-and-guided-tour.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-04-onboarding-wizard-and-guided-tour.md) | F-002, F-097–F-100 | Screen 0.1, 0.2, 0.3 | 4-шаговый мастер, промо-тур, Spotlight-подсветка, демо-песочница |
| **Task 05** | [task-05-pantry-inventory-and-cascading-repricing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-05-pantry-inventory-and-cascading-repricing.md) | F-023–F-032 | Screen 3.1, 3.2 | Кладовая сырья, автоконверсия ₽/г, радар инфляции, каскадный пересчет |
| **Task 06** | [task-06-autonomous-receipt-ocr-and-fast-entry.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-06-autonomous-receipt-ocr-and-fast-entry.md) | F-008, F-033–F-037 | Screen 3.3 | On-Device ML Kit / Vision OCR, нечеткий матчинг fuse.js, NumPad карусель |
| **Task 07** | [task-07-subrecipes-matrix-and-culinary-loss.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-07-subrecipes-matrix-and-culinary-loss.md) | F-004, F-019–F-021 | Screen 2.4, 2.5 | Реестр заготовок, упёк влаги +10%, срезка +12%, форкинг рецептур |
| **Task 08** | [task-08-composite-dessert-costing-engine.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-08-composite-dessert-costing-engine.md) | F-003, F-005–F-007, F-012, F-013, F-016–F-018 | Screen 2.1, 2.2 | Конструктор «Единый чек», слайдер маржи, налог НПД 4%/6%, буфер ±150 г |
| **Task 09** | [task-09-dessert-media-gallery-and-flavor-storyteller.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-09-dessert-media-gallery-and-flavor-storyteller.md) | F-014, F-015 | Screen 2.1, 2.3 | Галерея фото 1–5 шт, JPEG компрессия, Flavor Storyteller с диктовкой |
| **Task 10** | [task-10-hands-free-voice-assistant.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-10-hands-free-voice-assistant.md) | F-010, F-048–F-052, F-081 | Screen 5.1 | Голосовой ассистент, фильтрация шумов миксера, кухонный HUD 1.5м |
| **Task 11** | [task-11-pan-scaler-and-smart-conversions.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-11-pan-scaler-and-smart-conversions.md) | F-058–F-062 | Screen 5.3 | Pan Scaler (круг/квадрат), Smart Egg Converter, обратный скейлер |
| **Task 12** | [task-12-kitchen-ergonomics-and-parallel-timers.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-12-kitchen-ergonomics-and-parallel-timers.md) | F-012, F-022, F-080 | Все экраны | Keep-Awake, параллельные таймеры, громкий аудио-алерт, тач >=48dp |
| **Task 13** | [task-13-max-graphic-quote-generator.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-13-max-graphic-quote-generator.md) | F-053–F-057 | Screen 5.2 | Рендер PNG 4:5 (<280 мс), темы карточек, водяной знак / логотип PRO |
| **Task 14** | [task-14-sbp-deposit-and-logistics-engine.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-14-sbp-deposit-and-logistics-engine.md) | F-009, F-011, F-042 | Screen 4.2, 5.2, 7.1 | SBP QR 50% задаток, логистический движок (Самовывоз / Курьер) |
| **Task 15** | [task-15-production-calendar-and-order-lifecycle.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-15-production-calendar-and-order-lifecycle.md) | F-038–F-041, F-043–F-047 | Screen 4.1, 4.2 | Календарь (Timeline/Сетка), 8 статусов заказа, таймер обратного отсчета |
| **Task 16** | [task-16-client-crm-and-retention-radar.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-16-client-crm-and-retention-radar.md) | F-063–F-067, F-070, F-072, F-073, F-077, F-078 | Screen 6.1, 6.2, 6.3 | CRM на FTS5, Retention Radar с утренним пушем 09:00, расчет LTV |
| **Task 17** | [task-17-medical-allergen-passports-and-preferences.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-17-medical-allergen-passports-and-preferences.md) | F-068, F-069, F-071, F-074–F-076 | Screen 6.2, 6.3 | Паспорт 8 аллергенов с интерлоком, гастрономические табу, повтор заказа |
| **Task 18** | [task-18-cloud-s3-backup-and-disaster-recovery.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-18-cloud-s3-backup-and-disaster-recovery.md) | F-083, F-085–F-088 | Screen 7.2 | Cloudflare R2 бэкап, VACUUM INTO + gzip + AES-256, FIFO 5 копий |
| **Task 19** | [task-19-financial-reporting-excel-csv-export.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-19-financial-reporting-excel-csv-export.md) | F-079, F-080, F-082 | Screen 7.1 | Генерация .xlsx (~30 Кб) с налогом НПД, экспорт .csv UTF-8 BOM, профиль бренда |
| **Task 20** | [task-20-monetization-rustore-and-inapp-billing.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-20-monetization-rustore-and-inapp-billing.md) | F-084, F-090–F-096 | Screen 7.3 | Пейволл PRO, RuStore Billing + StoreKit 2, 7-дневный триал, возврат СБП |
| **Task 21** | [task-21-vkp-evolution-patches-v02-v05.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Tasks/task-21-vkp-evolution-patches-v02-v05.md) | Патчи v0.2–v0.5 | Все разделы | «Анти-заказ», «Конверты кондитера», Shopping List, Yield-менеджмент, Community cards |
