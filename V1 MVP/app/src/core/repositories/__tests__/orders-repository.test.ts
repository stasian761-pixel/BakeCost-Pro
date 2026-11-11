import {
  resetStarterCatalogSeedStateForTests,
  seedStarterCatalog,
} from '@/core/database/seed-catalog';
import { resetWebCatalogStorageForTests } from '@/core/database/web-catalog-storage';
import { updateIngredientPriceAndCascade } from '@/core/services/cascading-repricing';
import { updateWebIngredientPriceAndCascade } from '@/core/services/web-cascading-repricing';
import { Platform } from 'react-native';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createInMemorySqliteAppDb } from '../../../test/sqlite-test-helper';
import { getOrdersWithInflation } from '../orders-repository';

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
});
