import type { Ingredient } from '@/core/database/schema';
import {
  getWebDessertComponents,
  getWebDesserts,
  getWebIngredients,
  getWebOrders,
  getWebSubRecipeItems,
  getWebSubRecipes,
  persistWebDessertComponents,
  persistWebDesserts,
  persistWebIngredients,
  persistWebSubRecipeItems,
  persistWebSubRecipes,
} from '@/core/database/web-catalog-storage';
import dayjs from 'dayjs';
import type { IngredientCascadeImpact, RepriceSummary } from './cascading-repricing';
import {
  type OrderInflationImpact,
  computeDessertFinancials,
  computeOrderInflationImpactFromValues,
  roundCurrency,
  roundUnitCost,
} from './pricing-math';

/**
 * Каскадный реактивный пересчет для веб-версии поверх localStorage (VF-003, Task 05).
 * Повторяет инварианты нативного SQLite-движка (< 35 мс, изоляция `orders`, фиксация `previousCostPriceRub`).
 */
export function updateWebIngredientPriceAndCascade(
  ingredientId: string,
  newPackagePriceRub: number,
): { ingredient: Ingredient; summary: RepriceSummary } {
  if (newPackagePriceRub < 0) {
    throw new Error('Цена пачки не может быть отрицательной');
  }

  const startTime = Date.now();
  const list = getWebIngredients();
  const targetIndex = list.findIndex((item) => item.id === ingredientId);

  if (targetIndex === -1) {
    throw new Error(`Ингредиент с id "${ingredientId}" не найден в базе данных`);
  }

  const targetIng = list[targetIndex];
  const oldPackagePriceRub = targetIng.packagePriceRub;
  const oldUnitCost = targetIng.costPerUnit;
  const newUnitCost = roundUnitCost(newPackagePriceRub / targetIng.packageWeightOrQuantity);
  const unitDelta = roundUnitCost(newUnitCost - oldUnitCost);
  const nowIso = dayjs().toISOString();

  const updatedIngredient: Ingredient = {
    ...targetIng,
    packagePriceRub: newPackagePriceRub,
    costPerUnit: newUnitCost,
    updatedAt: nowIso,
  };
  const nextIngredients = [...list];
  nextIngredients[targetIndex] = updatedIngredient;
  persistWebIngredients(nextIngredients);

  if (Math.abs(unitDelta) < 0.0001) {
    return {
      ingredient: { ...updatedIngredient },
      summary: {
        ingredientId,
        ingredientName: targetIng.name,
        oldPackagePriceRub,
        newPackagePriceRub,
        oldUnitCost,
        newUnitCost,
        unitDelta: 0,
        updatedSubRecipesCount: 0,
        updatedDessertsCount: 0,
        maxDeltaRub: 0,
        signedMaxDeltaRub: 0,
        executionTimeMs: Date.now() - startTime,
      },
    };
  }

  const subItems = getWebSubRecipeItems();
  const subRecipesList = getWebSubRecipes();
  const dessertComponentsList = getWebDessertComponents();
  const dessertsList = getWebDesserts();

  const affectedSubRecipeIds = new Set<string>();
  const nextSubItems = subItems.map((item) => {
    if (item.ingredientId !== ingredientId) return item;
    affectedSubRecipeIds.add(item.subRecipeId);
    return {
      ...item,
      computedCostRub: roundCurrency(item.grossWeightG * newUnitCost),
      updatedAt: nowIso,
    };
  });

  const subCostPer100gMap = new Map<string, number>();
  const activeUpdatedSubRecipeIds = new Set<string>();

  const nextSubRecipes = subRecipesList.map((sr) => {
    if (!affectedSubRecipeIds.has(sr.id)) {
      subCostPer100gMap.set(sr.id, sr.costPer100gRub);
      return sr;
    }

    if (!sr.isArchived && !sr.deletedAt) {
      activeUpdatedSubRecipeIds.add(sr.id);
    }

    const totalCost = roundCurrency(
      nextSubItems
        .filter((item) => item.subRecipeId === sr.id)
        .reduce((acc, item) => acc + item.computedCostRub, 0),
    );
    const costPer100gRub = roundCurrency((totalCost / sr.outputNetWeightG) * 100);
    subCostPer100gMap.set(sr.id, costPer100gRub);

    return {
      ...sr,
      computedCostRub: totalCost,
      costPer100gRub,
      updatedAt: nowIso,
    };
  });

  const affectedDessertIds = new Set<string>();
  const nextComponents = dessertComponentsList.map((comp) => {
    if (comp.componentType === 'ingredient' && comp.ingredientId === ingredientId) {
      affectedDessertIds.add(comp.dessertId);
      return {
        ...comp,
        computedCostRub: roundCurrency(comp.quantityGOrUnits * newUnitCost),
        updatedAt: nowIso,
      };
    }

    if (
      comp.componentType === 'sub_recipe' &&
      comp.subRecipeId &&
      affectedSubRecipeIds.has(comp.subRecipeId)
    ) {
      affectedDessertIds.add(comp.dessertId);
      const costPer100g = subCostPer100gMap.get(comp.subRecipeId) ?? 0;
      return {
        ...comp,
        computedCostRub: roundCurrency((costPer100g / 100) * comp.quantityGOrUnits),
        updatedAt: nowIso,
      };
    }

    return comp;
  });

  let updatedDessertsCount = 0;
  let maxDeltaRub = 0;
  let signedMaxDeltaRub = 0;

  const nextDesserts = dessertsList.map((d) => {
    if (!affectedDessertIds.has(d.id) || d.isArchived || d.deletedAt) {
      return d;
    }

    updatedDessertsCount += 1;
    const rawIngredientsCostRub = roundCurrency(
      nextComponents
        .filter((comp) => comp.dessertId === d.id)
        .reduce((acc, comp) => acc + comp.computedCostRub, 0),
    );

    const financials = computeDessertFinancials({
      rawIngredientsCostRub,
      packagingCostRub: d.packagingCostRub,
      customDecorCostRub: d.customDecorCostRub,
      laborCostRub: d.laborCostRub,
      overheadCostRub: d.overheadCostRub,
      targetMarginPercent: d.targetMarginPercent,
      taxRatePercent: d.taxRatePercent,
      baseWeightKg: d.baseWeightKg,
    });

    const signedDelta = roundCurrency(financials.calculatedCostPriceRub - d.calculatedCostPriceRub);
    const absDelta = Math.abs(signedDelta);
    if (absDelta > maxDeltaRub) {
      maxDeltaRub = absDelta;
      signedMaxDeltaRub = signedDelta;
    }

    return {
      ...d,
      previousCostPriceRub: d.calculatedCostPriceRub,
      calculatedCostPriceRub: financials.calculatedCostPriceRub,
      recommendedSellingPriceRub: financials.recommendedSellingPriceRub,
      sellingPricePerKgRub: financials.sellingPricePerKgRub,
      netProfitRub: financials.netProfitRub,
      pocketIncomeRub: financials.pocketIncomeRub,
      lastRepricedAt: nowIso,
      updatedAt: nowIso,
    };
  });

  if (affectedSubRecipeIds.size > 0) {
    persistWebSubRecipeItems(nextSubItems);
    persistWebSubRecipes(nextSubRecipes);
  }
  if (affectedDessertIds.size > 0) {
    persistWebDessertComponents(nextComponents);
    persistWebDesserts(nextDesserts);
  }

  // Order Price Protection Guard: getWebOrders / persistWebOrders строго не затрагиваются!

  return {
    ingredient: { ...updatedIngredient },
    summary: {
      ingredientId,
      ingredientName: targetIng.name,
      oldPackagePriceRub,
      newPackagePriceRub,
      oldUnitCost,
      newUnitCost,
      unitDelta,
      updatedSubRecipesCount: activeUpdatedSubRecipeIds.size,
      updatedDessertsCount,
      maxDeltaRub: roundCurrency(maxDeltaRub),
      signedMaxDeltaRub: roundCurrency(signedMaxDeltaRub),
      executionTimeMs: Date.now() - startTime,
    },
  };
}

