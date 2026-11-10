# Screen 7.1. Bakery Settings, Cost Presets & Profile Hub

> **Status:** Approved (Specification & UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens (Section 7: Settings, Backup & Monetization)  
> **Expo Router Route:** `app/(tabs)/settings.tsx` (Вкладка 5: «Настройки»)  
> **Purpose:** Central operational and economic configuration hub for the pastry business. Configures production cost parameters for the [Dessert Costing Calculator 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) (hourly labor rate, kitchen overhead percentage, tax rates), packaging kit presets, SBP instant payment details for the [Max Quote Generator 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md), voice assistant speech settings for the [Hands-Free Kitchen Terminal 5.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md), BakeCost PRO subscription status, and SQLite database storage management.

---

## 1. Business Context & Problem Statement

* **Centralized Bakery Economics:** Micro-bakers frequently overlook their personal labor hours, oven electricity, parchment paper consumption, mixer wear-and-tear, and taxes when calculating dessert prices, operating under an illusion of high profitability. Screen 7.1 establishes global operational constants that automatically cascade into all recipe formulas.
* **Standardized Packaging Expenses:** Pastry boxes, 3.2 mm heavy cake boards, satin ribbons, and kraft bags represent between $100$ and $350$ ₽ of the prime cost of every cake. Packaging preset bundles eliminate the repetitive chore of adding individual boxes and ribbons to each newly formulated dessert.
* **Streamlined Payment Details for Max Quotes (TF-2):** Fast Payment System (SBP) credentials (phone number, affiliated bank, recipient name) configured in the profile automatically populate into visual PNG quote cards and copyable text snippets, minimizing client payment friction.
* **Noisy Kitchen Voice Adaptation:** Pastry kitchens operate with high background noise (convection fans, exhaust hoods, planetary stand mixers). The settings hub allows the baker to calibrate speech recognition thresholds and TTS playback rates.

---

## 2. Kitchen UI Ergonomics & System Principles

* **Persistent Fifth Tab Navigation:** Accessible with a single tap from anywhere in the mobile app.
* **Auto-Save on Change:** All financial rates, radio buttons, and toggles persist to local storage (Zustand + `MMKV` / SQLite `settings` table) immediately upon modification without requiring an explicit «Save» action.
* **Prominent Preset Chips $\ge 48 \times 48$ dp:** Quick-select chips for labor rates (`300 ₽`, `400 ₽`, `500 ₽`, `700 ₽`) and overhead percentages (`5%`, `10%`, `15%`, `20%`) allow one-touch recalibration.
* **Data Security & Backup Visibility:** The database metrics tile displays local SQLite file size and last S3 backup timestamp, assuring bakers of recipe safety.

---

## 3. ASCII-схема интерфейса (Wireframe)

```
┌──────────────────────────────────────────────────┐
│ Настройки кондитерской                           │
├──────────────────────────────────────────────────┤
│ 👩‍🍳 КОНДИТЕРСКАЯ «СЛАДКИЕ МЕЧТЫ»   ⭐ PRO АКТИВЕН │
│ Мария Васильева  •  г. Москва                    │
│ Тариф PRO: активен до 22.09.2027   [ Продлить ]  │
├──────────────────────────────────────────────────┤
│ 💰 СТАВКИ ТРУДА И СЕБЕСТОИМОСТИ (КАЛЬКУЛЯТОР)   │
│ Стоимость часа работы кондитера:*                │
│ [ 300 ₽ ]  [ 400 ₽ ]  [● 500 ₽/ч ]  [ 700 ₽ ]    │
│ ┌──────────────────────────────────────────────┐ │
│ │ Своя ставка: 500                         ₽/ч │ │
│ └──────────────────────────────────────────────┘ │
│ Накладные расходы кухни (электричество, вода):   │
│ [ 5% ]     [● 10% ]    [ 15% ]      [ 20% ]      │
│ Налоговый режим для коммерческих смет:           │
│ ┌──────────────────────────────────────────────┐ │
│ │ Самозанятый (НПД) — 4% физлица / 6% юрлица  ▼│ │
│ └──────────────────────────────────────────────┘ │
│ Основная рабочая валюта:                         │
│ [● ₽ (RUB) ]  [ ₸ (KZT) ]  [ Br (BYN) ]  [ $ ]   │
├──────────────────────────────────────────────────┤
│ 📦 КОМПЛЕКТЫ УПАКОВКИ (ПРЕСЕТЫ ДЛЯ ДЕСЕРТОВ)     │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🎂 Торт 1.5–2.5 кг                 200.00 ₽  │ │
│ │ Коробка 26×26 + подложка 3.2мм + лента + пакет│
│ ├──────────────────────────────────────────────┤ │
│ │ 🍱 Бенто-бокс                       70.00 ₽  │ │
│ │ Тростниковый бокс + ложечка + свеча + пакет  │ │
│ ├──────────────────────────────────────────────┤ │
│ │ 🧁 Капкейки (6 шт)                 100.00 ₽  │ │
│ │ Коробка с окошком + ложемент + лента         │ │
│ └──────────────────────────────────────────────┘ │
│ [ ➕ Добавить новый комплект упаковки ]          │
├──────────────────────────────────────────────────┤
│ 💳 РЕКВИЗИТЫ ДЛЯ СМЕТ В MAX И ОПЛАТЫ СБП (TF-2)  │
│ Номер телефона для переводов СБП:                │
│ ┌──────────────────────────────────────────────┐ │
│ │ +7 (999) 123-45-67                         ✕ │ │
│ └──────────────────────────────────────────────┘ │
│ Привязанный банк: [ Т-Банк ▼ ]                   │
│ Получатель: [ Мария Васильевна В.              ] │
│ Фирменный слоган в смете:                        │
│ ┌──────────────────────────────────────────────┐ │
│ │ С любовью к натуральным десертам! ❤️         │ │
│ └──────────────────────────────────────────────┘ │
│ Водяной знак BakeCost в сметах: [● Отключен PRO] │
├──────────────────────────────────────────────────┤
│ 🎂 МОЩНОСТЬ ЦЕХА И ЛИМИТЫ КАЛЕНДАРЯ (ЭКРАН 4.1)  │
│ Вместимость полок холодильника в день:           │
│ [ 2 ]   [ 3 ]   [● 4 торта ]   [ 6 ]   [ Своё: _]│
│ Максимальный суммарный вес изделий в день:       │
│ [ 8 кг ]  [● 12 кг ]  [ 16 кг ]  [ Свой: _ кг ]  │
│ Контроль загрузки по часам работы (из техкарт):  │
│ [● Включен ]  Макс: [ 8.0 ч/смена ▼ ]            │
├──────────────────────────────────────────────────┤
│ 🎂 CRM И ПОВТОРНЫЕ ПРОДАЖИ (РАДАР ПРАЗДНИКОВ)    │
│ Окно упреждения напоминаний о праздниках:        │
│ [ 7 дней ]  [● 14 дней ]  [ 21 день ]  [ 30 дней ]│
│ Тон общения (Tone of Voice) для мессенджера Max: │
│ [● На «ты» ]       [ На «вы» ]     [ Свой шаблон]│
│ Шаблон сообщения:                                │
│ ┌──────────────────────────────────────────────┐ │
│ │ Привет, {имя}! Совсем скоро праздник:        │ │
│ │ {событие} ({возраст} лет) 🎉 В прошлом году  │ │
│ │ мы делали торт. Забронируем дату {дата}?     │ │
│ └──────────────────────────────────────────────┘ │
│ Переменные: [+{имя}] [+{событие}] [+{возраст}]   │
├──────────────────────────────────────────────────┤
│ 🎙 РЕЖИМ «HANDS-FREE КУХНЯ» (ГОЛОСОВОЙ АССИСТЕНТ)│
│ Голос ассистента: [ Алена (женский)          ▼] │
│ Скорость речи:    [ 1.0x (нормальная)        ▼] │
│ [✓] Звуковой сигнал при распознавании (Chime)    │
│ Шумоподавление:   [● Шумная кухня ] [ Обычное ]  │
│ [ 🎙 Протестировать микрофон и динамик ]        │
├──────────────────────────────────────────────────┤
│ 💾 ДАННЫЕ, ОБЛАЧНЫЙ БЭКАП И ЭКСПОРТ              │
│ Локальная база: 4.8 МБ • 18 десертов • 45 сырья  │
│ ☁️ Бэкап S3: Синхронизировано сегодня, 14:30     │
│ [ ☁️ Настроить облачный бэкап S3 ➔ ]             │
│ [ 📊 Экспорт каталога и заказов в Excel / CSV ]  │
├──────────────────────────────────────────────────┤
│ ℹ️ О ПРИЛОЖЕНИИ                                  │
│ BakeCost Pro v1.2.0 (Build 42)                   │
│ [ 💬 Чат поддержки в Telegram ]  [ 📄 Оферта ]  │
├──────────────────────────────────────────────────┤
│ ══════════════ НАВИГАЦИОННЫЙ ТАБ-БАР ═══════════ │
│ [🏠Дашборд] [🎂Десерты] [📦Склад] [📋Заказы] [⚙️Настройки*]
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component & Section Specifications

### 4.1. Bakery Brand Card & Subscription Tier
* **Brand Identity:**
  - Avatar / Bakery Logo ($56 \times 56$ dp touchable to replace or capture via camera);
  - Bakery Name (e.g. *«Sweet Dreams Bakery»*);
  - Baker Full Name and City (e.g. *«Maria Vasilyeva • Moscow»*).
* **Subscription Status Badge:**
  - `⭐ PRO ACTIVE` (Green/Gold pill badge, expiration date: *«until 22.09.2027»*, button `[ Renew ]`);
  - `🆓 FREE TIER` (Neutral badge, CTA button `[ Upgrade to PRO ⭐ ]` navigating directly to [Screen 7.3 Paywall](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-73-bakecost-pro-subscription-paywall)).

### 4.2. Labor Rates & Costing Constants
Global parameters propagated to the [Dessert Costing Calculator 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md):
* **Hourly Labor Rate:**
  - Preset chips: `[ 300 ₽ ]`, `[ 400 ₽ ]`, `[ 500 ₽/h ]`, `[ 700 ₽ ]`;
  - Custom input field: `[ Custom: ___ ₽/h ]`;
  - *Calculator Formula:* $\text{LaborCost} = \frac{\text{LaborMinutes}}{60} \times \text{HourlyRate}$.
* **Kitchen Overheads Percentage:**
  - Chips: `[ 5% ]`, `[ 10% ]`, `[ 15% ]`, `[ 20% ]`;
  - Accounts for electrical utilities (oven, induction, refrigeration), water, cleaning agents, and silicone mold wear;
  - *Calculator Formula:* $\text{OverheadCost} = \text{RawIngredientsCost} \times \text{OverheadPercent}$.
* **Tax Regime:**
  - Dropdown options:
    - *«Self-Employed (NPD) — 4% B2C / 6% B2B»* (default);
    - *«Simplified Tax (USN) — 6%»*;
    - *«No Tax Calculation (0%)»*.
* **Primary Accounting Currency:**
  - Segmented selector: `₽ (RUB)`, `₸ (KZT)`, `Br (BYN)`, `$ (USD)`, `€ (EUR)`.

### 4.3. Packaging Bundle Presets
List of standard packaging bundles available for 1-tap attachment during recipe costing:
* **Bundle Card Structure:**
  - Icon and title (e.g. *«🎂 Cake 1.5–2.5 kg»*, *«🍱 Bento Box»*, *«🧁 Cupcakes (6 pcs)»*);
  - Cumulative bundle cost ($200.00$ ₽, $70.00$ ₽, $100.00$ ₽);
  - Included items breakdown (box, cake board, ribbon, sticker, cutlery);
  - Tapping opens a modal to edit prices or constituent materials.
* **Button `[ ➕ Добавить новый комплект упаковки ]`:** Appends a custom bundle (e.g. *«Macarons (12 pcs) — 90 ₽»*).

### 4.4. Quote Branding & SBP Payment Details (TF-2)
Credentials for client quotation generation on [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md) and order setup on [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md):
* **SBP Phone Number:** Masked input field `+7 (XXX) XXX-XX-XX`;
* **Beneficiary Bank:** Dropdown of major Russian institutions (T-Bank, Sberbank, Alfa-Bank, VTB, Raiffeisen);
* **Beneficiary Name:** Name and initials verified by banking apps (e.g. *«Maria Vasilyevna V.»*);
* **Quote Tagline:** Footer caption printed onto quote PNG exports;
* **BakeCost Watermark Toggle:**
  - Locked on Free plan: *«BakeCost watermark visible»*;
  - PRO subscribers can disable the watermark for independent branding.

### 4.5. Studio Capacity & Production Calendar Limits
Configures daily workload thresholds for the dynamic traffic-light calendar indicators in [Orders Calendar 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md) and feature [F-038](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-038-orders-dual-calendar-workload.md):
* **Refrigerator Cake Capacity per Day:**
  - Presets: `[ 2 ]`, `[ 3 ]`, `[● 4 cakes ]`, `[ 6 ]`, custom numeric field;
  - Default value: `4 cakes`;
  - Traffic light threshold: $\le \frac{\text{maxOrders}}{2}$ — Green, up to $\text{maxOrders}$ — Yellow, $> \text{maxOrders}$ — Red (studio capacity overload).
* **Maximum Daily Aggregate Cake Weight:**
  - Presets: `[ 8 kg ]`, `[● 12 kg ]`, `[ 16 kg ]`, custom weight input;
  - Default value: `12.0 kg`. Exceeding this weight marks date red regardless of item count (e.g., 2 large 7 kg tiered wedding cakes = 14 kg).
* **Optional Workload Tracking via Recipe Labor Hours (`labor_hours`):**
  - Toggle: `[ Track Kitchen Labor Hours ]` (default OFF; on first calendar visit, a banner asks: *«Your recipe tech cards contain prep hours. Would you like to enable daily shift labor monitoring (e.g., 8 hrs)?»*);
  - Daily shift hour limit (default: `8.0 h/day`);
  - When enabled, the system tallies recipe preparation hours from [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) and flags days exceeding shift limits.

### 4.6. «Hands-Free Kitchen» Terminal Speech Settings
Voice assistant configuration for [Screen 5.1 (Hands-Free Kitchen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md):
* **TTS Voice Selection:** Choose assistant profile (`Alena (Female)`, `Filipp (Male)`);
* **Speech Rate:** `0.8x` (deliberate), `1.0x` (standard), `1.2x` (rapid);
* **Audio Feedback Chime:** Toggle chime on listening start and successful command execution;
* **Noise Filter Profile:**
  - `[● Noisy Kitchen ]` — elevated threshold with digital suppression of mixer hum and exhaust fan noise;
  - `[ Standard ]` — default room microphone sensitivity;
* **Button `[ 🎙 Test Microphone & Speaker Feedback ]`:** Executes a brief phrase recognition and audio reply test.

### 4.7. CRM, Retention Radar & Celebration Settings
Lookahead intervals and custom greeting configuration for [Client CRM Directory 6.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md) and feature [F-064](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md):
* **Milestone Advance Lookahead Window:**
  - Option chips: `[ 7 days ]`, `[● 14 days ]`, `[ 21 days ]`, `[ 30 days ]` (default: `14 days`);
  - Defines the lookahead period during which recurring family dates are highlighted on the Operations Dashboard [1.1] and under filter `[ 🎂 Upcoming Milestones ]` [6.1]. For creators of complex wedding centerpieces, lead times can be expanded to 21 or 30 days.
* **Max Messenger Personalized Message Designer:**
  - Tone of Voice selector: `[● Informal ]`, `[ Formal ]`, `[ Custom Template ]`;
  - Interactive template text area supporting dynamic tags: `{name}`, `{event}`, `{age}`, `{date}`;
  - Variable insertion chip buttons above text input;
  - Tapping `[ 💬 Max Chat ]` inside a celebration card instantly pre-populates this compiled template.

### 4.8. Data Storage, Backup & Export
* **Local Database Metrics:** Real-time SQLite file footprint, total dessert formulas, sub-recipes, and ingredient entries.
* **S3 Cloud Backup Status:**
  - Timestamp of most recent sync (*«Today, 14:30»*);
  - Direct navigation button to [Screen 7.2 (Cloud S3 Backup & Restore)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-72-cloud-s3-backup--restore);
* **Data Export (Excel / CSV):**
  - Download warehouse inventory with live purchase prices;
  - Download sales journal for tax filings.

### 4.9. About & Legal Terms
* Application build version: `BakeCost Pro v1.2.0 (Build 42)`;
* Direct support link via Telegram/Max;
* Legal links to «Privacy Policy» and «Terms of Service».

---

## 5. TypeScript Data Model (`BakerySettingsState`)

```typescript
export interface PackagingBundlePreset {
  id: string;                         // Unique bundle UUID
  name: string;                       // "🎂 Cake 1.5–2.5 kg"
  totalCostRub: number;               // 200.00
  itemsDescription: string;           // "Box 26×26 + 3.2mm board + ribbon"
  isDefault: boolean;                 // true for auto-selection in calculator
}

export interface SbpPaymentDetails {
  phone: string;                      // "+7 (999) 123-45-67"
  bankName: string;                   // "T-Bank"
  recipientName: string;              // "Maria Vasilyevna V."
  quoteFooterSlogan?: string;         // "Baked with natural love!"
  hideAppWatermark: boolean;          // true (PRO feature)
}

export interface VoiceAssistantSettings {
  ttsVoiceId: 'alena_female' | 'filipp_male';
  speechRate: number;                 // 0.8, 1.0, 1.2
  audioFeedbackEnabled: boolean;      // true
  noiseFilterMode: 'noisy_kitchen' | 'standard';
}

export type ToneOfVoiceType = 'friendly_informal' | 'formal_respectful' | 'custom';

export interface CrmMilestoneSettings {
  milestoneNoticeDays: 7 | 14 | 21 | 30; // 14 (default)
  activeToneOfVoice: ToneOfVoiceType;
  customTemplateText?: string;
}

export interface BakeryCapacitySettings {
  maxDailyOrders: number;             // 4 (default refrigerator capacity)
  maxDailyWeightKg: number;           // 12.0 (maximum aggregate weight per shift)
  trackLaborHoursEnabled: boolean;    // false (optional recipe labor tracking)
  maxDailyLaborHours: number;         // 8.0 (maximum shift hours)
}

export interface BakerySettingsState {
  // Brand Profile
  bakeryName: string;                 // "Sweet Dreams Bakery"
  bakerName: string;                  // "Maria Vasilyeva"
  city: string;                       // "Moscow"
  logoUri?: string;                   // file:///...
  
  // Monetization
  subscriptionTier: 'free' | 'pro';
  proExpiresAt?: string;              // "2027-09-22T00:00:00Z"
  
  // Economics & Costing
  bakerHourlyRateRub: number;         // 500.00
  kitchenOverheadPercent: number;     // 10 (%)
  taxRegime: 'npd_4_6' | 'usn_6' | 'none';
  defaultTaxPercent: number;          // 4 (%)
  primaryCurrency: 'RUB' | 'KZT' | 'BYN' | 'USD' | 'EUR';

  // Studio Capacity & Calendar Limits
  kitchenCapacity: BakeryCapacitySettings;
  
  // Packaging
  packagingPresets: PackagingBundlePreset[];
  
  // SBP & Quotations
  sbpDetails: SbpPaymentDetails;
  
  // Voice Terminal
  voiceSettings: VoiceAssistantSettings;

  // CRM & Retention Radar
  crmSettings: CrmMilestoneSettings;
  
  // Storage
  lastS3BackupDate?: string;          // ISO 8601
  sqliteDatabaseSizeBytes: number;    // 5033164 (4.8 MB)
  
  updatedAt: string;                  // ISO 8601
}
```

---

## 6. Inter-Screen Routing Map (Expo Router)

```mermaid
flowchart TD
    SETTINGS["[7.1] Bakery Settings Hub<br/>(app/(tabs)/settings.tsx)"]
    
    %% Inbound Transitions
    BOTTOM_TAB["Bottom Tab Bar (Tab 5)"] --> SETTINGS
    ONBOARDING["[0.1] Onboarding<br/>(Initial Setup Constants)"] -.-> SETTINGS
    
    %% Outbound Transitions
    SETTINGS -->|'Upgrade to PRO' Banner| PAYWALL["[7.3] PRO Paywall<br/>(app/(modals)/paywall.tsx)"]
    SETTINGS -->|'Configure S3 Backup'| BACKUP["[7.2] S3 Backup Manager<br/>(app/backup/index.tsx)"]
    SETTINGS -->|'Test Audio'| KITCHEN_TEST["[5.1] Hands-Free Kitchen<br/>(Calibration Mode)"]
    
    %% Downstream Data Cascades
    SETTINGS -.->|Labor rate & Overheads| DESSERT_CALC["[2.2] Dessert Costing Calculator<br/>(Auto-applies hourly rate)"]
    SETTINGS -.->|SBP credentials & Tagline| QUOTE_GEN["[5.2] Max Quote Generator<br/>(Prints to visual PNG card)"]
    SETTINGS -.->|Noise filter preset| KITCHEN_MODE["[5.1] Hands-Free Kitchen<br/>(Filters mixer frequencies)"]
```

---

## 7. Acceptance Criteria

* **AC-1 (Reactive Settings Persistence):** Any parameter adjustment (hourly wage, overhead percentage, tax regime) persists immediately to local storage and dynamically updates active costing instances without requiring an application restart.
* **AC-2 (Packaging Presets Management):** Bakers can inspect, add new presets via `[ ➕ Добавить новый комплект упаковки ]`, update constituent prices, and delete obsolete entries.
* **AC-3 (Watermark Lock for Free Plan):** The watermark removal switch is unlocked exclusively when `subscriptionTier === 'pro'`. Attempting to toggle it on the Free plan triggers the [Screen 7.3 Paywall](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-73-bakecost-pro-subscription-paywall) modal.
* **AC-4 (Quote SBP Integration):** SBP phone number, bank name, and recipient name from settings automatically populate into [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md) when generating quote cards for Max Messenger.
* **AC-5 (Voice Terminal Audio Test):** Tapping `[ 🎙 Test Microphone & Speaker Feedback ]` initiates a test recording and synthesized audio response confirming voice engine functionality.
* **AC-6 (Seamless Cloud Backup Navigation):** Tapping «Configure S3 Cloud Backup» routes to [Screen 7.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md#screen-72-cloud-s3-backup--restore).
* **AC-7 (Kitchen UI Ergonomics):** All clickable controls, preset chips, and bank selectors meet or exceed touch targets of $48 \times 48$ dp.
* **AC-8 (Reactive CRM Radar Configuration):** Adjusting celebration lookahead interval (7/14/21/30 days) or switching Tone of Voice message templates persists immediately and reactively updates celebration counters across [Screen 6.1] and [Screen 1.1 Dashboard].

---

## Features

- [`[F-001] Multi-Provider Auth & Guest Mode`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode.md) — Link phone OTP, VK ID, Yandex ID, Apple ID, or Google Sign-In and seamlessly upgrade from offline guest mode to cloud sync.
- [`[F-002] Bakery Setup Wizard & Cost Calibration`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md) — Initial calibration of core bakery constants (currency, 400 ₽/hr labor, 100% markup, tax regime) managed within this screen.
- [`[F-007] Dessert Delivery & Handover Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine.md) — Configures bakery pickup address and handover preferences automatically populated into orders and quotes.
- [`[F-010] Hands-Free Kitchen: Pastry Voice Assistant`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md) — Microphone calibration, TTS voice selection, speech rate, and kitchen noise filter profiling.
- [`[F-009] SBP Direct Payment & Deposit Flow`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow.md) — Fast Payment System (SBP) credentials (phone, bank, recipient name) and quote tagline setup.
- [`[F-010] Production Cost Presets & Baker Labor Rates`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets.md) — Configures global hourly labor rates, kitchen overhead percentages, NPD tax rates, and accounting currency.
- [`[F-011] Packaging Bundle Presets Manager`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-013-packaging-bundle-presets.md) — Maintains library of standard packaging kit bundles (box, board, ribbon) with fixed pricing for 1-click recipe costing.
- [`[F-064] Upcoming Milestones & Proactive Retention Radar`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md) — Configures recurring celebration lookahead window (7/14/21/30 days) and personalized Tone of Voice templates for Max Messenger.
- [`[F-079] Bakery Brand Profile, Avatar & Identity Hub`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-079-bakery-brand-profile-identity.md) — Public bakery brand identity (avatar/logo $56\times 56$ dp, studio name, chef name, city) with auto-save and injection into Max estimates and order invoices.
- [`[F-080] Kitchen Capacity, Refrigerator Storage & Shift Workload Limits Configurator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-080-kitchen-capacity-workload-limits-configurator.md) — Configures daily refrigerator shelf capacity in cake units, maximum aggregate batch weight in kg, and optional shift labor hours to calibrate calendar traffic-light status badges.
- [`[F-081] Voice Terminal Speech Calibration & Audio Feedback Hub`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-081-voice-terminal-audio-calibration-settings.md) — Customizes TTS voice profiles (Alena/Filipp), speech pacing, Chime audio earcons, kitchen noise filtering, and provides a 1-tap mic & speaker diagnostic test.
- [`[F-082] Bakery Data Export Engine: Pantry Catalog & Orders Ledger to Excel/CSV`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-082-bakery-data-export-excel-csv.md) — Autonomous on-device spreadsheet export of raw ingredients inventory and orders journal (with self-employment tax calculations) in `.xlsx` and `.csv` formats via native Share Sheet.
- [`[F-083] Local SQLite Storage Metrics & Database Health Inspector`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-083-sqlite-storage-metrics-integrity-inspector.md) — Real-time SQLite file footprint metrics, entity counts, diagnostic `PRAGMA integrity_check` optimization, and cloud S3 backup status verification.
- [`[F-084] Bakery PRO Subscription Status & License Management Hub`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-084-bakery-subscription-status-license-hub.md) — Displays active plan tier (Free / Lite PRO / Max PRO), exact expiration date, 72-hour offline Grace Period, and seamless 1-tap bridge to Screen 7.3 Paywall.


