# VF-002: Autumn 2026 Pre-seeded Raw Material Price Database (Seed Pantry) & Novosibirsk Calibration

> **Status:** Approved for V1 MVP  
> **Date:** September 2026 (Updated: regional calibration for Novosibirsk)  
> **Section:** Features / Pantry  
> **Screen Implementation:** [pantry-catalog-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md)  
> **Traceability from AI Docs:** F-002 (Seed Pantry Catalog), [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Concept and Price Collection Methodology (VKP and IFR)

* **Market Problem:** In existing solutions (BakeMaster, blank spreadsheets), the pastry chef is greeted with a "blank slate" and is forced to spend 1.5–2 hours manually entering 30–50 raw material items from paper receipts.
* **Ideal Final Result (IFR):** Upon first app launch, the pantry is already populated with 30 essential confectionery raw material items reflecting actual market prices.
* **Price Sources:** Prices are gathered from federal confectionery retail and wholesale monitoring («Тортомастер», «METRO Cash & Carry», «Синьор Антонио Петти», «Самокат», «Лента», «Baker Store») calibrated to the Siberian market (**Novosibirsk**).

---

## 2. Regional Calibration: Novosibirsk Market (Autumn 2026)

In Novosibirsk, home bakers source supplies across 4 primary clusters:
1. **Specialized Pastry Supply Stores:**
   - **«Тортомастер» Novosibirsk** (Krasny Prospekt, 157/1 and Karl Marx Prospekt, 57);
   - **«Синьор Антонио Петти»** (Kommunisticheskaya St, 43 / Frunze St);
   - **«Baker Store»** (Novosibirsk).
   *(Specialization: cake boxes, reinforced 3.2 mm cake boards, Belgian Callebaut chocolate, Agrobar purees, Ewald leaf gelatin).*
2. **Wholesale Retail (HoReCa):**
   - **«METRO Cash & Carry» Novosibirsk** (Bolshevistskaya St, 290 and Severnaya St, 11).
   *(Specialization: Hochland Cremette curd cheese in 2 kg tubs / 800 g tubs, Chudskoye Ozero 33% cream 1 L).*
3. **Local Siberian Dairy Producers:**
   - **Breeding Farm «Ирмень» (NSO, Ordynsky District):** «Ирмень» 82.5% butter — Siberian gold standard for pastry creams and puff pastry (240–255 ₽ / 180 g in «Быстроном», «Бахетле», «Ярче!» supermarkets);
   - Milk and sour cream «Тогучинское» / «Зеленый Луг» / «Брест-Литовск».
4. **Local Poultry Farms (Category C0 Eggs):**
   - **Poultry Farm «Евсино» (Iskitim District, NSO)** and **«Новосибирская птицефабрика»** (135–145 ₽ / 10 pcs retail).

---

## 3. Pre-seeded Confectionery Products Table (30 items, Novosibirsk Prices)

| Category | Raw Material Name | Brand / Supplier in Novosibirsk | Package Size | Price (Novosibirsk, Autumn 2026) | Unit Cost (per 1 g / 1 pc) |
| :--- | :--- | :--- | :--- | :---: | :---: |
| **Молочка** | Творожный сыр | Hochland Cremette (Тортомастер / METRO НСК) | 800 g | 480 ₽ | 0.60 ₽/g |
| **Молочка** | Сливки 33–34% | Чудское Озеро / Петмол (METRO / Тортомастер) | 1000 ml | 430 ₽ | 0.43 ₽/ml |
| **Молочка** | Масло сливочное 82.5% | Племзавод «Ирмень» / Брест-Литовск (Быстроном) | 180 g | 245 ₽ | 1.36 ₽/g |
| **Молочка** | Сметана 20% | Ирмень / Зеленый Луг / Простоквашино | 300 g | 115 ₽ | 0.38 ₽/g |
| **Молочка** | Молоко 3.2% | Ирмень / Тогучинское пастеризованное | 900 ml | 95 ₽ | 0.11 ₽/ml |
| **Молочка** | Маскарпоне | Bonfesto / Galbani (METRO Новосибирск) | 250 g | 260 ₽ | 1.04 ₽/g |
| **Бакалея** | Яйца куриные | Евсино / Новосибирская п/ф (Категория С0) | 10 pcs | 145 ₽ | 14.50 ₽/pc |
| **Бакалея** | Мука пшеничная в/с | Алейка (Алтай) / Макфа (Ярче! / Быстроном) | 2000 g | 130 ₽ | 0.065 ₽/g |
| **Бакалея** | Сахар белый | Песок ГОСТ (Лента / Быстроном) | 1000 g | 78 ₽ | 0.078 ₽/g |
| **Бакалея** | Сахарная пудра | Мелкий помол (Тортомастер НСК) | 500 g | 110 ₽ | 0.22 ₽/g |
| **Бакалея** | Крахмал кукурузный | Dr. Oetker / Увелка | 200 g | 85 ₽ | 0.425 ₽/g |
| **Шоколад** | Шоколад белый 28% | Callebaut W2 (Тортомастер / Антонио Петти НСК) | 1000 g | 2 400 ₽ | 2.40 ₽/g |
| **Шоколад** | Шоколад молочный 33.6%| Callebaut 823 (Тортомастер / Baker Store НСК) | 1000 g | 2 550 ₽ | 2.55 ₽/g |
| **Шоколад** | Шоколад темный 54.5% | Callebaut 811 (Тортомастер / Синьор Антонио) | 1000 g | 2 700 ₽ | 2.70 ₽/g |
| **Шоколад** | Какао-порошок алкализ. | Cacao Barry Extra Brute (Тортомастер НСК) | 1000 g | 2 850 ₽ | 2.85 ₽/g |
| **Орехи/Пюре** | Миндальная мука | Мелкий помол 100% (Тортомастер / Baker Store) | 1000 g | 1 450 ₽ | 1.45 ₽/g |
| **Орехи/Пюре** | Пюре клубника (б/с) | Agrobar (Тортомастер на Красном пр-те) | 1000 g | 780 ₽ | 0.78 ₽/g |
| **Орехи/Пюре** | Пюре малина | Agrobar (Тортомастер / Антонио Петти) | 1000 g | 920 ₽ | 0.92 ₽/g |
| **Орехи/Пюре** | Пюре манго | Agrobar (Синьор Антонио Петти НСК) | 1000 g | 850 ₽ | 0.85 ₽/g |
| **Конд. химия**| Желатин листовой | Ewald Silver 160 bloom (Тортомастер НСК) | 1000 g (200 sheets)| 3 200 ₽ | 16.00 ₽/sheet |
| **Конд. химия**| Пектин NH | Термообратимый (Baker Store НСК) | 100 g | 390 ₽ | 3.90 ₽/g |
| **Конд. химия**| Разрыхлитель теста | Dr. Oetker (Ярче! / Быстроном) | 100 g | 95 ₽ | 0.95 ₽/g |
| **Конд. химия**| Ванильная паста | Madagaskar Bourbon (Тортомастер НСК) | 50 g | 650 ₽ | 13.00 ₽/g |
| **Конд. химия**| Краситель гелевый | Kredo / Americolor (Тортомастер / Антонио Петти)| 21 g | 220 ₽ | 10.48 ₽/g |
| **Упаковка** | Коробка для торта d24 | С окном белая высокая (Тортомастер НСК) | 1 pc | 135 ₽ | 135.00 ₽/pc |
| **Упаковка** | Подложка усиленная d24| Картон ламинированный 3.2 мм (Тортомастер) | 1 pc | 65 ₽ | 65.00 ₽/pc |
| **Упаковка** | Лента атласная 2.5 см | Рулон 23 м (Тортомастер / Логотип НСК) | 1 pc (23 m) | 180 ₽ | 7.82 ₽/m |
| **Упаковка** | Пакет прозрачный ручки | Плотный пакет для торта (Тортомастер НСК) | 1 pc | 55 ₽ | 55.00 ₽/pc |
| **Упаковка** | Бумажные капсулы капк.| Усиленный борт 50x30 мм (Антонио Петти) | 100 pcs | 190 ₽ | 1.90 ₽/pc |
| **Упаковка** | Коробка на 6 капкейков| С ложементом и окном (Тортомастер НСК) | 1 pc | 85 ₽ | 85.00 ₽/pc |

---

## 4. Architectural Initialization in Code (Drizzle ORM)

```typescript
// src/core/database/seed-pantry.ts
import { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { ingredients } from './schema';

export const SEED_INGREDIENTS = [
  { id: 'ing_cremette_800', name: 'Творожный сыр Cremette', category: 'dairy', brand: 'Hochland', packageUnit: 'g', packageSize: 800, packagePriceRub: 480 },
  { id: 'ing_cream_33', name: 'Сливки 33%', category: 'dairy', brand: 'Чудское Озеро / Петмол', packageUnit: 'ml', packageSize: 1000, packagePriceRub: 430 },
  { id: 'ing_butter_825', name: 'Масло сливочное 82.5%', category: 'dairy', brand: 'Ирмень / Брест-Литовск', packageUnit: 'g', packageSize: 180, packagePriceRub: 245 },
  { id: 'ing_eggs_c0', name: 'Яйца куриные С0', category: 'grocery', brand: 'Евсино / НСО', packageUnit: 'pcs', packageSize: 10, packagePriceRub: 145 },
  { id: 'ing_box_d24', name: 'Коробка торта d24 с окном', category: 'packaging', brand: 'Тортомастер НСК', packageUnit: 'pcs', packageSize: 1, packagePriceRub: 135 },
  { id: 'ing_base_d24', name: 'Подложка усиленная d24 3.2 мм', category: 'packaging', brand: 'Тортомастер НСК', packageUnit: 'pcs', packageSize: 1, packagePriceRub: 65 },
  // ... remaining 24 items
];

export async function seedPantryAutumn2026(db: ExpoSQLiteDatabase): Promise<void> {
  const values = SEED_INGREDIENTS.map(item => ({
    ...item,
    costPerUnit: Number((item.packagePriceRub / item.packageSize).toFixed(4)),
    isCustom: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  await db.insert(ingredients).values(values).onConflictDoNothing();
}
```

---

## 5. Kitchen Ergonomics and Baker Price Adaptation

* If a Novosibirsk pastry chef purchases a pack of Cremette on promotional discount at 460 ₽ instead of 480 ₽ (e.g. at «Тортомастер» on Krasny Prospekt), they tap the pantry item row, enter "460", and the unit price updates to $0.575\text{ ₽/g}$ instantaneously.
* **Free Starter Quota Separation (`is_custom = 0` vs `is_custom = 1`):** All 30 pre-seeded system raw material items have the `is_custom = 0` flag. The Free Starter quota limit (max 20 raw material items) applies strictly to user-created ingredients (`WHERE is_custom = 1 AND is_archived = 0`), ensuring pre-seeded stock does not consume the baker's free allowance.
* The database is immediately ready out of the box for a Novosibirsk resident without requiring initial catalog setup.

---

## 6. Related Entities

* **Inventory Screen:** [pantry-catalog-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pantry-catalog-screen.md)
* **Cascading Repricing:** [VF-003-cascading-catalog-repricing.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)
* **Retail Price Analysis:** [market-signals-validation.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Market%20search/market-signals-validation.md)
