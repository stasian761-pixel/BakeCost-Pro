# Task 16: Confectionery CRM, LTV Ledger, and Retention Radar

> **Status:** 🛠️ Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Target Platform:** React Native (Expo SDK 52+) / TypeScript / Expo SQLite / Drizzle ORM  
> **Target Screens:** [Screen 6.1: CRM Client Directory](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-list-screen.md), [Screen 6.2: Client Profile & LTV Ledger](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [Screen 6.3: Client Contact Editor](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)  
> **Related Specifications:**  
> * [F-063: SQLite FTS5 Intelligent Full-Text Search and CRM Filters](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-063-clients-smart-search-filter-sorting.md)  
> * [F-064: Upcoming Milestones Retention Radar and Repeat Sales](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md)  
> * [F-065: Client LTV Calculation, Loyalty Tiering, and Allergen Monitor](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-065-client-ltv-loyalty-tier-allergen-guard.md)  
> * [F-066: One-Tap Omnichannel Client Comms and Max Integration](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-066-one-tap-client-comms-max-integration.md)  
> * [F-067: Client LTV & Loyalty Engine](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-067-client-ltv-loyalty-engine.md)  
> * [F-070: Family Calendar Dossier and 1-Tap Tailored Max Promo Pitch](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-070-milestones-tailored-max-promo-pitch.md)  
> * [F-072: Client Contact Entry Form and CIS Phone Mask](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-072-client-contact-form-unsaved-guard.md)  
> * [F-073: Client Loyalty Discount Configurator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-073-client-loyalty-discount-configurator.md)  
> * [F-077: Dynamic Family Date Builder and Age Calculation Engine](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-077-family-milestones-dynamic-builder-age-engine.md)  
> * [F-078: Client Deletion Active Orders Integrity Guard](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-078-client-deletion-active-orders-integrity-guard.md)  
> * [Table 13: clients](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/13-clients.md)  
> * [Table 14: client_milestones](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/14-client-milestones.md)  
> **Purpose:** Technical implementation of local confectionery CRM, high-speed SQLite FTS5 search, Retention Radar for automated family anniversary notifications, LTV ledger with loyalty tier transitions, E.164 phone parser, and active order deletion integrity safeguards.

---

## 1. Executive Summary & Objective

In bespoke confectionery, client retention dominates business viability: acquiring a new custom cake buyer costs $500..800\text{ \ru}$ via social media ads, whereas repeat orders from family anniversaries carry zero acquisition cost. A home baker with 50 recurring family clients fills $> 80\%$ of monthly production capacity automatically.

**Core Objectives of Task 16:**
1. **Local CRM Directory on SQLite FTS5 ([F-063](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-063-clients-smart-search-filter-sorting.md), [Screen 6.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-list-screen.md)):**
   - High-speed full-text index across client names, notes, phones, and addresses with prefix queries ($< 15\text{ ms}$).
   - Loyalty filter tabs: `Все`, `Новые` ($1$ заказ), `Постоянные` ($2..4$ заказа), `VIP` ($\ge 5$ заказов или $\text{LTV} \ge 20\,000\text{ \ru}$).
   - Sorting options: по LTV (выручке), по числу заказов, по имени, по дате последнего заказа.
2. **Repeat Sales Retention Radar ([F-064](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md)):**
   - Background anniversary scanning with rolling horizons: $7$, $14$, $21$, and $30$ days.
   - Proactive morning local push notification scheduled at 09:00: *«У Елены через 14 дней день рождения дочки Софии (исполняется 5 лет). Предложить бронь торта?»*
3. **Client LTV Ledger & Loyalty Tiers ([F-065](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-065-client-ltv-loyalty-tier-allergen-guard.md), [F-067](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-067-client-ltv-loyalty-engine.md)):**
   - Real-time ledger tracking cumulative revenue ($\sum \text{agreed\_price}$), average order value ($\text{AOV} = \text{LTV} / N$), and outstanding receivables.
   - Automated discount badge tiers: $0\%$ (New), $3\%$ (Regular), $5\%$ (Loyal), $10\%$ (VIP/Partner).
4. **Max Deep Linking & E.164 Contact Form ([F-066](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-066-one-tap-client-comms-max-integration.md), [F-072](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-072-client-contact-form-unsaved-guard.md)):**
   - Deep link bridge into Max messenger (`max://chat?user_id=...`).
   - Adaptive CIS phone number formatter supporting $+7$ (Russia, Kazakhstan), $+375$ (Belarus), $+998$ (Uzbekistan).
   - Unsaved form changes prevention with alert guard.
5. **Family Milestones Dynamic Age Engine ([F-070](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-070-milestones-tailored-max-promo-pitch.md), [F-077](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-077-family-milestones-dynamic-builder-age-engine.md)):**
   - Calculates target age: $\text{Age} = \text{Target Year} - \text{Birth Year}$.
   - Generates pre-formatted personalized promo pitch for Max with 1-tap copy.
6. **Active Orders Deletion Integrity Guard ([F-078](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-078-client-deletion-active-orders-integrity-guard.md)):**
   - Hard block preventing client deletion if active undelivered orders (`status NOT IN ('delivered', 'cancelled')`) exist in SQLite.

---

## 2. Architecture & State Design

### 2.1. Retention Radar Architecture Flow

```mermaid
flowchart TD
    CRON["Scheduled Task (09:00 AM) / App Launch"] --> SCAN["Scan client_milestones (Drizzle)"]
    SCAN --> CALC["Filter Events: Today + 7..30 Days"]
    CALC --> AGE["Age Engine: Calc Upcoming Age"]
    AGE --> PUSH["Trigger Local Notification (expo-notifications)"]
    PUSH --> TAP["Pastry Chef Taps Notification"]
    TAP --> RADAR_UI["Screen 6.2: Client Profile & Radar Card"]
    RADAR_UI --> COPY["1-Tap Max Pitch: 'Елена, здравствуйте! Через 14 дней 5 лет Софии...'"]
    COPY --> MAX["Launch Max Messenger Deep Link"]
```

### 2.2. SQLite FTS5 Virtual Table Schema & Triggers

To deliver instantaneous offline search across thousands of clients without lagging the UI thread:

```sql
-- Migration: Add FTS5 search index for clients
CREATE VIRTUAL TABLE IF NOT EXISTS clients_fts USING fts5(
  client_id UNINDEXED,
  full_name,
  phone,
  notes,
  tokenize = 'unicode61 remove_diacritics 2'
);

-- Trigger on client insert
CREATE TRIGGER IF NOT EXISTS trg_clients_fts_insert AFTER INSERT ON clients
BEGIN
  INSERT INTO clients_fts (client_id, full_name, phone, notes)
  VALUES (new.id, new.full_name, new.phone, new.notes);
END;

-- Trigger on client update
CREATE TRIGGER IF NOT EXISTS trg_clients_fts_update AFTER UPDATE ON clients
BEGIN
  DELETE FROM clients_fts WHERE client_id = old.id;
  INSERT INTO clients_fts (client_id, full_name, phone, notes)
  VALUES (new.id, new.full_name, new.phone, new.notes);
END;

-- Trigger on client delete
CREATE TRIGGER IF NOT EXISTS trg_clients_fts_delete AFTER DELETE ON clients
BEGIN
  DELETE FROM clients_fts WHERE client_id = old.id;
END;
```

### 2.3. CIS Phone Number Normalizer & E.164 Engine ([F-072](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-072-client-contact-form-unsaved-guard.md))

```typescript
// src/features/crm/utils/phoneFormatter.ts
export interface ParsedPhoneResult {
  raw: string;
  e164: string;
  formatted: string;
  country: 'RU' | 'KZ' | 'BY' | 'UZ' | 'UNKNOWN';
  isValid: boolean;
}

export class CisPhoneParser {
  static parse(input: string): ParsedPhoneResult {
    const digitsOnly = input.replace(/\D/g, '');

    // Russia & Kazakhstan (+7)
    if (digitsOnly.startsWith('7') || (digitsOnly.startsWith('8') && digitsOnly.length === 11)) {
      const national = digitsOnly.startsWith('8') ? '7' + digitsOnly.slice(1) : digitsOnly;
      const valid = national.length === 11;
      const formatted = valid
        ? `+7 (${national.slice(1, 4)}) ${national.slice(4, 7)}-${national.slice(7, 9)}-${national.slice(9, 11)}`
        : `+${national}`;
      return { raw: input, e164: `+${national}`, formatted, country: 'RU', isValid: valid };
    }

    // Belarus (+375)
    if (digitsOnly.startsWith('375')) {
      const valid = digitsOnly.length === 12;
      const formatted = valid
        ? `+375 (${digitsOnly.slice(3, 5)}) ${digitsOnly.slice(5, 8)}-${digitsOnly.slice(8, 10)}-${digitsOnly.slice(10, 12)}`
        : `+${digitsOnly}`;
      return { raw: input, e164: `+${digitsOnly}`, formatted, country: 'BY', isValid: valid };
    }

    // Uzbekistan (+998)
    if (digitsOnly.startsWith('998')) {
      const valid = digitsOnly.length === 12;
      const formatted = valid
        ? `+998 (${digitsOnly.slice(3, 5)}) ${digitsOnly.slice(5, 8)}-${digitsOnly.slice(8, 10)}-${digitsOnly.slice(10, 12)}`
        : `+${digitsOnly}`;
      return { raw: input, e164: `+${digitsOnly}`, formatted, country: 'UZ', isValid: valid };
    }

    return { raw: input, e164: `+${digitsOnly}`, formatted: input, country: 'UNKNOWN', isValid: digitsOnly.length >= 10 };
  }
}
```

### 2.4. Retention Radar & Age Engine Service ([F-064](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md), [F-077](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-077-family-milestones-dynamic-builder-age-engine.md))

```typescript
// src/features/crm/services/RetentionRadarService.ts
import { db } from '@/shared/db';
import { clientMilestones, clients } from '@/shared/db/schema';
import { eq } from 'drizzle-orm';
import dayjs from 'dayjs';

export interface UpcomingMilestoneCard {
  milestoneId: string;
  clientId: string;
  clientName: string;
  clientPhone: string | null;
  maxMessengerId: string | null;
  title: string;
  kinshipRelation: string;
  daysRemaining: number;
  targetDate: string; // YYYY-MM-DD
  turningAge: number | null;
  suggestedPitchText: string;
}

export class RetentionRadarService {
  static async getUpcomingMilestones(horizonDays: number = 21): Promise<UpcomingMilestoneCard[]> {
    const allMilestones = await db
      .select({
        milestone: clientMilestones,
        client: clients,
      })
      .from(clientMilestones)
      .innerJoin(clients, eq(clientMilestones.clientId, clients.id));

    const today = dayjs();
    const currentYear = today.year();
    const upcoming: UpcomingMilestoneCard[] = [];

    for (const item of allMilestones) {
      const { milestone, client } = item;
      // Calculate next celebration occurrence
      let eventDate = dayjs(`${currentYear}-${String(milestone.eventMonth).padStart(2, '0')}-${String(milestone.eventDay).padStart(2, '0')}`);
      
      if (eventDate.isBefore(today, 'day')) {
        eventDate = eventDate.add(1, 'year');
      }

      const diffDays = eventDate.diff(today, 'day');

      if (diffDays >= 0 && diffDays <= horizonDays) {
        let turningAge: number | null = null;
        if (milestone.eventYear) {
          turningAge = eventDate.year() - milestone.eventYear;
        }

        const relationLabel = milestone.kinshipRelation === 'child' ? 'дочки/сына' : 'близкого человека';
        const ageString = turningAge ? ` (исполняется ${turningAge} лет)` : '';
        
        const suggestedPitchText = 
          `Здравствуйте, ${client.fullName}! 🎂\n` +
          `Приближается радостное событие — ${milestone.title}${ageString}!\n` +
          `Чтобы праздник прошел идеально и без спешки, предлагаю заранее забронировать дату торта на ${eventDate.format('D MMMM')}.\n` +
          `Подберем любимый декор? С удовольствием приготовлю для вас шедевр! ✨`;

        upcoming.push({
          milestoneId: milestone.id,
          clientId: client.id,
          clientName: client.fullName,
          clientPhone: client.phone,
          maxMessengerId: client.maxMessengerId,
          title: milestone.title,
          kinshipRelation: milestone.kinshipRelation,
          daysRemaining: diffDays,
          targetDate: eventDate.format('YYYY-MM-DD'),
          turningAge,
          suggestedPitchText,
        });
      }
    }

    return upcoming.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }
}
```

### 2.5. Active Orders Deletion Guard ([F-078](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-078-client-deletion-active-orders-integrity-guard.md))

```typescript
// src/features/crm/services/ClientDeletionGuard.ts
import { db } from '@/shared/db';
import { orders, clients } from '@/shared/db/schema';
import { eq, and, notInArray, isNull } from 'drizzle-orm';

export interface DeletionGuardResult {
  canDelete: boolean;
  activeOrdersCount: number;
  blockReason?: string;
}

export class ClientDeletionGuard {
  static async validateDeletion(clientId: string): Promise<DeletionGuardResult> {
    const activeOrders = await db
      .select({ id: orders.id, orderNumber: orders.orderNumber, status: orders.status })
      .from(orders)
      .where(
        and(
          eq(orders.clientId, clientId),
          isNull(orders.deletedAt),
          notInArray(orders.status, ['delivered', 'cancelled'])
        )
      );

    if (activeOrders.length > 0) {
      const orderNumbers = activeOrders.map(o => o.orderNumber).join(', ');
      return {
        canDelete: false,
        activeOrdersCount: activeOrders.length,
        blockReason: `Невозможно удалить клиента! У него есть ${activeOrders.length} активных заказов (${orderNumbers}). Сначала завершите или отмените заказы.`,
      };
    }

    return { canDelete: true, activeOrdersCount: 0 };
  }

  static async softDeleteClient(clientId: string): Promise<void> {
    const check = await this.validateDeletion(clientId);
    if (!check.canDelete) {
      throw new Error(check.blockReason);
    }

    await db
      .update(clients)
      .set({
        deletedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(clients.id, clientId));
  }
}
```

---

## 3. Step-by-Step Implementation Guide

### Step 1: SQLite FTS5 Client Search & Directory UI ([Screen 6.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-list-screen.md))
1. Execute FTS5 migration script on SQLite initialization.
2. In `src/features/crm/screens/ClientsListScreen.tsx`:
   - Search bar with instant prefix querying `SELECT client_id FROM clients_fts WHERE clients_fts MATCH '${query}*'`.
   - Segmented loyalty chips: `Все`, `Новые` (0-1 заказ), `Постоянные` (2-4), `VIP` (5+ или LTV > 20k ₽).
   - Display client avatar with initials, phone, total LTV badge (`18 500 ₽`), order count (`4 заказа`), and loyalty tier icon.

### Step 2: Retention Radar Banner & Morning Notifications ([F-064](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md))
1. Embed top carousel on Screen 6.1: «Радар повторных продаж».
2. Render horizontal cards for anniversaries occurring in the next 21 days with urgency badges (`Через 3 дня`, `Через 14 дней`).
3. Setup `expo-notifications` task to fire daily at 09:00:
   - Evaluates `RetentionRadarService.getUpcomingMilestones(14)`.
   - If milestones exist, dispatches local notification with direct deep link to the client profile.

### Step 3: Client Profile & LTV Ledger ([Screen 6.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md))
1. Build `ClientProfileScreen.tsx` displaying:
   - Header with full name, loyalty tier chip (`VIP - 10% скидка`), contact quick buttons (Call, Max chat, WhatsApp).
   - Financial LTV Ledger Card: Total spent (`total_spent_ltv_rub`), Completed orders count, Average ticket (`LTV / Count`), Outstanding debt balance (`outstanding_debt_rub`).
   - Medical Allergen Passport Card (Red border if allergens present).
   - Family Milestones List with button `[ + Добавить годовщину / ДР ]`.

### Step 4: Contact Entry Form with E.164 Mask & Guard ([Screen 6.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md), [F-072](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-072-client-contact-form-unsaved-guard.md))
1. In `ClientEditScreen.tsx`:
   - Full Name input (required).
   - Phone input with live formatter `CisPhoneParser.parse()`.
   - Max messenger profile ID and Telegram handle.
   - Loyalty discount selector: `0%`, `3%`, `5%`, `10%` ([F-073](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-073-client-loyalty-discount-configurator.md)).
2. Implement unsaved changes guard via `navigation.addListener('beforeRemove')`:
   - If form state is dirty, triggers alert: *«Несохраненные данные будут потеряны. Вы действительно хотите выйти?»*

### Step 5: Family Milestones Dynamic Builder & Age Engine ([F-070](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-070-milestones-tailored-max-promo-pitch.md), [F-077](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-077-family-milestones-dynamic-builder-age-engine.md))
1. In Client Profile, provide modal to add milestones:
   - Event Title (e.g. *«День рождения сына Максима»*).
   - Day & Month picker.
   - Birth Year (optional): auto-calculates upcoming turning age.
   - Kinship relation selector (`child`, `spouse`, `parent`, `self`).
2. Add 1-tap pitch generator: copies tailored proposal to clipboard and opens Max messenger chat.

### Step 6: Safe Client Deletion with Integrity Guard ([F-078](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-078-client-deletion-active-orders-integrity-guard.md))
1. In Client Profile action sheet, render `[ 🗑️ Удалить клиента ]`.
2. Run `ClientDeletionGuard.validateDeletion(clientId)`.
3. If blocked: display modal with list of conflicting active orders.
4. If valid: prompt confirmation dialog and execute soft delete.

---

## 4. Edge Cases & Resilience

1. **Leap Year Anniversaries (February 29):** If client milestone is set to Feb 29 and current year is non-leap, target celebration date evaluates to Feb 28 to ensure radar triggers.
2. **Offline Local Search Resiliency:** FTS5 table is refreshed via SQLite database triggers; no network dependency exists for search.
3. **Phone Formatting with Irregular Inputs:** Any non-standard international format gracefully defaults to sanitized raw input without throwing exceptions.
4. **Negative LTV / Refunds:** In case of order refunds, client LTV is dynamically recalibrated via database ledger aggregation.

---

## 5. Acceptance Criteria & Definition of Done (DoD)

### Acceptance Criteria
- [ ] **AC-16.1:** SQLite FTS5 search delivers results in $< 15\text{ ms}$ on 1,000 client records.
- [ ] **AC-16.2:** Loyalty tier segments accurately categorize clients based on completed order counts and LTV.
- [ ] **AC-16.3:** Retention Radar surfaces anniversaries within 7, 14, 21, and 30 day windows.
- [ ] **AC-16.4:** Dynamic Age Engine calculates correct turning age based on birth year.
- [ ] **AC-16.5:** CIS phone parser normalizes numbers into valid E.164 formats for RU, KZ, BY, and UZ.
- [ ] **AC-16.6:** Unsaved form changes trigger confirmation dialog on navigation back.
- [ ] **AC-16.7:** Deleting a client with active undelivered orders is strictly blocked by `ClientDeletionGuard`.

### Definition of Done (DoD)
- Unit tests for `CisPhoneParser`, `RetentionRadarService`, and `ClientDeletionGuard` pass with $100\%$ success.
- UI components tested on iOS and Android devices with haptic feedback validation.
- SQL triggers and FTS5 table validated for consistency during full CRUD operations.
- Code formatted and documented according to project architectural standards.
