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
import { bumpVoiceCacheEpoch } from '@/core/services/voice-cache-bus';
import { DEFAULT_WEIGHT_TOLERANCE_GRAMS } from '@/core/services/weight-buffer';
import { generateUUID } from '@/utils/uuid';
import dayjs from 'dayjs';
import { asc, eq, isNull } from 'drizzle-orm';
import { Platform } from 'react-native';

export type OrderRecord = Order;

export interface OrderWithInflationView {
  order: OrderRecord;
  dessertName: string;
  dessertWeightBufferG?: number;
  balanceDueRub: number;
  inflationImpact: OrderInflationImpact;
}

function buildOrderView(
  orderRow: OrderRecord,
  dessertCostMap: ReadonlyMap<
    string,
    { name: string; calculatedCostPriceRub: number; weightBufferG: number }
  >,
): OrderWithInflationView {
  const linkedDessert = orderRow.dessertId ? dessertCostMap.get(orderRow.dessertId) : undefined;
  const currentCalculatedCostRub = linkedDessert
    ? linkedDessert.calculatedCostPriceRub
    : orderRow.costPriceSnapshotRub;

  const dessertName =
    linkedDessert?.name ?? orderRow.dessertTitleSnapshot ?? 'Индивидуальный десерт';
  const dessertWeightBufferG = linkedDessert?.weightBufferG ?? DEFAULT_WEIGHT_TOLERANCE_GRAMS;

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
    dessertWeightBufferG,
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
        {
          name: d.name,
          calculatedCostPriceRub: d.calculatedCostPriceRub,
          weightBufferG: d.weightBufferG,
        },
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
        weightBufferG: desserts.weightBufferG,
      })
      .from(desserts)
      .all();

    const dessertMap = new Map(
      dessertRows.map((d) => [
        d.id,
        {
          name: d.name,
          calculatedCostPriceRub: d.calculatedCostPriceRub,
          weightBufferG: d.weightBufferG,
        },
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
    bumpVoiceCacheEpoch(database);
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

    bumpVoiceCacheEpoch(database);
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

export interface CreateOrderDto {
  dessertId?: string | null;
  dessertTitleSnapshot?: string;
  cakeWeightKg?: number;
  clientName: string;
  clientPhone?: string | null;
  dueDate: string; // ISO-8601 string или YYYY-MM-DD
  agreedPriceRub: number;
  costPriceSnapshotRub?: number;
  depositRequiredRub?: number;
  depositPaidRub?: number;
  isDepositPaid?: boolean;
  decorNotes?: string | null;
}

/**
 * Создает новый заказ в Журнале заказов (VF-011, Screen 4).
 * Автоматически рассчитывает следующий номер заказа (#1044..), 50% задаток
 * и фиксирует снимок себестоимости десерта.
 */
export async function createOrder(
  dto: CreateOrderDto,
  database: AppDatabase = db,
): Promise<OrderRecord> {
  const safeClientName = dto.clientName.trim();
  if (!safeClientName) {
    throw new Error('Укажите имя клиента для оформления заказа');
  }
  if (dto.agreedPriceRub <= 0) {
    throw new Error('Стоимость заказа должна быть больше 0 ₽');
  }

  const id = `ord_${generateUUID()}`;
  const nowIso = dayjs().toISOString();
  const safeWeight = Math.max(0.1, dto.cakeWeightKg ?? 2.0);
  const safeAgreedPrice = roundCurrency(dto.agreedPriceRub);
  let resolvedCostPrice = dto.costPriceSnapshotRub;

  if (resolvedCostPrice === undefined && dto.dessertId) {
    if (Platform.OS === 'web') {
      const linked = getWebDesserts().find((d) => d.id === dto.dessertId && !d.deletedAt);
      if (linked) {
        const scale = linked.baseWeightKg > 0 ? safeWeight / linked.baseWeightKg : 1;
        resolvedCostPrice = roundCurrency(linked.calculatedCostPriceRub * scale);
      }
    } else {
      try {
        const linked = database
          .select({
            calculatedCostPriceRub: desserts.calculatedCostPriceRub,
            baseWeightKg: desserts.baseWeightKg,
          })
          .from(desserts)
          .where(eq(desserts.id, dto.dessertId))
          .get();
        if (linked) {
          const scale = linked.baseWeightKg > 0 ? safeWeight / linked.baseWeightKg : 1;
          resolvedCostPrice = roundCurrency(linked.calculatedCostPriceRub * scale);
        }
      } catch {
        // Fallback ниже при отсутствии доступа к таблице desserts
      }
    }
  }

  const safeCostPrice = roundCurrency(resolvedCostPrice ?? safeAgreedPrice * 0.45);
  const safeDepositRequired = roundCurrency(dto.depositRequiredRub ?? safeAgreedPrice * 0.5);
  const safeDepositPaid = roundCurrency(
    dto.depositPaidRub ?? (dto.isDepositPaid ? safeDepositRequired : 0),
  );
  const isDepositPaid = safeDepositPaid >= safeDepositRequired;
  const isFullyPaid = safeDepositPaid >= safeAgreedPrice;

  // Рассчитываем следующий номер заказа (#1044 и т.д.)
  let nextOrderNumber = '#1041';
  if (Platform.OS === 'web') {
    const list = getWebOrders();
    const existingNumbers = list
      .map((o) => Number.parseInt(o.orderNumber.replace(/[^\d]/g, ''), 10))
      .filter((n) => !Number.isNaN(n));
    const maxNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) : 1040;
    nextOrderNumber = `#${maxNum + 1}`;

    const newOrder: OrderRecord = {
      id,
      orderNumber: nextOrderNumber,
      userId: 'local_user',
      clientName: safeClientName,
      clientPhone: dto.clientPhone?.trim() || null,
      dessertId: dto.dessertId || null,
      dessertTitleSnapshot: dto.dessertTitleSnapshot || null,
      cakeWeightKg: safeWeight,
      actualWeightKg: null,
      dueDate: dayjs(dto.dueDate).toISOString(),
      status: 'confirmed',
      agreedPriceRub: safeAgreedPrice,
      costPriceSnapshotRub: safeCostPrice,
      depositRequiredRub: safeDepositRequired,
      depositPaidRub: safeDepositPaid,
      depositPaidAt: isDepositPaid ? nowIso : null,
      finalPaymentRub: 0,
      isDepositPaid,
      isFullyPaid,
      cancellationReason: null,
      decorNotes: dto.decorNotes?.trim() || null,
      settledAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    };

    const nextList = [newOrder, ...list];
    persistWebOrders(nextList);
    bumpVoiceCacheEpoch(database);
    return newOrder;
  }

  // SQLite режим
  const allOrders = database.select({ orderNumber: orders.orderNumber }).from(orders).all();
  const existingNumbers = allOrders
    .map((o) => Number.parseInt(o.orderNumber.replace(/[^\d]/g, ''), 10))
    .filter((n) => !Number.isNaN(n));
  const maxNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) : 1040;
  nextOrderNumber = `#${maxNum + 1}`;

  const newOrder: OrderRecord = {
    id,
    orderNumber: nextOrderNumber,
    userId: 'local_user',
    clientName: safeClientName,
    clientPhone: dto.clientPhone?.trim() || null,
    dessertId: dto.dessertId || null,
    dessertTitleSnapshot: dto.dessertTitleSnapshot || null,
    cakeWeightKg: safeWeight,
    actualWeightKg: null,
    dueDate: dayjs(dto.dueDate).toISOString(),
    status: 'confirmed',
    agreedPriceRub: safeAgreedPrice,
    costPriceSnapshotRub: safeCostPrice,
    depositRequiredRub: safeDepositRequired,
    depositPaidRub: safeDepositPaid,
    depositPaidAt: isDepositPaid ? nowIso : null,
    finalPaymentRub: 0,
    isDepositPaid,
    isFullyPaid,
    cancellationReason: null,
    decorNotes: dto.decorNotes?.trim() || null,
    settledAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    deletedAt: null,
  };

  database.insert(orders).values(newOrder).run();
  bumpVoiceCacheEpoch(database);
  return newOrder;
}

export interface UpdateOrderDto {
  clientName?: string;
  clientPhone?: string | null;
  dessertId?: string | null;
  dessertTitleSnapshot?: string | null;
  cakeWeightKg?: number;
  dueDate?: string;
  agreedPriceRub?: number;
  costPriceSnapshotRub?: number;
  depositRequiredRub?: number;
  depositPaidRub?: number;
  isDepositPaid?: boolean;
  decorNotes?: string | null;
  status?: OrderRecord['status'];
}

/**
 * Обновляет существующий заказ в Журнале заказов.
 */
export async function updateOrder(
  id: string,
  dto: UpdateOrderDto,
  database: AppDatabase = db,
): Promise<OrderRecord> {
  const nowIso = dayjs().toISOString();

  if (Platform.OS === 'web') {
    const list = getWebOrders();
    const index = list.findIndex((o) => o.id === id);
    if (index === -1) {
      throw new Error(`Заказ с ID "${id}" не найден`);
    }

    const current = list[index];
    const agreedPrice =
      dto.agreedPriceRub !== undefined ? roundCurrency(dto.agreedPriceRub) : current.agreedPriceRub;
    const depositRequired =
      dto.depositRequiredRub !== undefined
        ? roundCurrency(dto.depositRequiredRub)
        : current.depositRequiredRub;
    const depositPaid =
      dto.depositPaidRub !== undefined ? roundCurrency(dto.depositPaidRub) : current.depositPaidRub;

    const updated: OrderRecord = {
      ...current,
      clientName: dto.clientName !== undefined ? dto.clientName.trim() : current.clientName,
      clientPhone:
        dto.clientPhone !== undefined ? dto.clientPhone?.trim() || null : current.clientPhone,
      dessertId: dto.dessertId !== undefined ? dto.dessertId : current.dessertId,
      dessertTitleSnapshot:
        dto.dessertTitleSnapshot !== undefined
          ? dto.dessertTitleSnapshot
          : current.dessertTitleSnapshot,
      cakeWeightKg:
        dto.cakeWeightKg !== undefined ? Math.max(0.1, dto.cakeWeightKg) : current.cakeWeightKg,
      dueDate: dto.dueDate !== undefined ? dayjs(dto.dueDate).toISOString() : current.dueDate,
      agreedPriceRub: agreedPrice,
      costPriceSnapshotRub:
        dto.costPriceSnapshotRub !== undefined
          ? roundCurrency(dto.costPriceSnapshotRub)
          : current.costPriceSnapshotRub,
      depositRequiredRub: depositRequired,
      depositPaidRub: depositPaid,
      isDepositPaid:
        dto.isDepositPaid !== undefined ? dto.isDepositPaid : depositPaid >= depositRequired,
      isFullyPaid: depositPaid >= agreedPrice,
      decorNotes:
        dto.decorNotes !== undefined ? dto.decorNotes?.trim() || null : current.decorNotes,
      status: dto.status ?? current.status,
      updatedAt: nowIso,
    };

    list[index] = updated;
    persistWebOrders(list);
    return updated;
  }

  const existing = database.select().from(orders).where(eq(orders.id, id)).get();
  if (!existing) {
    throw new Error(`Заказ с ID "${id}" не найден`);
  }

  const agreedPrice =
    dto.agreedPriceRub !== undefined ? roundCurrency(dto.agreedPriceRub) : existing.agreedPriceRub;
  const depositRequired =
    dto.depositRequiredRub !== undefined
      ? roundCurrency(dto.depositRequiredRub)
      : existing.depositRequiredRub;
  const depositPaid =
    dto.depositPaidRub !== undefined ? roundCurrency(dto.depositPaidRub) : existing.depositPaidRub;

  const updateFields: Partial<OrderRecord> = {
    updatedAt: nowIso,
  };

  if (dto.clientName !== undefined) updateFields.clientName = dto.clientName.trim();
  if (dto.clientPhone !== undefined) updateFields.clientPhone = dto.clientPhone?.trim() || null;
  if (dto.dessertId !== undefined) updateFields.dessertId = dto.dessertId;
  if (dto.dessertTitleSnapshot !== undefined)
    updateFields.dessertTitleSnapshot = dto.dessertTitleSnapshot;
  if (dto.cakeWeightKg !== undefined) updateFields.cakeWeightKg = Math.max(0.1, dto.cakeWeightKg);
  if (dto.dueDate !== undefined) updateFields.dueDate = dayjs(dto.dueDate).toISOString();
  if (dto.agreedPriceRub !== undefined) updateFields.agreedPriceRub = agreedPrice;
  if (dto.costPriceSnapshotRub !== undefined)
    updateFields.costPriceSnapshotRub = roundCurrency(dto.costPriceSnapshotRub);
  if (dto.depositRequiredRub !== undefined) updateFields.depositRequiredRub = depositRequired;
  if (dto.depositPaidRub !== undefined) {
    updateFields.depositPaidRub = depositPaid;
    updateFields.isDepositPaid = depositPaid >= depositRequired;
    updateFields.isFullyPaid = depositPaid >= agreedPrice;
  }
  if (dto.isDepositPaid !== undefined) updateFields.isDepositPaid = dto.isDepositPaid;
  if (dto.decorNotes !== undefined) updateFields.decorNotes = dto.decorNotes?.trim() || null;
  if (dto.status !== undefined) updateFields.status = dto.status;

  database.update(orders).set(updateFields).where(eq(orders.id, id)).run();
  bumpVoiceCacheEpoch(database);

  const refreshed = database.select().from(orders).where(eq(orders.id, id)).get();
  return refreshed ?? ({ ...existing, ...updateFields } as OrderRecord);
}
