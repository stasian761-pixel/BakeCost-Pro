import type { DessertRecord } from '@/core/repositories/desserts-repository';
import type { OrderWithInflationView } from '@/core/repositories/orders-repository';
import { roundCurrency } from '@/core/services/pricing-math';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';

dayjs.locale('ru');

export type DashboardStatsPeriod = 'week' | 'month' | 'half_year' | 'year';

export interface DashboardPeriodOption {
  id: DashboardStatsPeriod;
  shortLabel: string;
  titleLabel: string;
  comparisonLabel: string;
}

export const DASHBOARD_PERIOD_OPTIONS: readonly DashboardPeriodOption[] = [
  {
    id: 'week',
    shortLabel: 'Неделя',
    titleLabel: 'Сводка недели',
    comparisonLabel: 'к прошлой неделе',
  },
  {
    id: 'month',
    shortLabel: 'Месяц',
    titleLabel: 'Сводка месяца',
    comparisonLabel: 'к прошлому месяцу',
  },
  {
    id: 'half_year',
    shortLabel: 'Полгода',
    titleLabel: 'Сводка за полгода',
    comparisonLabel: 'к прошлым 6 мес.',
  },
  {
    id: 'year',
    shortLabel: 'Год',
    titleLabel: 'Сводка года',
    comparisonLabel: 'к прошлому году',
  },
] as const;

export interface PeriodMetrics {
  ordersCount: number;
  deliveredCount: number;
  activeCount: number;
  revenueRub: number;
  baseCostsRub: number;
  taxCostsRub: number;
  totalCostsRub: number;
  netProfitRub: number;
  averageOrderRub: number;
  marginPercent: number;
}

export interface DashboardStatsSummary {
  period: DashboardStatsPeriod;
  periodOption: DashboardPeriodOption;
  current: PeriodMetrics;
  previous: PeriodMetrics;
  currentMonth: PeriodMetrics;
  comparisonPercent: number | null;
}

export interface ComputeDashboardStatsParams {
  orders: readonly OrderWithInflationView[];
  period: DashboardStatsPeriod;
  desserts?: readonly Pick<DessertRecord, 'id' | 'taxRatePercent'>[];
  defaultTaxRatePercent?: number;
  now?: dayjs.Dayjs;
}

interface DateRange {
  start: dayjs.Dayjs;
  end: dayjs.Dayjs;
}

/**
 * Возвращает границы текущего и непосредственно предыдущего аналогичного периода.
 */
export function getDashboardPeriodRanges(
  period: DashboardStatsPeriod,
  now: dayjs.Dayjs = dayjs(),
): { current: DateRange; previous: DateRange } {
  const ref = now.locale('ru');

  switch (period) {
    case 'week': {
      const start = ref.startOf('week');
      const end = ref.endOf('week');
      return {
        current: { start, end },
        previous: {
          start: start.subtract(1, 'week').startOf('day'),
          end: end.subtract(1, 'week').endOf('day'),
        },
      };
    }
    case 'month': {
      const start = ref.startOf('month');
      const end = ref.endOf('month');
      const prevMonth = ref.subtract(1, 'month');
      return {
        current: { start, end },
        previous: {
          start: prevMonth.startOf('month'),
          end: prevMonth.endOf('month'),
        },
      };
    }
    case 'half_year': {
      const start = ref.subtract(5, 'month').startOf('month');
      const end = ref.endOf('month');
      return {
        current: { start, end },
        previous: {
          start: ref.subtract(11, 'month').startOf('month'),
          end: ref.subtract(6, 'month').endOf('month'),
        },
      };
    }
    case 'year': {
      const start = ref.startOf('year');
      const end = ref.endOf('year');
      const prevYear = ref.subtract(1, 'year');
      return {
        current: { start, end },
        previous: {
          start: prevYear.startOf('year'),
          end: prevYear.endOf('year'),
        },
      };
    }
  }
}

function isOrderInsideRange(dueDateIso: string, range: DateRange): boolean {
  const due = dayjs(dueDateIso);
  if (!due.isValid()) return false;
  const dueMs = due.valueOf();
  return dueMs >= range.start.valueOf() && dueMs <= range.end.valueOf();
}

/**
 * Вычисляет агрегированные метрики по массиву заказов:
 * Выручка, Все издержки (себестоимость + НПД) и Чистая прибыль (Выручка − Издержки).
 */
export function aggregateOrdersMetrics(
  items: readonly OrderWithInflationView[],
  taxRateByDessertId: ReadonlyMap<string, number>,
  defaultTaxRatePercent: number,
): PeriodMetrics {
  let ordersCount = 0;
  let deliveredCount = 0;
  let activeCount = 0;
  let revenueRub = 0;
  let baseCostsRub = 0;
  let taxCostsRub = 0;

  const safeDefaultTax = Math.max(0, Math.min(80, defaultTaxRatePercent));

  for (const item of items) {
    const { order } = item;
    if (order.deletedAt || order.status === 'cancelled') continue;

    ordersCount += 1;
    if (order.status === 'delivered') {
      deliveredCount += 1;
    } else {
      activeCount += 1;
    }

    const orderRevenue = roundCurrency(Math.max(0, order.agreedPriceRub));
    const orderBaseCost = roundCurrency(Math.max(0, order.costPriceSnapshotRub));
    const taxRate =
      order.dessertId && taxRateByDessertId.has(order.dessertId)
        ? (taxRateByDessertId.get(order.dessertId) ?? safeDefaultTax)
        : safeDefaultTax;
    const clampedTaxRate = Math.max(0, Math.min(80, taxRate));
    const orderTax = roundCurrency(orderRevenue * (clampedTaxRate / 100));

    revenueRub = roundCurrency(revenueRub + orderRevenue);
    baseCostsRub = roundCurrency(baseCostsRub + orderBaseCost);
    taxCostsRub = roundCurrency(taxCostsRub + orderTax);
  }

  const totalCostsRub = roundCurrency(baseCostsRub + taxCostsRub);
  const netProfitRub = roundCurrency(revenueRub - totalCostsRub);
  const averageOrderRub = ordersCount > 0 ? roundCurrency(revenueRub / ordersCount) : 0;
  const marginPercent = revenueRub > 0 ? Number(((netProfitRub / revenueRub) * 100).toFixed(1)) : 0;

  return {
    ordersCount,
    deliveredCount,
    activeCount,
    revenueRub,
    baseCostsRub,
    taxCostsRub,
    totalCostsRub,
    netProfitRub,
    averageOrderRub,
    marginPercent,
  };
}

