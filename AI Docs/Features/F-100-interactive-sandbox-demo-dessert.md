# [F-100] «Интерактивный демо-режим с эталонным рецептом» (Interactive Sandbox Demo Dessert Walkthrough)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 2.2 (Dessert Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md), [Screen 2.1 (Dessert Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 0.2 (Feature Highlights Tour)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-tour-screen.md), [Screen 5.2 (Max Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md), [Screen 1.1 (Dashboard)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/daily-operations-dashboard-screen.md)

---

## Intent
Provides new users with a safe, pre-configured sandbox recipe ("Bento Cake Strawberry Sundae 450g"), allowing immediate hands-on practice with the food cost calculator, margin slider, price inflation changes, and client quote generation without manual recipe data entry, including 1-click removal or conversion to a real recipe.

---

## Flow

**Trigger:** Completing the feature tour [Screen 0.2] via `[ 🚀 Try with Demo Cake ]` or tapping the demo cake in the dessert catalog [Screen 2.1].

**Happy Path:**
1. **System:** seeds a demo dessert (`demo-cake-bento-strawberry`) in SQLite with connected sponge, frosting, packaging, and labor values.
2. **System:** badges the card with `[ 🎓 ДЕМО-РЕЦЕПТ • ПОПРОБУЙТЕ ИЗМЕНИТЬ ]`.
3. **User:** opens the cake in Dessert Calculator [ Калькуляторе 2.2 ].
4. **User:** adjusts the target margin slider or modifies labor hours.
5. **System:** recalculates suggested price, self-employed tax, and take-home baker profit with tactile haptic feedback.
6. **User:** taps "Share Quote with Client".
7. **System:** renders an aesthetic Max quote card with photo and 50% deposit breakdown.
8. **User:** taps `[ Удалить демо-рецепт ]` or `[ Заменить на свой десерт ]`.
9. **System:** executes the requested action atomically in SQLite.

**Error Paths:**
- Accidental tap on delete $\rightarrow$ System: shows confirmation sheet with option to retain sample.
- Order creation attempt with demo cake $\rightarrow$ System: prompts user to convert it to an official product first.

**Post-conditions:**
- Baker learns application calculation mechanics without fear of data corruption.

---

## Preconditions
- Core bakery seed ingredients are loaded in the Pantry.

---

## Acceptance Criteria
- [ ] **AC-1 (Instant Initialization):** Demo cake seeded in $\le 50$ ms.
- [ ] **AC-2 (Visual Demo Badge):** Explicit badge in catalog and calculator prevents order confusion.
- [ ] **AC-3 (100% Interactive):** Full functionality enabled (rescaling, editing, quote sharing).
- [ ] **AC-4 (1-Click Conversion):** Ability to convert to real recipe or delete in 1 tap.
- [ ] **AC-5 (Free Quota Exemption):** Demo dessert is excluded from the Free tier 5-dessert cap.

---

## UI / UX Behavior
Screen: `ai_docs/screens/dessert-calculator-screen.md`
- Header banner: `bg-gradient-to-r from-amber-500/15 to-purple-500/15 border-b border-amber-500/30`.
- Action buttons: `[ 🪄 Сохранить как мой рецепт ]` and `[ 🗑 Удалить демо ]`.

---

## Data Contract

```typescript
export interface DemoDessertEntityDTO {
  id: 'demo-cake-bento-strawberry';
  isDemo: boolean;
  name: string;
  totalWeightGrams: number;
  laborHours: number;
  targetMarginPercent: number;
  baseCostRub: number;
  salePriceRub: number;
}
```

---

## Out of Scope
- Forcing demo data on users restoring from S3 cloud backup.
- Seeding multiple demo recipes (one bento cake is sufficient).

---

## Technical Notes
- Stored in SQLite with `is_demo = 1`.
- Excluded from free tier quota queries: `WHERE is_demo = 0`.

---

## Related
- `ai_docs/screens/dessert-calculator-screen.md`
- `ai_docs/screens/onboarding-tour-screen.md`
- `[F-097] Interactive Feature Highlights Tour with Skip Flow`
