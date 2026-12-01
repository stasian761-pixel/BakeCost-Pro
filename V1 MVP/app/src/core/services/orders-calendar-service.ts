import { desserts, orders } from '@/core/database/schema';
import {
  type OrderWithInflationView,
  getOrdersWithInflation,
} from '@/core/repositories/orders-repository';
import dayjs from 'dayjs';
import { asc, eq, isNull } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import 'dayjs/locale/ru';

dayjs.locale('ru');

export interface CalendarOrderCard {
  id: string;
  orderNumber: string;
  clientName: string;
  clientPhone: string | null;
  dessertTitle: string;
  dueDate: string; // ISO
  dueTimeFormatted: string; // '16:00'
  dueDateFormatted: string; // '14 октября, суббота'
  agreedPriceRub: number;
  depositPaidRub: number;
  isDepositPaid: boolean;
  remainingBalanceRub: number;
  isFullyPaid: boolean;
  status:
    | 'inquiry'
    | 'confirmed'
    | 'baking'
    | 'stabilization'
    | 'decorating'
    | 'ready'
    | 'delivered'
    | 'cancelled';
  urgencyLevel: 'urgent' | 'warning' | 'normal' | 'overdue';
  hoursUntilDue: number;
}

export type CalendarDateKey = 'overdue' | 'today' | 'tomorrow' | 'upcoming';

export interface CalendarSection {
  title: string;
  dateKey: CalendarDateKey;
  totalCakesCount: number;
  totalRevenueRub: number;
  orders: CalendarOrderCard[];
}

/**
 * Вычисление уровня срочности заказа относительно дедлайна.
 * - Выданные ('delivered') заказы считаются 'normal'.
 * - Просроченные (дедлайн уже прошёл) — 'overdue'.
 * - Менее 2 часов до выдачи — 'urgent' (красный пульсирующий бейдж).
 * - От 2 до 6 часов — 'warning' (оранжевый бейдж внимания).
 * - Более 6 часов — 'normal'.
 */
export function determineUrgency(
  dueDateIso: string,
  isDelivered: boolean,
  nowInput: dayjs.Dayjs = dayjs(),
): { level: CalendarOrderCard['urgencyLevel']; hoursUntilDue: number } {
  if (isDelivered) {
    return { level: 'normal', hoursUntilDue: 999 };
  }

  const due = dayjs(dueDateIso);
  if (!due.isValid()) {
    return { level: 'normal', hoursUntilDue: 999 };
  }

  // Разница во времени с плавающей точкой для точной оценки
  const hoursLeft = due.diff(nowInput, 'minute') / 60;

  if (due.isBefore(nowInput)) {
    return { level: 'overdue', hoursUntilDue: Math.floor(hoursLeft) };
  }

  if (hoursLeft <= 2) {
    return { level: 'urgent', hoursUntilDue: Math.max(0, Math.ceil(hoursLeft)) };
  }

  if (hoursLeft <= 6) {
    return { level: 'warning', hoursUntilDue: Math.ceil(hoursLeft) };
  }

  return { level: 'normal', hoursUntilDue: Math.ceil(hoursLeft) };
}

/**
 * Преобразование унифицированного представления заказа в карточку календаря.
 */
export function transformOrderToCalendarCard(
  order: {
    id: string;
    orderNumber: string;
    clientName: string;
    clientPhone: string | null;
    dessertTitleSnapshot?: string | null;
    dessertName?: string | null;
    dueDate: string;
    agreedPriceRub: number;
    depositPaidRub: number;
    isDepositPaid: boolean;
    finalPaymentRub?: number;
    isFullyPaid: boolean;
    status: CalendarOrderCard['status'];
  },
  nowInput: dayjs.Dayjs = dayjs(),
): CalendarOrderCard {
  const due = dayjs(order.dueDate);
  const isDelivered = order.status === 'delivered';
  const urgency = determineUrgency(order.dueDate, isDelivered, nowInput);
  const remainingBalanceRub = Math.max(0, order.agreedPriceRub - (order.depositPaidRub || 0));

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    clientName: order.clientName,
    clientPhone: order.clientPhone ?? null,
    dessertTitle:
      order.dessertTitleSnapshot || order.dessertName || 'Кондитерское изделие на заказ',
    dueDate: order.dueDate,
    dueTimeFormatted: due.isValid() ? due.format('HH:mm') : '—',
    dueDateFormatted: due.isValid() ? due.format('D MMMM, dddd') : 'Дата не указана',
    agreedPriceRub: order.agreedPriceRub,
    depositPaidRub: order.depositPaidRub,
    isDepositPaid: order.isDepositPaid,
    remainingBalanceRub,
    isFullyPaid: order.isFullyPaid,
    status: order.status,
    urgencyLevel: urgency.level,
    hoursUntilDue: urgency.hoursUntilDue,
  };
}

/**
 * Группировка списка карточек заказов по хронологическим секциям:
 * 1. Просроченные (если есть не выданные)
 * 2. Сегодня
 * 3. Завтра
 * 4. Позже на этой неделе / в будущем
 */
