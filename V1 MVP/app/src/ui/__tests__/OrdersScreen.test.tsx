import OrdersScreen from '@/../app/(tabs)/orders';
import * as dessertsRepo from '@/core/repositories/desserts-repository';
import * as ordersRepo from '@/core/repositories/orders-repository';
import { DEFAULT_TEMPLATE_IDS, useOrderTemplatesStore } from '@/core/store/order-templates-store';
import dayjs from 'dayjs';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

function extractAllText(node: ReactTestRenderer.ReactTestInstance): string[] {
  const texts: string[] = [];
  for (const child of node.children) {
    if (typeof child === 'string' || typeof child === 'number') {
      texts.push(String(child));
    } else if (child && typeof child === 'object') {
      texts.push(...extractAllText(child));
    }
  }
  return texts;
}

const mockOrdersView: ordersRepo.OrderWithInflationView[] = [
  {
    order: {
      id: 'ord_1',
      userId: 'local_user',
      orderNumber: '#1041',
      clientName: 'Анна Соколова',
      clientPhone: '+79991112233',
      dessertId: 'd_velvet',
      dessertTitleSnapshot: 'Шоколадный шифон с малиной',
      cakeWeightKg: 2.0,
      actualWeightKg: null,
      dueDate: dayjs().add(1, 'day').hour(14).minute(0).toISOString(),
      agreedPriceRub: 5500,
      costPriceSnapshotRub: 2500,
      depositRequiredRub: 2750,
      depositPaidRub: 2750,
      isDepositPaid: true,
      depositPaidAt: '2026-11-10T10:00:00.000Z',
      finalPaymentRub: 0,
      isFullyPaid: false,
      settledAt: null,
      status: 'confirmed',
      cancellationReason: null,
      decorNotes: null,
      createdAt: '2026-11-10T10:00:00.000Z',
      updatedAt: '2026-11-10T10:00:00.000Z',
      deletedAt: null,
    },
    dessertName: 'Шоколадный шифон с малиной',
    balanceDueRub: 2750,
    inflationImpact: {
      orderId: 'ord_1',
      orderNumber: '#1041',
      clientName: 'Анна Соколова',
      dessertId: 'd_velvet',
      agreedPriceRub: 5500,
      costPriceSnapshotRub: 2500,
      currentCalculatedCostRub: 2620,
      inflationDeltaRub: 120,
      originalNetProfitRub: 3000,
      adjustedNetProfitRub: 2880,
    },
  },
  {
    order: {
      id: 'ord_2',
      userId: 'local_user',
      orderNumber: '#1042',
      clientName: 'Елена Волкова',
      clientPhone: '+79994445566',
      dessertId: 'd_bento',
      dessertTitleSnapshot: 'Бенто: Ягодный пломбир',
      cakeWeightKg: 0.45,
      actualWeightKg: null,
      dueDate: dayjs().add(2, 'day').hour(12).minute(0).toISOString(),
      agreedPriceRub: 1800,
      costPriceSnapshotRub: 900,
      depositRequiredRub: 900,
      depositPaidRub: 1800,
      isDepositPaid: true,
      depositPaidAt: '2026-11-10T10:00:00.000Z',
      finalPaymentRub: 1800,
      isFullyPaid: true,
      settledAt: '2026-11-10T10:00:00.000Z',
      status: 'baking',
      cancellationReason: null,
      decorNotes: null,
      createdAt: '2026-11-10T10:00:00.000Z',
      updatedAt: '2026-11-10T10:00:00.000Z',
      deletedAt: null,
    },
    dessertName: 'Бенто: Ягодный пломбир',
    balanceDueRub: 0,
    inflationImpact: {
      orderId: 'ord_2',
      orderNumber: '#1042',
      clientName: 'Елена Волкова',
      dessertId: 'd_bento',
      agreedPriceRub: 1800,
      costPriceSnapshotRub: 900,
      currentCalculatedCostRub: 900,
      inflationDeltaRub: 0,
      originalNetProfitRub: 900,
      adjustedNetProfitRub: 900,
    },
  },
];

