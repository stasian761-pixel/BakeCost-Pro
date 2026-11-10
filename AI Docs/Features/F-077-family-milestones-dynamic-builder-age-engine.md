# [F-077] «Динамический конструктор семейных дат, реактивный расчет возраста и подготовка базы повторных продаж» (Family Milestones Dynamic Builder, Reactive Age Engine & Re-engagement Prep)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 6.2 (Client Detailed Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [Screen 6.1 (Clients Registry / CRM)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md), [Screen 1.1 (Daily Operations Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Provides the baker with an interactive dynamic builder for adding, modifying, and deleting family celebratory events (relationship type, celebrant name, day, month, optional birth year, theme notes) with real-time reactive age calculations to power proactive re-engagement and annual recurring cake orders.

---

## Flow

**Trigger 1:** Tapping `[ ➕ Добавить памятную дату семьи ]` in Section 5 on [Screen 6.3].  
**Trigger 2:** Editing or deleting an existing milestone card in the event list.

**Happy Path 1 (Adding Milestone with Real-Time Age Computation):**
1. **User:** taps `[ ➕ Добавить памятную дату семьи ]`.
2. **System:** animates a fresh milestone card into the list and triggers `Haptics.impactAsync(Light)`.
3. **User:** selects kinship from dropdown `[ Ребенок ▼ ]`.
4. **User:** inputs celebrant's name ("Artem"), day ("27"), month ("September"), and birth year ("2016").
5. **System:** reactively calculates age based on the current calendar date and displays an informational tag: `➔ Calculated Age: 10 y.o.`.
6. **User:** enters theme notes: *"Loves superheroes and blue colors"*.
7. **User:** taps `[ 💾 Сохранить ]`.
8. **System:** writes the record into SQLite `client_milestones` table. The date is scheduled in the background push notifications engine and rendered on [Screen 6.2].

**Happy Path 2 (Deleting Milestone):**
1. **User:** taps `[ 🗑 Удалить ]` on an obsolete milestone card.
2. **System:** eliminates the card from form state and stages deletion in SQLite on save.

**Error Paths:**
- Invalid day of month (e.g. Feb 31) $\rightarrow$ System: auto-adjusts to maximum days in that month (Feb 28/29) with user notification.
- Birth year in the future $\rightarrow$ System: highlights year input in red: *"Birth year cannot be in the future"*; age calculation badge is suppressed.
- Blank name or unselected month $\rightarrow$ System: highlights mandatory fields in red before saving.

**Post-conditions:**
- Milestone dates are linked to `client_id` in `client_milestones`.
- Morning 09:00 AM retention radar ([F-064], [F-070]) receives updated anniversary records.

---

## Preconditions
- Screen 6.3 is mounted.

---

## Acceptance Criteria
- [ ] **AC-1 (Dynamic Event List):** Confectioner can add arbitrary number of events and remove items via `[ 🗑 Удалить ]` without screen freeze.
- [ ] **AC-2 (Kinship Selector):** Supports presets: `Child`, `Spouse`, `Self Birthday`, `Anniversary`, `Parents`, `Other`.
- [ ] **AC-3 (Reactive Age Calculator):** Entering birth year computes turning age reactively based on day, month, and current year.
- [ ] **AC-4 (Calendar Day Validation):** Prevents impossible dates (Feb 30/31, April 31, etc.).
- [ ] **AC-5 (Retention Radar Sync):** Stored events feed the local 09:00 AM push notification dispatcher 14 days ahead of time ([F-070]).

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
- Section 5 "Family Milestones & Celebrations":
  `mt-4 p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800`.
  - Milestone card: `p-3 rounded-xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 mt-2.5`.
  - Row layout: `flex-row gap-2 items-center flex-wrap`.
  - Age badge: `text-xs font-semibold text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/60 px-2 py-1 rounded-md mt-1`.
  - Add button: `w-full h-12 rounded-xl border border-dashed border-primary-600 dark:border-primary-400 text-primary-600 dark:text-primary-400 font-semibold text-sm flex items-center justify-center mt-3`.

---

## Data Contract

```typescript
export interface ClientMilestoneEditItem {
  id?: string;
  relationship: 'child' | 'spouse' | 'parent' | 'self' | 'anniversary' | 'other';
  personName: string;                 // "Artem"
  eventMonth: number;                 // 1-12
  eventDay: number;                   // 1-31
  birthYear?: number;                 // 2016
  notes?: string;                     // "Loves superheroes and blue colors"
}

export interface ClientMilestonesPayloadDTO {
  clientId: string;
  milestones: ClientMilestoneEditItem[];
}
```

---

## Out of Scope
- Scheduling local push alarms at 09:00 AM — covered in [F-070].
- 1-tap pitch template generator for Max Messenger — covered in [F-070].

---

## Technical Notes
- Stored in SQLite table `client_milestones` with foreign key: `FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE`.
- Turning age formula:
  `age = currentYear - birthYear - ((currentMonth < eventMonth || (currentMonth === eventMonth && currentDay < eventDay)) ? 1 : 0)`.

---

## Related
- [`[F-064] Upcoming Milestones & Proactive Retention Radar`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md)
- [`[F-070] Dossier Family Milestones Calendar, 1-Tap Tailored Max Promo Pitch & 09:00 Morning Push Radar`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-070-milestones-tailored-max-promo-pitch.md)
- [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