/**
 * Возвращает количество активных полуфабрикатов и десертов в Web-хранилище,
 * использующих указанный ингредиент (прямо или через полуфабрикат).
 */
export function getWebIngredientCascadeImpact(ingredientId: string): IngredientCascadeImpact {
  const activeSubRecipeIds = new Set(
    getWebSubRecipes()
      .filter((sr) => !sr.isArchived && !sr.deletedAt)
      .map((sr) => sr.id),
  );

  const impactedSubRecipeIds = new Set<string>();
  for (const item of getWebSubRecipeItems()) {
    if (item.ingredientId === ingredientId && activeSubRecipeIds.has(item.subRecipeId)) {
      impactedSubRecipeIds.add(item.subRecipeId);
    }
  }

  const activeDessertIds = new Set(
    getWebDesserts()
      .filter((d) => !d.isArchived && !d.deletedAt)
      .map((d) => d.id),
  );

  const impactedDessertIds = new Set<string>();
  for (const comp of getWebDessertComponents()) {
    if (!activeDessertIds.has(comp.dessertId)) continue;
    if (comp.componentType === 'ingredient' && comp.ingredientId === ingredientId) {
      impactedDessertIds.add(comp.dessertId);
    } else if (
      comp.componentType === 'sub_recipe' &&
      comp.subRecipeId &&
      impactedSubRecipeIds.has(comp.subRecipeId)
    ) {
      impactedDessertIds.add(comp.dessertId);
    }
  }

  return {
    subRecipesCount: impactedSubRecipeIds.size,
    dessertsCount: impactedDessertIds.size,
  };
}

/**
 * Вычисляет влияние инфляции на заказ в Web-хранилище без изменения его цены.
 */
export function calculateWebOrderInflationImpact(orderId: string): OrderInflationImpact | null {
  const orderRow = getWebOrders().find((o) => o.id === orderId && !o.deletedAt);
  if (!orderRow) return null;

  let currentCalculatedCost = orderRow.costPriceSnapshotRub;
  if (orderRow.dessertId) {
    const dessert = getWebDesserts().find((d) => d.id === orderRow.dessertId);
    if (dessert) {
      currentCalculatedCost = dessert.calculatedCostPriceRub;
    }
  }

  return computeOrderInflationImpactFromValues({
    orderId: orderRow.id,
    orderNumber: orderRow.orderNumber,
    clientName: orderRow.clientName,
    dessertId: orderRow.dessertId,
    agreedPriceRub: orderRow.agreedPriceRub,
    costPriceSnapshotRub: orderRow.costPriceSnapshotRub,
    currentCalculatedCostRub: currentCalculatedCost,
  });
}
