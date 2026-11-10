# Task 17: Medical Allergen Passports, Taste Dossiers, and Repeat Order Flow

> **Status:** 🛠️ Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Target Platform:** React Native (Expo SDK 52+) / TypeScript / Expo SQLite / Drizzle ORM  
> **Target Screens:** [Screen 6.2: Client Profile & History](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [Screen 6.3: Client Contact Editor](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md), [Screen 4.2: Order Setup Form](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)  
> **Related Specifications:**  
> * [F-068: Medical Allergen Safety Passport](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-068-medical-allergen-safety-passport.md)  
> * [F-069: Gastronomic Taste Preferences and Taboos Dossier](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-069-gastronomic-taste-preferences-dossier.md)  
> * [F-071: Order History Repeat Dispatch](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-071-order-history-repeat-dispatch.md)  
> * [F-074: Default Delivery Address Profile and Courier Notes](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-074-default-delivery-address-courier-notes.md)  
> * [F-075: Medical Allergen Guard Order Alert Configurator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-075-medical-allergen-guard-order-alert-configurator.md)  
> * [F-076: Gastronomic Preferences & Taste Dislikes Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-076-gastronomic-preferences-taste-dislikes-profile.md)  
> * [Table 13: clients](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/13-clients.md)  
> * [Table 15: orders](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/15-orders.md)  
> **Purpose:** Engineering implementation of the 8-group medical allergen passport with blocking hazard interlocks during cake assembly, gastronomic taste preference dossiers, swipe-based 1-tap repeat order creation, and structured courier logistics address profiles.

---

## 1. Executive Summary & Objective

In bespoke confectionery, food allergies are life-threatening: inadvertent contact with peanuts, tree nuts, or dairy can trigger severe Quincke's edema or anaphylactic shock. Concurrently, artisan clients have idiosyncratic taste profiles (e.g. *"less sugar"*, *"no fondant"*, *"strawberry allergy in children"*). Forgetting these notes causes dispute and reputation damage.

**Core Objectives of Task 17:**
1. **Medical Allergen Passport (8 Core Groups) ([F-068](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-068-medical-allergen-safety-passport.md), [F-075](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-075-medical-allergen-guard-order-alert-configurator.md)):**
   - High-contrast toggle chips for 8 allergen groups: `Арахис` (Peanuts), `Орехи` (Tree Nuts), `Лактоза` (Lactose/Dairy), `Глютен` (Gluten), `Яйца` (Eggs), `Клубника/Ягоды` (Strawberries/Berries), `Мёд` (Honey), `Шоколад/Какао` (Chocolate).
   - Dedicated sterilization notes (e.g. *"Отдельный венчик и чаша миксера, дезинфекция стола"*).
   - Non-dismissible hazard interlock blocking dessert selection on [Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md) unless explicitly confirmed by baker.
2. **Gastronomic Taste & Taboos Dossier ([F-069](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-069-gastronomic-taste-preferences-dossier.md), [F-076](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-076-gastronomic-preferences-taste-dislikes-profile.md)):**
   - Structured client flavor profile: Favorite fillings, Gastronomic taboos (e.g. *"Без искусственных красителей"*), and Preferred sweetness rating (Умеренная / Пониженный сахар / Стандарт).
3. **Interactive Order History & 1-Tap Repeat ([F-071](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-071-order-history-repeat-dispatch.md)):**
   - Reverse chronological timeline of previous client purchases in [Screen 6.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md).
   - Swipeable order card with quick action: `[ 🔄 Повторить заказ ]`, which clones line items, decor notes, and delivery address into a new order draft for a chosen date.
4. **Structured Courier Delivery Profile ([F-074](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-074-default-delivery-address-courier-notes.md)):**
   - Address fields stored in structured JSON: `{ city, street, house, building, entrance, intercom, floor, apt, parking_notes }`.
   - 1-tap copy action for courier apps (Yandex Delivery / Dostavista).

---

## 2. Architecture & State Design

### 2.1. Allergen Safety State & Matching Workflow

```mermaid
flowchart TD
    CLIENT["Client Dossier (clients table)"] --> ALLERGENS["allergens_dossier_json: ['peanuts', 'honey']"]
    ORDER_FORM["Order Setup Form (Screen 4.2)"] --> PICKER["Select Recipe (e.g. Медовик со сникерсом)"]
    PICKER --> INTERLOCK{"Allergen Interlock Check"}
    ALLERGENS --> INTERLOCK
    INTERLOCK -->|Collision Found| HAZARD["🚨 Hazard Alert Modal:<br/>'Рецепт содержит Мёд и Арахис!'"]
    HAZARD --> REJECT["[ Отменить выбор ] (Safe Path)"]
    HAZARD --> OVERRIDE["[ Подтвердить под мою ответственность ]<br/>Heavy Haptics + Log in Order"]
    INTERLOCK -->|Safe| ALLOW["✅ Recipe Selected Cleanly"]
```

### 2.2. Data Types & Storage Architecture

Connecting with [13-clients.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Develop/Data%20Base/13-clients.md):

```typescript
// src/features/crm/types/allergenPassport.ts
export const CORE_ALLERGEN_GROUPS = [
  { id: 'peanuts', labelRu: 'Арахис', icon: '🥜' },
  { id: 'tree_nuts', labelRu: 'Орехи (фундук/миндаль/кешью)', icon: '🌰' },
  { id: 'lactose', labelRu: 'Лактоза / Молочные продукты', icon: '🥛' },
  { id: 'gluten', labelRu: 'Глютен / Пшеница', icon: '🌾' },
  { id: 'eggs', labelRu: 'Яйца', icon: '🥚' },
  { id: 'strawberries', labelRu: 'Клубника / Ягоды', icon: '🍓' },
  { id: 'honey', labelRu: 'Мёд', icon: '🍯' },
  { id: 'chocolate', labelRu: 'Шоколад / Какао', icon: '🍫' },
] as const;

export type CoreAllergenId = typeof CORE_ALLERGEN_GROUPS[number]['id'];

export interface AllergenDossier {
  selectedAllergenIds: CoreAllergenId[];
  highlightWarningInOrders: boolean;
  sanitationNotes: string; // up to 500 chars
}

export interface GastronomicDossier {
  favoriteFillings: string;
  tasteDislikes: string;
  sweetnessPreference: 'low' | 'moderate' | 'standard';
}

export interface DeliveryAddressStructure {
  city: string;
  street: string;
  house: string;
  building?: string;
  entrance?: string;
  intercom?: string;
  floor?: string;
  apartment?: string;
  courierNotes?: string; // e.g. "Шлагбаум во двор, код 4521"
}
```

### 2.3. Safety Interlock Evaluator Service ([F-075](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-075-medical-allergen-guard-order-alert-configurator.md))

```typescript
// src/features/crm/services/AllergenInterlockService.ts
import { CoreAllergenId, CORE_ALLERGEN_GROUPS } from '../types/allergenPassport';

export interface AllergenMatchResult {
  isBlocked: boolean;
  matchedGroups: Array<{ id: CoreAllergenId; label: string }>;
  conflictingIngredients: string[];
}

// Confectionery ingredient dictionary for fuzzy matching against recipe components
const ALLERGEN_KEYWORDS_MAP: Record<CoreAllergenId, string[]> = {
  peanuts: ['арахис', 'peanut', 'сникерс', 'арахисов'],
  tree_nuts: ['орех', 'фундук', 'миндаль', 'кешью', 'грецкий', 'фисташк', 'пралине', 'марципан', 'nut'],
  lactose: ['молоко', 'сливки', 'масло сливочное', 'сыр', 'маскарпоне', 'творог', 'сгущенка', 'йогурт', 'сметана'],
  gluten: ['мука', 'пшеничн', 'глютен', 'бисквит', 'крахмал пшеничный', 'манка'],
  eggs: ['яйц', 'меланж', 'белок', 'желток', 'альбумин', 'безе', 'меренга'],
  strawberries: ['клубник', 'земляник', 'малин', 'ягод', 'черник', 'смородин'],
  honey: ['мед', 'мёд', 'медовик', 'соты'],
  chocolate: ['шоколад', 'какао', 'ганаш', 'трюфель', 'глазурь шоколадная'],
};

export class AllergenInterlockService {
  static evaluateRecipeAgainstClient(
    clientAllergensJson: string | null,
    recipeIngredientNames: string[]
  ): AllergenMatchResult {
    if (!clientAllergensJson) {
      return { isBlocked: false, matchedGroups: [], conflictingIngredients: [] };
    }

    let parsedAllergenIds: CoreAllergenId[] = [];
    try {
      const data = JSON.parse(clientAllergensJson);
      parsedAllergenIds = Array.isArray(data) ? data : (data.selectedAllergenIds || []);
    } catch {
      return { isBlocked: false, matchedGroups: [], conflictingIngredients: [] };
    }

    if (parsedAllergenIds.length === 0) {
      return { isBlocked: false, matchedGroups: [], conflictingIngredients: [] };
    }

    const matchedGroupsMap = new Map<CoreAllergenId, string>();
    const conflictingIngredientsSet = new Set<string>();

    for (const allergenId of parsedAllergenIds) {
      const keywords = ALLERGEN_KEYWORDS_MAP[allergenId] || [];
      const meta = CORE_ALLERGEN_GROUPS.find(g => g.id === allergenId);

      for (const ingredient of recipeIngredientNames) {
        const lower = ingredient.toLowerCase();
        for (const kw of keywords) {
          if (lower.includes(kw)) {
            matchedGroupsMap.set(allergenId, meta ? meta.labelRu : allergenId);
            conflictingIngredientsSet.add(ingredient);
            break;
          }
        }
      }
    }

    const isBlocked = matchedGroupsMap.size > 0;
    const matchedGroups = Array.from(matchedGroupsMap.entries()).map(([id, label]) => ({ id, label }));
    const conflictingIngredients = Array.from(conflictingIngredientsSet);

    return { isBlocked, matchedGroups, conflictingIngredients };
  }
}
```

### 2.4. Order History Repeat Engine ([F-071](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-071-order-history-repeat-dispatch.md))

```typescript
// src/features/crm/services/OrderRepeatService.ts
import { db } from '@/shared/db';
import { orders, orderItems } from '@/shared/db/schema';
import { eq } from 'drizzle-orm';
import dayjs from 'dayjs';

export interface RepeatOrderDraft {
  clientId: string;
  clientName: string;
  clientPhone: string | null;
  dessertId: string | null;
  dessertTitleSnapshot: string | null;
  suggestedDueDate: string; // Target default: +7 days from now at 12:00
  agreedPriceRub: number;
  cakeWeightKg: number | null;
  decorNotes: string | null;
  deliveryType: 'pickup' | 'courier';
  deliveryAddressText: string | null;
  lineItems: Array<{
    itemTitleSnapshot: string;
    quantity: number;
    unit: string;
    unitPriceRub: number;
    totalPriceRub: number;
    unitCostPriceRub: number;
  }>;
}

export class OrderRepeatService {
  static async prepareRepeatDraft(sourceOrderId: string): Promise<RepeatOrderDraft> {
    const [sourceOrder] = await db.select().from(orders).where(eq(orders.id, sourceOrderId));
    if (!sourceOrder) {
      throw new Error(`Order #${sourceOrderId} not found`);
    }

    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, sourceOrderId));

    // Default target delivery date is set 7 days ahead
    const defaultTargetDate = dayjs().add(7, 'day').hour(12).minute(0).second(0).toISOString();

    return {
      clientId: sourceOrder.clientId,
      clientName: sourceOrder.clientName ?? 'Клиент',
      clientPhone: sourceOrder.clientPhone,
      dessertId: sourceOrder.dessertId,
      dessertTitleSnapshot: sourceOrder.dessertTitleSnapshot,
      suggestedDueDate: defaultTargetDate,
      agreedPriceRub: sourceOrder.agreedPriceRub,
      cakeWeightKg: sourceOrder.cakeWeightKg,
      decorNotes: sourceOrder.decorNotes,
      deliveryType: sourceOrder.deliveryType as 'pickup' | 'courier',
      deliveryAddressText: sourceOrder.deliveryAddressText,
      lineItems: items.map(item => ({
        itemTitleSnapshot: item.itemTitleSnapshot,
        quantity: item.quantity,
        unit: item.unit,
        unitPriceRub: item.unitPriceRub,
        totalPriceRub: item.totalPriceRub,
        unitCostPriceRub: item.unitCostPriceRub,
      })),
    };
  }
}
```

---

## 3. Step-by-Step Implementation Guide

### Step 1: 8-Group Medical Allergen Configurator UI ([Screen 6.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-edit-screen.md), [F-075](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-075-medical-allergen-guard-order-alert-configurator.md))
1. In `ClientEditScreen.tsx`, create section *«⚠️ Аллергии и безопасность здоровья»*:
   - Container styled with `border-2 border-amber-500/40 bg-amber-500/5 rounded-2xl p-4`.
   - Render 8 interactive chips (`CORE_ALLERGEN_GROUPS`). Minimum touch target $48 \times 48\text{ dp}$.
   - Selecting a chip triggers `Haptics.impactAsync(Medium)` and turns chip into active amber-red badge (`bg-red-500 text-white`).
   - Automatically enable `[✓] Показывать предупреждение при оформлении заказа`.
2. Sanitation notes input (Textarea with counter, limit 500 characters): *«Санитарные требования к инвентарю»*.

### Step 2: Medical Passport Card in Client Profile ([Screen 6.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [F-068](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-068-medical-allergen-safety-passport.md))
1. In `ClientProfileScreen.tsx`, check `allergens_dossier_json`:
   - If allergens exist: render prominent card with pulsing warning shield icon: *«КРИТИЧЕСКИ ВАЖНО: АЛЛЕРГИИ»*, displaying badges for each flagged allergen and workshop precautions in italics.
   - If empty: render quiet slate-green label: *«🌿 Ограничений по здоровью не зафиксировано»*.

### Step 3: Gastronomic Taste & Taboos Dossier ([F-069](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-069-gastronomic-taste-preferences-dossier.md), [F-076](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-076-gastronomic-preferences-taste-dislikes-profile.md))
1. Add Taste Preferences card on Screen 6.2:
   - Favorite fillings section: e.g. *«Фисташка-малина, соленая карамель»*.
   - Gastronomic taboos: e.g. *«Без мастики, без красителей»*.
   - Sweetness preference badge: `Пониженный сахар` | `Умеренная сладость` | `Классическая`.
2. When creating an order for this client on Screen 4.2, auto-populate the notes field with these preferences to guide recipe execution.

### Step 4: Hazard Interlock Modal in Order Checkout ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md))
1. When selecting a dessert recipe for an order, invoke `AllergenInterlockService.evaluateRecipeAgainstClient()`.
2. If `isBlocked === true`:
   - Trigger blocking modal with red outline and high-frequency haptic alarm.
   - Display: *«ВНИМАНИЕ! Аллергическая опасность! Рецепт содержит [{matchedGroups.map(g => g.label)}]. Опасные ингредиенты: {conflictingIngredients.join(', ')}»*.
   - Buttons: `[ ❌ Отменить выбор рецепта ]` (Primary) and `[ ⚠️ Подтвердить под мою ответственность ]` (Secondary, requires long-press 2 seconds to unlock).

### Step 5: Swipeable Order History & 1-Tap Repeat ([Screen 6.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/client-profile-screen.md), [F-071](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-071-order-history-repeat-dispatch.md))
1. Render previous orders timeline in client profile sorted by `dueDate DESC`.
2. Each order card shows: Date, Cake title, Weight, Price, and Status pill (`Выполнен`).
3. Swipe right or tap action `[ 🔄 Повторить заказ ]`:
   - Calls `OrderRepeatService.prepareRepeatDraft(orderId)`.
   - Opens Screen 4.2 pre-populated with cake specs, custom decor notes, and client delivery details.

### Step 6: Structured Courier Delivery Address & Notes ([F-074](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-074-default-delivery-address-courier-notes.md))
1. Form fields for structured delivery address: City, Street, House, Building, Entrance, Intercom, Floor, Apartment.
2. Courier guidance text: *«Инструкция для курьера: шлагбаум открывается звонком, лифт грузовой, не трясти коробку»*.
3. 1-tap copy button: formats address into clean single-line payload for pasting into courier delivery apps.

---

## 4. Edge Cases & Resilience

1. **Recipe Ingredient Renaming:** Fuzzy matching handles grammatical inflections in Russian (*«арахис»*, *«арахисовая паста»*, *«арахисом»*).
2. **Multiple Client Allergens:** Interlock checks all client allergens simultaneously; single recipe can match multiple allergens (e.g. *Медовик* matches both *Honey* and *Gluten*).
3. **Repeat Order Recipe Deletion:** If a historical dessert was deleted from catalog, `OrderRepeatService` clones historical snapshot title and price without referencing dead foreign keys.
4. **Structured vs Free-text Address:** If user enters legacy free-text address, parser extracts available details into street field without truncating data.

---

## 5. Acceptance Criteria & Definition of Done (DoD)

### Acceptance Criteria
- [ ] **AC-17.1:** Client editor supports 8 core allergen toggle chips with $\ge 48 \times 48\text{ dp}$ touch targets and amber-red active state.
- [ ] **AC-17.2:** Selecting any allergen chip auto-checks `highlightWarningInOrders`.
- [ ] **AC-17.3:** Recipe containing client allergen triggers blocking hazard modal during order creation on Screen 4.2.
- [ ] **AC-17.4:** Overriding an allergen warning requires deliberate confirmation with `Heavy` haptics.
- [ ] **AC-17.5:** Gastronomic preferences (fillings, taboos, sweetness) display clearly in client profile.
- [ ] **AC-17.6:** Tapping `[ 🔄 Повторить заказ ]` accurately pre-fills order creation screen with historical order parameters.
- [ ] **AC-17.7:** Delivery address formats into clipboard-ready snippet for courier applications.

### Definition of Done (DoD)
- `AllergenInterlockService` tested against all 8 allergen groups with various ingredient string formats.
- Component tests verify that hazard modal successfully halts order progression when cancelled.
- Repeat order workflow tested end-to-end with line items clone validation.
- All code follows strict TypeScript types and accessibility guidelines.
