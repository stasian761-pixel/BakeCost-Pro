# [F-002] «Мастер первичной настройки кондитерской и калибровки экономики» (Bakery Setup Calibration Wizard & Seed Pantry)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Setup Wizard ([Screen 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)), Daily Operations Dashboard ([Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)), Bakery Settings ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md))  
> **Platforms:** Android / iOS  
> **Priority:** Critical (Eliminates "blank slate" friction and grounds the baker's pricing foundation)

---

## Intent
Guides newly onboarded pastry chefs through a 4-step interactive wizard to calibrate baker identity, configure essential financial constants (currency, hourly wage, markup %, taxes), preload 30 benchmark commercial ingredients with 2026 market prices, and try a 10-second hands-free voice terminal test, guaranteeing recipe calculation readiness within $60$ seconds.

---

## Flow

**Trigger:** Successful authentication or guest mode selection on [Screen 0.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md), or re-running setup from [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md).

---

### Happy Path (Linear 4-Step Wizard):

#### Step 1 of 4: Baker Identity & Profile
1. **System:** displays wizard step 1 with progress indicator `[● 1] ── [○ 2] ── [○ 3] ── [○ 4]`.
2. **User:** enters their name (required, e.g. *"Maria Vasilyeva"*), optional bakery brand (*"Sweet Dreams"*), and operating city (*"Moscow"*).
3. **User:** taps **`[ Далее: Финансы ➔ ]`**.
4. **System:** validates name presence, caches profile draft in Zustand store, and advances step with tactile feedback (`Haptics.selection()`).

#### Step 2 of 4: Bakery Economic Constants
5. **System:** presents financial settings pre-populated with sensible defaults (currency `₽`, rate $400$ ₽/h, markup $100\%$, NPD tax $4\%$).
6. **User:** customizes parameters:
   - Selects operating currency (`₽`, `₸`, `Br`, `$`, `€`);
   - Taps hourly wage chip (`300 ₽`, `400 ₽`, `500 ₽`, `700 ₽`) or enters custom rate;
   - Selects default target markup (`50%`, `80%`, `100%`, `150%` or custom input);
   - Selects tax regime (*Self-Employed 4%/6%*, *No Tax 0%*, *Simplified USN 6%*).
7. **User:** taps **`[ Далее: База продуктов ➔ ]`**.
8. **System:** validates numeric inputs ($> 0$) and caches economic parameters.

#### Step 3 of 4: Starter Seed Pantry (30 Benchmark Ingredients)
9. **System:** displays the seed pantry view listing 30 commercial staples (whipping cream 33%, cream cheese, butter 82.5%, Callebaut chocolate, almond flour) with benchmark 2026 market prices.
10. **System:** sets checkbox **`[☑] Preload 30 standard commercial pastry ingredients`** checked by default.
11. **User:** reviews catalog preview and taps **`[ Далее: Тест Hands-Free ➔ ]`**.

#### Step 4 of 4: Interactive «Hands-Free Кухня» Voice Trial
12. **System:** renders voice test screen with prominent microphone icon and prompt: *«Добавь шоколад 200 грамм»*.
13. **User:** taps microphone button and speaks the prompt aloud.
14. **System:** runs fast speech-to-text (STT), parses ingredient (*Callebaut Dark 54.5%*) and weight ($200$ g).
15. **System:** dynamically evaluates cost against the seed database ($290.00$ ₽), displays success card: *«Распознано: Шоколад Callebaut 54% — 200 г (+290.00 ₽) ✅»*, and enables completion button: **`[ 🚀 НАЧАТЬ ГОТОВИТЬ И СЧИТАТЬ СЕБЕСТОИМОСТЬ ]`**.
16. **User:** taps the final action button.
17. **System:** executes an atomic SQLite transaction:
    - Commits profile and economic presets to `settings` table;
    - Inserts 30 seed ingredients into `ingredients` table (if checkbox enabled);
    - Flags `onboarding_completed: true` in MMKV storage;
    - Redirects baker to [Screen 1.1 (Daily Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md).

---

### Skip Flow:
- Available on every step via top-right **`[ Пропустить ]`** button.
- Tapping "Skip" commits system defaults (Name: *"Baker"*, rate: $400$ ₽/h, markup: $100\%$, currency: `RUB`, 30 seed ingredients loaded), sets `onboarding_completed: true`, and immediately opens Dashboard.

---

**Error Paths:**
- Baker name empty on Step 1 → progression blocked, field highlighted: *«Пожалуйста, укажите ваше имя или название»*.
- Negative or zero values in Step 2 → resets to standard presets ($400$ ₽/h / $100\%$).
- Microphone permission denied on Step 4 → displays notice: *«Микрофон отключен. Вы можете включить его позже в Настройках»*, completion button activates immediately.
- Speech unrecognized on Step 4 → prompt: *«Не удалось расслышать. Попробуйте еще раз или нажмите 'Пропустить'»*.

**Post-conditions:**
- Baker profile and economic presets stored in SQLite `settings`.
- `ingredients` table populated with 30 benchmark products (if selected).
- Permanent `onboarding_completed: true` flag set in MMKV (wizard will not trigger on future launches).
- Baker lands on Dashboard ([Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)).

---

## Preconditions
- User completed authentication or selected guest mode ([F-001](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode.md)).
- Flag `onboarding_completed == false` (or explicitly triggered from Settings).

---

## Acceptance Criteria
- [ ] **AC-1 (Progress Indicator):** Provides a 4-step progress indicator `[● 1] ── [○ 2] ── [○ 3] ── [○ 4]` with `[ ← Назад ]` and `[ Пропустить ]` triggers.
- [ ] **AC-2 (Profile Ingestion):** Persists baker name, bakery brand, and city into `settings` and auto-populates commercial quote headers ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)).
- [ ] **AC-3 (Financial Defaults):** Step 2 saves operating currency (`₽` default), hourly wage (`300`, `400`, `500`, `700` + custom), and target markup (`50%`, `80%`, `100%`, `150%` + custom).
- [ ] **AC-4 (30-Product Seed Dataset Injection):** Preloads 30 standard pastry items with benchmark 2026 prices into SQLite `ingredients` in $< 200$ ms.
- [ ] **AC-5 (Hands-Free Voice Trial):** Microphone tap and sample prompt speech returns recognized ingredient, weight, and portion cost calculation in $\le 1.5$ seconds.
- [ ] **AC-6 (Atomic Commit):** Finalization executes single SQLite transaction and persists `onboarding_completed: true` in MMKV without data corruption vulnerabilities.
- [ ] **AC-7 (Kitchen UI Ergonomics):** All touch targets meet minimum $\ge 48 \times 48$ dp boundaries with tactile feedback.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/onboarding-auth-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)
- Active chips highlighted with warm caramel accent and white text.
- `KeyboardAvoidingView` keeps active input fields clearly visible.
- Pulsing waveform animation around microphone icon during voice capture.
- Seamless horizontal slide step transitions without flickering.

