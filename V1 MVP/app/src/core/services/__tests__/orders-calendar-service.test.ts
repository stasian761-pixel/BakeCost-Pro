import * as ordersRepo from '@/core/repositories/orders-repository';
import {
  type CalendarOrderCard,
  determineUrgency,
  getChronologicalOrders,
  groupOrdersIntoSections,
  transformOrderToCalendarCard,
} from '@/core/services/orders-calendar-service';
import dayjs from 'dayjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('OrdersCalendarService (VF-011: Хронологический календарь дедлайнов)', () => {
  const fixedNow = dayjs('2026-10-15T12:00:00.000Z');

  describe('determineUrgency', () => {
    it('возвращает "normal", если заказ уже выдан (delivered) независимо от даты', () => {
      const pastDate = fixedNow.subtract(2, 'day').toISOString();
      const result = determineUrgency(pastDate, true, fixedNow);
      expect(result.level).toBe('normal');
      expect(result.hoursUntilDue).toBe(999);
    });

    it('возвращает "normal" при невалидной строке даты', () => {
      const result = determineUrgency('invalid-date', false, fixedNow);
      expect(result.level).toBe('normal');
    });

    it('возвращает "overdue", если дедлайн уже прошёл для невыданного заказа', () => {
      const pastDate = fixedNow.subtract(3, 'hour').toISOString();
      const result = determineUrgency(pastDate, false, fixedNow);
      expect(result.level).toBe('overdue');
      expect(result.hoursUntilDue).toBeLessThan(0);
    });

    it('возвращает "urgent" (пульсирующий бейдж), если до дедлайна осталось <= 2 часов', () => {
      const in90Min = fixedNow.add(90, 'minute').toISOString();
      const result = determineUrgency(in90Min, false, fixedNow);
      expect(result.level).toBe('urgent');
      expect(result.hoursUntilDue).toBe(2);
    });

    it('возвращает "warning" (оранжевый бейдж), если до дедлайна от 2 до 6 часов', () => {
      const in4Hours = fixedNow.add(4, 'hour').toISOString();
      const result = determineUrgency(in4Hours, false, fixedNow);
      expect(result.level).toBe('warning');
      expect(result.hoursUntilDue).toBe(4);
    });

    it('возвращает "normal", если до дедлайна более 6 часов', () => {
      const in12Hours = fixedNow.add(12, 'hour').toISOString();
      const result = determineUrgency(in12Hours, false, fixedNow);
      expect(result.level).toBe('normal');
      expect(result.hoursUntilDue).toBe(12);
    });
  });

  describe('transformOrderToCalendarCard', () => {
    it('корректно трансформирует заказ, вычисляет остаток к доплате и форматирует время', () => {
      const order = {
        id: 'ord-101',
        orderNumber: '#101',
        clientName: 'Алина',
        clientPhone: '+79991234567',
        dessertTitleSnapshot: 'Торт Клубничный',
        dessertName: 'Клубничный',
        dueDate: fixedNow.add(1, 'hour').toISOString(),
        agreedPriceRub: 4000,
        depositPaidRub: 2000,
        isDepositPaid: true,
        isFullyPaid: false,
        status: 'baking' as const,
      };

      const card = transformOrderToCalendarCard(order, fixedNow);

      expect(card.id).toBe('ord-101');
      expect(card.orderNumber).toBe('#101');
      expect(card.clientName).toBe('Алина');
      expect(card.dessertTitle).toBe('Торт Клубничный');
      expect(card.remainingBalanceRub).toBe(2000);
      expect(card.urgencyLevel).toBe('urgent');
      expect(card.dueTimeFormatted).toBeTruthy();
      expect(card.dueDateFormatted).toContain('октября');
    });

    it('при отсутствии снапшота использует название десерта или заглушку', () => {
      const cardWithoutTitle = transformOrderToCalendarCard(
        {
          id: 'ord-102',
          orderNumber: '#102',
          clientName: 'Игорь',
          clientPhone: null,
          dueDate: fixedNow.add(10, 'hour').toISOString(),
          agreedPriceRub: 5000,
          depositPaidRub: 0,
          isDepositPaid: false,
          isFullyPaid: false,
          status: 'confirmed' as const,
        },
        fixedNow,
      );

      expect(cardWithoutTitle.dessertTitle).toBe('Кондитерское изделие на заказ');
      expect(cardWithoutTitle.remainingBalanceRub).toBe(5000);
      expect(cardWithoutTitle.clientPhone).toBeNull();
    });
  });

  describe('groupOrdersIntoSections', () => {
    it('формирует секции overdue, today, tomorrow и upcoming с подсчетом тортов и выручки', () => {
      const cards: CalendarOrderCard[] = [
        {
          id: 'c-overdue',
          orderNumber: '#01',
          clientName: 'Клиент 1',
          clientPhone: null,
          dessertTitle: 'Торт 1',
          dueDate: fixedNow.subtract(2, 'hour').toISOString(),
          dueTimeFormatted: '10:00',
          dueDateFormatted: '15 октября',
          agreedPriceRub: 3500,
          depositPaidRub: 1500,
          isDepositPaid: true,
          remainingBalanceRub: 2000,
          isFullyPaid: false,
          status: 'baking',
          urgencyLevel: 'overdue',
          hoursUntilDue: -2,
        },
        {
          id: 'c-today',
          orderNumber: '#02',
          clientName: 'Клиент 2',
          clientPhone: null,
          dessertTitle: 'Торт 2',
          dueDate: fixedNow.add(3, 'hour').toISOString(),
          dueTimeFormatted: '15:00',
          dueDateFormatted: '15 октября',
          agreedPriceRub: 4000,
          depositPaidRub: 4000,
          isDepositPaid: true,
          remainingBalanceRub: 0,
          isFullyPaid: true,
          status: 'confirmed',
          urgencyLevel: 'warning',
          hoursUntilDue: 3,
        },
        {
          id: 'c-tomorrow',
          orderNumber: '#03',
          clientName: 'Клиент 3',
          clientPhone: null,
          dessertTitle: 'Торт 3',
          dueDate: fixedNow.add(1, 'day').toISOString(),
          dueTimeFormatted: '12:00',
          dueDateFormatted: '16 октября',
          agreedPriceRub: 5000,
          depositPaidRub: 2500,
          isDepositPaid: true,
          remainingBalanceRub: 2500,
          isFullyPaid: false,
          status: 'confirmed',
          urgencyLevel: 'normal',
          hoursUntilDue: 24,
        },
        {
          id: 'c-upcoming',
          orderNumber: '#04',
          clientName: 'Клиент 4',
          clientPhone: null,
          dessertTitle: 'Торт 4',
          dueDate: fixedNow.add(4, 'day').toISOString(),
          dueTimeFormatted: '18:00',
          dueDateFormatted: '19 октября',
          agreedPriceRub: 7000,
          depositPaidRub: 3500,
          isDepositPaid: true,
          remainingBalanceRub: 3500,
          isFullyPaid: false,
          status: 'confirmed',
          urgencyLevel: 'normal',
          hoursUntilDue: 96,
        },
      ];

      const sections = groupOrdersIntoSections(cards, fixedNow);

      expect(sections.length).toBe(4);
      expect(sections[0].dateKey).toBe('overdue');
      expect(sections[0].totalCakesCount).toBe(1);
      expect(sections[0].totalRevenueRub).toBe(3500);

      expect(sections[1].dateKey).toBe('today');
      expect(sections[1].totalCakesCount).toBe(1);
      expect(sections[1].totalRevenueRub).toBe(4000);

      expect(sections[2].dateKey).toBe('tomorrow');
      expect(sections[2].totalCakesCount).toBe(1);
      expect(sections[2].totalRevenueRub).toBe(5000);

      expect(sections[3].dateKey).toBe('upcoming');
      expect(sections[3].totalCakesCount).toBe(1);
      expect(sections[3].totalRevenueRub).toBe(7000);
    });

    it('не создает секцию overdue, если нет не выданных просроченных заказов', () => {
      const cards: CalendarOrderCard[] = [
        {
          id: 'c-delivered-past',
          orderNumber: '#05',
          clientName: 'Клиент 5',
          clientPhone: null,
          dessertTitle: 'Торт 5',
          dueDate: fixedNow.subtract(5, 'hour').toISOString(),
          dueTimeFormatted: '07:00',
          dueDateFormatted: '15 октября',
          agreedPriceRub: 2500,
          depositPaidRub: 2500,
          isDepositPaid: true,
          remainingBalanceRub: 0,
          isFullyPaid: true,
          status: 'delivered',
          urgencyLevel: 'normal',
          hoursUntilDue: 999,
        },
      ];

      const sections = groupOrdersIntoSections(cards, fixedNow);
      expect(sections.some((s) => s.dateKey === 'overdue')).toBe(false);
      expect(sections.some((s) => s.dateKey === 'today')).toBe(true);
    });
  });

  describe('getChronologicalOrders (Фоллбэк и интеграция репозитория)', () => {
    it('загружает заказы через getOrdersWithInflation при отсутствии db или на web', async () => {
      const mockViews: ordersRepo.OrderWithInflationView[] = [
        {
          order: {
            id: 'ord-repo-1',
            userId: 'local_user',
            orderNumber: '#3001',
            clientName: 'Валерия',
            clientPhone: '+79998887766',
            dessertId: null,
            dessertTitleSnapshot: 'Меренговый рулет',
            cakeWeightKg: 1.2,
            actualWeightKg: null,
            dueDate: fixedNow.toISOString(),
            agreedPriceRub: 2400,
            costPriceSnapshotRub: 900,
            depositRequiredRub: 1200,
            depositPaidRub: 1200,
            isDepositPaid: true,
            depositPaidAt: fixedNow.toISOString(),
            finalPaymentRub: 0,
            isFullyPaid: false,
            settledAt: null,
            status: 'baking',
            cancellationReason: null,
            decorNotes: null,
            createdAt: fixedNow.toISOString(),
            updatedAt: fixedNow.toISOString(),
            deletedAt: null,
          },
          dessertName: 'Меренговый рулет',
          balanceDueRub: 1200,
          inflationImpact: {
            orderId: 'ord-repo-1',
            orderNumber: '#3001',
            clientName: 'Валерия',
            dessertId: null,
            agreedPriceRub: 2400,
            costPriceSnapshotRub: 900,
            currentCalculatedCostRub: 900,
            inflationDeltaRub: 0,
            originalNetProfitRub: 1500,
            adjustedNetProfitRub: 1500,
          },
        },
      ];

      vi.spyOn(ordersRepo, 'getOrdersWithInflation').mockResolvedValue(mockViews);

      const sections = await getChronologicalOrders(undefined, fixedNow);

      expect(sections.length).toBeGreaterThan(0);
      const todaySection = sections.find((s) => s.dateKey === 'today');
      expect(todaySection).toBeDefined();
      expect(todaySection?.orders[0]?.clientName).toBe('Валерия');
      expect(todaySection?.orders[0]?.dessertTitle).toBe('Меренговый рулет');
      expect(todaySection?.orders[0]?.remainingBalanceRub).toBe(1200);
    });
  });
});
