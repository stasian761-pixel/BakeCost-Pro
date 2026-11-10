# [F-063] «Интеллектуальный полнотекстовый поиск, сегментные фильтры и сортировка клиентской базы CRM» (Smart Client Search, Segment Chips & Multi-Criteria Sorting Engine)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 6.1 (Client CRM Directory)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 4.2 (Order Details Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 6.2 (Customer Profile & History)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [Screen 6.3 (Create Customer Contact)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)

---

## Intent
Provides pastry chefs with a lightning-fast (<15 ms) full-text search across all customer record attributes (name, phone number, company name, flavor notes, dietary restrictions) stored in local SQLite, paired with one-tap segment chips and multi-criteria sorting, allowing bakers to pinpoint clients instantly during active kitchen workflows.

---

## Flow

**Trigger:** Typing input into search field `[ 🔍 Search by name, phone or notes... ]`, tapping a segment chip (`[ All (48) ]`, `[ ⭐ VIP ]`, `[ 🆕 New ]`), or choosing an option in the sorting selector on [Screen 6.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md).

**Happy Path 1 (Full-text search by name or phone):**
1. **User:** taps search field and inputs name substring ("Anna") or the last digits of a phone number ("4567").
2. **System:** debounces keystrokes by 150 ms and executes a parameterized local query against SQLite FTS5 over `fullName`, `phone`, `companyName`, and `notes`.
3. **System:** refreshes directory cards with zero perceptible latency ($<15$ ms), highlighting matched substrings.
4. **System:** dynamically recalculates aggregate summary bar: *«Найдено клиентов: 2 • Суммарный LTV: 24 600 ₽»*.

**Happy Path 2 (VIP segment filter with LTV sorting):**
1. **User:** taps `[ ⭐ VIP ]` segment chip.
2. **System:** filters list down to clients with cumulative $LTV \ge 15\,000$ ₽.
3. **User:** selects `[ По выручке (LTV) ▾ ]` from the sorting dropdown.
4. **System:** orders client records by descending revenue, placing top-paying customers at the top of the viewport.

**Happy Path 3 (Searching dietary restrictions and taste notes):**
1. **User:** enters dietary preference keyword: "sugar-free" or "raspberry".
2. **System:** queries `allergensList`, `favoriteFlavors`, and freeform notes, returning matching customers.

**Error Paths:**
- Query yields no matching records → System: displays contextual Empty State: *«No customers found matching "[query]"»* with actions `[ Clear Filter ]` and `[ ➕ Добавить клиента "[запрос] " ]`.
- Special SQL characters entered (`'`, `"`, `%`, `_`, `;`, `--`) → System: sanitizes input string before dispatching FTS5 query, mitigating syntax errors and injection risks.
- Search opened with 0 clients in database → System: renders onboarding empty state: *«Your customer database is empty. Add your first client to start logging orders»* with action `[ + Добавить клиента ]`.

**Post-conditions:**
- Client list filtered and ordered according to selected criteria.
- Filter criteria and search query remain preserved in session state during navigation.

---

## Preconditions
- Local SQLite database initialized with `clients` table and FTS5 indexing.

---

## Acceptance Criteria
- [ ] **AC-1 (FTS5 Search Performance):** Search across a 1,000-record database completes in $<15$ ms without stuttering UI thread.
- [ ] **AC-2 (Phone Number Normalization):** Query matches formatted numbers (`+7 (999) 123-45-67`) and unformatted sequences (`999123`, `4567`).
- [ ] **AC-3 (Notes & Flavor Keyword Matching):** Taste preferences ("gluten-free", "pistachio", "strawberry") accurately scan `favoriteFlavors`, `allergensList`, and `notes`.
- [ ] **AC-4 (Segment Chips Logic):**
  - `[ All ]` displays all active clients;
  - `[ ⭐ VIP ]` strictly filters clients with $LTV \ge 15\,000$ ₽;
  - `[ 🆕 New ]` filters clients with exactly 1 completed order;
  - `[ Corporate ]` filters clients with populated company name.
- [ ] **AC-5 (Sorting Modes):** Four sorting orders are fully functional:
  1. By LTV (descending);
  2. By last order date (most recent first);
  3. By nearest milestone (soonest upcoming first);
  4. Alphabetical (A–Z / А–Я).
- [ ] **AC-6 (Quick Clear Button):** An inline clear icon `[ ✕ ]` with touch target $\ge 44 \times 44$ dp clears active query in 1 tap.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/clients-registry-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)
- Search Input:
  `h-12 bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 flex-row items-center gap-2 border border-neutral-200 dark:border-neutral-700`.
  - Placeholder: *«Search by name, phone or notes...»* (`text-neutral-400`).
  - Clear Action: `TouchableOpacity` hosting `XCircle` icon (`w-5 h-5 text-neutral-400`).
- Horizontal Segment Chips Scroll:
  `flex-row gap-2 py-2 px-4`.
  - Active chip: `bg-primary-600 text-white font-bold rounded-full px-3.5 py-1.5 shadow-sm`.
  - Inactive chip: `bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-medium rounded-full px-3.5 py-1.5`.
- Sorting Selector:
  Compact button `flex-row items-center gap-1.5 py-1.5 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800` triggering `Haptics.selectionAsync()` on change.

---

## Data Contract

```typescript
export type ClientSegmentFilter = 'all' | 'upcoming_milestones' | 'vip' | 'new' | 'corporate';

export type ClientSortCriteria = 
  | 'ltv_desc' 
  | 'last_order_desc' 
  | 'nearest_milestone_asc' 
  | 'alphabetical_asc';

export interface ClientDirectoryQuery {
  searchQuery?: string;
  segment: ClientSegmentFilter;
  sortBy: ClientSortCriteria;
  limit?: number;
  offset?: number;
}

export interface ClientDirectoryResponse {
  clients: ClientSummaryItem[];
  totalDatabaseClients: number;
  matchedCount: number;
  aggregateAverageLtvRub: number;
  upcomingMilestonesCount: number;
}
```

---

## Out of Scope
- Automatic cloud synchronization with Google Contacts or Apple iCloud in MVP.
- User-facing custom SQL query builder — standard business segments are predefined.

---

## Technical Notes
- Full-text search leverages virtual table `clients_fts` in SQLite (`CREATE VIRTUAL TABLE clients_fts USING fts5(id UNINDEXED, full_name, phone_clean, notes, favorite_flavors, allergens_text, tokenize = 'unicode61')`).
- `phone_clean` stores normalized numeric digits (excluding spaces, parentheses, hyphens) to ensure regex-free instant substring lookups.

---

## Related
- [`[F-043] In-Order Quick Client Picker & Allergen Safety Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-043-in-order-client-picker-allergen-guard.md)
- [`[F-064] Upcoming Milestones & Proactive Retention Radar`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-064-upcoming-milestones-retention-radar.md)
- [`[F-065] Client LTV Ledger, Loyalty Tier Badging & Allergen Warning Guard`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-065-client-ltv-loyalty-tier-allergen-guard.md)
- [clients-registry-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md)
