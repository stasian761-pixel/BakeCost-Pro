# [F-070] «Календарь семейных дат досье, 1-тап оффер в Max и утренний фоновый радар» (Dossier Family Milestones Calendar, 1-Tap Tailored Max Promo Pitch & 09:00 Morning Push Radar)

> **Status:** ✅ MVP  
> **Date:** September 2026 (Updated: Month/day precision age calculation, safe encodeURIComponent, and 09:00 AM push notifications)  
> **Section:** Features  
> **Target Screen:** [Screen 6.2 (Customer Profile & History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 6.1 (Client CRM Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md), [Screen 4.2 (Order Details Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 7.1 (Bakery Settings)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)

---

## Intent
Automates repeat bakery sales by tracking annual family celebrations (children's birthdays with precise day-and-month turning age calculations, spouse birthdays, anniversaries), triggering proactive 09:00 AM local system push notifications, and synthesizing a 1-tap bespoke commercial pitch into Max Messenger with robust URL sanitization (`encodeURIComponent`).

---

## Flow

**Trigger 1 (Manual):** Tapping `[ 💬 Предложить торт в Max со скидкой 5% ]` on an upcoming family milestone card within [ Экран 6.2 ](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md).

**Trigger 2 (Automated 09:00 Morning Radar):** Daily local background scheduler via `expo-notifications` wakes up at 09:00 AM, inspects SQLite, and detects milestones within the active lookahead window ($\le 14$ days).

**Happy Path 1 (Synthesizing & Dispatching Tailored Promo to Max Messenger):**
1. **User:** reviews the *«📅 ВАЖНЫЕ ДАТЫ И ПРАЗДНИКИ СЕМЬИ»* section for client «Анна Смирнова».
2. **System:** computes the exact days difference until the upcoming event cycle:
   $$\Delta days = D_{\text{event\_cycle}} - D_{\text{today}}$$
3. **System:** calculates the precise turning age for the celebration:
   - If birthday date this year is still ahead: $\text{turningAge} = \text{CurrentYear} - \text{BirthYear}$.
   - If birthday date this year has passed, next celebration cycle belongs to next year: $\text{turningAge} = (\text{CurrentYear} + 1) - \text{BirthYear}$.
4. **System:** styles the milestone in a coral alert pill *«Через 5 дн! 🎈»* and renders the customized promo CTA button: `[ 💬 Предложить торт в Max со скидкой 5% ]`.
5. **User:** taps the promo action button.
6. **System:** synthesizes personalized text factoring in Tone of Voice, client name, celebrant name, turning age, and favorite fillings.
7. **System:** executes strict parameter encoding via `encodeURIComponent(pitchText)`, safeguarding Cyrillic characters, percentage symbols (`5%`), quotation marks, emojis, and line breaks:
   `max://chat?phone=79991234567&text=%D0%90%D0%BD%D0%BD%D0%B0%2C%20...`
8. **System:** OS launches Max Messenger directly into the client conversation thread with the pre-filled message ready to send.

**Happy Path 2 (09:00 AM Morning Local Push Notification):**
1. At 09:00 AM, the background task detects that the client's son (Artyom, 10 yrs) has a birthday in 5 days.
2. **System:** delivers an offline local push notification to the lock screen:  
   *«🎈 Artyom's birthday (10 yrs) is in 5 days! Tap to dispatch celebration offer with 5% VIP discount in Max»*.
3. **User:** taps the notification.
4. **System:** opens the app, deep-links directly into customer profile [ Экран 6.2 ], and scrolls to the highlighted celebration card.

**Error Paths:**
- Max Messenger app is absent on device $\rightarrow$ System: copies the synthesized text to clipboard via `Clipboard.setStringAsync()`, triggers warning haptics `Haptics.notificationAsync(Warning)` and toast: *«Текст предложения скопирован. Выберите мессенджер для отправки»*, presenting OS Share Sheet.
- Milestone lacks birth year (month and day only) $\rightarrow$ System: calculates remaining days and synthesizes pitch without age (*«Совсем скоро праздник: День рождения Артема — 27 сентября!»*).
- Profile has no phone number attached $\rightarrow$ System: copies text to clipboard and alerts user: *«Номер телефона не указан в досье. Текст предложения скопирован в буфер»*.

**Post-conditions:**
- Tailored commercial offer delivered without manual drafting or URL formatting corruptions.

---

## Preconditions
- Client dossier contains a family celebration with a valid `MM-DD` or `YYYY-MM-DD` date.
- Local notification permission granted to `expo-notifications`.

---

## Acceptance Criteria
- [ ] **AC-1 (Exact Month/Day Turning Age Calculation):** Celebrant age considers both birth month and day:
  ```typescript
  const turningAge = (today.getMonth() > birthMonth || (today.getMonth() === birthMonth && today.getDate() > birthDay))
    ? (today.getFullYear() + 1 - birthYear)
    : (today.getFullYear() - birthYear);
  ```
- [ ] **AC-2 (Strict URL Encoding):** Deep link construction wraps message body in `encodeURIComponent()`. Percentages (`5%`), quotes, emojis (🎂, 🎉), and Cyrillic scripts must never truncate the URL or crash the native app.
- [ ] **AC-3 (09:00 AM Local Push Radar):** A daily local notification checks SQLite at 09:00 AM and dispatches alerts for milestones occurring in $\le 14$ days.
- [ ] **AC-4 (Coral Urgency Styling $\le 14$ Days):** Cards within lookahead window receive `bg-rose-50 text-rose-700` styling with countdown pill.
- [ ] **AC-5 (Loyalty Rate Integration):** Active `personalDiscountPercent` is automatically woven into both the CTA button label and message body when $>0\%$.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-profile-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)
- Milestones Container:
  `p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800`.
- Upcoming Event Card:
  `p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 mt-2`.
- Event Header Row:
  `text-sm font-semibold text-rose-900 dark:text-rose-200 flex items-center justify-between` (*«🎂 Son Artyom (10 yrs) — Sep 27 🎈»*).
- Days Pill:
  `px-2 py-0.5 rounded-full text-xs font-bold bg-rose-200 text-rose-900 dark:bg-rose-900 dark:text-rose-100` (*«In 5 days!»*).
- Pitch Action Button:
  `w-full h-11 mt-2.5 flex-row items-center justify-center gap-2 rounded-xl bg-primary-600 active:bg-primary-700 text-white font-medium text-xs shadow-sm`.

---

## Data Contract

```typescript
export interface GenerateMaxPitchRequest {
  clientId: string;
  milestoneId: string;
  toneOfVoice?: 'friendly' | 'formal' | 'custom';
}

export interface GenerateMaxPitchResult {
  clientPhone?: string;
  deepLinkUrl: string;
  synthesizedText: string;
  daysRemaining: number;
  calculatedAge?: number;
  copiedToClipboard: boolean;
}

export interface MorningMilestonePushPayload {
  notificationId: string;
  clientId: string;
  celebrantName: string;
  turningAge?: number;
  daysRemaining: number;
  targetDate: string; // MM-DD
  fireAtTimestamp: string; // ISO 8601 (09:00:00)
}
```

---

## Out of Scope
- Unsolicited bulk marketing blasts sent without pastry chef approval.
- Paid SMS or third-party web messaging gateways.

---

## Technical Notes
- Deep link implementation with safe encoding:
  ```typescript
  const cleanPhone = client.phone.replace(/\D/g, '');
  const encodedText = encodeURIComponent(pitchText);
  const deepLinkUrl = `max://chat?phone=${cleanPhone}&text=${encodedText}`;
  const canOpen = await Linking.canOpenURL(deepLinkUrl);
  if (canOpen) {
    await Linking.openURL(deepLinkUrl);
  } else {
    await Clipboard.setStringAsync(pitchText);
  }
  ```
- Scheduling daily 09:00 morning alarm:
  ```typescript
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🎈 Client Celebration Approaching!',
      body: `Artyom's birthday (${turningAge} yrs) is in 5 days. Tap to dispatch celebration offer in Max.`,
      data: { clientId: client.id, route: `/clients/${client.id}` },
    },
    trigger: { hour: 9, minute: 0, repeats: true },
  });
  ```

---

## Related
- [`[F-064] Upcoming Milestones & Proactive Retention Radar`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md)
- [`[F-066] One-Tap Communications & Max Messenger Deep Linking`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-066-one-tap-client-comms-max-integration.md)
- [client-profile-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)
