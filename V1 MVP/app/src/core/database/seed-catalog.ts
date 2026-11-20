import {
  computeDessertFinancials,
  roundCurrency,
  roundUnitCost,
} from '@/core/services/pricing-math';
import dayjs from 'dayjs';
import { eq, sql } from 'drizzle-orm';
import { Platform } from 'react-native';
import { type AppDatabase, db } from './client';
import {
  type Dessert,
  type DessertComponent,
  type Order,
  type SubRecipe,
  type SubRecipeItem,
  dessertComponents,
  desserts,
  ingredients,
  orders,
  subRecipeItems,
  subRecipes,
  usageEvents,
} from './schema';
import { SEED_INGREDIENTS, seedPantryAutumn2026 } from './seed-pantry';
import {
  getWebDesserts,
  getWebIngredients,
  getWebOrders,
  getWebSubRecipes,
  isWebStarterCatalogSeeded,
  markWebStarterCatalogSeeded,
  persistWebDessertComponents,
  persistWebDesserts,
  persistWebOrders,
  persistWebSubRecipeItems,
  persistWebSubRecipes,
} from './web-catalog-storage';

const STARTER_CATALOG_SEED_EVENT = 'starter_catalog_seeded_v1';
const BASE_TIMESTAMP = '2026-10-15T10:00:00.000Z';

interface SubRecipeSeedItemInput {
  id: string;
  ingredientId: string;
  grossWeightG: number;
}

interface SubRecipeSeedSpec {
  id: string;
  name: string;
  category: SubRecipe['category'];
  bakeLossPct: number;
  trimLossPct: number;
  outputNetWeightG: number;
  items: SubRecipeSeedItemInput[];
}

interface DessertComponentSeedSpec {
  id: string;
  componentType: 'sub_recipe' | 'ingredient';
  subRecipeId: string | null;
  ingredientId: string | null;
  quantityGOrUnits: number;
}

interface DessertSeedSpec {
  id: string;
  name: string;
  category: Dessert['category'];
  shapeType: Dessert['shapeType'];
  baseDiameterCm: number | null;
  baseWeightKg: number;
  weightBufferG: number;
  packagingPresetCode: string;
  packagingCostRub: number;
  customDecorCostRub: number;
  laborHours: number;
  laborCostRub: number;
  overheadCostRub: number;
  targetMarginPercent: number;
  taxRatePercent: number;
  flavorDescription: string;
  components: DessertComponentSeedSpec[];
}

interface OrderSeedSpec {
  id: string;
  orderNumber: string;
  clientName: string;
  clientPhone: string;
  dessertId: string;
  daysFromNow: number;
  dueHour: number;
  status: Order['status'];
  isDepositPaid: boolean;
  depositRatio: number;
  decorNotes: string;
}

const SUB_RECIPE_SEEDS: readonly SubRecipeSeedSpec[] = [
  {
    id: 'seed_sub_sponge_choc',
    name: 'Шоколадный шифоновый бисквит',
    category: 'sponge',
    bakeLossPct: 10.0,
    trimLossPct: 12.0,
    outputNetWeightG: 800,
    items: [
      { id: 'seed_sri_1', ingredientId: 'ing_eggs_c0', grossWeightG: 4 },
      { id: 'seed_sri_2', ingredientId: 'ing_sugar_white', grossWeightG: 200 },
      { id: 'seed_sri_3', ingredientId: 'ing_flour_prem', grossWeightG: 180 },
      { id: 'seed_sri_4', ingredientId: 'ing_cacao_barry', grossWeightG: 40 },
      { id: 'seed_sri_5', ingredientId: 'ing_butter_825', grossWeightG: 80 },
      { id: 'seed_sri_6', ingredientId: 'ing_baking_powder', grossWeightG: 10 },
    ],
  },
  {
    id: 'seed_sub_cream_cheese',
    name: 'Крем-чиз на сливках 33%',
    category: 'cream',
    bakeLossPct: 0.0,
    trimLossPct: 0.0,
    outputNetWeightG: 1000,
    items: [
      { id: 'seed_sri_7', ingredientId: 'ing_cremette_800', grossWeightG: 600 },
      { id: 'seed_sri_8', ingredientId: 'ing_cream_33', grossWeightG: 250 },
      { id: 'seed_sri_9', ingredientId: 'ing_icing_sugar', grossWeightG: 120 },
    ],
  },
  {
    id: 'seed_sub_confit_raspberry',
    name: 'Малиновое конфи на пектине NH',
    category: 'confit',
    bakeLossPct: 8.0,
    trimLossPct: 0.0,
    outputNetWeightG: 400,
    items: [
      { id: 'seed_sri_10', ingredientId: 'ing_puree_raspberry', grossWeightG: 350 },
      { id: 'seed_sri_11', ingredientId: 'ing_sugar_white', grossWeightG: 80 },
      { id: 'seed_sri_12', ingredientId: 'ing_pectin_nh', grossWeightG: 8 },
    ],
  },
];

