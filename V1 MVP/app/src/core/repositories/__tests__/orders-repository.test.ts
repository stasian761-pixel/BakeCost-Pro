import type { AppDatabase } from '@/core/database/client';
import { orders } from '@/core/database/schema';
import {
  resetStarterCatalogSeedStateForTests,
  seedStarterCatalog,
} from '@/core/database/seed-catalog';
import {
  getWebOrders,
  persistWebOrders,
  resetWebCatalogStorageForTests,
} from '@/core/database/web-catalog-storage';
import { updateIngredientPriceAndCascade } from '@/core/services/cascading-repricing';
import { updateWebIngredientPriceAndCascade } from '@/core/services/web-cascading-repricing';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createInMemorySqliteAppDb } from '../../../test/sqlite-test-helper';
import {
  createOrder,
  getOrdersWithInflation,
  recordOrderHandover,
  updateOrder,
} from '../orders-repository';

describe('OrdersRepository (VF-003 Order Price Protection Guard)', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    resetStarterCatalogSeedStateForTests();
    resetWebCatalogStorageForTests();
  });

  afterEach(() => {
    (Platform as { OS: string }).OS = originalOs;
  });

  it('загружает заказы в хронологическом порядке и рассчитывает живую инфляцию без изменения цены заказа (SQLite)', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    const beforeOrders = await getOrdersWithInflation(db);
    expect(beforeOrders).toHaveLength(3);
    expect(beforeOrders[0].order.orderNumber).toBe('#1041');
    expect(beforeOrders[0].inflationImpact.inflationDeltaRub).toBe(0);
    expect(beforeOrders[0].dessertWeightBufferG).toBeGreaterThan(0);

    // Подорожание творожного сыра Cremette с 480 до 640 ₽
    await updateIngredientPriceAndCascade(db, 'ing_cremette_800', 640);

    const afterOrders = await getOrdersWithInflation(db);
    expect(afterOrders).toHaveLength(3);

    const firstAfter = afterOrders[0];
    // Цена заказа и снепшот себестоимости строго заморожены!
    expect(firstAfter.order.agreedPriceRub).toBe(beforeOrders[0].order.agreedPriceRub);
    expect(firstAfter.order.costPriceSnapshotRub).toBe(beforeOrders[0].order.costPriceSnapshotRub);

    // Дельта инфляции > 0 и скорректированная прибыль ниже исходной ровно на дельту
    expect(firstAfter.inflationImpact.inflationDeltaRub).toBeGreaterThan(0);
    expect(firstAfter.inflationImpact.adjustedNetProfitRub).toBeLessThan(
      firstAfter.inflationImpact.originalNetProfitRub,
    );
  });

  it('сохраняет Order Price Protection Guard в Web-режиме', async () => {
    (Platform as { OS: string }).OS = 'web';

    const before = await getOrdersWithInflation();
    expect(before).toHaveLength(3);

    // Удешевление масла 82.5% (EC-1): инфляция отрицательная, прибыль растет, цена заморожена
    updateWebIngredientPriceAndCascade('ing_butter_825', 160);

    const after = await getOrdersWithInflation();
    const bentoOrder = after.find((o) => o.order.orderNumber === '#1042');
    expect(bentoOrder).toBeDefined();
    expect(bentoOrder?.order.agreedPriceRub).toBe(
      before.find((o) => o.order.orderNumber === '#1042')?.order.agreedPriceRub,
    );
    expect(bentoOrder?.inflationImpact.inflationDeltaRub).toBeLessThan(0);
    expect(bentoOrder?.inflationImpact.adjustedNetProfitRub).toBeGreaterThan(
      bentoOrder?.inflationImpact.originalNetProfitRub ?? 0,
    );
  });

  it('обрабатывает индивидуальные заказы без dessertId (dessertId=null), переплату предоплаты и ошибки БД', async () => {
    const { db } = createInMemorySqliteAppDb();
    await seedStarterCatalog(db);

    db.insert(orders)
      .values({
        id: 'ord_custom_no_dessert',
        orderNumber: '#1099',
        clientName: 'Иван',
        dessertId: null,
        dessertTitleSnapshot: null,
        dueDate: '2026-12-01T12:00:00.000Z',
        agreedPriceRub: 3000,
        costPriceSnapshotRub: 1200,
        depositRequiredRub: 1500,
        depositPaidRub: 3500,
        isDepositPaid: true,
      })
      .run();

    const list = await getOrdersWithInflation(db);
    const custom = list.find((item) => item.order.id === 'ord_custom_no_dessert');
    expect(custom).toBeDefined();
    expect(custom?.dessertName).toBe('Индивидуальный десерт');
    expect(custom?.balanceDueRub).toBe(0);
    expect(custom?.inflationImpact.inflationDeltaRub).toBe(0);

    // Проверка на платформе web с кастомным названием снапшота
    (Platform as { OS: string }).OS = 'web';
    const webOrders = getWebOrders();
    webOrders.push({
      id: 'ord_web_custom',
      userId: 'local_user',
      orderNumber: '#1100',
      clientName: 'Мария',
      clientPhone: null,
      dessertId: null,
      dessertTitleSnapshot: 'Муссовый торт на заказ',
      cakeWeightKg: 2,
      actualWeightKg: null,
      dueDate: '2026-12-02T12:00:00.000Z',
      agreedPriceRub: 4500,
      costPriceSnapshotRub: 1800,
      depositRequiredRub: 2000,
      depositPaidRub: 2000,
      isDepositPaid: true,
      depositPaidAt: null,
      finalPaymentRub: 0,
      isFullyPaid: false,
      settledAt: null,
      status: 'confirmed',
      cancellationReason: null,
      decorNotes: null,
      createdAt: '2026-11-10T10:00:00.000Z',
      updatedAt: '2026-11-10T10:00:00.000Z',
      deletedAt: null,
    });
    persistWebOrders(webOrders);

    const webList = await getOrdersWithInflation();
    const webCustom = webList.find((item) => item.order.id === 'ord_web_custom');
    expect(webCustom?.dessertName).toBe('Муссовый торт на заказ');
    expect(webCustom?.balanceDueRub).toBe(2500);
    expect(webCustom?.inflationImpact.inflationDeltaRub).toBe(0);

    // Проверка устойчивости к сбою SQLite
    (Platform as { OS: string }).OS = originalOs;
    const brokenDb = {
      select: () => {
        throw new Error('SQLite orders read failed');
      },
    } as unknown as AppDatabase;
    await expect(getOrdersWithInflation(brokenDb)).resolves.toEqual([]);
  });

  describe('recordOrderHandover (VF-007 фиксация фактического веса на выдаче)', () => {
    it('сохраняет фактический вес, финальную доплату и переводит статус в delivered (SQLite)', async () => {
      const { db } = createInMemorySqliteAppDb();
      await seedStarterCatalog(db);

      const beforeList = await getOrdersWithInflation(db);
      const targetOrder = beforeList[0].order;
      const balanceDue = targetOrder.agreedPriceRub - targetOrder.depositPaidRub;

      const updated = await recordOrderHandover(
        {
          orderId: targetOrder.id,
          actualWeightKg: 2.12,
          finalPaymentRub: balanceDue,
          status: 'delivered',
        },
        db,
      );

      expect(updated).not.toBeNull();
      expect(updated?.actualWeightKg).toBe(2.12);
      expect(updated?.finalPaymentRub).toBe(balanceDue);
      expect(updated?.isFullyPaid).toBe(true);
      expect(updated?.status).toBe('delivered');
      expect(updated?.settledAt).toBeDefined();

      const afterList = await getOrdersWithInflation(db);
      const saved = afterList.find((item) => item.order.id === targetOrder.id);
      expect(saved?.order.actualWeightKg).toBe(2.12);
      expect(saved?.order.finalPaymentRub).toBe(balanceDue);
      expect(saved?.order.isFullyPaid).toBe(true);
      expect(saved?.order.status).toBe('delivered');
    });

    it('корректно фиксирует фактический вес и выдачу заказа в Web localStorage режиме', async () => {
      (Platform as { OS: string }).OS = 'web';
      await seedStarterCatalog();

      const beforeList = await getOrdersWithInflation();
      const targetOrder = beforeList[1].order;

      const updated = await recordOrderHandover({
        orderId: targetOrder.id,
        actualWeightKg: 0.53,
        finalPaymentRub: 900,
        status: 'delivered',
      });

      expect(updated).not.toBeNull();
      expect(updated?.actualWeightKg).toBe(0.53);
      expect(updated?.status).toBe('delivered');
      expect(updated?.finalPaymentRub).toBe(900);

      const webAfter = getWebOrders().find((o) => o.id === targetOrder.id);
      expect(webAfter?.actualWeightKg).toBe(0.53);
      expect(webAfter?.status).toBe('delivered');
    });

    it('возвращает null, если заказ не найден', async () => {
      const { db } = createInMemorySqliteAppDb();
      const res = await recordOrderHandover(
        {
          orderId: 'non_existent_order_id',
          actualWeightKg: 2.0,
          finalPaymentRub: 500,
        },
        db,
      );
      expect(res).toBeNull();
    });
  });

  describe('createOrder (Создание нового заказа, VF-011)', () => {
    it('успешно создает новый заказ в SQLite с расчетом задатка и инкрементом номера', async () => {
      const { db } = createInMemorySqliteAppDb();
      await seedStarterCatalog(db);

      const created = await createOrder(
        {
          clientName: 'Марина Иванова',
          clientPhone: '+7 (999) 111-22-33',
          dessertTitleSnapshot: 'Торт Наполеон 2 кг',
          cakeWeightKg: 2.2,
          agreedPriceRub: 4000,
          dueDate: '2026-11-28T15:00:00Z',
          decorNotes: 'Ягодный венок',
        },
        db,
      );

      expect(created).toBeDefined();
      expect(created.id).toContain('ord_');
      expect(created.orderNumber).toBe('#1044');
      expect(created.clientName).toBe('Марина Иванова');
      expect(created.agreedPriceRub).toBe(4000);
      expect(created.depositRequiredRub).toBe(2000);
      expect(created.status).toBe('confirmed');

      const allOrders = await getOrdersWithInflation(db);
      expect(allOrders.some((o) => o.order.id === created.id)).toBe(true);
    });

    it('успешно создает заказ в Web-режиме', async () => {
      (Platform as { OS: string }).OS = 'web';
      const created = await createOrder({
        clientName: 'Олег Смирнов',
        agreedPriceRub: 1800,
        dueDate: '2026-11-25T12:00:00Z',
        isDepositPaid: true,
      });

      expect(created.clientName).toBe('Олег Смирнов');
      expect(created.depositRequiredRub).toBe(900);
      expect(created.depositPaidRub).toBe(900);
      expect(created.isDepositPaid).toBe(true);

      const webOrders = getWebOrders();
      expect(webOrders.some((o) => o.id === created.id)).toBe(true);
    });

    it('подтягивает реальную себестоимость десерта при передаче dessertId', async () => {
      const { db } = createInMemorySqliteAppDb();
      await seedStarterCatalog(db);

      const created = await createOrder(
        {
          clientName: 'Светлана',
          dessertId: 'seed_dessert_velvet_cloud',
          cakeWeightKg: 4.0, // x2 от базовых 2.0 кг
          agreedPriceRub: 10000,
          dueDate: '2026-11-28T15:00:00Z',
        },
        db,
      );

      expect(created.costPriceSnapshotRub).toBeGreaterThan(0);
      expect(created.costPriceSnapshotRub).not.toBe(4500);
    });

    it('выбрасывает ошибку при пустом имени клиента или нулевой цене', async () => {
      const { db } = createInMemorySqliteAppDb();
      await expect(
        createOrder(
          {
            clientName: '',
            agreedPriceRub: 2000,
            dueDate: '2026-11-25T12:00:00Z',
          },
          db,
        ),
      ).rejects.toThrow('Укажите имя клиента для оформления заказа');

      await expect(
        createOrder(
          {
            clientName: 'Анна',
            agreedPriceRub: 0,
            dueDate: '2026-11-25T12:00:00Z',
          },
          db,
        ),
      ).rejects.toThrow('Стоимость заказа должна быть больше 0 ₽');
    });
  });

  describe('updateOrder', () => {
    it('обновляет заказ в SQLite', async () => {
      const { db } = createInMemorySqliteAppDb();
      await seedStarterCatalog(db);

      const created = await createOrder(
        {
          clientName: 'Ирина',
          agreedPriceRub: 5000,
          dueDate: '2026-11-25T15:00:00Z',
        },
        db,
      );

      const updated = await updateOrder(
        created.id,
        {
          clientName: 'Ирина Петрова',
          agreedPriceRub: 5500,
          decorNotes: 'Свежая клубника',
        },
        db,
      );

      expect(updated.clientName).toBe('Ирина Петрова');
      expect(updated.agreedPriceRub).toBe(5500);
      expect(updated.decorNotes).toBe('Свежая клубника');
    });

    it('обновляет заказ в Web режиме', async () => {
      (Platform as { OS: string }).OS = 'web';
      const created = await createOrder({
        clientName: 'Михаил',
        agreedPriceRub: 3500,
        dueDate: '2026-11-26T12:00:00Z',
      });

      const updated = await updateOrder(created.id, {
        clientName: 'Михаил С.',
        agreedPriceRub: 4000,
      });

      expect(updated.clientName).toBe('Михаил С.');
      expect(updated.agreedPriceRub).toBe(4000);
    });
  });
});
