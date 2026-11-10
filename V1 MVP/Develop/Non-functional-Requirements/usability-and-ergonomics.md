# Kitchen Ergonomics & Usability Requirements V1 MVP: «BakeCost Pro»

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platform:** Android Mobile App (React Native / Expo SDK 52+, NativeWind v4)  
> **Related Documents:**  
> * 📄 [Kitchen Guard Keep-Awake Feature: Features/VF-012-kitchen-guard-screen-wake-lock.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)  
> * 📄 [V1 MVP Screens Map: Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md)  
> * 📄 [V1 MVP Technical Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> * 📄 [Customer Pain Points Analysis: Marketing/Pain CA/customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Kitchen Ergonomics Manifesto («Kitchen Guard»)

A confectionery kitchen is a harsh environment for mobile touchscreen interaction:
* **Residues:** The baker's hands are frequently coated in flour, powdered sugar, melted chocolate, or greasy buttercream;
* **Gloves:** Bakers routinely wear heavy nitrile or vinyl gloves that reduce capacitive touchscreen responsiveness;
* **Viewing Distance:** The smartphone rests on an angled stand on the worktable at a distance of **80–120 cm** from the chef's eyes;
* **Glaring Light:** Intense overhead task lighting and exhaust hood lamps cause glare and reflections across the screen glass;
* **Time Stress:** Hot caramel or sponge cakes in the oven demand instant interaction without navigation friction through complex sub-menus.

The BakeCost Pro V1 MVP interface is intentionally engineered not as a passive desktop spreadsheet, but as an **industrial kitchen control terminal**.

---

## 2. Interactive Touch Target Dimensions (Touch Targets)

```mermaid
flowchart TD
    subgraph Targets ["Touch Target Standards"]
        Standard["Standard controls & list rows:\n$\ge 48 \times 48$ dp (Material Design minimum)"]
        Kitchen["Core calculator buttons:\n$\ge 56 \times 56$ dp (operable in heavy gloves)"]
        Primary["Primary Screen Action (CTA):\nHeight $\ge 60$ dp, width 100% of container"]
    end
    subgraph Spacing ["Accidental Mis-tap Protection"]
        Gap["Spacing between adjacent touch targets:\n$\ge 12$ dp (prevents mis-tapping neighboring buttons)"]
    end
```

| Interface Element Type | Minimum Clickable Area | Purpose / Context |
| :--- | :---: | :--- |
| **Primary Call-to-Action (CTA)** | $100\% \times 60$ dp | «Рассчитать смету», «Сохранить десерт», «Поделиться с клиентом» |
| **NumPad Buttons & Steppers (+ / -)** | $\ge 56 \times 56$ dp | Entering weights, adjusting pan diameter, rapid weight calibration |
| **List Rows & Checkbox Toggles** | $\ge 48 \times 48$ dp | Selecting ingredient categories, toggling dessert layers |
| **Slider Thumbs** | $\ge 40 \times 40$ dp (hitSlop: 12 dp) | Adjusting shrinkage (1%–20%) and margin sliders (30%–70%) |
| **Modal Dismiss Touchpoints** | $\ge 48 \times 48$ dp (hitSlop: 16 dp) | Closing modal sheets |

---

## 3. Screen Wake-Lock Management (Keep-Awake Guard)

* **Problem Statement:** Mobile screens sleep after 30–60 seconds of inactivity. Bakers must unlock their phones with elbows or dirty knuckles while actively kneading dough or piping cream.
* **Solution ([VF-012](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)):**
  * The `expo-keep-awake` module prevents screen timeout on active kitchen workflows:
    1. Dessert Builder & Costing Calculator (`dessert-calculator-screen.md`);
    2. Pan Scaler tool (`pan-scaler-screen.md`);
    3. Sub-recipe formulation view.
  * Status-bar visual indicator: badge `🔥 Экран активен`.
  * User toggle in Bakery Settings: allows disabling Keep-Awake to conserve battery.

---

## 4. Visual Contrast & Distant Legibility

```mermaid
flowchart LR
    A["100 cm Distance"] --> B["Key Quote Figure:\nSize $\ge 24$ sp Bold"]
    B --> C["WCAG AAA Contrast:\n$\ge 7.0:1$ on warm paper background"]
    C --> D["Instant Legibility in 0.3 s"]
```

1. **Typographic Hierarchy:**
   * Primary economic readouts (Final Cost, Weight, Recommended Price, 50% Deposit) render in large display font: **$\ge 24$ sp bold**.
   * Secondary captions and ingredient weights: **$\ge 16$ sp semi-bold**.
   * Micro-typography smaller than $14$ sp is strictly forbidden on active kitchen screens.
2. **Color Contrast:**
   * Contrast ratio between text and background: **$\ge 4.5:1$** for body text (WCAG AA) and **$\ge 7.0:1$** for primary monetary figures (WCAG AAA).
   * Glare protection: uses a warm confectionery palette (`#FAFAF8` background, `#1E1B18` primary body, warm caramel terracotta `#E07A5F` for core focal points).

---

## 5. Mis-tap Defense & Input Ergonomics

1. **Debounce Guard:**
   * All calculation, save, add-row, and reset buttons include a hardware-level **500 ms** debounce.
   * Eliminates accidental duplicate rows or unintentional form submissions from shaky hands.
2. **Custom Large NumPad Replacing System Keyboard:**
   * Default Android virtual keyboards have small buttons cluttered with letters and commas that are awkward in a kitchen.
   * Number inputs trigger a custom numeric pad with large $70 \times 60$ dp keys containing only digits `0-9`, quick backspace `⌫`, and step increments `+50 г / +100 г`.
3. **Two-Step Destructive Action Confirmations:**
   * Deleting a dessert, sub-recipe, or purging database tables requires explicit modal confirmation.
   * The «Удалить» button in modals is highlighted in warning red and spaced at least 24 dp away from «Отмена».

---

## 6. Haptic Feedback

In noisy commercial bakeries (planetary mixers spinning, convection ovens humming, ventilation hoods roaring), auditory cues are often drowned out. Tactile haptic feedback via `expo-haptics` provides physical confirmation:

| User Action | Haptic Pattern | Purpose |
| :--- | :--- | :--- |
| **Stepper Step (+ / -)** | `Haptics.impactAsync(Light)` | Crisp click confirming weight increment |
| **Tab Transition / Swipe** | `Haptics.selectionAsync()` | Smooth tactile confirmation between screens |
| **Successful Calculation / Save** | `Haptics.notificationAsync(Success)` | Double pulse confirming price freeze |
| **Low Margin Warning (<30%)** | `Haptics.notificationAsync(Warning)` | Distinct pulsation warning of low profitability |
| **Destructive Action (Deletion)** | `Haptics.notificationAsync(Error)` | Heavy vibration attracting conscious attention |

---

## 7. Single-Handed Reachability («Thumb Zone»)

* Over 80% of pastry chefs hold their phone in one hand while the other holds a whisk, spatula, or piping bag.
* **Layout Rules:**
  * Top 30% of the screen is reserved strictly for passive visual summaries (dessert name, status card);
  * Bottom 50% («Thumb Zone») houses all primary active controls, steppers, sliders, and the «Рассчитать смету» button.
