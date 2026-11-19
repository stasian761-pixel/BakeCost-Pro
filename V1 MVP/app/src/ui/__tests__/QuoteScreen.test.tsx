import QuoteScreen from '@/../app/quote/[orderId]';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Share } from 'react-native';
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

describe('QuoteScreen (/quote/[orderId]) - Variant 1 Native Share Sheet', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useLocalSearchParams).mockReturnValue({ orderId: 'ORD-777' });
    vi.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction });
  });

  it('отображает заголовок сметы, весовой буфер и блок задатка 50%', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const allText = extractAllText(renderer.root).join(' ');
    expect(allText).toContain('Смета к заказу:');
    expect(allText).toContain('ORD-777');
    expect(allText).toContain('Торт Сникерс');
    expect(allText).toContain('±150');
    expect(allText).toContain('Согласованная цена:');
    expect(allText).toContain('Задаток (50%):');
    expect(allText).toContain('Оплата задатка через СБП');
  });

  it('отображает главную кнопку «Отправить смету» и поясняющую подпись о системной шторке', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const allText = extractAllText(renderer.root).join(' ');
    expect(allText).toContain('Отправить смету');
    expect(allText).toContain('Открывает системную шторку выбора любого мессенджера или Email');
  });

  it('вызывает нативный Share.share при нажатии на кнопку отправки сметы', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const sendButton = renderer.root.findByProps({ testID: 'send-quote-button' });
    expect(sendButton).toBeTruthy();

    await act(async () => {
      sendButton.props.onPress();
    });

    expect(Share.share).toHaveBeenCalledTimes(1);
    expect(Share.share).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Смета к заказу #ORD-777',
        message: expect.stringContaining('Задаток (50%): 1 975 ₽ (СБП без комиссии)'),
      }),
      expect.objectContaining({
        dialogTitle: 'Отправить смету заказа клиенту',
      }),
    );
  });
});
