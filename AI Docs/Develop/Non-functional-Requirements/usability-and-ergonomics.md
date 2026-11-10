# Kitchen Ergonomics, Usability, and Accessibility Requirements: «BakeCost Pro» (Full Ecosystem)

> **Status:** ✅ Approved  
> **Updated:** October 2026  
> **Section:** Develop / Non-functional Requirements  
> **Target Platforms:** Cross-platform mobile app Android / iOS (Kitchen UI Standards)  
> **Related Documents:**  
> * 📄 [Voice Kitchen Assistant: Features/voice-kitchen-assistant.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/voice-kitchen-assistant.md)  
> * 📄 [Technology Stack: Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Stack.md)  
> * 📄 [Application Screens Map: Screens/Readme.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme.md)  
> * 📄 [Customer Concept and Profile: Marketing/Customer profile/customer-profile.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Marketing/Customer%20profile/customer-profile.md)  

---

## 1. Ergonomic Paradigm («Kitchen-First UX»)

A pastry chef spends most of the workday in physical motion between ovens, planetary mixers, refrigeration units, and assembly tables. Across the **BakeCost Pro** ecosystem, interfaces are designed around the **«Kitchen-First UX»** paradigm, combining hands-free voice control, enlarged touch targets, and resilient visual-audio feedback loops.

---

## 2. Touchless Voice Control («Hands-Free Кухня»)

```mermaid
flowchart LR
    Baker["Chef in flour gloves / at oven"] -->|Voice Command| Mic["VoiceMicWidget Microphone Widget"]
    Mic -->|expo-speech-rec| STT["Local On-Device STT"]
    STT -->|Regex Intent Parser| Engine["Execute Action:\n• Quantity Input\n• Sponge Baking Timer\n• Cost Recalculation"]
    Engine -->|expo-speech| TTS["Voice Response TTS:\n«Добавлено 200 грамм масла»"]
    Engine -->|Haptics + Sound| Audio["Audio Confirmation Tone"]
```

### 2.1. Floating Voice Widget
* Anchored in the lower-right viewport quadrant across calculator and recipe editing screens with dimensions **$64 \times 64$ dp**.
* Features distinctive visual state animations (pulsing audio waveform while listening via `react-native-reanimated`).
* Supports single-tap activation using an elbow or forearm when hands are soiled.

### 2.2. Kitchen Ambient Noise Resilience
* Confectionery workspaces exhibit high ambient sound: exhaust hoods (60–70 dB), planetary mixer bowls (75–85 dB), running water in sinks.
* **Recognition Requirements:**
  * Reliable voice command parsing at signal-to-noise ratios (SNR) down to **12 dB**;
  * Mandatory spoken confirmation of parsed inputs (*«Таймер бисквита на 35 минут установлен»*), validating numeric comprehension without requiring the user to approach the display.

---

## 3. Touch Target Dimensions and Viewport Layout

| UI Element Type | Minimum Target Size (Android dp / iOS pt) | HitSlop Safety Zone | Application Context |
| :--- | :---: | :---: | :--- |
| **Floating Action Button (FAB Mic)** | **$64 \times 64$ dp** | 0 dp | Voice assistant quick trigger |
| **Call to Action Buttons (CTA)** | **$100\% \times 56$ dp** | 8 dp | «Рассчитать стоимость», «Сформировать смету MAX» |
| **Quantity Steppers & Calculator** | **$52 \times 52$ dp** | 12 dp | `+` and `-` buttons in recipe lines |
| **Directory List Rows (Clients & Items)** | **Height $\ge 64$ dp** | 0 dp | Swipe left/right gestures, navigation tap |
| **Interactive Sliders** | **Track 36 dp, Thumb 40 dp** | 16 dp | Margin and baking shrinkage sliders |

---

## 4. Visual Standards and Distance Readability

```mermaid
flowchart TD
    subgraph Distance ["Countertop Viewing Distance: 1.0 – 1.5 meters"]
        Metric["Key Quote Total:\n3 600 ₽ (1 800 ₽/kg)"]
        Style["Typography: 28 sp Bold, Contrast 8.2:1"]
        Badge["Margin Indicator:\nGreen badge '+52% Маржа'"]
    end
```

1. **Distance Readability (1.5 Meters):**
   * Key financial figures (selling price, product weight, 50% deposit amount, countdown timer) render at **$\ge 28$ sp Bold**.
   * Numbers format with thousand separators (`3 600 ₽` instead of `3600₽`) for instant peripheral visual absorption.
2. **Contrast and Workplace Illumination (WCAG 2.1 AA / AAA):**
   * Minimum text-to-background contrast ratio: **at least $4.5:1$** for body text and **$\ge 7.0:1$** for key metrics.
   * Automated Light and Dark Kitchen Mode switching to mitigate eye fatigue under evening bakery lighting.

---

## 5. Audio and Haptic Signaling (Kitchen Guard Feedback)

1. **High-Decibel Timer Audio (`expo-audio`):**
   * Oven baking completion triggers a high-pitched cyclic audio chime (`baking_alert.wav`), cutting through hood and oven ambient noise.
   * Plays at maximum system notification stream volume.
2. **Tactile Haptic Differentiation (`expo-haptics`):**
   * Every distinct action carries a characteristic haptic signature:
     - **Weight adjustment:** crisp light tap `Haptics.impactAsync(Light)`;
     - **Cascade catalog recalculation:** double medium impulse `Haptics.impactAsync(Medium)`;
     - **Client allergen warning (Nuts / Gluten):** high-priority warning pattern `Haptics.notificationAsync(Warning)`;
     - **Recipe deletion:** error confirmation pattern `Haptics.notificationAsync(Error)`.

---

## 6. Dual-Mode Orders Calendar (Calendar & Timeline UX)

* **«Month Grid» View (7x5):**
  * Color-coded workload density: green (1 order), orange (2–3 cakes), red (capacity overload $\ge 4$ cakes/day).
  * Instant visual evaluation of available booking slots for incoming inquiries.
* **«Deadline Timeline» View:**
  * Chronological vertical stream with real-time countdown (*«Осталось 3 часа 20 минут»*).
  * Color differentiation across 8 production stages (Выпечка $\to$ Пропитка $\to$ Декор $\to$ Выдача).
