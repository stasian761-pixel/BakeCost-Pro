# [F-013] «Управление пресетами комплектов упаковки» (Packaging Bundle Presets Manager)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Bakery Settings & Profile Hub ([Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)), Dessert Costing Calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md))  
> **Platforms:** Android / iOS  
> **Priority:** High (Prevents unrecovered packaging leakage of 100–350 ₽ per cake)

---

## Intent
Allows confectioners to configure, edit, and maintain a reusable library of standard packaging bundle presets (box, heavy-duty cake board, satin ribbon, kraft carrier bag, candle) with fixed bundle costs, enabling one-tap selection during dessert formulation without repeatedly adding individual consumable items.

---

## Flow

**Trigger:** Baker taps `[ ➕ Добавить новый комплект упаковки ]` or clicks an existing preset card in the "Packaging Bundle Presets" section of [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md).

**Happy Path (Create / Edit Preset):**
1. **User:** taps `[ ➕ Добавить новый комплект упаковки ]` (or clicks an existing bundle like *«🍱 Бенто-бокс»*).
2. **System:** presents a modal sheet titled "Packaging Kit" with input fields:
   - Icon and bundle title (e.g., *«Macarons (12 pcs)»*);
   - Total bundle cost in currency units (e.g., `90.00`);
   - Text description of included materials (e.g., *«Windowed box + 12-cell tray + brand sticker»*);
   - Toggle: *«Default kit for newly created desserts»*.
3. **User:** inputs the bundle name, price, and item descriptions, then taps **«Сохранить комплект»**.
4. **System:** validates fields (name $\ge 2$ chars, price $> 0$), generates UUID (if new), and persists the record into SQLite table `packaging_presets`.
5. **System:** dismisses the modal, smoothly animates the updated preset list on Screen 7.1, and triggers light haptic confirmation.
6. **User:** opens the recipe calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)) — the newly configured kit appears in the packaging dropdown picker.

**Error Paths:**
- Blank bundle name → red input highlight, prompt: *«Введите название комплекта (напр. Набор для бенто)»*, save button disabled.
- Zero or negative cost → validation notice: *«Укажите себестоимость комплекта больше нуля»*.
- Attempting to delete the last remaining preset → alert dialog: *«Нельзя удалить единственный комплект упаковки. В приложении должен быть хотя бы 1 пресет»*.
- SQLite storage write failure → toast message: *«Не удалось сохранить комплект. Повторите попытку»*.

**Post-conditions:**
- New or modified preset persisted in SQLite database and active Zustand cache.
- Immediately available in the packaging selection picker on [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md).
- If tagged as default, it automatically populates newly created dessert formulations.

---

## Preconditions
- User is on [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md).
- Three starter presets are seeded by default:
  1. *🎂 Cake 1.5–2.5 kg (200.00 ₽)*;
  2. *🍱 Bento Box (70.00 ₽)*;
  3. *🧁 Cupcakes 6 pcs (100.00 ₽)*.

---

## Acceptance Criteria
- [ ] **AC-1:** Displays list of packaging kits showing title, total price, component summary, and `[ Default ]` badge.
- [ ] **AC-2:** Tapping a card opens the edit modal allowing modification of title, cost, item description, and preset deletion via `[ 🗑 Удалить ]`.
- [ ] **AC-3:** Button `[ ➕ Добавить новый комплект упаковки ]` has minimum touch target of $48 \times 48$ dp and opens a clean creation modal.
- [ ] **AC-4:** Supports swipe-to-delete gesture on preset list items with confirmation prompt.
- [ ] **AC-5:** Deletion safety guard: deleting the final remaining preset is prevented with an informative alert.
- [ ] **AC-6:** Updating kit cost in settings reactively updates the total prime cost of desserts on [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md) using that preset.
- [ ] **AC-7:** Historical archived orders in `orders` table remain unaffected by packaging preset modifications.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- Preset items are rendered inside an elevated card container with subtle divider rules.
- Right aligned bold price badge `200.00 ₽` with chevron `›` affordance.
- Add/Edit modal is implemented as a swipeable Bottom Sheet.
- Numeric keypad launches in `decimal-pad` mode for cost entry.

---

## Data Contract

```typescript
export interface PackagingBundlePreset {
  id: string;                         // UUID
  name: string;                       // "🎂 Cake 1.5–2.5 kg"
  totalCostRub: number;               // 200.00
  itemsDescription: string;           // "Box 26x26 + 3.2mm board + satin ribbon"
  isDefault: boolean;                 // true for auto-selection
  createdAt: string;                  // ISO 8601
  updatedAt: string;                  // ISO 8601
}

export interface SavePackagingPresetRequest {
  id?: string;                        // Optional on update
  name: string;
  totalCostRub: number;
  itemsDescription: string;
  isDefault?: boolean;
}

export interface PackagingPresetsResponse {
  success: boolean;
  presets: PackagingBundlePreset[];
}
```

---

## Out of Scope
- Granular piece-by-piece pantry inventory tracking with auto-decrement on sale (packaging is handled as a financial preset in MVP).
- Web scraper / API integrations with bakery supply stores for dynamic packaging catalog imports.
- 3D spatial box sizing calculator for tiered cakes.

---

## Technical Notes
- Persistence: dedicated SQLite table `packaging_presets` with columns `(id TEXT PRIMARY KEY, name TEXT, total_cost REAL, items_desc TEXT, is_default INTEGER)`.
- State synchronization: Zustand store `usePackagingPresetsStore` initialized on app launch.
- Recipe calculator ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)) stores `packagingPresetId` foreign key and a snapshot of kit cost.

---

## Related
- [`[F-010] Production Cost Presets & Baker Labor Rates`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-012-production-cost-presets.md)
- [`[Screen 7.1] Bakery Settings & Profile Hub`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- [`[Screen 2.2] Dessert Costing Calculator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)
