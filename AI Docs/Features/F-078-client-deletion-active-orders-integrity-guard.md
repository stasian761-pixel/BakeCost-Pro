# [F-078] «Защита целостности базы данных, блокировка удаления при активных заказах и мягкая архивация клиента» (Client Deletion Safety Guard, Active Orders Integrity Check & Soft Deletion)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 6.1 (Clients Registry / CRM)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md), [Screen 4.1 (Orders Calendar)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md), [Screen 6.2 (Client Detailed Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md)

---

## Intent
Protects the relational database integrity of BakeCost Pro: prohibits foreign key breakage by strictly blocking customer deletion when incomplete production orders exist, requires explicit double confirmation, and executes non-destructive soft deletion preserving historical financial records.

---

## Flow

**Trigger:** Baker taps `[ 🗑 Удалить карточку клиента ]` in Section 6 "Danger Zone" on [Screen 6.3] (only visible when editing an existing client).

**Happy Path 1 (Blocking Deletion with Active Orders):**
1. **User:** taps `[ 🗑 Удалить карточку клиента ]`.
2. **System:** runs a query on SQLite `orders` table:
   `SELECT order_number FROM orders WHERE client_id = ? AND status IN ('new', 'in_progress', 'ready')`.
3. **System:** detects an active order `ORD-089` (`in_progress`).
4. **System:** triggers error haptic `Haptics.notificationAsync(Error)` and mounts a blocking modal alert:
   *"Cannot delete a client with active orders! The customer has active order ORD-089. Please complete handover or cancel the order first"* with a single button `[ Got It ]`.
5. **User:** closes the modal; the profile remains intact and deletion is aborted.

**Happy Path 2 (Successful Soft Deletion Without Active Orders):**
1. **User:** taps `[ 🗑 Удалить карточку клиента ]` (zero active orders, 2 archived historical orders).
2. **System:** verifies that active orders count is 0.
3. **System:** opens a confirmation dialog:
   *"Delete client profile for 'Anna Smirnova'? All completed orders and revenue statistics will remain in the archive, but the client will be hidden from the active registry"* with buttons `[ Отмена ]` and `[ Подтвердить удаление ]` (Destructive).
4. **User:** confirms by tapping `[ Подтвердить удаление ]`.
5. **System:** executes a soft delete in SQLite: `UPDATE clients SET is_archived = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?`.
6. **System:** emits success haptics, shows toast *"Client moved to archive"*, and routes the confectioner back to [Screen 6.1 (Clients Registry)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/clients-registry-screen.md).

**Error Paths:**
- SQLite transaction failure $\rightarrow$ System: rolls back and shows toast *"Failed to update client status. Please try again"*.
- Triggering delete during initial creation (`id == null`) $\rightarrow$ System: Danger Zone is suppressed from the UI.

**Post-conditions:**
- Client record in `clients` table is flagged `is_archived = 1`.
- Past orders maintain foreign key validity with `orders.client_id`.
- Client is filtered out from active CRM searches [Screen 6.1] and order selectors [Screen 4.2].

---

## Preconditions
- Screen 6.3 is open in edit mode (`id != null`).

---

## Acceptance Criteria
- [ ] **AC-1 (Edit Mode Exclusivity):** Danger Zone and deletion button are hidden during initial client creation.
- [ ] **AC-2 (Strict Active Orders Interlock):** If orders with status `new`, `in_progress`, or `ready` exist, deletion is blocked with a list of active order numbers.
- [ ] **AC-3 (Double Confirmation Dialog):** Deletion requires confirmation with clear explanation that past financial records remain preserved.
- [ ] **AC-4 (Safe Soft Delete):** Physical deletion (`DELETE FROM clients`) is prohibited; system sets `is_archived = 1`.
- [ ] **AC-5 (Navigation Exit):** On successful archival, screen redirects to [Screen 6.1 (Clients Registry)] and excludes the archived client from active FTS5 search lists.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/client-edit-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
- Section 6 "Danger Zone":
  `mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800`.
  - Delete button: `w-full h-12 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 font-semibold text-sm flex items-center justify-center min-h-[48px] active:bg-rose-100`.

---

## Data Contract

```typescript
export interface ClientDeleteCheckResponse {
  canDelete: boolean;
  activeOrdersCount: number;
  activeOrderNumbers: string[];       // ["ORD-089"]
}

export interface ClientArchiveResultDTO {
  success: boolean;
  clientId: string;
  archivedAt: string;                 // ISO 8601
}
```

---

## Out of Scope
- Unarchiving client profiles — CRM settings module.
- Hard data erasure — prohibited by SQLite architecture rules.

---

## Technical Notes
- Synchronous order check query:
  `SELECT order_number FROM orders WHERE client_id = ? AND status IN ('new', 'in_progress', 'ready');`.
- Soft delete execution:
  `UPDATE clients SET is_archived = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?;`.

---

## Related
- [`[F-063] Smart Client Search, Segment Chips & Multi-Criteria Sorting Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-063-clients-smart-search-filter-sorting.md)
- [`[F-071] Interactive Order History Feed, Swipe-to-Repeat & 1-Tap Order Dispatcher`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-071-order-history-repeat-dispatch.md)
- [Screen 6.3 (Create / Edit Client Contact Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md)
