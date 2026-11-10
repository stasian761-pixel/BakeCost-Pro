# [F-018] «Жизненный цикл, развилка сохранения и архивация десерта» (Dessert Lifecycle, Save Flow & Archive Orchestrator)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Dessert Passport ([Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)), Desserts Catalog ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)), Costing Calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md))  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Priority:** Critical (Governs product profile lifecycle and state transitions)

---

## Intent
Orchestrates dessert profile validation, provides an intuitive post-save navigation fork ("Assemble recipe layers in costing calculator now or return to catalog"), ensures non-destructive soft archiving of retired recipes without breaking historical order ledgers, and enforces strict deletion safeguards against purging items linked to active customer orders.

---

## Flow

**Trigger:** The pastry chef taps `[ Сохранить ]` in the top header, `[ 🗄 Перенести в архив ]`, or `[ 🗑 Удалить десерт ]` at the bottom of [Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md).

**Happy Path 1 (Creating New Dessert & Post-Save Decision Fork):**
1. **User:** types dessert title (*«Торт Сникерс Карамельный»*) and taps `[ Сохранить ]`.
2. **System:** atomically writes a new record into SQLite `desserts` table (`isArchived = 0`, `isDraft = 1`).
3. **System:** opens an interactive post-save modal sheet:
   *«✅ Dessert successfully saved! Would you like to assemble batches and calculate prime cost right now?»*
   - CTA `[ 🥣 Да, рассчитать себестоимость ➔ ]`;
   - CTA `[ 📋 Later, Return to Catalog ]`.
4. **User:** taps `[ 🥣 Да, рассчитать себестоимость ➔ ]`.
5. **System:** routes directly to [Screen 2.2 (Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), carrying the created `dessert_id`.

**Happy Path 2 (Archiving Seasonal / Retired Dessert):**
1. **User:** opens a seasonal item profile (*«Клубничный мохито»*) and taps `[ 🗄 Перенести в архив ]`.
2. **System:** displays confirmation sheet: *«Перенести десерт в архив? Он скроется из витрины каталога, но сохранится во всех прошлых заказах»* `[ Отмена ] [ В архив ]`.
3. **User:** confirms archival.
4. **System:** sets `isArchived = 1`, removes the card from active catalog views ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)), and returns the user to the catalog with an undoable snackbar: *«Десерт перенесен в архив. Вы сможете восстановить его из фильтра архива»*.

**Error Paths (Destructive Action Safeguards):**
- Tapping `[ Сохранить ]` with empty title string → field flashes red, keyboard focuses title input, toast: *«Please enter dessert title»*.
- Attempting physical deletion `[ 🗑 Удалить десерт ]` when active pending orders exist in the calendar ([Screen 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)) → deletion is **strictly blocked**, alert dialog states:
  *«Cannot delete dessert: You have 2 active orders booked for this item! You may archive it instead to halt new bookings»* with button `[ Move to Archive ]`.
- Tapping `[ Отмена ]` with unsaved modifications → confirmation prompt: *«Discard unsaved changes?» [ Отмена ] [ Discard ]*.

**Post-conditions:**
- Clear next-step corridors eliminate dead-end UX navigation for first-time creations.
- Historical integrity of financial reports and completed client orders is preserved via non-destructive archiving.

---

## Preconditions
- SQLite database initialized and accessible.

---

## Acceptance Criteria
- [ ] Header `[ Сохранить ]` button is disabled whenever the title input has length $< 2$ characters.
- [ ] Saving a newly created dessert always presents the two-option post-save sheet: `[ 🥣 Да, рассчитать себестоимость ➔ ]` vs `[ 📋 Later, Return to Catalog ]`.
- [ ] Saving an edited existing dessert directly persists updates and closes the screen without displaying redundant prompts.
- [ ] Buttons `[ 🗄 Перенести в архив ]` and `[ 🗑 Удалить десерт ]` are displayed **only** when modifying an existing dessert profile.
- [ ] Archiving (`isArchived = 1`) preserves all media files and linked sub-recipe records in SQLite.
- [ ] Hard deletion verifies zero occurrences in `order_items` matching non-finalized order statuses (`new`, `confirmed`, `in_progress`).
- [ ] Upon successful physical deletion, associated image files are unlinked and cleaned from disk storage via `FileSystem.deleteAsync()`.

---

## UI / UX Behavior
Screen: [Screen 2.3 Dessert Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)
- Header displays text actions `[ Отмена ]` on left and `[ Сохранить ]` on right (solid accent fill).
- Footer in edit mode features secondary actions:
  - `[ 🗄 Перенести в архив ]` (subtle outline);
  - `[ 🗑 Удалить десерт ]` (pale red outline, red text).
- Decision fork sheet features celebratory badge `✅` and large button targets.

---

## Data Contract

```typescript
export interface SaveDessertLifecycleRequest {
  id?: string;                        // Omitted when creating
  name: string;                       // Min 2 chars
  category: string;
  isArchived?: boolean;
}

export interface SaveDessertLifecycleResponse {
  dessertId: string;
  isNew: boolean;
  status: 'saved' | 'archived' | 'deleted';
  nextScreenRoute?: string;
}

export interface CheckDeleteEligibilityResponse {
  canDeletePhysically: boolean;
  activeOrdersCount: number;
  completedOrdersCount: number;
  recommendedAction: 'delete' | 'archive_only';
}
```

---

## Out of Scope
- Auto-expiring recycle trash bin with 30-day purge (MVP relies on `isArchived = 1`, restorable in 1 tap).

---

## Technical Notes
- Foreign key dependency checks prior to deletion execute as a single SQL query:
  `SELECT count(*) FROM order_items oi JOIN orders o ON oi.order_id = o.id WHERE oi.dessert_id = ? AND o.status NOT IN ('completed', 'cancelled')`.
- Soft archiving is powered by an indexed boolean flag `is_archived INTEGER DEFAULT 0` (`CREATE INDEX idx_desserts_active ON desserts(is_archived, category)`).

---

## Related
- [Screen 2.3 Dessert Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)
- [Screen 2.1 Desserts Catalog](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)
- [Screen 2.2 Costing Calculator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)
- [Screen 4.1 Production Kanban](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)
- [F-003 Dessert Catalog & Margin Monitor](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor.md)
