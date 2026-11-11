import { type AppDatabase, db } from '@/core/database/client';
import { type Order, desserts, orders } from '@/core/database/schema';
import { ensureStarterCatalogSeeded } from '@/core/database/seed-catalog';
import { getWebDesserts, getWebOrders } from '@/core/database/web-catalog-storage';
import {
  type OrderInflationImpact,
  computeOrderInflationImpactFromValues,
  roundCurrency,
} from '@/core/services/pricing-math';
import { asc, isNull } from 'drizzle-orm';
import { Platform } from 'react-native';

export type OrderRecord = Order;

export interface OrderWithInflationView {
  order: OrderRecord;
  dessertName: string;
  balanceDueRub: number;
  inflationImpact: OrderInflationImpact;
}

function buildOrderView(
  orderRow: OrderRecord,
  dessertCostMap: ReadonlyMap<string, { name: string; calculatedCostPriceRub: number }>,
): OrderWithInflationView {
  const linkedDessert = orderRow.dessertId ? dessertCostMap.get(orderRow.dessertId) : undefined;
  const currentCalculatedCostRub = linkedDessert
    ? linkedDessert.calculatedCostPriceRub
    : orderRow.costPriceSnapshotRub;

  const dessertName =
    linkedDessert?.name ?? orderRow.dessertTitleSnapshot ?? 'Индивидуальный десерт';

  const balanceDueRub = Math.max(
    0,
    roundCurrency(orderRow.agreedPriceRub - orderRow.depositPaidRub),
  );

  const inflationImpact = computeOrderInflationImpactFromValues({
    orderId: orderRow.id,
    orderNumber: orderRow.orderNumber,
    clientName: orderRow.clientName,
    dessertId: orderRow.dessertId,
    agreedPriceRub: orderRow.agreedPriceRub,
    costPriceSnapshotRub: orderRow.costPriceSnapshotRub,
    currentCalculatedCostRub,
  });

  return {
    order: orderRow,
    dessertName,
    balanceDueRub,
    inflationImpact,
  };
}

/**
 * Возвращает список активных заказов вместе с расчетом влияния инфляции сырья
 * (Order Price Protection Guard: сами записи заказов строго не изменяются).
 */
export async function getOrdersWithInflation(
  database: AppDatabase = db,
): Promise<OrderWithInflationView[]> {
  await ensureStarterCatalogSeeded(database);

  if (Platform.OS === 'web') {
    const activeOrders = getWebOrders()
      .filter((o) => !o.deletedAt)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const dessertMap = new Map(
      getWebDesserts().map((d) => [
        d.id,
        { name: d.name, calculatedCostPriceRub: d.calculatedCostPriceRub },
      ]),
    );

    return activeOrders.map((orderRow) => buildOrderView(orderRow, dessertMap));
  }

  try {
    const activeOrders = database
      .select()
      .from(orders)
      .where(isNull(orders.deletedAt))
      .orderBy(asc(orders.dueDate))
      .all();

    const dessertRows = database
      .select({
        id: desserts.id,
        name: desserts.name,
        calculatedCostPriceRub: desserts.calculatedCostPriceRub,
      })
      .from(desserts)
      .all();

    const dessertMap = new Map(
      dessertRows.map((d) => [
        d.id,
        { name: d.name, calculatedCostPriceRub: d.calculatedCostPriceRub },
      ]),
    );

    return activeOrders.map((orderRow) => buildOrderView(orderRow, dessertMap));
  } catch {
    return [];
  }
}
