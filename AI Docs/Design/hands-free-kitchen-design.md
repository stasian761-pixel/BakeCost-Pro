# Screen Design: «Hands-Free Кухня» (Hands-Free Kitchen Mode (Screen 5.1))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [hands-free-kitchen-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/hands-free-kitchen-screen.md)  
> **Expo Router Route:** `app/kitchen-mode/index.tsx` (Fullscreen)  
> **Style:** Frosted Kitchen Ledger — High Contrast Night/Kitchen Shift  
> **Purpose:** Visual and component design specification for the hands-free voice terminal: high-contrast dark espresso palette, 160 px pulsing microphone button, speech-to-text waveform, live baking timers, and one-tap voice undo action.

---

## 1. Art Direction & Visual Concept

The flagship voice-driven kitchen environment. When hands are coated in flour, chocolate, or butter, the chef interacts entirely via voice from across the kitchen counter.

- **High-Contrast Dark Theme (Kitchen Shift):**
  - Background: deep roasted espresso `bg-foreground` (`#24201D` / `oklch(0.29 0.025 55)`).
  - Copy: warm white parchment `text-background`.
  - Frosted panels: dark translucent glass `bg-background/10 border-background/15 backdrop-blur-xl`.
- **160 px Giant Pulsing Mic Orb:**
  - Floats centrally at **$160 \times 160$ px** (`size-40`) in vivid sage green `bg-success`.
  - `mic-pulse` effect: soft outer ring breathing continuously `scale(1) ➔ scale(1.35)` every 2.4 seconds.
- **Large STT Typography:** Real-time recognized phrases are rendered in bold **Sora** (`text-2xl font-semibold`), legible from 2 meters away.

---

## 2. Component Anatomy & Layout Hierarchy

```
Hands-Free Screen (min-h-screen bg-foreground text-background p-6 flex flex-col justify-between)
├── Header Area (flex items-center justify-between)
│   ├── TitleGroup
│   │   ├── Eyebrow ("РЕЖИМ КУХНИ" text-xs font-semibold text-success)
│   │   └── Title ("Слушаю…" font-display text-2xl font-semibold)
│   └── CloseButton (Button variant="secondary" size="icon" with X icon)
├── Center Voice Orb Area (flex-1 flex flex-col items-center justify-center text-center)
│   ├── GiantMicOrb (size-40 rounded-full bg-success text-success-foreground relative)
│   │   ├── PulseHalo (absolute inset-0 rounded-full bg-success/60 mic-pulse)
│   │   └── MicIcon (size-14 relative)
│   ├── RecognizedSpeech ("«Добавь маскарпоне 400 грамм»" font-display text-2xl)
│   └── AudioFeedbackSubtitle ("Маскарпоне добавлено · +336 ₽" text-sm text-background/60)
├── Active Baking Timers (Glass mb-4 border-background/10 bg-background/10 p-4 text-background)
│   ├── Left Column: Icon Clock3 + Label ("Бисквит в духовке")
│   └── Right Column: Countdown ("28:40" font-display text-xl font-bold)
└── Action Footer
    └── UndoButton (Button variant="secondary" size="lg" w-full with RotateCcw: "Отменить последнее")
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Fullscreen Screen Container:**  
  `relative flex min-h-screen flex-col bg-foreground p-6 text-background select-none`
- **Giant Mic Sensor:**  
  `relative grid size-40 place-items-center rounded-full bg-success text-success-foreground shadow-2xl active:scale-95 transition-transform`  
  Pulsing Halo: `absolute inset-0 rounded-full bg-success/60 mic-pulse pointer-events-none`  
  Mic Icon: `relative size-14`
- **Recognized Speech Heading:**  
  `mt-10 max-w-xs font-display text-2xl font-semibold text-background leading-snug`
- **Active Timer Card:**  
  `rounded-lg border border-background/10 bg-background/10 p-4 text-background backdrop-blur-xl flex items-center justify-between mb-4`
- **Undo Action Button:**  
  `w-full h-13 rounded-md bg-secondary/80 text-foreground font-semibold text-base flex items-center justify-center gap-2 shadow-soft`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **160 px Diameter Target:** Can be hit with an elbow, wrist, or forearm without error.
2. **Permanent Keep-Awake:** Screen remains on indefinitely while inside kitchen mode.
3. **Undo Safeguard:** Large footer button offers one-touch recovery from misunderstood vocal commands.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ РЕЖИМ КУХНИ                        ┌───────────┐ │
│ Слушаю…                            │    [ ✕ ]  │ │
│                                    └───────────┘ │
│                                                  │
│                     . - ~ - .                    │
│                 .-'           '-.                │
│               /     .-------.     \              │
│              |     /    🎙    \     |             │
│              |    |   160 px  |    |             │
│              |     \  ШАЛФЕЙ /     |             │
│               \     '-------'     /              │
│                 '-.   ((•))   .-'                │
│                     ' - ~ - '                    │
│                                                  │
│       «Добавь маскарпоне 400 грамм»              │
│                                                  │
│        Маскарпоне добавлено · +336 ₽             │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ ⏳ Бисквит в духовке                   28:40 │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ [ ↺ Отменить последнее действие               ]  │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Listening State:** Sage green halo pulses steadily.
- **Parsing Command:** Outer ring accelerates pulse rhythm; text appears via `float-in` animation.
- **Acoustic & Haptic Confirmation:** Successful intent recognition is acknowledged by a double chime and success haptic buzz.