describe('OrdersScreen (Screen 4: Журнал заказов и Защита цены)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useLocalSearchParams).mockReturnValue({});
    useOrderTemplatesStore.setState({ templateIds: [...DEFAULT_TEMPLATE_IDS] });
    vi.spyOn(ordersRepo, 'getOrdersWithInflation').mockResolvedValue(mockOrdersView);
  });

  it('отображает Order Price Protection Guard и предупреждение об инфляции сырья', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<OrdersScreen />);
    });

    const root = renderer.root;
    const text = extractAllText(root).join(' ');

    expect(text).toContain('Журнал заказов');
    expect(text).toContain('Шоколадный шифон с малиной');

    const guard = root.findByProps({ testID: 'order-price-guard-#1041' });
    expect(extractAllText(guard).join(' ')).toContain('(зафиксирована)');
    expect(extractAllText(guard).join(' ')).toContain('5\u00A0500');

    const inflationAlert = root.findByProps({ testID: 'order-inflation-alert-#1041' });
    const alertText = extractAllText(inflationAlert).join(' ');
    expect(alertText).toContain('Сырье подорожало на +120');
    expect(alertText).toContain('2\u00A0880');
    expect(alertText).toContain('вместо 3\u00A0000');

    // Для заказа без инфляции алерт не выводится
    expect(() => root.findByProps({ testID: 'order-inflation-alert-#1042' })).toThrow();
  });

  it('открывает смету заказа и проверяет тач-таргеты кнопок >= 48 dp', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<OrdersScreen />);
    });

    const root = renderer.root;
    const quoteBtn = root.findByProps({
      accessibilityLabel: 'Открыть смету заказа #1041',
    });
    const callBtn = root.findByProps({
      accessibilityLabel: 'Позвонить Анна Соколова',
    });

    expect(quoteBtn.props.className).toContain('min-h-[48px]');
    expect(callBtn.props.className).toContain('min-h-[48px]');

    await act(async () => {
      quoteBtn.props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/quote/ord_1');
  });

  it('переключается на сетку Календарь', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<OrdersScreen />);
    });

    const root = renderer.root;
    const calendarTab = root.findAll(
      (node) =>
        node.props.accessibilityRole === 'tab' && extractAllText(node).includes('Календарь'),
    )[0];

    await act(async () => {
      calendarTab.props.onPress();
    });

    const text = extractAllText(root).join(' ');
    expect(text).toContain('Пн');
    expect(text).toContain('Вс');
  });

  it('EC-1: отображает зеленый бейдж выгоды при удешевлении сырья', async () => {
    const cheapOrderView: ordersRepo.OrderWithInflationView = {
      ...mockOrdersView[1],
      order: {
        ...mockOrdersView[1].order,
        orderNumber: '#1043',
      },
      inflationImpact: {
        ...mockOrdersView[1].inflationImpact,
        orderNumber: '#1043',
        currentCalculatedCostRub: 840,
        inflationDeltaRub: -60,
        originalNetProfitRub: 900,
        adjustedNetProfitRub: 960,
      },
    };
    vi.spyOn(ordersRepo, 'getOrdersWithInflation').mockResolvedValue([cheapOrderView]);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<OrdersScreen />);
    });

    const alertBox = renderer.root.findByProps({ testID: 'order-inflation-alert-#1043' });
    expect(alertBox.props.className).toContain('bg-[#EEF6F0]');
    const alertText = extractAllText(alertBox).join(' ');
    expect(alertText).toContain('Сырье подешевело на -60');
    expect(alertText).toContain('960');
  });

  it('открывает модальное окно взвешивания (VF-007) и фиксирует выдачу заказа', async () => {
    const handoverSpy = vi.spyOn(ordersRepo, 'recordOrderHandover').mockResolvedValue({
      ...mockOrdersView[0].order,
      actualWeightKg: 2.12,
      finalPaymentRub: 2750,
      status: 'delivered',
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<OrdersScreen />);
    });

    const handoverBtn = renderer.root.findByProps({
      testID: 'order-handover-button-#1041',
    });
    expect(handoverBtn).toBeDefined();

    // Открываем модалку взвешивания
    await act(async () => {
      handoverBtn.props.onPress();
    });

    const modal = renderer.root.findByProps({ testID: 'order-handover-modal' });
    expect(modal).toBeDefined();

    // Вводим вес с легким перевесом 2120 г (в пределах допуска ±150 г)
    const weightInput = renderer.root.findByProps({ testID: 'handover-weight-input' });
    await act(async () => {
      weightInput.props.onChangeText('2120');
    });

    const statusBadge = renderer.root.findByProps({ testID: 'handover-status-badge' });
    expect(extractAllText(statusBadge).join(' ')).toContain('В пределах нормы (±150 г)');

    // Подтверждаем выдачу
    const confirmBtn = renderer.root.findByProps({ testID: 'confirm-handover-button' });
    await act(async () => {
      confirmBtn.props.onPress();
    });

    expect(handoverSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: 'ord_1',
        actualWeightKg: 2.12,
        status: 'delivered',
      }),
    );
  });

  it('открывает модалку создания заказа по нажатию на + и сохраняет новый заказ', async () => {
    const createSpy = vi.spyOn(ordersRepo, 'createOrder').mockResolvedValue({
      id: 'ord_new_1',
      userId: 'local_user',
      orderNumber: '#1044',
      clientName: 'Мария Иванова',
      clientPhone: '+79998887766',
      dessertId: null,
      dessertTitleSnapshot: 'Торт Сникерс',
      cakeWeightKg: 2.5,
      actualWeightKg: null,
      dueDate: '2026-11-25T15:00:00.000Z',
      agreedPriceRub: 5000,
      costPriceSnapshotRub: 2200,
      depositRequiredRub: 2500,
      depositPaidRub: 0,
      isDepositPaid: false,
      depositPaidAt: null,
      finalPaymentRub: 0,
      isFullyPaid: false,
      settledAt: null,
      status: 'confirmed',
      cancellationReason: null,
      decorNotes: 'Шоколадные подтеки',
      createdAt: '2026-11-23T10:00:00.000Z',
      updatedAt: '2026-11-23T10:00:00.000Z',
      deletedAt: null,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<OrdersScreen />);
    });

    const openBtn = renderer.root.findByProps({ testID: 'open-create-order-button' });
    await act(async () => {
      openBtn.props.onPress();
    });

    const modal = renderer.root.findByProps({ testID: 'create-order-modal' });
    expect(modal).toBeDefined();

    // Заполняем поля
    const nameInput = renderer.root.findByProps({ testID: 'create-order-client-name' });
    const phoneInput = renderer.root.findByProps({ testID: 'create-order-client-phone' });
    const titleInput = renderer.root.findByProps({ testID: 'create-order-dessert-title' });
    const weightInput = renderer.root.findByProps({ testID: 'create-order-cake-weight' });
    const priceInput = renderer.root.findByProps({ testID: 'create-order-agreed-price' });
    const bufferChip10 = renderer.root.findByProps({ testID: 'order-buffer-chip-10' });
    const bufferChip200 = renderer.root.findByProps({ testID: 'order-buffer-chip-200' });
    expect(bufferChip10.props.className).toContain('min-h-[48px]');
    expect(bufferChip200.props.className).toContain('min-h-[48px]');

    await act(async () => {
      nameInput.props.onChangeText('Мария Иванова');
      phoneInput.props.onChangeText('+79998887766');
      titleInput.props.onChangeText('Торт Сникерс');
      weightInput.props.onChangeText('2.5');
      priceInput.props.onChangeText('5000');
      bufferChip200.props.onPress();
    });

    const saveBtn = renderer.root.findByProps({ testID: 'save-create-order-button' });
    await act(async () => {
      saveBtn.props.onPress();
    });

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        clientName: 'Мария Иванова',
        clientPhone: '+79998887766',
        dessertTitleSnapshot: 'Торт Сникерс',
        cakeWeightKg: 2.5,
        agreedPriceRub: 5000,
      }),
    );
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/quote/[orderId]',
      params: {
        orderId: 'ord_new_1',
        weightBufferG: '200',
      },
    });
  });

  it('открывает модалку создания заказа при нажатии на день в календаре', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<OrdersScreen />);
    });

    // Переключаемся на календарь
    const calendarTab = renderer.root.findAll(
      (node) =>
        node.props.accessibilityRole === 'tab' && extractAllText(node).includes('Календарь'),
    )[0];
    await act(async () => {
      calendarTab.props.onPress();
    });

    // Нажимаем на день 15
    const dayBtn = renderer.root.findByProps({ testID: 'calendar-day-15' });
    await act(async () => {
      dayBtn.props.onPress();
    });

    const modal = renderer.root.findByProps({ testID: 'create-order-modal' });
    expect(modal).toBeDefined();

    const dateInput = renderer.root.findByProps({ testID: 'create-order-due-date' });
    expect(dateInput.props.value).toContain('-15');
  });

  it('отображает быстрые шаблоны десертов, удаляет все карточки без их возврата и позволяет назначить новые', async () => {
    const mockCatalog: dessertsRepo.CatalogDessertItem[] = [
      {
        id: 'seed_dessert_velvet_cloud',
        userId: 'local_user',
        name: 'Бархатное облако',
        category: 'cake',
        shapeType: 'round',
        baseDiameterCm: 18,
        baseWidthCm: null,
        baseLengthCm: null,
        baseWeightKg: 2.0,
        weightBufferG: 150,
        packagingPresetCode: 'standard_cake_d24',
        packagingCostRub: 280,
        customDecorCostRub: 0,
        laborHours: 2.5,
        laborCostRub: 1125,
        overheadCostRub: 100,
        targetMarginPercent: 40,
        taxRatePercent: 4,
        previousCostPriceRub: 2200,
        calculatedCostPriceRub: 2200,
        recommendedSellingPriceRub: 4200,
        sellingPricePerKgRub: 2100,
        netProfitRub: 1850,
        pocketIncomeRub: 2975,
        photoUri: null,
        flavorDescription: 'Нежный бисквит с маскарпоне',
        isArchived: false,
        lastRepricedAt: '2026-11-10T10:00:00.000Z',
        createdAt: '2026-10-15T10:00:00.000Z',
        updatedAt: '2026-11-10T10:00:00.000Z',
        deletedAt: null,
      },
      {
        id: 'custom_medovik',
        userId: 'local_user',
        name: 'Медовик авторский',
        category: 'cake',
        shapeType: 'round',
        baseDiameterCm: 20,
        baseWidthCm: null,
        baseLengthCm: null,
        baseWeightKg: 2.2,
        weightBufferG: 150,
        packagingPresetCode: 'standard_cake_d24',
        packagingCostRub: 280,
        customDecorCostRub: 0,
        laborHours: 2.0,
        laborCostRub: 900,
        overheadCostRub: 100,
        targetMarginPercent: 45,
        taxRatePercent: 4,
        previousCostPriceRub: 1800,
        calculatedCostPriceRub: 1800,
        recommendedSellingPriceRub: 3600,
        sellingPricePerKgRub: 1636,
        netProfitRub: 1656,
        pocketIncomeRub: 2556,
        photoUri: null,
        flavorDescription: 'Медовые коржи и сметанный крем',
        isArchived: false,
        lastRepricedAt: '2026-11-10T10:00:00.000Z',
        createdAt: '2026-10-15T10:00:00.000Z',
        updatedAt: '2026-11-10T10:00:00.000Z',
        deletedAt: null,
      },
    ];
    vi.spyOn(dessertsRepo, 'getCatalogDesserts').mockResolvedValue(mockCatalog);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<OrdersScreen />);
    });

    const openBtn = renderer.root.findByProps({ testID: 'open-create-order-button' });
    await act(async () => {
      openBtn.props.onPress();
    });

    const templateCard = renderer.root.findByProps({
      testID: 'dessert-template-seed_dessert_velvet_cloud',
    });
    expect(templateCard).toBeDefined();
    expect(() =>
      renderer.root.findByProps({ testID: 'dessert-template-custom_medovik' }),
    ).toThrow();

    // Нажимаем на шаблон для автозаполнения
    await act(async () => {
      templateCard.props.onPress();
    });

    const titleInput = renderer.root.findByProps({ testID: 'create-order-dessert-title' });
    expect(titleInput.props.value).toBe('Бархатное облако');

    // Открепляем последний видимый шаблон — карточки НЕ появляются заново, поле становится пустым!
    const removeBtn = renderer.root.findByProps({
      testID: 'remove-template-seed_dessert_velvet_cloud',
    });
    await act(async () => {
      removeBtn.props.onPress({ stopPropagation: () => {} });
    });

    expect(() =>
      renderer.root.findByProps({ testID: 'dessert-template-seed_dessert_velvet_cloud' }),
    ).toThrow();
    expect(() =>
      renderer.root.findByProps({ testID: 'dessert-template-custom_medovik' }),
    ).toThrow();
    expect(renderer.root.findByProps({ testID: 'empty-templates-state' })).toBeDefined();

    // Назначаем новый шаблон из каталога через кнопку выбора
    const emptyPickBtn = renderer.root.findByProps({ testID: 'open-template-picker-empty-btn' });
    await act(async () => {
      emptyPickBtn.props.onPress();
    });

    const toggleNewBtn = renderer.root.findByProps({
      testID: 'toggle-order-template-custom_medovik',
    });
    await act(async () => {
      toggleNewBtn.props.onPress();
    });

    expect(renderer.root.findByProps({ testID: 'dessert-template-custom_medovik' })).toBeDefined();
  });

  it('не дублирует кнопку WhatsApp на карточке в журнале заказов (отправка остаётся в Смете)', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<OrdersScreen />);
    });
    await act(async () => {
      await Promise.resolve();
    });

    const whatsappBtns = renderer.root.findAllByProps({ testID: 'order-whatsapp-button-#1041' });
    expect(whatsappBtns).toHaveLength(0);

    const handoverBtns = renderer.root.findAllByProps({ testID: 'order-handover-button-#1041' });
    expect(handoverBtns.length).toBeGreaterThanOrEqual(1);
  });

  it('открывает окно нового заказа с автоподстановкой prefillName при голосовом переходе', async () => {
    vi.spyOn(dessertsRepo, 'getCatalogDesserts').mockResolvedValue([]);
    vi.mocked(useLocalSearchParams).mockReturnValue({
      openCreate: 'true',
      prefillName: 'Светлана Иванова',
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<OrdersScreen />);
    });
    await act(async () => {
      await Promise.resolve();
    });

    const clientInput = renderer.root.findByProps({ testID: 'create-order-client-name' });
    expect(clientInput.props.value).toBe('Светлана Иванова');
    expect(router.setParams).toHaveBeenCalledWith({
      openCreate: undefined,
      prefillName: undefined,
    });
  });
});
