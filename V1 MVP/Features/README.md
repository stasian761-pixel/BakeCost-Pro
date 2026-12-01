# V1 MVP Core Features Registry: «BakeCost Pro»

> **Status:** Approved V1 MVP Features Registry (Focus on Core Value & Fast Validation)  
> **Date:** September 2026  
> **Section:** Features  
> **Methodology:** Radical scope reduction (scoping out 88 non-essential features to deliver a bulletproof core within 2–3 weeks).

---

## 1. Registry of 13 Core V1 MVP Features

| ID | Feature Name | Target Screen | Purpose / Summary | AI Docs Traceability |
|:---:|---|:---:|---|:---:|
| **VF-01** | [**«Автономный гостевой старт (Zero-Auth)»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-001-autonomous-guest-mode.md) | [Screen 1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md) | Instant cold start under 800 ms without registration, SMS, or passwords. SQLite database initialized locally. | F-001 |
| **VF-02** | [**«Предзагруженная база цен осени 2026 г.»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-002-seed-pantry-database.md) | [Screen 2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md) | Baseline seeded catalog of 30 bakery essentials (Cremette, 33% cream, 82.5% butter, chocolate, boxes) with Russian market averages. | F-002 |
| **VF-03** | [**«Каскадный пересчет себестоимости (1 клик)»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md) | [Screen 2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md) | Recalculates prime costs across all dependent cakes in SQLite in under 35 ms when any ingredient price changes. | F-024, F-030 |
| **VF-04** | [**«Встроенные коэффициенты потерь (упек и обрезки)»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-004-culinary-loss-shrinkage-presets.md) | [Screen 3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md) | Automatically adjusts raw batch mass for baking shrinkage (+10%) and dome leveling (+12%) without manual formulas. | F-004, F-005 |
| **VF-05** | [**«Готовый пресет комплекта упаковки (280 ₽)»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-005-packaging-bundle-presets.md) | [Screen 3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md) | 1-tap selection of a complete packaging kit (3.2 mm reinforced cake board, window box, satin ribbon, kraft bag). | F-013 |
| **VF-06** | [**«Симулятор чистой прибыли кондитера («В карман»)»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-006-net-profit-tax-simulator.md) | [Screen 3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md) | Profit margin slider (30%–70%) with transparent readout of take-home compensation after NPD tax (4%). | F-006, F-012 |
| **VF-07** | [**«Весовой буфер ручной работы ($\pm 150$ г)»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md) | [Screen 3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md), [5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/quote-preview-screen.md) | Sets standard handcrafted weight tolerance buffer to legally protect pastry chefs against customer complaints. | F-007 |
| **VF-08** | [**«Экспресс-скейлер форм Pan Scaler (16 ➔ 22 см)»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-008-pan-scaler-ratio-engine.md) | [Screen 5.1](file:///F:/%D0%98%D0%B4%D0%B5%20%D0%B8%20MVP/V1%20MVP/Screens/pan-scaler-screen.md) | Recipe dimension rescaling based on area ratio $K=(D_2/D_1)^2$ with intelligent whole-egg rounding. | F-048, F-058 |
| **VF-09** | [**«Офлайн-генератор графической сметы Max (PNG)»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md) | [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/quote-preview-screen.md) | Local client quote rendering (4:5 format) in $<300$ ms with 1-tap native OS sharing across all installed messengers and email. | F-054, F-056 |
| **VF-10** | [**«Динамический платежный QR-код СБП»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md) | [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/quote-preview-screen.md) | NSPK QR generation for 50% deposit transfers directly to the baker's card without typing details, embedded into the estimate card. | F-011 |
| **VF-11** | [**«Хронологический календарь дедлайнов заказов»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md) | [Screen 4](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/orders-calendar-screen.md) | Orders ledger sorted by completion deadline, showing deposit/balance payment status and client contacts. | F-038, F-042 |
| **VF-12** | [**«Kitchen Guard: Непрерывная подсветка экрана»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md) | All screens | Keeps display illuminated via `expo-keep-awake` throughout active mixing and baking workflows. | F-010 |
| **VF-13** | [**«Кухонный голосовой помощник (Hands-Free & FTS5)»**](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-013-kitchen-voice-command-assistant.md) | All screens | Zero-API algorithmic voice command parser + SQLite FTS5 semantic suggestions, oral kitchen math, client note dictation, and offline Russian TTS. | F-092 |

---

## 2. Deferral Matrix: What is Intentionally Moved to Post-MVP (v0.2–v0.5)

To guarantee 100% stability and meet the launch timeline, the following functional domains are **frozen** and scheduled in the patch plan [`advanced-vkp-features-patch-plan.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Task%20new%20patch/advanced-vkp-features-patch-plan.md):

1. **Cloud LLM Voice Dialogue (Paid API):** Replaced in V1 MVP by offline algorithmic `VF-13` (0 ₽/mo, native STT + SQLite FTS5 + `expo-speech`). Full generative AI dialogue remains deferred.
2. **FNS & OFD Fiscal Receipt Sync:** Deferred to v0.3 due to external backend gateway requirements and token authentication.
3. **Interactive Onboarding Tours & Sandboxes (F-097 – F-100):** Substituted with an intuitive zero-explanation UI.
4. **CRM Repeat Sales Radar & Calendar Occasions (F-064):** Scheduled for v0.3.
5. **Shared Community Tech Card Libraries & Group Buying:** Deferred to v0.4 and v0.5.

---

## 3. Core Logic Specification for Cascading Recalculation (VF-03)

```typescript
// Core reactive cascading recalculation in SQLite (Drizzle ORM)
export async function updateIngredientPriceAndCascade(
  db: ExpoSQLiteDatabase,
  ingredientId: string,
  newPriceRub: number,
  packageWeightGrams: number
) {
  const newCostPerGram = newPriceRub / packageWeightGrams;

  await db.transaction(async (tx) => {
    // 1. Update ingredient purchase price
    await tx
      .update(ingredients)
      .set({
        packagePriceRub: newPriceRub,
        costPerUnit: newCostPerGram,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(ingredients.id, ingredientId));

    // 2. Recalculate cost of all dependent sub_recipes
    // 3. Recalculate cost of all dependent desserts
    // Execution time on a database of 50 desserts: < 35 ms
  });
}
```