const DESSERT_SEEDS: readonly DessertSeedSpec[] = [
  {
    id: 'seed_dessert_velvet_cloud',
    name: 'Шоколадный шифон с малиной',
    category: 'cake',
    shapeType: 'round',
    baseDiameterCm: 18.0,
    baseWeightKg: 2.0,
    weightBufferG: 150.0,
    packagingPresetCode: 'standard_cake_d24',
    packagingCostRub: 280.0,
    customDecorCostRub: 150.0,
    laborHours: 3.0,
    laborCostRub: 1350.0,
    overheadCostRub: 120.0,
    targetMarginPercent: 45.0,
    taxRatePercent: 4.0,
    flavorDescription: 'Влажные шоколадные коржи, крем-чиз на сливках, ягодное конфи и ганаш',
    components: [
      {
        id: 'seed_dc_1',
        componentType: 'sub_recipe',
        subRecipeId: 'seed_sub_sponge_choc',
        ingredientId: null,
        quantityGOrUnits: 800,
      },
      {
        id: 'seed_dc_2',
        componentType: 'sub_recipe',
        subRecipeId: 'seed_sub_cream_cheese',
        ingredientId: null,
        quantityGOrUnits: 800,
      },
      {
        id: 'seed_dc_3',
        componentType: 'sub_recipe',
        subRecipeId: 'seed_sub_confit_raspberry',
        ingredientId: null,
        quantityGOrUnits: 300,
      },
      {
        id: 'seed_dc_4',
        componentType: 'ingredient',
        subRecipeId: null,
        ingredientId: 'ing_choc_dark_54',
        quantityGOrUnits: 80,
      },
    ],
  },
  {
    id: 'seed_dessert_bento_berry',
    name: 'Бенто: Ягодный пломбир',
    category: 'bento',
    shapeType: 'round',
    baseDiameterCm: 10.0,
    baseWeightKg: 0.45,
    weightBufferG: 40.0,
    packagingPresetCode: 'bento_box',
    packagingCostRub: 140.0,
    customDecorCostRub: 50.0,
    laborHours: 1.0,
    laborCostRub: 450.0,
    overheadCostRub: 45.0,
    targetMarginPercent: 45.0,
    taxRatePercent: 4.0,
    flavorDescription: 'Мини-торт с крем-чизом, малиновым центром и масляным кремом под надпись',
    components: [
      {
        id: 'seed_dc_5',
        componentType: 'sub_recipe',
        subRecipeId: 'seed_sub_cream_cheese',
        ingredientId: null,
        quantityGOrUnits: 250,
      },
      {
        id: 'seed_dc_6',
        componentType: 'sub_recipe',
        subRecipeId: 'seed_sub_confit_raspberry',
        ingredientId: null,
        quantityGOrUnits: 100,
      },
      {
        id: 'seed_dc_7',
        componentType: 'ingredient',
        subRecipeId: null,
        ingredientId: 'ing_eggs_c0',
        quantityGOrUnits: 2,
      },
      {
        id: 'seed_dc_8',
        componentType: 'ingredient',
        subRecipeId: null,
        ingredientId: 'ing_butter_825',
        quantityGOrUnits: 45,
      },
    ],
  },
  {
    id: 'seed_dessert_cupcakes_choc',
    name: 'Капкейки Шоколад-Малина (6 шт)',
    category: 'cupcakes',
    shapeType: 'round',
    baseDiameterCm: 18.0,
    baseWeightKg: 0.6,
    weightBufferG: 50.0,
    packagingPresetCode: 'cupcakes_6',
    packagingCostRub: 110.0,
    customDecorCostRub: 60.0,
    laborHours: 1.5,
    laborCostRub: 675.0,
    overheadCostRub: 60.0,
    targetMarginPercent: 45.0,
    taxRatePercent: 4.0,
    flavorDescription: '6 шоколадных капкейков с конфи внутри и плотной шапкой крем-чиза',
    components: [
      {
        id: 'seed_dc_9',
        componentType: 'sub_recipe',
        subRecipeId: 'seed_sub_sponge_choc',
        ingredientId: null,
        quantityGOrUnits: 350,
      },
      {
        id: 'seed_dc_10',
        componentType: 'sub_recipe',
        subRecipeId: 'seed_sub_cream_cheese',
        ingredientId: null,
        quantityGOrUnits: 220,
      },
      {
        id: 'seed_dc_11',
        componentType: 'sub_recipe',
        subRecipeId: 'seed_sub_confit_raspberry',
        ingredientId: null,
        quantityGOrUnits: 120,
      },
    ],
  },
  {
    id: 'seed_dessert_cheesecake_truffle',
    name: 'Трюфельный чизкейк без выпечки',
    category: 'cheesecake',
    shapeType: 'round',
    baseDiameterCm: 18.0,
    baseWeightKg: 1.6,
    weightBufferG: 100.0,
    packagingPresetCode: 'standard_cake_d24',
    packagingCostRub: 280.0,
    customDecorCostRub: 100.0,
    laborHours: 2.0,
    laborCostRub: 900.0,
    overheadCostRub: 90.0,
    targetMarginPercent: 45.0,
    taxRatePercent: 4.0,
    flavorDescription: 'Хрустящая основа на сливочном масле и сырный мусс с бельгийским шоколадом',
    components: [
      {
        id: 'seed_dc_12',
        componentType: 'ingredient',
        subRecipeId: null,
        ingredientId: 'ing_cremette_800',
        quantityGOrUnits: 500,
      },
      {
        id: 'seed_dc_13',
        componentType: 'ingredient',
        subRecipeId: null,
        ingredientId: 'ing_choc_dark_54',
        quantityGOrUnits: 200,
      },
      {
        id: 'seed_dc_14',
        componentType: 'ingredient',
        subRecipeId: null,
        ingredientId: 'ing_cream_33',
        quantityGOrUnits: 200,
      },
      {
        id: 'seed_dc_15',
        componentType: 'ingredient',
        subRecipeId: null,
        ingredientId: 'ing_butter_825',
        quantityGOrUnits: 90,
      },
    ],
  },
];

