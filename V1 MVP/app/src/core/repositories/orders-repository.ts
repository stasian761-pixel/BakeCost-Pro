import { type AppDatabase, db } from '@/core/database/client';
import { type Order, desserts, orders } from '@/core/database/schema';
import { ensureStarterCatalogSeeded } from '@/core/database/seed-catalog';
import {
  getWebDesserts,
  getWebOrders,
  persistWebOrders,
} from '@/core/database/web-catalog-storage';
import {
  type OrderInflationImpact,
  computeOrderInflationImpactFromValues,
  roundCurrency,
} from '@/core/services/pricing-math';
import dayjs from 'dayjs';
import { asc, eq, isNull } from 'drizzle-orm';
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

export interface RecordOrderHandoverParams {
  orderId: string;
  actualWeightKg: number;
  finalPaymentRub: number;
  settledAt?: string;
  status?: OrderRecord['status'];
}

/**
 * Фиксирует фактический вес готового изделия на весах и закрытие оплаты/выдачу заказа (VF-007, VF-011).
 */
export async function recordOrderHandover(
  params: RecordOrderHandoverParams,
  database: AppDatabase = db,
): Promise<OrderRecord | null> {
  const safeActualWeight = Math.max(0.01, Number(params.actualWeightKg.toFixed(3)));
  const safeFinalPayment = roundCurrency(Math.max(0, params.finalPaymentRub));
  const settledAtIso = params.settledAt ?? dayjs().toISOString();
  const nextStatus = params.status ?? 'delivered';
  const nowIso = dayjs().toISOString();

  if (Platform.OS === 'web') {
    const list = getWebOrders();
    const idx = list.findIndex((o) => o.id === params.orderId);
    if (idx === -1) return null;

    const existing = list[idx];
    const totalPaid = roundCurrency(existing.depositPaidRub + safeFinalPayment);
    const isFullyPaid = totalPaid >= existing.agreedPriceRub;

    const updated: Order = {
      ...existing,
      actualWeightKg: safeActualWeight,
      finalPaymentRub: safeFinalPayment,
      isFullyPaid,
      settledAt: settledAtIso,
      status: nextStatus,
      updatedAt: nowIso,
    };

    const nextList = [...list];
    nextList[idx] = updated;
    persistWebOrders(nextList);
    return updated;
  }

  try {
    const existing = database.select().from(orders).where(eq(orders.id, params.orderId)).get();

    if (!existing) return null;

    const totalPaid = roundCurrency(existing.depositPaidRub + safeFinalPayment);
    const isFullyPaid = totalPaid >= existing.agreedPriceRub;

    database
      .update(orders)
      .set({
        actualWeightKg: safeActualWeight,
        finalPaymentRub: safeFinalPayment,
        isFullyPaid,
        settledAt: settledAtIso,
        status: nextStatus,
        updatedAt: nowIso,
      })
      .where(eq(orders.id, params.orderId))
      .run();

    return {
      ...existing,
      actualWeightKg: safeActualWeight,
      finalPaymentRub: safeFinalPayment,
      isFullyPaid,
      settledAt: settledAtIso,
      status: nextStatus,
      updatedAt: nowIso,
    };
  } catch (err) {
    console.error('[orders-repository] Ошибка recordOrderHandover:', err);
    return null;
  }
}