---

## Data Contract

```typescript
export interface BakerInitialProfile {
  bakerName: string;                  // "Maria Vasilyeva"
  bakeryTitle: string;                // "Sweet Dreams"
  city: string;                       // "Moscow"
}

export interface FinancialDefaults {
  currencySymbol: string;             // "₽", "₸", "Br", "$", "€"
  hourlyLaborRateRub: number;         // 400.00
  overheadPercentage: number;         // 10
  defaultMarkupPercent: number;       // 100
  taxSystem: 'npd_self_employed' | 'usn_6' | 'no_tax';
  defaultTaxPercent: number;          // 4, 6 or 0
}

export interface SeedProductItem {
  id: string;
  name: string;
  category: 'dairy' | 'chocolate' | 'nuts_flour' | 'puree' | 'additives' | 'packaging';
  defaultPackageSize: number;         // 1000
  defaultUnit: 'g' | 'ml' | 'pcs';
  defaultPriceRub: number;            // 420.00
}

export interface FinalizeOnboardingRequest {
  profile: BakerInitialProfile;
  financials: FinancialDefaults;
  loadSeedIngredients: boolean;
  handsFreeTested: boolean;
}
```

---

## Out of Scope
- Mandatory subscription paywalls during first launch (wizard is 100% free).
- Heavy external database imports (1C / Excel) during initial onboarding.
- Government tax registration identity checks.

---

## Technical Notes
- Onboarding status: `react-native-mmkv` for instantaneous synchronous initialization.
- Local Database: `expo-sqlite` with batch multi-row `INSERT INTO ingredients (...) VALUES (...)`.
- Speech Recognition: Local STT (Vosk / Whisper.tflite) or native `expo-speech-recognition`.

---

## Related
- [`[Screen 0.1] Onboarding, Auth & Setup Wizard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)
- [`[F-001] Multi-Provider Authentication & Offline Guest Mode`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode.md)
- [`[Screen 1.1] Daily Operations Dashboard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)
- [`[F-010] Production Cost Presets & Baker Labor Rates`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets.md)
- [`[F-008] Hands-Free Kitchen: Voice Assistant`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md)