const ORDER_SEEDS: readonly OrderSeedSpec[] = [
  {
    id: 'seed_ord_1041',
    orderNumber: '#1041',
    clientName: 'Анна Соколова',
    clientPhone: '+79991112233',
    dessertId: 'seed_dessert_velvet_cloud',
    daysFromNow: 1,
    dueHour: 14,
    status: 'confirmed',
    isDepositPaid: true,
    depositRatio: 0.5,
    decorNotes: 'Подтеки темного шоколада, свежая малина и золотая свеча',
  },
  {
    id: 'seed_ord_1042',
    orderNumber: '#1042',
    clientName: 'Елена Волкова',
    clientPhone: '+79994445566',
    dessertId: 'seed_dessert_bento_berry',
    daysFromNow: 2,
    dueHour: 12,
    status: 'baking',
    isDepositPaid: true,
    depositRatio: 1.0,
    decorNotes: 'Надпись «С днем рождения!» белым кремом по кремовому фону',
  },
  {
    id: 'seed_ord_1043',
    orderNumber: '#1043',
    clientName: 'Мария Кравцова',
    clientPhone: '+79997778899',
    dessertId: 'seed_dessert_cheesecake_truffle',
    daysFromNow: 4,
    dueHour: 18,
    status: 'inquiry',
    isDepositPaid: false,
    depositRatio: 0.5,
    decorNotes: 'Упаковка с атласной лентой, без ягодного декора',
  },
];

export interface StarterCatalogBundle {
  subRecipes: SubRecipe[];
  subRecipeItems: SubRecipeItem[];
  desserts: Dessert[];
  dessertComponents: DessertComponent[];
  orders: Order[];
}

