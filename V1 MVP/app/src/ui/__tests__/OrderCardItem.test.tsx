import { OrderCardItem } from '@/ui/OrderCardItem';
import type { CalendarOrderCard } from '@/core/services/orders-calendar-service';
import * as Haptics from 'expo-haptics';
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

describe('OrderCardItem (VF-011: Карточка заказа дедлайна)', () => {
  const baseCard: CalendarOrderCard = {
    id: 'ord-item-1',
    orderNumber: '#1055',
    clientName: 'Марина Соколова',
    clientPhone: '+79998881122',
    dessertTitle: 'Красный бархат с вишней',
    dueDate: '2026-10-15T15:00:00.000Z',
    dueTimeFormatted: '18:00',
    dueDateFormatted: '15 октября, среда',
    agreedPriceRub: 4500,
    depositPaidRub: 2250,
    isDepositPaid: true,
    remainingBalanceRub: 2250,
    isFullyPaid: false,
    status: 'baking',
    urgencyLevel: 'urgent',
    hoursUntilDue: 2,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('рендерит номер, время, десерт, клиента, задаток и бейдж срочности <2 часов', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<OrderCardItem card={baseCard} />);
    });

    const root = renderer.root;
    const fullText = extractText(root);

    expect(fullText).toContain('#1055');
    expect(fullText).toContain('18:00');
    expect(fullText).toContain('Красный бархат с вишней');
    expect(fullText).toContain('Марина Соколова');
    expect(fullText).toContain('+7 (999) 888-11-22');
    expect(fullText).toContain('4 500');
    expect(fullText).toContain('Задаток: 2 250');
    expect(fullText).toContain('К доплате: 2 250');

    // Бейдж срочности
    const badge = root.findByProps({ testID: 'order-urgency-badge-urgent' });
    expect(extractText(badge)).toContain('Срочно');
  });

  it('при вызове действий запускает Haptics и соответствующие коллбэки', () => {
    const onCall = vi.fn();
    const onWhatsApp = vi.fn();
    const onHandover = vi.fn();
    const onCard = vi.fn();

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <OrderCardItem
          card={baseCard}
          onPressCall={onCall}
          onPressWhatsApp={onWhatsApp}
          onPressHandover={onHandover}
          onPressCard={onCard}
        />,
      );
    });

    const root = renderer.root;

    // Звонок
    const callBtn = root.findByProps({ testID: 'btn-call-ord-item-1' });
    expect(callBtn.props.className).toContain('min-h-[48px]');
    act(() => {
      callBtn.props.onPress();
    });
    expect(onCall).toHaveBeenCalled();
    expect(Haptics.impactAsync).toHaveBeenCalled();

    // WhatsApp
    const waBtn = root.findByProps({ testID: 'btn-whatsapp-ord-item-1' });
    expect(waBtn.props.className).toContain('min-h-[48px]');
    act(() => {
      waBtn.props.onPress();
    });
    expect(onWhatsApp).toHaveBeenCalled();

    // Выдать
    const handoverBtn = root.findByProps({ testID: 'btn-handover-ord-item-1' });
    expect(handoverBtn.props.className).toContain('min-h-[48px]');
    act(() => {
      handoverBtn.props.onPress();
    });
    expect(onHandover).toHaveBeenCalled();
  });

  it('для выданного (delivered) заказа показывает плашку "Заказ передан клиенту"', () => {
    const deliveredCard: CalendarOrderCard = {
      ...baseCard,
      status: 'delivered',
      isFullyPaid: true,
      remainingBalanceRub: 0,
      urgencyLevel: 'normal',
    };

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<OrderCardItem card={deliveredCard} />);
    });

    const text = extractText(renderer.root);
    expect(text).toContain('Заказ передан клиенту');
    expect(text).toContain('Оплачен 100%');
    expect(() => renderer.root.findByProps({ testID: 'btn-handover-ord-item-1' })).toThrow();
  });

  it('не содержит запрещённого чистого черного цвета #000000', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<OrderCardItem card={baseCard} />);
    });

    const json = JSON.stringify(renderer.toJSON());
    expect(json).not.toContain('#000000');
  });
});
