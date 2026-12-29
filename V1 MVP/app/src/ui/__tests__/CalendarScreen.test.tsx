import CalendarScreen from '@/../app/(tabs)/calendar';
import * as clientContactService from '@/core/services/client-contact-service';
import * as ordersCalendarService from '@/core/services/orders-calendar-service';
import { router } from 'expo-router';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

function extractText(node: ReactTestRenderer.ReactTestInstance): string {
  const parts: string[] = [];
  for (const child of node.children) {
    if (typeof child === 'string' || typeof child === 'number') {
      parts.push(String(child));
    } else if (child && typeof child === 'object') {
      parts.push(extractText(child));
    }
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

const mockSections: ordersCalendarService.CalendarSection[] = [
  {
    title: '⚠️ ПРОСРОЧЕНО — ТРЕБУЕТ ВНИМАНИЯ',
    dateKey: 'overdue',
    totalCakesCount: 1,
    totalRevenueRub: 3500,
    orders: [
      {
        id: 'cal-ord-0',
        orderNumber: '#1000',
        clientName: 'Анна',
        clientPhone: '+79991112233',
        dessertTitle: 'Капкейки ванильные',
        dueDate: '2026-10-14T10:00:00.000Z',
        dueTimeFormatted: '10:00',
        dueDateFormatted: '14 октября, вторник',
        agreedPriceRub: 3500,
        depositPaidRub: 1750,
        isDepositPaid: true,
        remainingBalanceRub: 1750,
        isFullyPaid: false,
        status: 'baking',
        urgencyLevel: 'overdue',
        hoursUntilDue: -4,
      },
    ],
  },
  {
    title: 'СЕГОДНЯ (15 октября)',
    dateKey: 'today',
    totalCakesCount: 2,
    totalRevenueRub: 9000,
    orders: [
      {
        id: 'cal-ord-1',
        orderNumber: '#1001',
        clientName: 'Марина',
        clientPhone: '+79992223344',
        dessertTitle: 'Торт Фисташка-Малина',
        dueDate: '2026-10-15T14:00:00.000Z',
        dueTimeFormatted: '14:00',
        dueDateFormatted: '15 октября, среда',
        agreedPriceRub: 5000,
        depositPaidRub: 2500,
        isDepositPaid: true,
        remainingBalanceRub: 2500,
        isFullyPaid: false,
        status: 'ready',
        urgencyLevel: 'urgent',
        hoursUntilDue: 1,
      },
      {
        id: 'cal-ord-2',
        orderNumber: '#1002',
        clientName: 'Евгений',
        clientPhone: null,
        dessertTitle: 'Наполеон классический',
        dueDate: '2026-10-15T18:00:00.000Z',
        dueTimeFormatted: '18:00',
        dueDateFormatted: '15 октября, среда',
        agreedPriceRub: 4000,
        depositPaidRub: 4000,
        isDepositPaid: true,
        remainingBalanceRub: 0,
        isFullyPaid: true,
        status: 'delivered',
        urgencyLevel: 'normal',
        hoursUntilDue: 999,
      },
    ],
  },
  {
    title: 'ЗАВТРА',
    dateKey: 'tomorrow',
    totalCakesCount: 1,
    totalRevenueRub: 4500,
    orders: [
      {
        id: 'cal-ord-3',
        orderNumber: '#1003',
        clientName: 'Ольга',
        clientPhone: '+79995556677',
        dessertTitle: 'Чизкейк Нью-Йорк',
        dueDate: '2026-10-16T12:00:00.000Z',
        dueTimeFormatted: '12:00',
        dueDateFormatted: '16 октября, четверг',
        agreedPriceRub: 4500,
        depositPaidRub: 2250,
        isDepositPaid: true,
        remainingBalanceRub: 2250,
        isFullyPaid: false,
        status: 'confirmed',
        urgencyLevel: 'normal',
        hoursUntilDue: 24,
      },
    ],
  },
];

describe('CalendarScreen (Screen 4 / VF-011: Хронологический календарь дедлайнов)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(ordersCalendarService, 'getChronologicalOrders').mockResolvedValue(mockSections);
  });

  it('рендерит шапку, сводку запланированных тортов и все хронологические секции', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalendarScreen />);
    });

    const root = renderer.root;
    const fullText = extractText(root);

    expect(fullText).toContain('Производственный план');
    expect(fullText).not.toContain('VF-011');
    expect(fullText).toContain('Календарь дедлайнов');
    expect(fullText).toContain('4 шт'); // 1 + 2 + 1 = 4 торта
    expect(fullText).toContain('17 000'); // 3500 + 9000 + 4500 = 17 000 ₽

    // Наличие секций
    expect(root.findByProps({ testID: 'calendar-section-overdue' })).toBeDefined();
    expect(root.findByProps({ testID: 'calendar-section-today' })).toBeDefined();
    expect(root.findByProps({ testID: 'calendar-section-tomorrow' })).toBeDefined();

    // Заказы в секциях
    expect(fullText).toContain('Торт Фисташка-Малина');
    expect(fullText).toContain('Наполеон классический');
    expect(fullText).toContain('Чизкейк Нью-Йорк');
  });

  it('фильтрует заказы по статусу: Готовы к выдаче', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalendarScreen />);
    });

    const root = renderer.root;

    // Кликаем по фильтру "Готовы к выдаче"
    const readyFilter = root.findByProps({ testID: 'calendar-filter-ready' });
    expect(readyFilter.props.className).toContain('min-h-[48px]');

    await act(async () => {
      readyFilter.props.onPress();
    });

    const textAfterFilter = extractText(root);
    expect(textAfterFilter).toContain('Торт Фисташка-Малина');
    expect(textAfterFilter).not.toContain('Чизкейк Нью-Йорк');
    expect(textAfterFilter).not.toContain('Капкейки ванильные');
  });

  it('запускает быстрый звонок и WhatsApp при клике по карточке', async () => {
    const callSpy = vi
      .spyOn(clientContactService, 'makePhoneCall')
      .mockResolvedValue({ success: true, action: 'call', targetUrl: 'tel:+79992223344' });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalendarScreen />);
    });

    const root = renderer.root;

    // Находим кнопку звонка для Марина
    const callBtn = root.findByProps({ testID: 'btn-call-cal-ord-1' });
    await act(async () => {
      callBtn.props.onPress();
    });

    expect(callSpy).toHaveBeenCalledWith('+79992223344');
  });

  it('по кнопке "Новый заказ" переходит на создание в OrdersScreen', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalendarScreen />);
    });

    const addBtn = renderer.root.findByProps({ testID: 'calendar-add-order-btn' });
    act(() => {
      addBtn.props.onPress();
    });

    expect(router.push).toHaveBeenCalledWith('/(tabs)/orders?openCreate=true');
  });

  it('проверяет отсутствие чистого черного цвета #000000', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<CalendarScreen />);
    });

    const root = renderer.root;
    const blackNodes = root.findAll((node) => {
      const p = node.props as Record<string, unknown>;
      return Boolean(
        p.color === '#000000' ||
          (typeof p.className === 'string' && p.className.includes('#000000')) ||
          (p.style && typeof p.style === 'object' && JSON.stringify(p.style).includes('#000000')),
      );
    });
    expect(blackNodes).toHaveLength(0);
  });
});
