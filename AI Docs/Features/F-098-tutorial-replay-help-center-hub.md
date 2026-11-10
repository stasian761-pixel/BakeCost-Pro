# [F-098] «Центр повторного обучения, возобновления туториала и кухонных шпаргалок» (Tutorial Replay & On-Demand Help Hub)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 0.3 (Help Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/feature-help-hub-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 7.1 (Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 1.1 (Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md), [Screen 0.2 (Feature Highlights Tour)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-tour-screen.md)

---

## Intent
Enables bakers to refresh their operational knowledge at any time by replaying the feature highlights tour [0.2], launching interactive guides, reviewing voice cheatsheets, and managing in-app tooltips via a persistent menu in Settings [7.1] and an optional Dashboard banner [1.1].

---

## Flow

**Trigger:** Tapping "🎓 Help & Interactive Guides" in Settings [7.1] or clicking the Dashboard prompt [1.1].

**Happy Path:**
1. **User:** opens Help & Interactive Guides in Settings.
2. **System:** displays Screen 0.3 with topic cards and replay options.
3. **User:** taps `[ 🎬 Смотреть экспресс-тур заново ➔ ]`.
4. **System:** opens Screen 0.2 with `origin=replay`.
5. **User:** reviews the cards and taps the close icon.
6. **System:** returns directly to the Help Hub without re-prompting setup forms.
7. **User:** resets tooltip history.
8. **System:** clears `viewed_tooltips` in `MMKV` and confirms with a Toast.

**Error Paths:**
- User dismisses Dashboard prompt via `(✕)` $\rightarrow$ System: sets `dashboard_help_banner_dismissed: true`, removing the prompt from the main feed while keeping Settings access intact.
- Network offline $\rightarrow$ System: all guides remain available locally.

**Post-conditions:**
- Tooltip visibility preferences are persisted locally.
- Tour can be re-run unlimited times.

---

## Preconditions
- User has opened the app.

---

## Acceptance Criteria
- [ ] **AC-1 (Settings Entry Point):** Settings [7.1] includes a visible entry `[ 🎓 Help & Interactive Guides ]`.
- [ ] **AC-2 (Dashboard Prompt):** Dismissible banner for new users who skipped the initial tour.
- [ ] **AC-3 (Safe Replay Bridge):** Closing the tour in replay mode returns directly to Help Hub.
- [ ] **AC-4 (Offline Voice Cheatsheet):** Instant bottom sheet with voice command examples.
- [ ] **AC-5 (Tooltip Reset):** Button clears viewed tooltips array and shows a toast.

---

## UI / UX Behavior
Screen: `ai_docs/screens/feature-help-hub-screen.md`
- Guide topic cards: $\ge 72$ dp height, amber icon badges.
- Native `Switch` control for tooltip toggling.

---

## Data Contract

```typescript
export interface HelpCenterConfigDTO {
  showContextualTooltips: boolean;
  helpBannerDismissed: boolean;
  viewedTooltipsList: string[];
  lastTourReplayTimestamp?: number;
}
```

---

## Out of Scope
- Real-time live operator chat support.
- Commercial third-party training courses.

---

## Technical Notes
- Statically bundled guides in JSON/Markdown.
- Fast state access via Zustand and `MMKV`.

---

## Related
- `ai_docs/screens/feature-help-hub-screen.md`
- `[F-097] Interactive Feature Highlights Tour with Skip Flow`
- `[F-099] Contextual Spotlight Walkthrough Engine`
