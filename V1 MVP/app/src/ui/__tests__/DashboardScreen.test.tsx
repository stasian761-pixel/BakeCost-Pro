import DashboardScreen from '@/../app/(tabs)/index';
import * as dessertsRepo from '@/core/repositories/desserts-repository';
import * as ordersRepo from '@/core/repositories/orders-repository';
import { useBetaAccessStore } from '@/core/store/beta-access-store';
import dayjs from 'dayjs';
import { useRouter } from 'expo-router';
import React from 'react';
import { Linking } from 'react-native';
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
  return parts
    .join(' ')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const mockOrdersForStats: ordersRepo.OrderWithInflationView[] = [
  {
    order: {
      id: 'ord_curr_month_1',
      userId: 'local_user',
      orderNumber: '#2001',
      clientName: 'Елена',
      clientPhone: '+79991110001',
      dessertId: null,
      dessertTitleSnapshot: 'Торт Малиновый',
      cakeWeightKg: 2.0,
      actualWeightKg: null,
      dueDate: dayjs().toISOString(),
      agreedPriceRub: 10000,
      costPriceSnapshotRub: 4600, // + 400 налог (4%) = 5000 издержек -> 5000 чистой прибыли
      depositRequiredRub: 5000,
      depositPaidRub: 5000,
      isDepositPaid: true,
      depositPaidAt: dayjs().toISOString(),
      finalPaymentRub: 0,
      isFullyPaid: false,
      settledAt: null,
      status: 'confirmed',
      cancellationReason: null,
      decorNotes: null,
      createdAt: dayjs().toISOString(),
      updatedAt: dayjs().toISOString(),
      deletedAt: null,
    },
    dessertName: 'Торт Малиновый',
    balanceDueRub: 5000,
    inflationImpact: {
      orderId: 'ord_curr_month_1',
      orderNumber: '#2001',
      clientName: 'Елена',
      dessertId: null,
      agreedPriceRub: 10000,
      costPriceSnapshotRub: 4600,
      currentCalculatedCostRub: 4600,
      inflationDeltaRub: 0,
      originalNetProfitRub: 5400,
      adjustedNetProfitRub: 5400,
    },
  },
  {
    order: {
      id: 'ord_curr_month_2',
      userId: 'local_user',
      orderNumber: '#2002',
      clientName: 'Дарья',
      clientPhone: '+79992220002',
      dessertId: null,
      dessertTitleSnapshot: 'Наполеон',
      cakeWeightKg: 1.5,
      actualWeightKg: null,
      dueDate: dayjs().add(2, 'hour').toISOString(),
      agreedPriceRub: 6000,
      costPriceSnapshotRub: 2760, // + 240 налог (4%) = 3000 издержек -> 3000 чистой прибыли
      depositRequiredRub: 3000,
      depositPaidRub: 3000,
      isDepositPaid: true,
      depositPaidAt: dayjs().toISOString(),
      finalPaymentRub: 0,
      isFullyPaid: false,
      settledAt: null,
      status: 'baking',
      cancellationReason: null,
      decorNotes: null,
      createdAt: dayjs().toISOString(),
      updatedAt: dayjs().toISOString(),
      deletedAt: null,
    },
    dessertName: 'Наполеон',
    balanceDueRub: 3000,
    inflationImpact: {
      orderId: 'ord_curr_month_2',
      orderNumber: '#2002',
      clientName: 'Дарья',
      dessertId: null,
      agreedPriceRub: 6000,
      costPriceSnapshotRub: 2760,
      currentCalculatedCostRub: 2760,
      inflationDeltaRub: 0,
      originalNetProfitRub: 3240,
      adjustedNetProfitRub: 3240,
    },
  },
  {
    order: {
      id: 'ord_prev_month_1',
      userId: 'local_user',
      orderNumber: '#2000',
      clientName: 'Ольга',
      clientPhone: '+79991110002',
      dessertId: null,
      dessertTitleSnapshot: 'Медовик',
      cakeWeightKg: 2.0,
      actualWeightKg: 2.0,
      dueDate: dayjs().subtract(1, 'month').toISOString(),
      agreedPriceRub: 8000,
      costPriceSnapshotRub: 3680, // + 320 налог (4%) = 4000 издержек -> 4000 чистой прибыли
      depositRequiredRub: 4000,
      depositPaidRub: 8000,
      isDepositPaid: true,
      depositPaidAt: dayjs().subtract(1, 'month').toISOString(),
      finalPaymentRub: 4000,
      isFullyPaid: true,
      settledAt: dayjs().subtract(1, 'month').toISOString(),
      status: 'delivered',
      cancellationReason: null,
      decorNotes: null,
      createdAt: dayjs().subtract(1, 'month').toISOString(),
      updatedAt: dayjs().subtract(1, 'month').toISOString(),
      deletedAt: null,
    },
    dessertName: 'Медовик',
    balanceDueRub: 0,
    inflationImpact: {
      orderId: 'ord_prev_month_1',
      orderNumber: '#2000',
      clientName: 'Ольга',
      dessertId: null,
      agreedPriceRub: 8000,
      costPriceSnapshotRub: 3680,
      currentCalculatedCostRub: 3680,
      inflationDeltaRub: 0,
      originalNetProfitRub: 4320,
      adjustedNetProfitRub: 4320,
    },
  },
];

