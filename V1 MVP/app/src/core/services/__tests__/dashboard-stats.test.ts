import type { DessertRecord } from '@/core/repositories/desserts-repository';
import type { OrderWithInflationView } from '@/core/repositories/orders-repository';
import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import {
  aggregateOrdersMetrics,
  computeDashboardStats,
  computeProfitComparisonPercent,
  getDashboardPeriodRanges,
  selectUrgentDashboardOrders,
} from '../dashboard-stats';

function makeOrderView(overrides: {
  id: string;
  dueDate: string;
  agreedPriceRub: number;
  costPriceSnapshotRub: number;
  dessertId?: string | null;
  status?: OrderWithInflationView['order']['status'];
  deletedAt?: string | null;
}): OrderWithInflationView {
  return {
    order: {
      id: overrides.id,
      userId: 'local_user',
      orderNumber: `#${overrides.id}`,
      clientName: 'Клиент Тест',
      clientPhone: '+79990001122',
      dessertId: overrides.dessertId ?? null,
      dessertTitleSnapshot: 'Торт Тест',
      cakeWeightKg: 2.0,
      actualWeightKg: null,
      dueDate: overrides.dueDate,
      agreedPriceRub: overrides.agreedPriceRub,
      costPriceSnapshotRub: overrides.costPriceSnapshotRub,
      depositRequiredRub: overrides.agreedPriceRub * 0.5,
      depositPaidRub: overrides.agreedPriceRub * 0.5,
      isDepositPaid: true,
      depositPaidAt: overrides.dueDate,
      finalPaymentRub: 0,
      isFullyPaid: false,
      settledAt: null,
      status: overrides.status ?? 'confirmed',
      cancellationReason: null,
      decorNotes: null,
      createdAt: overrides.dueDate,
      updatedAt: overrides.dueDate,
      deletedAt: overrides.deletedAt ?? null,
    },
    dessertName: 'Торт Тест',
    balanceDueRub: overrides.agreedPriceRub * 0.5,
    inflationImpact: {
      orderId: overrides.id,
      orderNumber: `#${overrides.id}`,
      clientName: 'Клиент Тест',
      dessertId: overrides.dessertId ?? null,
      agreedPriceRub: overrides.agreedPriceRub,
      costPriceSnapshotRub: overrides.costPriceSnapshotRub,
      currentCalculatedCostRub: overrides.costPriceSnapshotRub,
      inflationDeltaRub: 0,
      originalNetProfitRub: overrides.agreedPriceRub - overrides.costPriceSnapshotRub,
      adjustedNetProfitRub: overrides.agreedPriceRub - overrides.costPriceSnapshotRub,
    },
  };
}