/**
 * Генерирует согласованный набор стартовых полуфабрикатов, десертов и заказов
 * на основе актуальных цен ингредиентов (без жесткого хардкода устаревших сумм).
 */
export function buildStarterCatalogBundle(
  ingredientCostMap: ReadonlyMap<string, number>,
  now: dayjs.Dayjs = dayjs(),
): StarterCatalogBundle {
  const createdSubRecipes: SubRecipe[] = [];
  const createdSubRecipeItems: SubRecipeItem[] = [];
  const subCostPer100gMap = new Map<string, number>();

  for (const spec of SUB_RECIPE_SEEDS) {
    let subTotalCost = 0;

    spec.items.forEach((item, index) => {
      const unitCost = ingredientCostMap.get(item.ingredientId) ?? 0;
      const itemCost = roundCurrency(item.grossWeightG * unitCost);
      subTotalCost += itemCost;

      createdSubRecipeItems.push({
        id: item.id,
        userId: 'local_user',
        subRecipeId: spec.id,
        ingredientId: item.ingredientId,
        itemOrder: index + 1,
        grossWeightG: item.grossWeightG,
        computedCostRub: itemCost,
        createdAt: BASE_TIMESTAMP,
        updatedAt: BASE_TIMESTAMP,
      });
    });

    const computedCostRub = roundCurrency(subTotalCost);
    const costPer100gRub = roundCurrency((computedCostRub / spec.outputNetWeightG) * 100);
    subCostPer100gMap.set(spec.id, costPer100gRub);

    createdSubRecipes.push({
      id: spec.id,
      userId: 'local_user',
      name: spec.name,
      category: spec.category,
      bakeLossPct: spec.bakeLossPct,
      trimLossPct: spec.trimLossPct,
      outputNetWeightG: spec.outputNetWeightG,
      computedCostRub,
      costPer100gRub,
      isArchived: false,
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      deletedAt: null,
    });
  }

  const createdDesserts: Dessert[] = [];
  const createdDessertComponents: DessertComponent[] = [];
  const dessertSnapshotMap = new Map<string, Dessert>();

  for (const spec of DESSERT_SEEDS) {
    let rawIngredientsCost = 0;

    spec.components.forEach((comp, index) => {
      let componentCost = 0;
      if (comp.componentType === 'sub_recipe' && comp.subRecipeId) {
        const costPer100g = subCostPer100gMap.get(comp.subRecipeId) ?? 0;
        componentCost = roundCurrency((costPer100g / 100) * comp.quantityGOrUnits);
      } else if (comp.componentType === 'ingredient' && comp.ingredientId) {
        const unitCost = ingredientCostMap.get(comp.ingredientId) ?? 0;
        componentCost = roundCurrency(comp.quantityGOrUnits * unitCost);
      }

      rawIngredientsCost += componentCost;

      createdDessertComponents.push({
        id: comp.id,
        userId: 'local_user',
        dessertId: spec.id,
        componentType: comp.componentType,
        subRecipeId: comp.subRecipeId,
        ingredientId: comp.ingredientId,
        layerOrder: index + 1,
        quantityGOrUnits: comp.quantityGOrUnits,
        computedCostRub: componentCost,
        createdAt: BASE_TIMESTAMP,
        updatedAt: BASE_TIMESTAMP,
      });
    });

    const financials = computeDessertFinancials({
      rawIngredientsCostRub: roundCurrency(rawIngredientsCost),
      packagingCostRub: spec.packagingCostRub,
      customDecorCostRub: spec.customDecorCostRub,
      laborCostRub: spec.laborCostRub,
      overheadCostRub: spec.overheadCostRub,
      targetMarginPercent: spec.targetMarginPercent,
      taxRatePercent: spec.taxRatePercent,
      baseWeightKg: spec.baseWeightKg,
    });

    const dessertRecord: Dessert = {
      id: spec.id,
      userId: 'local_user',
      name: spec.name,
      category: spec.category,
      shapeType: spec.shapeType,
      baseDiameterCm: spec.baseDiameterCm,
      baseWidthCm: null,
      baseLengthCm: null,
      baseWeightKg: spec.baseWeightKg,
      weightBufferG: spec.weightBufferG,
      packagingPresetCode: spec.packagingPresetCode,
      packagingCostRub: spec.packagingCostRub,
      customDecorCostRub: spec.customDecorCostRub,
      laborHours: spec.laborHours,
      laborCostRub: spec.laborCostRub,
      overheadCostRub: spec.overheadCostRub,
      targetMarginPercent: spec.targetMarginPercent,
      taxRatePercent: spec.taxRatePercent,
      previousCostPriceRub: null,
      calculatedCostPriceRub: financials.calculatedCostPriceRub,
      recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
      sellingPricePerKgRub: financials.sellingPricePerKgRub,
      netProfitRub: financials.netProfitRub,
      pocketIncomeRub: financials.pocketIncomeRub,
      photoUri: null,
      flavorDescription: spec.flavorDescription,
      isArchived: false,
      lastRepricedAt: null,
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      deletedAt: null,
    };

    createdDesserts.push(dessertRecord);
    dessertSnapshotMap.set(dessertRecord.id, dessertRecord);
  }

  const createdOrders: Order[] = ORDER_SEEDS.map((spec) => {
    const linkedDessert = dessertSnapshotMap.get(spec.dessertId);
    const agreedPriceRub = linkedDessert?.recommendedSellingPriceRub ?? 4000;
    const costPriceSnapshotRub = linkedDessert?.calculatedCostPriceRub ?? 1800;
    const depositRequiredRub = roundCurrency(agreedPriceRub * 0.5);
    const depositPaidRub = spec.isDepositPaid
      ? roundCurrency(agreedPriceRub * spec.depositRatio)
      : 0;
    const isFullyPaid = depositPaidRub >= agreedPriceRub;

    const dueIso = now
      .add(spec.daysFromNow, 'day')
      .hour(spec.dueHour)
      .minute(0)
      .second(0)
      .millisecond(0)
      .toISOString();

    return {
      id: spec.id,
      userId: 'local_user',
      orderNumber: spec.orderNumber,
      clientName: spec.clientName,
      clientPhone: spec.clientPhone,
      dessertId: spec.dessertId,
      dessertTitleSnapshot: linkedDessert?.name ?? 'Авторский торт',
      cakeWeightKg: linkedDessert?.baseWeightKg ?? 2.0,
      actualWeightKg: null,
      dueDate: dueIso,
      agreedPriceRub,
      costPriceSnapshotRub,
      depositRequiredRub,
      depositPaidRub,
      isDepositPaid: spec.isDepositPaid,
      depositPaidAt: spec.isDepositPaid ? BASE_TIMESTAMP : null,
      finalPaymentRub: isFullyPaid ? depositPaidRub : 0,
      isFullyPaid,
      settledAt: isFullyPaid ? BASE_TIMESTAMP : null,
      status: spec.status,
      cancellationReason: null,
      decorNotes: spec.decorNotes,
      createdAt: BASE_TIMESTAMP,
      updatedAt: BASE_TIMESTAMP,
      deletedAt: null,
    };
  });

  return {
    subRecipes: createdSubRecipes,
    subRecipeItems: createdSubRecipeItems,
    desserts: createdDesserts,
    dessertComponents: createdDessertComponents,
    orders: createdOrders,
  };
}

