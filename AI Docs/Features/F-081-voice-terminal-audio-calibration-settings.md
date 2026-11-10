# [F-081] «Конфигуратор речевого ядра «Hands-Free Кухня» и интерактивное аудио-тестирование» (Voice Terminal Speech Calibration & Audio Feedback Hub)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 5.1 (Hands-Free Kitchen Terminal)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md), [Screen 0.1 (Onboarding 10-sec Voice Test)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)

---

## Intent
Delivers fine-grained calibration of the hands-free voice assistant engine (TTS speaker profile selection, speech pacing, acoustic earcon chimes, and bandpass kitchen equipment noise filters) featuring an integrated, single-tap microphone and speaker diagnostic session directly within settings.

---

## Flow

**Trigger 1:** Altering voice synthesiser profile, speech pacing, earcon chimes, or acoustic filtering selectors on [Screen 7.1].  
**Trigger 2:** Tapping the diagnostic action button `[ 🎙 Протестировать микрофон и динамик ]`.

**Happy Path 1 (Configuring Speech Synthesis & Audio Feedback):**
1. **User:** taps the synthesizer profile selector and picks `[ Алена (женский) ▼ ]` (or `[ Филипп (мужской) ▼ ]`).
2. **User:** adjusts speech rate to `[ 1.0x (нормальная) ▼ ]` (options: `0.8x`, `1.0x`, `1.2x`).
3. **User:** keeps the checkbox checked `[✓] Sound chime on command recognition`.
4. **User:** selects acoustic filter profile `[ ● Шумная кухня ]` (activating digital bandpass filtering to suppress low-frequency convection oven hums and mixer motors).
5. **System:** reactively stores settings into the `voiceSettings` object within SQLite table `settings` and the Zustand store.
6. **System:** on voice switch, renders a 1-second preview audio sample in the selected voice: *«Голос настроен»*.

**Happy Path 2 (Interactive Diagnostic Test with Spoken Text Echo):**
1. **User:** taps `[ 🎙 Протестировать микрофон и динамик ]`.
2. **System:** temporarily suspends background audio, sounds a gentle earcon chime, and transitions the button into a pulsing recording state: `[ 🔴 Говорите: «Тест связи»... 3с ]`.
3. **User:** speaks into device: *«Тест связи»* (or any culinary phrase, e.g., *«Маскарпоне 500 грамм»*).
4. **System:** captures the microphone audio stream, displaying a dynamic real-time RMS volume waveform.
5. **System:** upon 3 seconds elapse (or silence detection), halts recording, transcribes speech via On-Device STT, and displays a prominent visual text echo:
   `🗣 You said: «Тест связи»` (with recognition quality confidence indicator).
6. **System:** dynamically synthesizes voice confirmation through the speaker using the selected TTS voice profile:
   *«You said: «Тест связи». Recognized successfully, audio quality is crystal clear!»*.
7. **System:** renders an inline green success badge: `✅ Microphone and speaker operating normally (Noise level: 24 dB)`.

**Error Paths:**
- Missing OS audio recording permission $\rightarrow$ System: requests `RECORD_AUDIO` permission, presenting a guidance toast if declined: *«Без доступа к микрофону голосовой ассистент недоступен. Разрешите доступ в настройках устройства»*.
- No audio detected during test (silent room or clogged microphone) $\rightarrow$ System: after 3 seconds, displays guidance: *«Звук не обнаружен. Проверьте громкость голоса и чистоту микрофона»*.
- Heavy background noise detected ($> 75$ dB) during test $\rightarrow$ System: completes transcription but displays warning badge: *«Обнаружен сильный фоновый шум. Рекомендуем включить режим "Шумная кухня"»*.

**Post-conditions:**
- Updated `voiceSettings` are saved to SQLite.
- Subsequent launches of the Hands-Free Kitchen terminal [Screen 5.1] automatically apply chosen speech profiles and filtering parameters.

---

