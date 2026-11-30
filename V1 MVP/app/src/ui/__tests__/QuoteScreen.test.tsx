import QuoteScreen from '@/../app/quote/[orderId]';
import * as quoteRendererModule from '@/core/services/quote-renderer';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Linking, Share } from 'react-native';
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

function findColorsInStyles(node: ReactTestRenderer.ReactTestInstance): string[] {
  const colors: string[] = [];
  if (node.props?.style) {
    const styleObj = Array.isArray(node.props.style)
      ? Object.assign({}, ...node.props.style.filter(Boolean))
      : node.props.style;

    if (styleObj.color) colors.push(String(styleObj.color).toLowerCase());
    if (styleObj.backgroundColor) colors.push(String(styleObj.backgroundColor).toLowerCase());
    if (styleObj.borderColor) colors.push(String(styleObj.borderColor).toLowerCase());
  }

  for (const child of node.children) {
    if (child && typeof child === 'object' && 'props' in child) {
      colors.push(...findColorsInStyles(child as ReactTestRenderer.ReactTestInstance));
    }
  }
  return colors;
}

describe('QuoteScreen (/quote/[orderId]) - Variant 1 Native Share Sheet & Graphic Quote (VF-009, VF-010)', () => {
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
    expect(allText).toContain('Торт «Малиновый шифон»');
    expect(allText).toContain('±150');
    expect(allText).toContain('Согласованная цена:');
    expect(allText).toContain('Задаток (50%):');
    expect(allText).toMatch(/Оплата задатка.*через СБП/);

    const qrContainer = renderer.root.findByProps({ testID: 'sbp-qrcode-container' });
    expect(qrContainer).toBeDefined();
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

  it('отображает интерактивный превью-контейнер и свитчер тем оформления карточки (VF-009)', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const previewViewport = renderer.root.findByProps({ testID: 'quote-preview-viewport' });
    expect(previewViewport).toBeDefined();

    const lightToggle = renderer.root.findByProps({ testID: 'theme-toggle-light' });
    const darkToggle = renderer.root.findByProps({ testID: 'theme-toggle-dark' });

    expect(lightToggle).toBeDefined();
    expect(darkToggle).toBeDefined();

    act(() => {
      darkToggle.props.onPress();
    });

    act(() => {
      lightToggle.props.onPress();
    });
  });

  it('открывает и закрывает полноэкранный режим детального просмотра карточки 4:5', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const zoomButton = renderer.root.findByProps({ testID: 'zoom-card-button' });
    expect(zoomButton).toBeDefined();

    act(() => {
      zoomButton.props.onPress();
    });

    const closeButton = renderer.root.findByProps({ testID: 'close-zoom-modal-button' });
    expect(closeButton).toBeDefined();

    act(() => {
      closeButton.props.onPress();
    });
  });

  it('вызывает нативный Share.share при нажатии на кнопку отправки текстовой сметы', async () => {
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
        message: expect.stringMatching(
          /Задаток \(50%\): 1[\s\u00A0]975[\s\u00A0]₽ \(СБП без комиссии\)/,
        ),
      }),
      expect.objectContaining({
        dialogTitle: 'Отправить смету заказа клиенту',
      }),
    );
  });

  it('вызывает exportQuoteImageAndShare при нажатии на кнопку отправки графической PNG-сметы', async () => {
    const exportSpy = vi
      .spyOn(quoteRendererModule, 'exportQuoteImageAndShare')
      .mockResolvedValueOnce({
        fileUri: 'file:///tmp/quote-ord-777.png',
        renderTimeMs: 120,
        sharedSuccessfully: true,
      });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const pngButton = renderer.root.findByProps({ testID: 'send-quote-png-button' });
    expect(pngButton).toBeTruthy();

    await act(async () => {
      pngButton.props.onPress();
    });

    expect(exportSpy).toHaveBeenCalledTimes(1);
    expect(exportSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        orderNumber: 'ORD-777',
        clientName: 'Клиент',
        shareMessageText: expect.stringContaining('Смета к заказу #ORD-777'),
      }),
    );
  });

  it('не отображает кнопку самооплаты в банке кондитера (кондитер формирует смету для клиента)', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const openBankButtons = renderer.root.findAllByProps({ testID: 'open-bank-app-button' });
    expect(openBankButtons).toHaveLength(0);

    const allText = extractAllText(renderer.root).join(' ');
    expect(allText).not.toContain('Открыть в приложении банка');
    expect(allText).not.toContain(
      'Нажмите кнопку для открытия в установленном банке или отсканируйте QR через банковское приложение',
    );
  });

  it('открывает шторку шеринга сметы с кнопками WhatsApp, Telegram, SMS и копирования', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    // Эмулируем веб-платформу и вызов текстового шеринга без navigator.share
    const sendButton = renderer.root.findByProps({ testID: 'send-quote-button' });
    expect(sendButton).toBeTruthy();

    await act(async () => {
      sendButton.props.onPress();
    });

    // Проверяем наличие опций мессенджеров
    const waBtn = renderer.root.findByProps({ testID: 'share-whatsapp-button' });
    const tgBtn = renderer.root.findByProps({ testID: 'share-telegram-button' });
    const maxBtn = renderer.root.findByProps({ testID: 'share-max-button' });
    const smsBtn = renderer.root.findByProps({ testID: 'share-sms-button' });
    const copyBtn = renderer.root.findByProps({ testID: 'share-copy-text-button' });
    const closeShareBtn = renderer.root.findByProps({ testID: 'close-share-sheet-button' });

    expect(waBtn).toBeDefined();
    expect(tgBtn).toBeDefined();
    expect(maxBtn).toBeDefined();
    expect(smsBtn).toBeDefined();
    expect(copyBtn).toBeDefined();
    expect(closeShareBtn).toBeDefined();

    act(() => {
      waBtn.props.onPress();
      tgBtn.props.onPress();
      maxBtn.props.onPress();
      smsBtn.props.onPress();
      copyBtn.props.onPress();
      closeShareBtn.props.onPress();
    });
  });

  it('строго соблюдает дизайн-систему Serene UI и запрет чистого черного цвета #000000', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const colors = findColorsInStyles(renderer.root);
    expect(colors).not.toContain('#000000');
    expect(colors).not.toContain('rgb(0, 0, 0)');
    expect(colors).not.toContain('rgba(0, 0, 0, 1)');
  });

  it('использует переданный весовой буфер (10 г для пирожных или 200 г для ярусного торта) вместо захардкоженных 150 г', async () => {
    vi.mocked(useLocalSearchParams).mockReturnValue({
      orderId: 'order-draft',
      weightBufferG: '200',
      baseWeightKg: '4.0',
      diameterCm: '24',
      agreedPrice: '9500',
      dessertTitle: 'Ярусный медовик',
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const allText = extractAllText(renderer.root).join(' ');
    expect(allText).toContain('Ярусный медовик (4 кг)');
    expect(allText).toContain('±200 г без доплаты');
    expect(allText).not.toContain('±150 г');

    // Проверяем допуск ±10 г для пирожных/капкейков
    vi.mocked(useLocalSearchParams).mockReturnValue({
      orderId: 'order-draft',
      weightBufferG: '10',
      baseWeightKg: '0.6',
      agreedPrice: '2550',
      dessertTitle: 'Набор капкейков',
    });

    await act(async () => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });
    const pastryText = extractAllText(renderer.root).join(' ');
    expect(pastryText).toContain('±10 г без доплаты');
  });
});