function ensureWebStarterCatalogSeeded(): void {
  if (isWebStarterCatalogSeeded()) return;

  const existingDesserts = getWebDesserts();
  const existingSubRecipes = getWebSubRecipes();
  const existingOrders = getWebOrders();

  if (existingDesserts.length > 0 || existingSubRecipes.length > 0 || existingOrders.length > 0) {
    markWebStarterCatalogSeeded();
    return;
  }

  const webIngredients = getWebIngredients();
  const costMap = new Map<string, number>();
  for (const ing of webIngredients) {
    costMap.set(ing.id, ing.costPerUnit);
  }

  const bundle = buildStarterCatalogBundle(costMap);
  persistWebSubRecipes(bundle.subRecipes);
  persistWebSubRecipeItems(bundle.subRecipeItems);
  persistWebDesserts(bundle.desserts);
  persistWebDessertComponents(bundle.dessertComponents);
  persistWebOrders(bundle.orders);
  markWebStarterCatalogSeeded();
}

/**
 * Идемпотентный посев стартовых полуфабрикатов, десертов и заказов (Task 05 / VF-003).
 * Выполняется однократно при пустом каталоге или отсутствии маркера `starter_catalog_seeded_v1`,
 * никогда не перезаписывает пользовательские данные и безопасно работает без сетевых вызовов.
 */