/**
 * Вычисляет объективный процент изменения прибыли к предыдущему периоду.
 * Возвращает null, если в прошлом периоде база равна 0 (нет данных для сравнения).
 */
export function computeProfitComparisonPercent(
  currentNetProfitRub: number,
  previousNetProfitRub: number,
  previousOrdersCount: number,
): number | null {
  if (previousOrdersCount === 0 || Math.abs(previousNetProfitRub) < 0.01) {
    return null;
  }
  const delta = currentNetProfitRub - previousNetProfitRub;
  const pct = Math.round((delta / Math.abs(previousNetProfitRub)) * 100);
  return pct;
}

/**
 * Главная функция расчёта финансовой сводки дашборда по реальным заказам из БД.
 * Гарантирует: Чистая прибыль = Выручка − Все издержки (без сложения выручки и прибыли).
 */
export function computeDashboardStats(params: ComputeDashboardStatsParams): DashboardStatsSummary {
  const { orders, period, desserts = [], defaultTaxRatePercent = 4.0, now = dayjs() } = params;

  const taxMap = new Map<string, number>();
  for (const dessert of desserts) {
    taxMap.set(dessert.id, dessert.taxRatePercent);
  }

  const validOrders = orders.filter(
    (item) => !item.order.deletedAt && item.order.status !== 'cancelled',
  );

  const ranges = getDashboardPeriodRanges(period, now);
  const monthRanges = getDashboardPeriodRanges('month', now);

  const currentOrders = validOrders.filter((item) =>
    isOrderInsideRange(item.order.dueDate, ranges.current),
  );
  const previousOrders = validOrders.filter((item) =>
    isOrderInsideRange(item.order.dueDate, ranges.previous),
  );
  const monthOrders = validOrders.filter((item) =>
    isOrderInsideRange(item.order.dueDate, monthRanges.current),
  );

  const current = aggregateOrdersMetrics(currentOrders, taxMap, defaultTaxRatePercent);
  const previous = aggregateOrdersMetrics(previousOrders, taxMap, defaultTaxRatePercent);
  const currentMonth =
    period === 'month'
      ? current
      : aggregateOrdersMetrics(monthOrders, taxMap, defaultTaxRatePercent);

  const comparisonPercent = computeProfitComparisonPercent(
    current.netProfitRub,
    previous.netProfitRub,
    previous.ordersCount,
  );

  const periodOption =
    DASHBOARD_PERIOD_OPTIONS.find((opt) => opt.id === period) ?? DASHBOARD_PERIOD_OPTIONS[1];

  return {
    period,
    periodOption,
    current,
    previous,
    currentMonth,
    comparisonPercent,
  };
}

export interface UrgentDashboardOrders {
  primaryOrder: OrderWithInflationView | null;
  secondaryOrder: OrderWithInflationView | null;
}

/**
 * Выбирает два наиболее релевантных (ближайших по сроку выдачи) активных заказа для Главного дашборда.
 * Исключает выданные ('delivered'), отмененные ('cancelled') и удаленные заказы.
 * Если заказ перенесён на более поздний срок или выдан, его место автоматически занимает следующий по очереди.
 */
export function selectUrgentDashboardOrders(
  orders: readonly OrderWithInflationView[],
  now: dayjs.Dayjs = dayjs(),
): UrgentDashboardOrders {
  const activeOrders = orders.filter(
    (item) =>
      !item.order.deletedAt &&
      item.order.status !== 'delivered' &&
      item.order.status !== 'cancelled',
  );

  if (activeOrders.length === 0) {
    return { primaryOrder: null, secondaryOrder: null };
  }

  const endOfTodayMs = now.endOf('day').valueOf();

  const sorted = [...activeOrders].sort((a, b) => {
    const aDue = dayjs(a.order.dueDate);
    const bDue = dayjs(b.order.dueDate);
    const aMs = aDue.isValid() ? aDue.valueOf() : Number.MAX_SAFE_INTEGER;
    const bMs = bDue.isValid() ? bDue.valueOf() : Number.MAX_SAFE_INTEGER;

    const aIsTodayOrEarlier = aMs <= endOfTodayMs;
    const bIsTodayOrEarlier = bMs <= endOfTodayMs;

    if (aIsTodayOrEarlier !== bIsTodayOrEarlier) {
      return aIsTodayOrEarlier ? -1 : 1;
    }

    // Если оба на сегодня или оба в будущем — сортируем строго по ближайшему сроку выдачи
    if (aMs !== bMs) {
      return aMs - bMs;
    }

    // При равном сроке готовые к выдаче поднимаем выше
    if (a.order.status === 'ready' && b.order.status !== 'ready') return -1;
    if (b.order.status === 'ready' && a.order.status !== 'ready') return 1;
    return 0;
  });

  return {
    primaryOrder: sorted[0] ?? null,
    secondaryOrder: sorted[1] ?? null,
  };
}
