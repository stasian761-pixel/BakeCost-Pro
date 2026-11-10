# Screen 0.1. Onboarding, Authentication & Initial Setup Wizard (Onboarding & Auth Setup Wizard)

> **Status:** Approved (Specification & UI Wireframe)  
> **Date:** September 2026  
> **Section:** Screens (Section 0: First Launch & Initialization)  
> **Expo Router Route:** `app/(onboarding)/index.tsx` (Fullscreen Onboarding & Setup Wizard)  
> **Purpose:** The primary landing gate for pastry chefs and home bakers upon cold-starting the app after initial installation. Delivers flexible authentication (SMS OTP phone verification, Russian & global OAuth sign-in via VK ID, Yandex ID, Apple ID, Google ID, or an instant offline guest bypass), followed by a step-by-step bakery calibration wizard: baker identity & city, base currency and tax regime, hourly manual labor rate and default margin markup, preloading a curated seed catalog of 30 standard pastry ingredients, and an interactive 10-second trial of the «Hands-Free Kitchen» voice terminal.

---

## 1. Problem Statement & Business Value

* **Overcoming the "Blank Slate" Barrier (Zero Cold-Start Friction):** Traditional culinary calculators typically greet new users with empty lists, forcing them to manually key in dozens of raw items (whipping cream, cream cheese, chocolate, butter) along with package weights and wholesale prices. Over $75\%$ of bakers abandon specialized apps during this tedious setup. Preloading an authoritative starter catalog of 30 commercial pastry staples with benchmark 2026 market prices allows the baker to compute their first cake recipe within $60$ seconds of launch.
* **Offline-First Paradigm & Frictionless Guest Mode:** The app never gates core utility behind forced registration. If a baker opens the app inside a kitchen with spotty Wi-Fi to urgently price a pending rush order, tapping *«Continue without registration (Local Offline Mode)»* instantly provisions a local SQLite database on-device. The user can bind their phone number, VK ID, or Yandex ID later at any time in [Screen 7.1 (Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md).
* **Calibrating Fair Baker Economics:** Independent home bakers consistently undercharge for custom cakes by omitting their own manual labor and kitchen utilities (electricity, water, parchment). The wizard prompts bakers to establish a realistic hourly rate (default: $400$–$500$ ₽/hr) and target markup right away, protecting their business from unprofitable hobby baking.
* **Showcasing Flagship Differentiation (Hands-Free "Wow" Factor):** An interactive 10-second voice trial embedded directly into the wizard introduces users to the game-changing ability to dictate recipe weights with messy hands, establishing early product value and driving conversion to [BakeCost PRO 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen-en.md).

---

## 2. Kitchen UI Ergonomics & Core UX Principles

* **Linear 4-Step Progress Wizard:** The flow is compartmentalized into discrete, high-focus steps with a prominent progress indicator `[● 1] ── [○ 2] ── [○ 3] ── [○ 4]`:
  * **Step 0 (Access):** Authentication method selection (Phone OTP / VK ID / Yandex ID / Guest Mode).
  * **Step 1:** Baker identity (Full name, bakery brand, operating city).
  * **Step 2:** Economic constants (Currency, tax status, hourly labor rate, default margin %).
  * **Step 3:** Seed inventory (Checkbox to import 30 standard commercial ingredients).
  * **Step 4:** 10-second interactive «Hands-Free Kitchen» voice test.
* **Large Touch Targets $\ge 48 \times 48$ dp:** All selection chips for hourly wages (`300 ₽`, `400 ₽`, `500 ₽`, `700 ₽` + custom wage input), currency symbols (`₽`, `₸`, `Br`, `$`, `€`), and default markups (`50%`, `80%`, `100%`, `150%` + custom input) feature generous tactile target bounds and numeric inputs, designed for effortless one-handed thumb interaction.
* **Keyboard Management (KeyboardAvoidingView):** Auto-scrolls focused text fields above the software keyboard, with automated input masking for Russian mobile numbers `+7 (___) ___-__-__`.
* **Tactile Haptic Feedback:** Medium-impact tactile vibrations upon advancing steps, selecting chips, and successfully matching the spoken voice test phrase.

---

## 3. ASCII Wireframe Interface

### 3.1. Auth & Sign-In Screen (Step 0: Access Selection)

```
┌──────────────────────────────────────────────────┐
│  BakeCost Pro                            [ Skip ]│
├──────────────────────────────────────────────────┤
│                     🎂                           │
│              BakeCost Pro                        │
│     Smart Costing & Kitchen Voice Assistant      │
│                for Pastry Chefs                  │
├──────────────────────────────────────────────────┤
│ 📱 SIGN IN OR QUICK REGISTRATION                 │
│ Enter phone number to receive an SMS code:       │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🇷🇺 +7 ( 999 ) 000 - 00 - 00                 │ │
│ └──────────────────────────────────────────────┘ │
│ [        Send Verification Code via SMS        ] │
│                                                  │
│ ─────────────── or continue with ─────────────── │
│                                                  │
│ [ 🌐 VK ID ]                [ 🟡 Yandex ID ]    │
│ [ 🍏 Apple ID ] (iOS)       [ 🤖 Google ID ]     │
├──────────────────────────────────────────────────┤
│ 💡 Offline Kitchen Mode:                         │
│ [ 👤 Continue without registration (Local) ➔ ]   │
│ All recipes are securely saved in local phone    │
│ storage. You can link your cloud account later. │
├──────────────────────────────────────────────────┤
│ By continuing, you agree to our                  │
│ [Terms of Service] and [Privacy Policy]          │
└──────────────────────────────────────────────────┘
```

---

### 3.2. Setup Wizard: Step 1 of 4 (Baker Profile & Identity)

```
┌──────────────────────────────────────────────────┐
│ [ ← Back ]         Step 1 of 4           [ Skip ]│
│ [● 1] ──────── [○ 2] ──────── [○ 3] ──────── [○ 4]│
├──────────────────────────────────────────────────┤
│ 👩‍🍳 WHAT IS YOUR NAME AND BAKERY BRAND?          │
│ This branding appears on your client quotes      │
├──────────────────────────────────────────────────┤
│ Your full name or alias:*                        │
│ ┌──────────────────────────────────────────────┐ │
│ │ Maria Vasilyeva                              │ │
│ └──────────────────────────────────────────────┘ │
│ Bakery brand name (optional):                    │
│ ┌──────────────────────────────────────────────┐ │
│ │ Sweet Dreams Pastry                          │ │
│ └──────────────────────────────────────────────┘ │
│ Operating city (for regional benchmark pricing): │
│ ┌──────────────────────────────────────────────┐ │
│ │ Moscow                                       │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [             Next: Financials ➔               ] │
└──────────────────────────────────────────────────┘
```

---

### 3.3. Setup Wizard: Step 2 of 4 (Economic Constants)

```
┌──────────────────────────────────────────────────┐
│ [ ← Back ]         Step 2 of 4           [ Skip ]│
│ [✓ 1] ──────── [● 2] ──────── [○ 3] ──────── [○ 4]│
├──────────────────────────────────────────────────┤
│ 💰 BAKERY COSTING CONSTANTS                      │
│ Set baseline metrics for accurate cake pricing   │
├──────────────────────────────────────────────────┤
│ Working Currency:                                │
│ [● ₽ (RUB) ]  [ ₸ (KZT) ]  [ Br (BYN) ]  [ $ ]   │
│                                                  │
│ Baker manual labor cost per hour:*               │
│ [ 300 ₽ ]   [● 400 ₽ ]   [ 500 ₽ ]   [ 700 ₽ ]   │
│ ┌──────────────────────────────────────────────┐ │
│ │ Custom wage: 400                         ₽/h │ │
│ └──────────────────────────────────────────────┘ │
│ Default profit margin markup on desserts:        │
│ [ 50% ]     [ 80% ]      [● 100% ]   [ 150% ]    │
│ ┌──────────────────────────────────────────────┐ │
│ │ Custom markup: 100                         % │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ Tax Regime:                                      │
│ ┌──────────────────────────────────────────────┐ │
│ │ (●) Self-Employed (NPD) — 4% B2C / 6% B2B    │ │
│ │ ( ) No Tax Accounting (Private Individual)   │ │
│ │ ( ) Simplified Tax USN Income (6%)           │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [             Next: Seed Pantry ➔              ] │
└──────────────────────────────────────────────────┘
```

---

### 3.4. Setup Wizard: Step 3 of 4 (Preloaded 30-Ingredient Seed Pantry)

```
┌──────────────────────────────────────────────────┐
│ [ ← Back ]         Step 3 of 4           [ Skip ]│
│ [✓ 1] ──────── [✓ 2] ──────── [● 3] ──────── [○ 4]│
├──────────────────────────────────────────────────┤
│ 📦 STARTER PANTRY (30 ESSENTIAL INGREDIENTS)    │
│ Start calculating immediately without manual input│
├──────────────────────────────────────────────────┤
│ [☑] PRELOAD STARTER CATALOG OF 30 INGREDIENTS    │
│ Realistic 2026 market wholesale benchmark prices │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🥛 Dairy cream 33–35%             420.00 ₽/L │ │
│ │ 🧀 Cream cheese Cremette          480.00 ₽/kg│ │
│ │ 🧈 Butter 82.5%                   850.00 ₽/kg│ │
│ │ 🍫 Dark chocolate Callebaut 54% 1 450.00 ₽/kg│ │
│ │ 🌰 Fine almond flour            1 200.00 ₽/kg│ │
│ │ 🥚 Fresh chicken eggs (C0)         14.00 ₽/ea│ │
│ │ 🍓 Strawberry fruit puree (no sug)550.00 ₽/kg│ │
│ │ ... plus 23 curated commercial pastry items   │ │
│ └──────────────────────────────────────────────┘ │
│ 💡 You can easily update prices or add new items │
│ anytime inside the «Pantry» tab.                 │
│                                                  │
│ [             Next: Hands-Free Test ➔          ] │
└──────────────────────────────────────────────────┘
```

---

### 3.5. Setup Wizard: Step 4 of 4 (Interactive 10-Second Voice Test)

```
┌──────────────────────────────────────────────────┐
│ [ ← Back ]         Step 4 of 4           [ Skip ]│
│ [✓ 1] ──────── [✓ 2] ──────── [✓ 3] ──────── [● 4]│
├──────────────────────────────────────────────────┤
│ 🎙 TRY «HANDS-FREE KITCHEN» MODE                 │
│ Control recipes with your voice without touching!│
├──────────────────────────────────────────────────┤
│ Say aloud right now:                             │
│                                                  │
│         « Add chocolate 200 grams »              │
│                                                  │
│                  ╭──────╮                        │
│                  │  🎙  │  (Soundwave pulsation) │
│                  ╰──────╯                        │
│           [ Tap and speak clearly ]              │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Recognized: "Dark Chocolate 54% — 200 g"     │ │
│ │ Calculated item cost: +290.00 ₽ ✅           │ │
│ └──────────────────────────────────────────────┘ │
│ 👏 Bravo! You are now equipped to bake without   │
│ dirtying your mobile screen.                     │
├──────────────────────────────────────────────────┤
│ [ 🚀 START BAKING & COSTING RECIPES ]            │
└──────────────────────────────────────────────────┘
```

---

## 4. Detailed Component & Section Specifications

### 4.1. Authentication Block (Step 0)
* **Phone Number Input Field:** Masked with `+7 (XXX) XXX-XX-XX` with country selector (+375, +77, +998). Enables the *«Send Verification Code via SMS»* action when 10 valid digits are present.
* **OTP Modal Bottom Sheet (4-Digit Pin):** Appears after SMS transmission. Supports Android SMS Retriever API and iOS message autofill, along with a 60-second resend countdown timer.
* **Quick 1-Tap OAuth Sign-In:**
  * **VK ID (Brand Button #0077FF):** Single-tap OAuth via VK mobile app or web view, returning baker profile name and avatar.
  * **Yandex ID (Brand Button #FC3F1D):** Single-tap authorization via Yandex Passport.
  * **Apple ID (iOS):** Native `AuthenticationServices` integration with Face ID / Touch ID and *Hide My Email* relay support.
  * **Google ID (Android):** Native Google Sign-In SDK.
* **Offline Guest Mode Button:** *«Continue without registration (Local Offline Mode)»*. Instant execution without requiring network connectivity. Flags the local session as `isGuest: true` and displays an informative reassuring note: *«All data is securely saved in phone storage. You can link a cloud account anytime in Settings»*.

### 4.2. Step 1: Baker Profile & Identity
* **Name Input Field:** Capitalizes each word automatically; required field to proceed.
* **Bakery Brand Input Field:** Optional branding name (e.g., *«Sweet Dreams Pastry»*). Defaults to the baker's personal name if left blank.
* **City Input Field:** Optional city input with auto-completion for major Russian and CIS metropolitan regions (Moscow, Saint Petersburg, Novosibirsk, Kazan, Yekaterinburg, Minsk, Astana).

### 4.3. Step 2: Economic Constants
* **Currency Selector:** Tap chips to select `₽ (RUB)`, `₸ (KZT)`, `Br (BYN)`, `$ (USD)`, `€ (EUR)`. Persists to `settings.currency_symbol`.
* **Hourly Labor Wage:**
  * Quick chips: `300 ₽`, `400 ₽` (default selection), `500 ₽`, `700 ₽`.
  * Custom numeric text field for tailored wages (e.g., `650 ₽/hr`).
* **Default Margin Markup:**
  * Quick chips: `50%`, `80%`, `100%` (default selection), `150%`.
  * Custom numeric input field (e.g., `120%` or `200%`) for bakers with individual pricing strategies.
  * Populates the initial profit margin slider when creating new desserts in [Costing Calculator 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md).
* **Tax Regime:**
  * Radio options: *Self-Employed NPD (4% B2C / 6% B2B)* (default), *No Tax Accounting*, *Simplified Tax USN Income (6%)*.

### 4.4. Step 3: Starter Seed Pantry Dataset
* **Checkbox «Preload starter catalog of 30 ingredients»:** Checked by default.
* **Scrollable Preview List:** Displays 30 benchmark wholesale items priced for 2026 market conditions:
  1. *Dairy cream 33–35%* — $420.00$ ₽/L;
  2. *Cream cheese Cremette / Hochland* — $480.00$ ₽/kg;
  3. *Butter 82.5%* — $850.00$ ₽/kg;
  4. *Mascarpone cheese* — $650.00$ ₽/kg;
  5. *Dark chocolate Callebaut 54.5%* — $1\,450.00$ ₽/kg;
  6. *White chocolate Callebaut Velvet 32%* — $1\,550.00$ ₽/kg;
  7. *Milk chocolate Callebaut 33.6%* — $1\,490.00$ ₽/kg;
  8. *Fine almond flour* — $1\,200.00$ ₽/kg;
  9. *Premium wheat flour* — $65.00$ ₽/kg;
  10. *Granulated sugar* — $75.00$ ₽/kg;
  11. *Icing sugar (powdered)* — $160.00$ ₽/kg;
  12. *Fresh chicken eggs (Grade C0)* — $14.00$ ₽/ea;
  13. *Pasteurized egg whites* — $280.00$ ₽/kg;
  14. *Pasteurized egg yolks* — $380.00$ ₽/kg;
  15. *Sheet gelatin (200–220 bloom)* — $3\,200.00$ ₽/kg;
  16. *Pectin NH (thermo-reversible)* — $4\,500.00$ ₽/kg;
  17. *Agar-agar 900* — $3\,800.00$ ₽/kg;
  18. *Strawberry puree (no added sugar)* — $550.00$ ₽/kg;
  19. *Passion fruit puree (seedless)* — $790.00$ ₽/kg;
  20. *Alphonso mango puree* — $680.00$ ₽/kg;
  21. *Pistachio paste 100%* — $3\,900.00$ ₽/kg;
  22. *Cocoa powder Cacao Barry Extra Brute* — $1\,850.00$ ₽/kg;
  23. *Natural vanilla bean paste* — $8\,500.00$ ₽/kg ($85.00$ ₽/10g);
  24. *Commercial baking powder* — $450.00$ ₽/kg;
  25. *Cornstarch* — $180.00$ ₽/kg;
  26. *Cocoa butter callets* — $2\,400.00$ ₽/kg;
  27. *Glucose syrup 43%* — $320.00$ ₽/kg;
  28. *Invert sugar (Trimoline)* — $490.00$ ₽/kg;
  29. *Reinforced cake board 3.2 mm (d=24 cm)* — $45.00$ ₽/ea;
  30. *Self-locking cake box 26×26×20 cm* — $120.00$ ₽/ea.

### 4.5. Step 4: Interactive 10-Second Voice Test («Hands-Free»)
* **Goal:** Eliminate user apprehension regarding voice dictation and demonstrate speech-to-text grammar parsing in action.
* **UI Elements:**
  * Prominent microphone button ($72 \times 72$ dp) with soundwave animation during audio capture;
  * Test prompt banner: *«Say aloud: "Add chocolate 200 grams"»*;
  * Voice processing via local/cloud STT engine;
  * Animated card result: resolved ingredient name, parsed gram weight, and auto-computed cost ($290.00$ ₽).
* **Final CTA Button:** `[ 🚀 START BAKING & COSTING RECIPES ]`.

---

## 5. TypeScript Data Model (`OnboardingWizardState`)

```typescript
export type AuthProviderType = 'phone_otp' | 'vk_id' | 'yandex_id' | 'apple_id' | 'google_id' | 'guest';

export type OnboardingWizardStep = 
  | 'step_0_auth'
  | 'step_1_profile'
  | 'step_2_financials'
  | 'step_3_seed_pantry'
  | 'step_4_handsfree_test';

export interface BakerInitialProfile {
  bakerName: string;                  // "Maria Vasilyeva"
  bakeryTitle: string;                // "Sweet Dreams Pastry"
  city: string;                       // "Moscow"
  phoneNumber?: string;               // "+79990000000"
  authProvider: AuthProviderType;     // "phone_otp" | "guest" | ...
  userId?: string;                    // User UUID
  isGuest: boolean;                   // true if offline guest mode selected
}

export interface FinancialDefaults {
  currencySymbol: string;             // "₽", "₸", "Br", "$"
  hourlyLaborRateRub: number;         // 400.00
  overheadPercentage: number;         // 10
  defaultMarkupPercent: number;       // 100
  taxSystem: 'npd_self_employed' | 'usn_6' | 'no_tax';
}

export interface SeedProductItem {
  id: string;
  name: string;
  category: 'dairy' | 'chocolate' | 'nuts_flour' | 'puree' | 'additives' | 'packaging';
  defaultPackageSize: number;         // 1000 (g or ml)
  defaultUnit: 'g' | 'ml' | 'pcs';
  defaultPriceRub: number;            // 420.00
}

export interface OnboardingWizardState {
  currentStep: OnboardingWizardStep;
  profile: BakerInitialProfile;
  financials: FinancialDefaults;
  loadSeedIngredients: boolean;       // true by default
  
  // Voice test state
  handsFreeTest: {
    isListening: boolean;
    recognizedText: string;           // "add chocolate 200 grams"
    isSuccess: boolean;
    parsedResult?: {
      ingredientName: string;         // "Dark Chocolate Callebaut 54.5%"
      weightGrams: number;            // 200
      calculatedCostRub: number;      // 290.00
    };
  };
  
  // Submission & persistence flags
  isSubmitting: boolean;
  isOnboardingCompleted: boolean;
}
```

---

## 6. Screen Navigation Map (Expo Router)

```mermaid
flowchart TD
    COLD_START["Cold App Launch<br/>(First install / Cache reset)"] --> STEP0["[0.1] Step 0: Auth & Access<br/>(Phone OTP / VK / Yandex / Guest)"]
    
    STEP0 -->|Auth Successful / Guest Selected| STEP1["[0.1] Step 1: Baker Identity<br/>(Name, Bakery Title, City)"]
    
    STEP1 -->|Next Button| STEP2["[0.1] Step 2: Costing Constants<br/>(Currency, Tax, 400 ₽/hr Labor, 100% Markup)"]
    
    STEP2 -->|Next Button| STEP3["[0.1] Step 3: Starter Seed Pantry<br/>(30 Curated Pastry Staples Checkbox)"]
    
    STEP3 -->|Next Button| STEP4["[0.1] Step 4: Hands-Free Voice Demo<br/>(10-Second Speech Dictation Test)"]
    
    STEP4 -->|Start Baking & Costing Button| INIT_DB["Initialize SQLite & Zustand:<br/>• Save profile into settings table<br/>• Batch insert 30 seed ingredients<br/>• Set onboarding_completed = true"]
    
    INIT_DB --> DASHBOARD["[1.1] Daily Operations Dashboard<br/>(app/(tabs)/index.tsx)"]
    
    %% Skip navigation pathways
    STEP1 -.->|Skip| INIT_DB
    STEP2 -.->|Skip| INIT_DB
    STEP3 -.->|Skip| INIT_DB
    STEP4 -.->|Skip| INIT_DB
```

---

## 7. Screen Acceptance Criteria

* **AC-1 (Multi-Option Auth & Offline Guest Bypass):** The screen supports SMS OTP phone verification, one-tap OAuth login via VK ID, Yandex ID, Apple ID, Google ID, and an immediate offline guest bypass without requiring an internet connection.
* **AC-2 (Baker Identity Initialization):** Baker name, brand title, and city are persisted to the SQLite `settings` table and automatically propagate to [Max Quote Generator 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen-en.md) and [Bakery Settings 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md).
* **AC-3 (Default Economic Constants):** Confirming Step 2 records default currency (`₽`), hourly labor wage ($400$ ₽/hr default, chip-selected or custom-entered), kitchen overheads ($10\%$), and default dessert markup ($100\%$ default, chip-selected or custom-entered in the input field).
* **AC-4 (Starter Seed Inventory Ingestion):** When the Step 3 checkbox is active, SQLite `ingredients` is populated with 30 benchmark pastry staples with current 2026 market prices. These items become instantly available across [Pantry 3.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/pantry-catalog-screen-en.md) and [Costing Calculator 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md).
* **AC-5 (Interactive Hands-Free Voice Demo):** On Step 4, users can tap the microphone and speak *«Add chocolate 200 grams»*. The system transcribes the speech, matches the item with the seed database, and renders the calculated cost ($290$ ₽) with zero errors.
* **AC-6 (Seamless Redirection to Dashboard):** Tapping the final CTA `[ 🚀 START BAKING & COSTING RECIPES ]` writes `onboarding_completed: true` to Zustand persistent storage (`MMKV`), preventing the wizard from ever reappearing on subsequent app launches, and seamlessly routes to [Screen 1.1 (Daily Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md).
* **AC-7 (Kitchen UI Ergonomics):** All buttons, radio toggles, currency chips, and text inputs provide touch target bounds $\ge 48 \times 48$ dp, support haptic tactile feedback, and gracefully handle mobile software keyboard presentation.

---

## 8. Associated Features

* [F-001: Multi-Provider Auth & Guest Mode](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode-en.md) — Frictionless pastry chef onboarding via SMS OTP, VK ID, Yandex ID, Apple ID, Google Sign-In, and an offline-first guest bypass for immediate kitchen utility.
* [F-002: Bakery Setup Wizard & Cost Calibration](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard-en.md) — 4-step initial economics onboarding wizard: baker brand profile, financial constants (400 ₽/hr labor, 100% markup, tax), 30 seed ingredients preloading, and 10-second Hands-Free voice test.