export async function seedStarterCatalog(database: AppDatabase = db): Promise<void> {
  // 1. Убеждаемся, что системные ингредиенты (30 шт.) присутствуют для FK
  await seedPantryAutumn2026(database);

  // 2. Проверяем идемпотентный маркер в usage_events или наличие уже созданных записей
  const marker = database
    .select({ id: usageEvents.id })
    .from(usageEvents)
    .where(eq(usageEvents.eventType, STARTER_CATALOG_SEED_EVENT))
    .get();

  if (marker) return;

  const existingDessert = database.select({ id: desserts.id }).from(desserts).get();
  const existingSubRecipe = database.select({ id: subRecipes.id }).from(subRecipes).get();
  const existingOrder = database.select({ id: orders.id }).from(orders).get();

  if (existingDessert || existingSubRecipe || existingOrder) {
    await database
      .insert(usageEvents)
      .values({
        id: 'evt_starter_catalog_seeded_v1',
        userId: 'local_user',
        eventType: STARTER_CATALOG_SEED_EVENT,
        resourceId: 'starter_catalog',
        metadataJson: '{"reason":"existing_catalog_detected"}',
      })
      .onConflictDoNothing();
    return;
  }

  // 3. Собираем актуальные удельные цены сырья из БД (с фоллбэком на SEED_INGREDIENTS)
  const costMap = new Map<string, number>();
  for (const item of SEED_INGREDIENTS) {
    costMap.set(item.id, roundUnitCost(item.packagePriceRub / item.packageWeightOrQuantity));
  }
  const dbIngRows = database
    .select({ id: ingredients.id, costPerUnit: ingredients.costPerUnit })
    .from(ingredients)
    .where(sql`${ingredients.deletedAt} IS NULL`)
    .all();

  for (const row of dbIngRows) {
    costMap.set(row.id, row.costPerUnit);
  }

  const bundle = buildStarterCatalogBundle(costMap);

  await database.insert(subRecipes).values(bundle.subRecipes).onConflictDoNothing();
  await database.insert(subRecipeItems).values(bundle.subRecipeItems).onConflictDoNothing();
  await database.insert(desserts).values(bundle.desserts).onConflictDoNothing();
  await database.insert(dessertComponents).values(bundle.dessertComponents).onConflictDoNothing();
  await database.insert(orders).values(bundle.orders).onConflictDoNothing();
  await database
    .insert(usageEvents)
    .values({
      id: 'evt_starter_catalog_seeded_v1',
      userId: 'local_user',
      eventType: STARTER_CATALOG_SEED_EVENT,
      resourceId: 'starter_catalog',
      metadataJson: JSON.stringify({
        subRecipesCount: bundle.subRecipes.length,
        dessertsCount: bundle.desserts.length,
        ordersCount: bundle.orders.length,
      }),
    })
    .onConflictDoNothing();
}

let inFlightNativeSeedPromise: Promise<void> | null = null;
let hasAttemptedNativeSeed = false;

/**
 * Сбрасывает in-memory флаг инициализации стартового каталога (используется в тестах).
 */
export function resetStarterCatalogSeedStateForTests(): void {
  inFlightNativeSeedPromise = null;
  hasAttemptedNativeSeed = false;
}

/**
 * Гарантирует однократное идемпотентное заполнение стартового каталога для Native и Web.
 * Безопасно для unit-тестов со стаб-моками базы данных (мягко перехватывает отсутствие таблиц).
 */
export async function ensureStarterCatalogSeeded(database: AppDatabase = db): Promise<void> {
  if (Platform.OS === 'web') {
    ensureWebStarterCatalogSeeded();
    return;
  }

  if (hasAttemptedNativeSeed) {
    return;
  }

  if (!inFlightNativeSeedPromise) {
    inFlightNativeSeedPromise = seedStarterCatalog(database)
      .catch((err) => {
        console.warn('Пропуск автозаполнения стартового каталога:', err);
      })
      .finally(() => {
        hasAttemptedNativeSeed = true;
        inFlightNativeSeedPromise = null;
      });
  }

  await inFlightNativeSeedPromise;
}