describe('dashboard-stats (Финансовая сводка дашборда и динамика периодов)', () => {
  const refNow = dayjs('2026-11-25T12:00:00.000Z'); // Среда, ноябрь 2026

  it('рассчитывает чистую прибыль строго как Выручка − Все издержки (без сложения выручки с прибылью)', () => {
    const desserts: Pick<DessertRecord, 'id' | 'taxRatePercent'>[] = [
      { id: 'd_b2c', taxRatePercent: 4.0 },
      { id: 'd_b2b', taxRatePercent: 6.0 },
    ];

    const orders: OrderWithInflationView[] = [
      // Выручка 10 000, себестоимость 4 000, налог 4% = 400 -> издержки 4 400 -> чистая прибыль 5 600
      makeOrderView({
        id: 'o1',
        dueDate: '2026-11-26T14:00:00.000Z',
        agreedPriceRub: 10000,
        costPriceSnapshotRub: 4000,
        dessertId: 'd_b2c',
      }),
      // Выручка 5 000, себестоимость 2 000, налог 6% = 300 -> издержки 2 300 -> чистая прибыль 2 700
      makeOrderView({
        id: 'o2',
        dueDate: '2026-11-27T14:00:00.000Z',
        agreedPriceRub: 5000,
        costPriceSnapshotRub: 2000,
        dessertId: 'd_b2b',
        status: 'delivered',
      }),
      // Отменённый и удалённый заказы не должны учитываться
      makeOrderView({
        id: 'o_cancelled',
        dueDate: '2026-11-27T14:00:00.000Z',
        agreedPriceRub: 99999,
        costPriceSnapshotRub: 1000,
        status: 'cancelled',
      }),
      makeOrderView({
        id: 'o_deleted',
        dueDate: '2026-11-27T14:00:00.000Z',
        agreedPriceRub: 88888,
        costPriceSnapshotRub: 1000,
        deletedAt: '2026-11-25T10:00:00.000Z',
      }),
    ];

    const summary = computeDashboardStats({
      orders,
      period: 'month',
      desserts,
      defaultTaxRatePercent: 4.0,
      now: refNow,
    });

    expect(summary.current.ordersCount).toBe(2);
    expect(summary.current.deliveredCount).toBe(1);
    expect(summary.current.activeCount).toBe(1);
    expect(summary.current.revenueRub).toBe(15000);
    expect(summary.current.baseCostsRub).toBe(6000);
    expect(summary.current.taxCostsRub).toBe(700);
    expect(summary.current.totalCostsRub).toBe(6700);
    expect(summary.current.netProfitRub).toBe(8300); // 15000 - 6700, НЕ 15000 + 8300!
    expect(summary.current.averageOrderRub).toBe(7500);
    expect(summary.current.marginPercent).toBe(55.3);
    expect(summary.currentMonth.netProfitRub).toBe(8300);
  });

  it('защищен от погрешностей IEEE 754 при копейках', () => {
    const taxMap = new Map<string, number>();
    const orders = [
      makeOrderView({
        id: 'f1',
        dueDate: '2026-11-25T10:00:00.000Z',
        agreedPriceRub: 100.1,
        costPriceSnapshotRub: 30.2,
      }),
      makeOrderView({
        id: 'f2',
        dueDate: '2026-11-25T11:00:00.000Z',
        agreedPriceRub: 200.2,
        costPriceSnapshotRub: 40.1,
      }),
    ];

    const metrics = aggregateOrdersMetrics(orders, taxMap, 4.0);
    expect(metrics.revenueRub).toBe(300.3);
    expect(metrics.baseCostsRub).toBe(70.3);
    expect(metrics.taxCostsRub).toBe(12.01); // 4.00 + 8.01
    expect(metrics.totalCostsRub).toBe(82.31);
    expect(metrics.netProfitRub).toBe(217.99);
  });

  it('объективно сравнивает текущий период с предыдущим: положительный рост, падение и отсутствие базы (null)', () => {
    expect(computeProfitComparisonPercent(12000, 10000, 3)).toBe(20);
    expect(computeProfitComparisonPercent(8000, 10000, 3)).toBe(-20);
    expect(computeProfitComparisonPercent(5000, 0, 0)).toBeNull();
    expect(computeProfitComparisonPercent(5000, 0, 2)).toBeNull();
  });

  it('корректно разделяет заказы по периодам week, month, half_year, year и считает динамику', () => {
    const orders: OrderWithInflationView[] = [
      // Текущая неделя (23-29 нояб 2026) -> ноябрь
      makeOrderView({
        id: 'w_curr',
        dueDate: '2026-11-26T12:00:00.000Z',
        agreedPriceRub: 10000,
        costPriceSnapshotRub: 4600, // с налогом 400 -> прибыль 5000
      }),
      // Прошлая неделя (16-22 нояб 2026) -> все еще ноябрь!
      makeOrderView({
        id: 'w_prev',
        dueDate: '2026-11-18T12:00:00.000Z',
        agreedPriceRub: 8000,
        costPriceSnapshotRub: 3680, // с налогом 320 -> прибыль 4000
      }),
      // Октябрь 2026 (предыдущий месяц)
      makeOrderView({
        id: 'm_prev',
        dueDate: '2026-10-15T12:00:00.000Z',
        agreedPriceRub: 12000,
        costPriceSnapshotRub: 5520, // с налогом 480 -> прибыль 6000
      }),
      // Июль 2026 (входит в полгода июнь-ноябрь, и в 2026 год)
      makeOrderView({
        id: 'h_curr',
        dueDate: '2026-07-10T12:00:00.000Z',
        agreedPriceRub: 5000,
        costPriceSnapshotRub: 2800, // с налогом 200 -> прибыль 2000
      }),
      // Апрель 2026 (предыдущее полугодие дек 2025 - май 2026, входит в 2026 год)
      makeOrderView({
        id: 'h_prev',
        dueDate: '2026-04-10T12:00:00.000Z',
        agreedPriceRub: 10000,
        costPriceSnapshotRub: 4600, // с налогом 400 -> прибыль 5000
      }),
      // 2025 год (предыдущий год)
      makeOrderView({
        id: 'y_prev',
        dueDate: '2025-11-10T12:00:00.000Z',
        agreedPriceRub: 20000,
        costPriceSnapshotRub: 9200, // с налогом 800 -> прибыль 10000
      }),
    ];

    // 1. Неделя: 5000 vs 4000 (+25%), но currentMonth = 5000 + 4000 = 9000!
    const weekStats = computeDashboardStats({ orders, period: 'week', now: refNow });
    expect(weekStats.current.ordersCount).toBe(1);
    expect(weekStats.current.netProfitRub).toBe(5000);
    expect(weekStats.previous.netProfitRub).toBe(4000);
    expect(weekStats.comparisonPercent).toBe(25);
    expect(weekStats.currentMonth.netProfitRub).toBe(9000);

    // 2. Месяц (ноябрь): 9000 vs октябрь 6000 (+50%)
    const monthStats = computeDashboardStats({ orders, period: 'month', now: refNow });
    expect(monthStats.current.ordersCount).toBe(2);
    expect(monthStats.current.revenueRub).toBe(18000);
    expect(monthStats.current.netProfitRub).toBe(9000);
    expect(monthStats.previous.netProfitRub).toBe(6000);
    expect(monthStats.comparisonPercent).toBe(50);

    // 3. Полгода (июнь-нояб 2026): 9000 + 6000 + 2000 = 17000 vs прошлые 6 мес (5000) -> +240%
    const halfStats = computeDashboardStats({ orders, period: 'half_year', now: refNow });
    expect(halfStats.current.ordersCount).toBe(4);
    expect(halfStats.current.netProfitRub).toBe(17000);
    expect(halfStats.previous.netProfitRub).toBe(5000);
    expect(halfStats.comparisonPercent).toBe(240);
    // При этом правая плашка «Прибыль за месяц» по-прежнему показывает ноябрь (9000)!
    expect(halfStats.currentMonth.netProfitRub).toBe(9000);

    // 4. Год (2026): 17000 + 5000 = 22000 vs 2025 (10000) -> +120%
    const yearStats = computeDashboardStats({ orders, period: 'year', now: refNow });
    expect(yearStats.current.ordersCount).toBe(5);
    expect(yearStats.current.netProfitRub).toBe(22000);
    expect(yearStats.previous.netProfitRub).toBe(10000);
    expect(yearStats.comparisonPercent).toBe(120);
  });

  it('возвращает нули и null при пустой базе заказов', () => {
    const emptyStats = computeDashboardStats({
      orders: [],
      period: 'month',
      now: refNow,
    });

    expect(emptyStats.current.ordersCount).toBe(0);
    expect(emptyStats.current.revenueRub).toBe(0);
    expect(emptyStats.current.totalCostsRub).toBe(0);
    expect(emptyStats.current.netProfitRub).toBe(0);
    expect(emptyStats.currentMonth.netProfitRub).toBe(0);
    expect(emptyStats.comparisonPercent).toBeNull();
  });

  it('формирует корректные диапазоны дат для всех периодов', () => {
    const { current: monthRange } = getDashboardPeriodRanges('month', refNow);
    expect(monthRange.start.format('YYYY-MM-DD')).toBe('2026-11-01');
    expect(monthRange.end.format('YYYY-MM-DD')).toBe('2026-11-30');

    const { current: halfRange } = getDashboardPeriodRanges('half_year', refNow);
    expect(halfRange.start.format('YYYY-MM-DD')).toBe('2026-06-01');
    expect(halfRange.end.format('YYYY-MM-DD')).toBe('2026-11-30');

    const { current: yearRange } = getDashboardPeriodRanges('year', refNow);
    expect(yearRange.start.format('YYYY-MM-DD')).toBe('2026-01-01');
    expect(yearRange.end.format('YYYY-MM-DD')).toBe('2026-12-31');
  });

  describe('selectUrgentDashboardOrders (Отбор реальных срочных заказов)', () => {
    it('выбирает ближайшие активные заказы по сроку выдачи и сдвигает очередь при переносе или выдаче', () => {
      const todayOrder = makeOrderView({
        id: 'today_1',
        dueDate: '2026-11-25T18:30:00.000Z',
        agreedPriceRub: 5000,
        costPriceSnapshotRub: 2000,
        status: 'ready',
      });
      const tomorrowOrder = makeOrderView({
        id: 'tomorrow_2',
        dueDate: '2026-11-26T14:00:00.000Z',
        agreedPriceRub: 4500,
        costPriceSnapshotRub: 1800,
        status: 'confirmed',
      });
      const dayAfterOrder = makeOrderView({
        id: 'day_after_3',
        dueDate: '2026-11-27T12:00:00.000Z',
        agreedPriceRub: 3000,
        costPriceSnapshotRub: 1200,
        status: 'baking',
      });
      const deliveredOrder = makeOrderView({
        id: 'done_0',
        dueDate: '2026-11-25T10:00:00.000Z',
        agreedPriceRub: 2000,
        costPriceSnapshotRub: 800,
        status: 'delivered',
      });

      const initial = selectUrgentDashboardOrders(
        [dayAfterOrder, tomorrowOrder, deliveredOrder, todayOrder],
        refNow,
      );
      expect(initial.primaryOrder?.order.id).toBe('today_1');
      expect(initial.secondaryOrder?.order.id).toBe('tomorrow_2');

      // Если клиент перенёс заказ today_1 на 28 ноября (после day_after_3) -> место занимает tomorrow_2!
      const rescheduledToday = {
        ...todayOrder,
        order: { ...todayOrder.order, dueDate: '2026-11-28T16:00:00.000Z' },
      };
      const afterReschedule = selectUrgentDashboardOrders(
        [rescheduledToday, tomorrowOrder, dayAfterOrder],
        refNow,
      );
      expect(afterReschedule.primaryOrder?.order.id).toBe('tomorrow_2');
      expect(afterReschedule.secondaryOrder?.order.id).toBe('day_after_3');
    });

    it('возвращает null, если активных заказов нет или остался только один', () => {
      const empty = selectUrgentDashboardOrders([], refNow);
      expect(empty.primaryOrder).toBeNull();
      expect(empty.secondaryOrder).toBeNull();

      const single = selectUrgentDashboardOrders(
        [
          makeOrderView({
            id: 'only_1',
            dueDate: '2026-11-26T14:00:00.000Z',
            agreedPriceRub: 3000,
            costPriceSnapshotRub: 1200,
          }),
        ],
        refNow,
      );
      expect(single.primaryOrder?.order.id).toBe('only_1');
      expect(single.secondaryOrder).toBeNull();
    });
  });
});