export function groupOrdersIntoSections(
  cards: readonly CalendarOrderCard[],
  nowInput: dayjs.Dayjs = dayjs(),
): CalendarSection[] {
  const overdueList: CalendarOrderCard[] = [];
  const todayList: CalendarOrderCard[] = [];
  const tomorrowList: CalendarOrderCard[] = [];
  const upcomingList: CalendarOrderCard[] = [];

  for (const card of cards) {
    const due = dayjs(card.dueDate);
    const isDelivered = card.status === 'delivered';

    if (card.urgencyLevel === 'overdue' && !isDelivered) {
      overdueList.push(card);
    } else if (due.isSame(nowInput, 'day')) {
      todayList.push(card);
    } else if (due.isSame(nowInput.add(1, 'day'), 'day')) {
      tomorrowList.push(card);
    } else {
      upcomingList.push(card);
    }
  }

  const sections: CalendarSection[] = [];

  if (overdueList.length > 0) {
    sections.push({
      title: '⚠️ ПРОСРОЧЕНО — ТРЕБУЕТ ВНИМАНИЯ',
      dateKey: 'overdue',
      totalCakesCount: overdueList.length,
      totalRevenueRub: overdueList.reduce((acc, o) => acc + o.agreedPriceRub, 0),
      orders: overdueList,
    });
  }

  sections.push({
    title: `СЕГОДНЯ (${nowInput.format('D MMMM')})`,
    dateKey: 'today',
    totalCakesCount: todayList.length,
    totalRevenueRub: todayList.reduce((acc, o) => acc + o.agreedPriceRub, 0),
    orders: todayList,
  });

  sections.push({
    title: 'ЗАВТРА',
    dateKey: 'tomorrow',
    totalCakesCount: tomorrowList.length,
    totalRevenueRub: tomorrowList.reduce((acc, o) => acc + o.agreedPriceRub, 0),
    orders: tomorrowList,
  });

  if (upcomingList.length > 0) {
    sections.push({
      title: 'ПОЗЖЕ НА ЭТОЙ НЕДЕЛЕ',
      dateKey: 'upcoming',
      totalCakesCount: upcomingList.length,
      totalRevenueRub: upcomingList.reduce((acc, o) => acc + o.agreedPriceRub, 0),
      orders: upcomingList,
    });
  }

  return sections;
}

/**
 * Загрузка заказов и формирование хронологических секций.
 * Совместимо как с прямой SQLite передачей db, так и с Web/дефолтным репозиторием.
 */
export async function getChronologicalOrders(
  db?: ExpoSQLiteDatabase,
  nowInput: dayjs.Dayjs = dayjs(),
): Promise<CalendarSection[]> {
  try {
    if (db && typeof db.select === 'function') {
      const rawOrders = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          clientName: orders.clientName,
          clientPhone: orders.clientPhone,
          dessertTitleSnapshot: orders.dessertTitleSnapshot,
          dessertName: desserts.name,
          dueDate: orders.dueDate,
          agreedPriceRub: orders.agreedPriceRub,
          depositPaidRub: orders.depositPaidRub,
          isDepositPaid: orders.isDepositPaid,
          finalPaymentRub: orders.finalPaymentRub,
          isFullyPaid: orders.isFullyPaid,
          status: orders.status,
        })
        .from(orders)
        .leftJoin(desserts, eq(orders.dessertId, desserts.id))
        .where(isNull(orders.deletedAt))
        .orderBy(asc(orders.dueDate));

      const cards = rawOrders.map((item) =>
        transformOrderToCalendarCard(
          {
            id: item.id,
            orderNumber: item.orderNumber,
            clientName: item.clientName,
            clientPhone: item.clientPhone,
            dessertTitleSnapshot: item.dessertTitleSnapshot,
            dessertName: item.dessertName,
            dueDate: item.dueDate,
            agreedPriceRub: item.agreedPriceRub,
            depositPaidRub: item.depositPaidRub,
            isDepositPaid: item.isDepositPaid,
            finalPaymentRub: item.finalPaymentRub,
            isFullyPaid: item.isFullyPaid,
            status: item.status as CalendarOrderCard['status'],
          },
          nowInput,
        ),
      );

      return groupOrdersIntoSections(cards, nowInput);
    }
  } catch (error) {
    console.warn(
      '[OrdersCalendarService] Прямой SQLite запрос завершился ошибкой, фоллбэк:',
      error,
    );
  }

  // Фоллбэк: загрузка через репозиторий заказов (работает на Native и Web)
  const views = await getOrdersWithInflation();
  const sortedViews = [...views]
    .filter((v) => !v.order.deletedAt)
    .sort((a, b) => {
      const aMs = dayjs(a.order.dueDate).valueOf();
      const bMs = dayjs(b.order.dueDate).valueOf();
      return aMs - bMs;
    });

  const cards = sortedViews.map((item) =>
    transformOrderToCalendarCard(
      {
        id: item.order.id,
        orderNumber: item.order.orderNumber,
        clientName: item.order.clientName,
        clientPhone: item.order.clientPhone,
        dessertTitleSnapshot: item.order.dessertTitleSnapshot,
        dessertName: item.dessertName,
        dueDate: item.order.dueDate,
        agreedPriceRub: item.order.agreedPriceRub,
        depositPaidRub: item.order.depositPaidRub,
        isDepositPaid: item.order.isDepositPaid,
        finalPaymentRub: item.order.finalPaymentRub,
        isFullyPaid: item.order.isFullyPaid,
        status: item.order.status as CalendarOrderCard['status'],
      },
      nowInput,
    ),
  );

  return groupOrdersIntoSections(cards, nowInput);
}