## Preconditions
- The mobile device is equipped with a functioning microphone and audio speaker.
- Screen 7.1 is active.

---

## Acceptance Criteria
- [ ] **AC-1 (TTS Voice Selection):** Supports both `alena_female` and `filipp_male` voice profiles with an instant $\le 1.5$s audible preview sample upon selection.
- [ ] **AC-2 (Speech Rate Pacing):** Pacing is adjustable between `0.8x`, `1.0x`, and `1.2x` without audible pitch distortion.
- [ ] **AC-3 (Chime Earcon Toggles):** The `audioFeedbackEnabled` flag toggles the acoustic listening-start and command-completion chime earcons.
- [ ] **AC-4 (Kitchen Noise Suppression):** `noisy_kitchen` mode activates digital filtering across 50–300 Hz frequencies (hood hums and planetary mixer motors) and increases silence threshold by 6 dB.
- [ ] **AC-5 (Diagnostic Loop with Dynamic Text Echo):** Tapping `[ 🎙 Протестировать микрофон и динамик ]` finishes the complete cycle (record $\rightarrow$ On-Device STT $\rightarrow$ render visual text echo $\rightarrow$ dynamic synthesized confirmation: *«You said: "[phrase]". Recognized successfully...»*) in $\le 4.5$ seconds, verifying speech recognition accuracy under ambient kitchen acoustics.
- [ ] **AC-6 (Kitchen Ergonomics):** The diagnostic button meets a minimum height of $48$ dp with a high-visibility microphone icon and accessible recording states.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- Section 6: Hands-Free Kitchen Mode (Block 4.6):
  - Card container: `mt-4 p-4 rounded-2xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-sm`.
  - Section header: `text-sm font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3`.
  - Setting dropdown selectors: `w-full h-12 rounded-xl bg-neutral-100 dark:bg-neutral-700 px-3 flex-row items-center justify-between text-neutral-900 dark:text-neutral-100 text-sm font-medium mt-1.5`.
  - Diagnostic button: `w-full h-12 rounded-xl bg-primary-50 dark:bg-primary-950/60 border border-primary-300 dark:border-primary-800 text-primary-700 dark:text-primary-300 font-semibold text-sm flex-row items-center justify-center gap-2 mt-4`.

---

## Data Contract

```typescript
export interface VoiceAssistantSettingsDTO {
  ttsVoiceId: 'alena_female' | 'filipp_male';
  speechRate: 0.8 | 1.0 | 1.2;
  audioFeedbackEnabled: boolean;
  noiseFilterMode: 'noisy_kitchen' | 'standard';
}

export interface AudioTestSessionResultDTO {
  success: boolean;
  detectedText?: string;              // "mic check"
  ambientNoiseDb: number;             // 24.5
  latencyMs: number;                  // 620
  errorMessage?: string;
}
```

---

## Out of Scope
- Full-screen hands-free cooking terminal and 1.5m cost HUD — specified in [F-010], [F-049].
- Voice-activated pan dimension resizing — specified in [F-048].
- Free-tier 3-minute voice quota enforcement — specified in [F-027] / [Screen 7.3].

---

## Technical Notes
- TTS output is powered by `expo-speech` passing configured `voice` and `rate` options.
- The microphone test employs `expo-av` to capture short audio buffers and calculate RMS decibels.
- The `noisy_kitchen` profile passes acoustic bandpass parameters to the local Vosk / On-Device Whisper module during listener initialization.

---

## Related
- [`[F-010] Hands-Free Kitchen: Voice Assistant`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md)
- [`[F-049] High-Contrast 1.5m Kitchen Cost & Margin Billboard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-049-kitchen-billboard-cost-monitor.md)
- [`[F-052] Kitchen Noise-Resistant STT Fuzzy Matcher & Ambiguity Resolver`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-052-kitchen-noise-fuzzy-ingredient-resolver.md)
- [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- [Screen 5.1 (Hands-Free Kitchen Terminal)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)