describe('DashboardScreen (Screen 1: Главная / Кухня)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(ordersRepo, 'getOrdersWithInflation').mockResolvedValue(mockOrdersForStats);
    vi.spyOn(dessertsRepo, 'getCatalogDesserts').mockResolvedValue([]);
    useBetaAccessStore.setState({
      status: 'active',
      isActivated: true,
      daysRemaining: 30,
      activatedKey: 'CHEF-2026-01',
      expiresAt: '2026-12-01T00:00:00.000Z',
      warningMessage: null,
      isLoading: false,
      errorMessage: null,
      isWarningDismissed: false,
    });
  });

  it('рендерит реальную чистую прибыль без сложения выручки и прибыли, динамику и карточки без #000000', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;
    const fullText = extractText(root);

    expect(fullText).toContain('Добрый день, Анна');
    expect(fullText).toContain('Сводка месяца');
    expect(fullText).toContain('Чистая прибыль');

    // Главная цифра = 8 000 ₽ (выручка 16 000 - издержки 8 000), НЕ 24 000 ₽ и НЕ 84 300 ₽!
    const heroNode = root.findByProps({ testID: 'dashboard-hero-net-profit' });
    expect(extractText(heroNode)).toContain('8 000');
    expect(fullText).not.toContain('84 300');

    // Объективная динамика: 8 000 vs 4 000 = +100%
    const dynamicsBadge = root.findByProps({ testID: 'dashboard-dynamics-badge' });
    expect(extractText(dynamicsBadge)).toContain('+100%');

    // Левая плашка: 2 • 16 000 ₽
    const ordersBtn = root.findByProps({ testID: 'dashboard-orders-stats-btn' });
    expect(extractText(ordersBtn)).toContain('2 • 16 000');

    // Правая плашка: Прибыль за месяц = 8 000 ₽
    const monthProfitCard = root.findByProps({ testID: 'dashboard-month-profit-card' });
    expect(extractText(monthProfitCard)).toContain('Прибыль за месяц');
    expect(extractText(monthProfitCard)).toContain('8 000');

    // Реальные срочные заказы вместо статичных заглушек
    expect(fullText).toContain('Торт Малиновый');
    expect(fullText).toContain('Елена');
    expect(fullText).toContain('Наполеон');
    expect(fullText).toContain('Дарья');
    expect(fullText).not.toContain('cafe Lume');

    expect(fullText).toContain('Быстрые действия');
    expect(fullText).toContain('Подорожало 3 ингредиента');

    // Проверка дизайн-правила: нигде не используется чистый черный цвет #000000
    const allColorProps = root.findAll((node) => node.props.color === '#000000');
    expect(allColorProps).toHaveLength(0);
    expect(JSON.stringify(renderer.toJSON())).not.toContain('#000000');
  });

  it('переключает периоды (Полгода, Год) и открывает модалку детальной статистики', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;

    // Переключаем на Полгода (объединяет все 3 заказа: 8 000 + 4 000 = 12 000 ₽ прибыли, 24 000 ₽ выручки)
    const halfYearTab = root.findByProps({ testID: 'dashboard-period-half_year' });
    expect(halfYearTab.props.className).toContain('min-h-[48px]');

    await act(async () => {
      halfYearTab.props.onPress();
    });

    const heroNode = root.findByProps({ testID: 'dashboard-hero-net-profit' });
    expect(extractText(heroNode)).toContain('12 000');
    expect(extractText(root.findByProps({ testID: 'dashboard-orders-stats-btn' }))).toContain(
      '3 • 24 000',
    );
    // Прибыль за месяц по-прежнему остаётся 8 000 ₽
    expect(extractText(root.findByProps({ testID: 'dashboard-month-profit-card' }))).toContain(
      '8 000',
    );

    // Открываем модалку статистики
    const ordersStatsBtn = root.findByProps({ testID: 'dashboard-orders-stats-btn' });
    await act(async () => {
      ordersStatsBtn.props.onPress();
    });

    const statsModal = root.findByProps({ testID: 'dashboard-stats-modal' });
    expect(extractText(statsModal)).toContain('Статистика и динамика');
    expect(extractText(statsModal)).toContain('24 000');
    expect(extractText(statsModal)).toContain('12 000');

    // Закрываем модалку
    const closeBtn = root.findByProps({ testID: 'close-stats-modal-btn' });
    expect(closeBtn.props.className).toContain('w-12 h-12');
    await act(async () => {
      closeBtn.props.onPress();
    });
  });

  it('содержит доступные кнопки и выполняет навигацию по реальным срочным заказам, быстрым действиям и инфляции', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;
    const router = useRouter();

    const primaryCard = root.findByProps({ testID: 'dashboard-primary-order-card' });
    await act(async () => {
      primaryCard.props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/(tabs)/orders?orderId=ord_curr_month_1');

    const navTargets: { label: string; route: string }[] = [
      { label: 'Открыть заказ', route: '/(tabs)/orders?orderId=ord_curr_month_2' },
      { label: 'Заказ', route: '/(tabs)/orders?openCreate=true' },
      { label: 'Десерт', route: '/(tabs)/calculator?mode=new' },
      { label: 'Форма', route: '/pan-scaler' },
      { label: 'Предупреждение о росте цен на ингредиенты', route: '/(tabs)/pantry' },
    ];

    const orderQuickBtn = root.findByProps({ testID: 'quick-action-order-btn' });
    expect(extractText(orderQuickBtn)).toBe('Заказ');

    for (const { label, route } of navTargets) {
      const btn = root.find(
        (node) =>
          (node.type as unknown) === 'Pressable' &&
          node.props.accessibilityRole === 'button' &&
          node.props.accessibilityLabel === label,
      );
      await act(async () => {
        btn.props.onPress();
      });
      expect(router.push).toHaveBeenCalledWith(route);
    }
  });

  it('кнопка "Готов" обновляет статус реального заказа в БД, а при статусе ready открывает заказ в журнале', async () => {
    const updateSpy = vi.spyOn(ordersRepo, 'updateOrder').mockResolvedValue({
      ...mockOrdersForStats[0].order,
      status: 'ready',
    });

    // После обновления БД возвращаем статус ready для первого заказа
    const updatedMock = [
      {
        ...mockOrdersForStats[0],
        order: { ...mockOrdersForStats[0].order, status: 'ready' as const },
      },
      mockOrdersForStats[1],
      mockOrdersForStats[2],
    ];
    vi.spyOn(ordersRepo, 'getOrdersWithInflation')
      .mockResolvedValueOnce(mockOrdersForStats)
      .mockResolvedValueOnce(updatedMock);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;
    const router = useRouter();
    let readyBtn = root.findByProps({ testID: 'dashboard-primary-ready-btn' });
    expect(extractText(readyBtn)).toBe('Готов');

    // 1. Первое нажатие переводит заказ в БД в статус 'ready'
    await act(async () => {
      await readyBtn.props.onPress();
    });

    expect(updateSpy).toHaveBeenCalledWith('ord_curr_month_1', { status: 'ready' });
    expect(extractText(root)).toContain('ГОТОВ К ВЫДАЧЕ');

    // 2. Повторное нажатие на готовый заказ открывает его в Журнале заказов
    readyBtn = root.findByProps({ testID: 'dashboard-primary-ready-btn' });
    await act(async () => {
      await readyBtn.props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/(tabs)/orders?orderId=ord_curr_month_1');
  });

  it('кнопка "Позвонить клиенту" звонит по реальному номеру телефона клиента из БД', async () => {
    const linkingSpy = vi.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;
    const callBtn = root.findByProps({ testID: 'dashboard-primary-call-btn' });

    await act(async () => {
      await callBtn.props.onPress();
    });
    expect(linkingSpy).toHaveBeenCalledWith('tel:+79991110001');
  });

  it('отображает пустое состояние карточек срочных заказов при отсутствии активных заказов', async () => {
    vi.spyOn(ordersRepo, 'getOrdersWithInflation').mockResolvedValue([]);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;
    expect(root.findByProps({ testID: 'dashboard-primary-order-empty' })).toBeDefined();
    expect(root.findByProps({ testID: 'dashboard-secondary-order-empty' })).toBeDefined();
    expect(extractText(root)).toContain('Нет активных заказов');
  });

  it('кнопка микрофона открывает голосовой помощник (KitchenVoiceOverlay) и запускает распознавание', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;
    const micBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Голосовой помощник',
    );

    // Открываем голосовой оверлей
    await act(async () => {
      await micBtn.props.onPress();
    });

    const overlay = root.findByProps({ testID: 'kitchen-voice-overlay' });
    expect(overlay).toBeDefined();
    expect(extractText(overlay)).toContain('Слушаю вашу команду');

    // Выполняем команду через текстовый ввод внутри оверлея
    const manualInput = root.findByProps({ testID: 'voice-manual-input' });
    const submitBtn = root.findByProps({ testID: 'voice-manual-submit-btn' });

    act(() => {
      manualInput.props.onChangeText('Сколько будет 200 умножить на полтора');
    });
    await act(async () => {
      submitBtn.props.onPress();
    });

    expect(extractText(overlay)).toContain('300');

    // Закрываем оверлей
    const closeBtn = root.findByProps({ testID: 'voice-overlay-close-btn' });
    act(() => {
      closeBtn.props.onPress();
    });
  });

  it('отображает BetaWarningBanner на главном экране при статусе warning', async () => {
    useBetaAccessStore.setState({
      status: 'warning',
      isActivated: true,
      daysRemaining: 3,
      warningMessage: 'Осталось 3 дня бета-теста',
      isWarningDismissed: false,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const fullText = extractText(renderer.root);
    expect(fullText).toContain('Внимание: осталось 3');
    expect(fullText).toContain('Осталось 3 дня бета-теста');
  });

  it('соблюдает эргономику кухни: кнопки имеют тач-таргеты >= 48 dp', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });
    const root = renderer.root;

    const micBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Голосовой помощник',
    );
    expect(micBtn.props.className).toContain('w-12 h-12');
    expect(micBtn.props.hitSlop).toBe(4);

    const readyBtn = root.find(
      (node) => (node.type as unknown) === 'Pressable' && node.props.accessibilityLabel === 'Готов',
    );
    expect(readyBtn.props.className).toContain('min-h-[48px]');

    const callBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Позвонить клиенту',
    );
    expect(callBtn.props.className).toContain('w-12 h-12');

    const openOrderBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' && node.props.accessibilityLabel === 'Открыть заказ',
    );
    expect(openOrderBtn.props.className).toContain('min-h-[48px]');

    const inflationBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Предупреждение о росте цен на ингредиенты',
    );
    expect(inflationBtn.props.className).toContain('min-h-[56px]');
  });
});
