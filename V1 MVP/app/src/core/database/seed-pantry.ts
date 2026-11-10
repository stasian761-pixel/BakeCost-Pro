import type { AppDatabase } from './client';
import { ingredients } from './schema';

export interface SeedIngredientItem {
  id: string;
  name: string;
  category: 'dairy' | 'chocolate' | 'flours_sugars' | 'purees' | 'packaging' | 'decor' | 'other';
  unitType: 'g' | 'ml' | 'pcs' | 'm';
  packageWeightOrQuantity: number;
  packagePriceRub: number;
  pieceWeightG?: number;
}

/**
 * Реестр 30 базовых ингредиентов и упаковки с ценами осени 2026 года (VF-002).
 * Все позиции помечены как системные (isCustom: false) и не расходуют квоту тарифа Free Starter.
 */
export const SEED_INGREDIENTS: readonly SeedIngredientItem[] = [
  // --- МОЛОЧКА (DAIRY) - 6 позиций ---
  {
    id: 'ing_cremette_800',
    name: 'Творожный сыр Cremette',
    category: 'dairy',
    unitType: 'g',
    packageWeightOrQuantity: 800,
    packagePriceRub: 480.0,
  },
  {
    id: 'ing_cream_33',
    name: 'Сливки 33% (Чудское Озеро / Петмол)',
    category: 'dairy',
    unitType: 'ml',
    packageWeightOrQuantity: 1000,
    packagePriceRub: 430.0,
  },
  {
    id: 'ing_butter_825',
    name: 'Масло сливочное 82.5% (ГОСТ)',
    category: 'dairy',
    unitType: 'g',
    packageWeightOrQuantity: 180,
    packagePriceRub: 245.0,
  },
  {
    id: 'ing_sour_cream_20',
    name: 'Сметана 20%',
    category: 'dairy',
    unitType: 'g',
    packageWeightOrQuantity: 300,
    packagePriceRub: 115.0,
  },
  {
    id: 'ing_milk_32',
    name: 'Молоко пастеризованное 3.2%',
    category: 'dairy',
    unitType: 'ml',
    packageWeightOrQuantity: 900,
    packagePriceRub: 95.0,
  },
  {
    id: 'ing_mascarpone_250',
    name: 'Сыр Маскарпоне (Bonfesto)',
    category: 'dairy',
    unitType: 'g',
    packageWeightOrQuantity: 250,
    packagePriceRub: 260.0,
  },

  // --- БАКАЛЕЯ (FLOURS & SUGARS) - 5 позиций ---
  {
    id: 'ing_eggs_c0',
    name: 'Яйца куриные С0',
    category: 'flours_sugars',
    unitType: 'pcs',
    packageWeightOrQuantity: 10,
    packagePriceRub: 145.0,
    pieceWeightG: 55.0,
  },
  {
    id: 'ing_flour_prem',
    name: 'Мука пшеничная в/с (Алейка / Макфа)',
    category: 'flours_sugars',
    unitType: 'g',
    packageWeightOrQuantity: 2000,
    packagePriceRub: 130.0,
  },
  {
    id: 'ing_sugar_white',
    name: 'Сахар белый ГОСТ',
    category: 'flours_sugars',
    unitType: 'g',
    packageWeightOrQuantity: 1000,
    packagePriceRub: 78.0,
  },
  {
    id: 'ing_icing_sugar',
    name: 'Сахарная пудра мелкого помола',
    category: 'flours_sugars',
    unitType: 'g',
    packageWeightOrQuantity: 500,
    packagePriceRub: 110.0,
  },
  {
    id: 'ing_corn_starch',
    name: 'Крахмал кукурузный',
    category: 'flours_sugars',
    unitType: 'g',
    packageWeightOrQuantity: 200,
    packagePriceRub: 85.0,
  },

  // --- ШОКОЛАД И КАКАО (CHOCOLATE) - 4 позиции ---
  {
    id: 'ing_choc_white_28',
    name: 'Шоколад белый 28% (Callebaut W2)',
    category: 'chocolate',
    unitType: 'g',
    packageWeightOrQuantity: 1000,
    packagePriceRub: 2400.0,
  },
  {
    id: 'ing_choc_milk_33',
    name: 'Шоколад молочный 33.6% (Callebaut 823)',
    category: 'chocolate',
    unitType: 'g',
    packageWeightOrQuantity: 1000,
    packagePriceRub: 2550.0,
  },
  {
    id: 'ing_choc_dark_54',
    name: 'Шоколад темный 54.5% (Callebaut 811)',
    category: 'chocolate',
    unitType: 'g',
    packageWeightOrQuantity: 1000,
    packagePriceRub: 2700.0,
  },
  {
    id: 'ing_cacao_barry',
    name: 'Какао-порошок алкализованный (Extra Brute)',
    category: 'chocolate',
    unitType: 'g',
    packageWeightOrQuantity: 1000,
    packagePriceRub: 2850.0,
  },

  // --- ОРЕХИ И ПЮРЕ (PUREES) - 4 позиции ---
  {
    id: 'ing_almond_flour',
    name: 'Миндальная мука 100% (экстра-помол)',
    category: 'purees',
    unitType: 'g',
    packageWeightOrQuantity: 1000,
    packagePriceRub: 1450.0,
  },
  {
    id: 'ing_puree_strawberry',
    name: 'Пюре клубника без сахара (Agrobar)',
    category: 'purees',
    unitType: 'g',
    packageWeightOrQuantity: 1000,
    packagePriceRub: 780.0,
  },
  {
    id: 'ing_puree_raspberry',
    name: 'Пюре малина без сахара (Agrobar)',
    category: 'purees',
    unitType: 'g',
    packageWeightOrQuantity: 1000,
    packagePriceRub: 920.0,
  },
  {
    id: 'ing_puree_mango',
    name: 'Пюре манго без сахара (Agrobar)',
    category: 'purees',
    unitType: 'g',
    packageWeightOrQuantity: 1000,
    packagePriceRub: 850.0,
  },

  // --- КОНДИТЕРСКАЯ ХИМИЯ И ДЕКОР (DECOR) - 5 позиций ---
  {
    id: 'ing_gelatin_sheets',
    name: 'Желатин листовой (Ewald Silver 160 bloom)',
    category: 'decor',
    unitType: 'pcs',
    packageWeightOrQuantity: 200,
    packagePriceRub: 3200.0,
    pieceWeightG: 5.0,
  },
  {
    id: 'ing_pectin_nh',
    name: 'Пектин NH термообратимый',
    category: 'decor',
    unitType: 'g',
    packageWeightOrQuantity: 100,
    packagePriceRub: 390.0,
  },
  {
    id: 'ing_baking_powder',
    name: 'Разрыхлитель теста (Dr. Oetker)',
    category: 'decor',
    unitType: 'g',
    packageWeightOrQuantity: 100,
    packagePriceRub: 95.0,
  },
  {
    id: 'ing_vanilla_paste',
    name: 'Ванильная паста Bourbon (Madagascar)',
    category: 'decor',
    unitType: 'g',
    packageWeightOrQuantity: 50,
    packagePriceRub: 650.0,
  },
  {
    id: 'ing_gel_color',
    name: 'Краситель гелевый пищевой (Kredo)',
    category: 'decor',
    unitType: 'g',
    packageWeightOrQuantity: 21,
    packagePriceRub: 220.0,
  },

  // --- УПАКОВКА (PACKAGING) - 6 позиций ---
  {
    id: 'ing_box_d24',
    name: 'Коробка высокая d24 с прозрачным окном',
    category: 'packaging',
    unitType: 'pcs',
    packageWeightOrQuantity: 1,
    packagePriceRub: 135.0,
  },
  {
    id: 'ing_base_d24',
    name: 'Подложка усиленная d24 ламинированная 3.2 мм',
    category: 'packaging',
    unitType: 'pcs',
    packageWeightOrQuantity: 1,
    packagePriceRub: 65.0,
  },
  {
    id: 'ing_ribbon_25mm',
    name: 'Лента атласная 2.5 см (бобина 23 м)',
    category: 'packaging',
    unitType: 'm',
    packageWeightOrQuantity: 23,
    packagePriceRub: 180.0,
  },
  {
    id: 'ing_bag_heavy',
    name: 'Пакет прозрачный для переноски торта',
    category: 'packaging',
    unitType: 'pcs',
    packageWeightOrQuantity: 1,
    packagePriceRub: 55.0,
  },
  {
    id: 'ing_capsules_cupcakes',
    name: 'Бумажные капсулы для капкейков (усиленные)',
    category: 'packaging',
    unitType: 'pcs',
    packageWeightOrQuantity: 100,
    packagePriceRub: 190.0,
  },
  {
    id: 'ing_box_cupcakes_6',
    name: 'Коробка на 6 капкейков с ложементом',
    category: 'packaging',
    unitType: 'pcs',
    packageWeightOrQuantity: 1,
    packagePriceRub: 85.0,
  },
];

/**
 * Идемпотентный посев 30 базовых ингредиентов осени 2026 года в базу данных.
 * При совпадении primary key (id) существующие пользовательские изменения цен НЕ затираются.
 */
export async function seedPantryAutumn2026(drizzleDb: AppDatabase): Promise<void> {
  const records = SEED_INGREDIENTS.map((item) => ({
    id: item.id,
    userId: 'local_user',
    name: item.name,
    packageWeightOrQuantity: item.packageWeightOrQuantity,
    packagePriceRub: item.packagePriceRub,
    costPerUnit: Number((item.packagePriceRub / item.packageWeightOrQuantity).toFixed(4)),
    unitType: item.unitType,
    pieceWeightG: item.pieceWeightG ?? null,
    category: item.category,
    isCustom: false,
    isArchived: false,
  }));

  await drizzleDb.insert(ingredients).values(records).onConflictDoNothing();
}
