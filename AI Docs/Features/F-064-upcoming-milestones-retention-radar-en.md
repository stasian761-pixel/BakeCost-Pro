# [F-064] Upcoming Milestones & Proactive Retention Radar

> **Status:** ✅ MVP  
> **Date:** September 2026 (Updated: Configurable Lookahead Window & Tone of Voice Message Designer)  
> **Section:** Features  
> **Target Screen:** [Screen 6.1 (Client CRM Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen-en.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 1.1 (Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md), [Screen 4.2 (Order Details Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen-en.md), [Screen 6.2 (Customer Profile & History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen-en.md), [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)

---

## Intent
Drives bakery repeat sales by proactively monitoring annual client milestone dates (children's birthdays with auto-incrementing age, spouse birthdays, anniversaries, corporate celebrations), rendering dynamic coral alerts within a customizable advance lookahead window (7 / 14 / 21 / 30 days), and dispatching personalized booking reminders into Max Messenger tailored to the baker's chosen Tone of Voice (informal, formal, or custom template).

---

## Flow

**Trigger:** Tapping filter chip `[ 🎂 Upcoming Milestones (N) ]` on [Screen 6.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen-en.md), viewing a client directory card with an active celebration tag, or tapping the celebration radar widget on [Screen 1.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md).

**Happy Path 1 (Milestone discovery with custom advance notice window):**
1. **System:** reads lookahead window parameter $T_{window}$ from [Screen 7.1 Settings](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md) (`milestoneNoticeDays`: 7, 14, 21, or 30 days; default 14 days). Bakers crafting multi-tiered wedding cakes can expand this to 21 or 30 days.
2. **System:** upon opening the directory, calculates days remaining until the nearest recurring milestone anniversary:
   $$\Delta days = D_{event\_cycle} - D_{now}$$
3. **System:** for all records where $0 \le \Delta days \le T_{window}$, flags `isUpcomingSoon = true`.
4. **System:** displays upcoming celebrations count in CRM header: `Upcoming Milestones: 3 🎂`.
5. **User:** taps `[ 🎂 Upcoming Milestones (3) ]` filter chip.
6. **System:** filters directory down to clients with imminent events within $T_{window}$, sorting by ascending $\Delta days$ (most imminent first).

**Happy Path 2 (Proactive reach-out with tailored Tone of Voice):**
1. In client card "Anna Smirnova", baker spots coral reminder badge:  
   `🎂 Son Artyom (10 yrs) — Sep 27 🎈 (in 5 days)`.
2. **User:** taps `[ 💬 Max Chat ]` on the customer card.
3. **System:** reads active message template from [Screen 7.1 Settings]:
   - **Preset A — «Informal (Friendly)»:**  
     *«Hi Anna! Artyom's 10th birthday is coming up on September 27th 🎂🎉 Remember the berry cake we baked last year? Would you like to reserve your baking slot ahead of time so we can prepare custom decor?»*
   - **Preset B — «Formal (Respectful)»:**  
     *«Dear Anna, Artyom's 10th birthday celebration is approaching on September 27th 🎂 Would you like to reserve an order slot with our bakery in advance? We would be delighted to craft a special centerpiece for your celebration!»*
   - **Preset C — «Custom Template»:**  
     Populates baker's custom markdown string replacing `{name}`, `{event}`, `{age}`, `{date}` tags.
4. **System:** deep-links into Max Messenger with pre-populated, context-rich text.
5. **User:** reviews and sends the message inside Max Messenger conversation in one tap.

**Happy Path 3 (Dynamic age progression):**
1. Database contains child birthdate `2016-09-27`.
2. **System:** in year 2026 automatically determines age: $2026 - 2016 = 10\text{ years old}$ and displays "Artyom (10 yrs)" without requiring manual dossier updates.

**Error Paths:**
- Event has already passed earlier this month → System: rolls calculation forward to the subsequent calendar year ($+365$ days), suppressing false alarms.
- Client record contains month and day only (no birth year) → System: omits `{age}` tag gracefully: *«Upcoming celebration: Anniversary — Oct 15»*.
- No milestones scheduled within $T_{window}$ days → tapping filter renders empty state: *«No celebrations scheduled for the next [T_window] days. Great time to reach out to regular customers with seasonal specials!»*.

**Post-conditions:**
- Baker is alerted to imminent customer celebrations aligned with their personal production lead times (up to 30 days) and communicates in their authentic Tone of Voice.

---

## Preconditions
- Milestone dates stored in customer records (`targetDate` formatted as `YYYY-MM-DD` or `MM-DD`).
- Lookahead window and message template configured in Settings [Screen 7.1] (or system defaults active).

---

## Acceptance Criteria
- [ ] **AC-1 (Configurable Lookahead Window):** Events are tagged with `Upcoming Milestone` strictly when $0 \le \Delta days \le T_{window}$, where $T_{window} \in \{7, 14, 21, 30\}$ days (configured in Screen 7.1, defaults to 14 days).
- [ ] **AC-2 (Year-End Boundary Crossing):** Celebrations falling in early January calculate correctly when queried in late December (e.g. on Dec 28, Jan 4 shows 7 days remaining).
- [ ] **AC-3 (Automatic Age Calculation):** When birth year is stored, turning age is evaluated automatically at query time.
- [ ] **AC-4 (Tone of Voice Message Templating):** Tapping chat button in Max utilizes the active Tone of Voice preset from [Screen 7.1], accurately interpolating `{name}`, `{event}`, `{age}`, `{date}` tags.
- [ ] **AC-5 (Exact Filter Badge Count):** Count rendered inside `[ 🎂 Upcoming Milestones (N) ]` equals the exact number of distinct clients having $\ge 1$ imminent milestone within $T_{window}$.
- [ ] **AC-6 (Coral Alert Styling):** Imminent celebration cards are styled with distinct border `border-rose-300 bg-rose-50 dark:bg-rose-950/20` and cake glyphs.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/clients-registry-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen-en.md)
- Milestone Banner inside card:
  `bg-rose-500/10 border border-rose-300 dark:border-rose-800 rounded-lg p-2.5 my-1.5 flex-row items-center justify-between`.
  - Leading block: `flex-row items-center gap-2`.
    - Icon: `Cake` (`w-4 h-4 text-rose-600 dark:text-rose-400`).
    - Title: `text-sm font-semibold text-rose-900 dark:text-rose-200` (*«Son Artyom (10 yrs) — Sep 27 🎈»*).
  - Trailing badge: `bg-rose-200 dark:bg-rose-800/80 px-2 py-0.5 rounded-full text-xs font-bold text-rose-900 dark:text-rose-100` (*«in 5 days»*).

Settings Screen: [AI Docs/Screens/bakery-settings-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)
- Lookahead window chips: `[ 7 days ]  [● 14 days ]  [ 21 days ]  [ 30 days ]`.
- Tone of Voice selector: `[● Informal ]  [ Formal ]  [ Custom Template ]`.
- Template editor (when Custom selected): multiline text area with variable insertion chips `{name}`, `{event}`, `{age}`, `{date}`.

---

## Data Contract

```typescript
export type ToneOfVoiceType = 'friendly_informal' | 'formal_respectful' | 'custom';

export interface CrmMilestoneSettings {
  milestoneNoticeDays: 7 | 14 | 21 | 30; // 14 (default)
  activeToneOfVoice: ToneOfVoiceType;
  customTemplateText?: string;
}

export interface ClientMilestoneAlert {
  id: string;                         // Milestone UUID
  clientId: string;                   // Customer UUID
  clientFullName: string;             // "Anna Smirnova"
  clientPhone: string;                // "+7 999 123-45-67"
  eventType: 'child_birthday' | 'spouse_birthday' | 'client_birthday' | 'anniversary' | 'corporate';
  title: string;                      // "Son Artyom"
  birthYear?: number;                 // 2016
  computedTurningAge?: number;        // 10
  targetDateMonthDay: string;         // "09-27"
  daysUntilEvent: number;             // 5
  isImminent: boolean;                // true (<= milestoneNoticeDays)
  compiledMessageText: string;        // Compiled message reflecting active Tone of Voice
}

export interface UpcomingMilestonesSummaryResponse {
  upcomingCount: number;
  noticeWindowDays: number;           // 7 | 14 | 21 | 30
  imminentMilestones: ClientMilestoneAlert[];
}
```

---

## Out of Scope
- Automated bot messaging without baker confirmation — every text is personally vetted and dispatched by the baker.
- Scraping external social networks (Instagram/VK) to harvest dates.

---

## Technical Notes
- Template compiler utility:
  ```typescript
  export function compileMilestoneMessage(
    template: string, 
    context: { name: string; eventTitle: string; age?: number; date: string }
  ): string {
    return template
      .replace(/{name}/g, context.name)
      .replace(/{event}/g, context.eventTitle)
      .replace(/{age}/g, context.age ? `${context.age}` : '')
      .replace(/{date}/g, context.date);
  }
  ```
- Lookahead window setting is saved in SQLite settings table and cached in Zustand selector `useSettingsStore(s => s.crmSettings)`.

---

## Related
- [`[F-063] Smart Client Search, Segment Chips & Multi-Criteria Sorting Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-063-clients-smart-search-filter-sorting-en.md)
- [`[F-065] Client LTV Ledger, Loyalty Tier Badging & Allergen Warning Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-065-client-ltv-loyalty-tier-allergen-guard-en.md)
- [`[F-066] One-Tap Communications & Max Messenger Deep Linking`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-066-one-tap-client-comms-max-integration-en.md)
- [clients-registry-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen-en.md)
- [daily-operations-dashboard-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen-en.md)
- [bakery-settings-screen-en.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen-en.md)
