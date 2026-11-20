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
    expect(allText).toContain('Торт Сникерс');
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
        clientName: 'Екатерина',
        shareMessageText: expect.stringContaining('Смета к заказу #ORD-777'),
      }),
    );
  });

  it('открывает окно СБП (скриншот 5) при нажатии кнопки «Открыть в приложении банка»', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const openBankBtn = renderer.root.findByProps({ testID: 'open-bank-app-button' });
    expect(openBankBtn).toBeTruthy();

    await act(async () => {
      openBankBtn.props.onPress();
    });

    const closeBankBtn = renderer.root.findByProps({ testID: 'close-bank-picker-button' });
    expect(closeBankBtn).toBeDefined();

    const allText = extractAllText(renderer.root).join(' ');
    expect(allText).toContain('Выберите банк для подтверждения оплаты');
    expect(allText).toContain('Альфа-Банк');
    expect(allText).toContain('Сбербанк');
    expect(allText).toContain('Тинькофф (Т-Банк)');
  });

  it('открывает фоллбэк-модалку выбора банка с кнопками копирования номера и суммы', async () => {
    vi.spyOn(Linking, 'canOpenURL').mockResolvedValue(false as never);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const openBankBtn = renderer.root.findByProps({ testID: 'open-bank-app-button' });
    await act(async () => {
      openBankBtn.props.onPress();
    });

    const copyPhoneBtn = renderer.root.findByProps({ testID: 'copy-phone-button' });
    const copyAmountBtn = renderer.root.findByProps({ testID: 'copy-amount-button' });
    const closeBankBtn = renderer.root.findByProps({ testID: 'close-bank-picker-button' });

    expect(copyPhoneBtn).toBeDefined();
    expect(copyAmountBtn).toBeDefined();
    expect(closeBankBtn).toBeDefined();

    await act(async () => {
      copyPhoneBtn.props.onPress();
      copyAmountBtn.props.onPress();
      closeBankBtn.props.onPress();
    });
  });

  it('разворачивает выбранный банк и отображает кнопки прямого запуска и веб-банка', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteScreen />);
    });

    const openBankBtn = renderer.root.findByProps({ testID: 'open-bank-app-button' });
    await act(async () => {
      openBankBtn.props.onPress();
    });

    // Находим первый банк (Альфа-Банк)
    const allPressables = renderer.root.findAllByType('Pressable' as never);
    const alfaPressable = allPressables.find(
      (p) => p.props.accessibilityLabel && String(p.props.accessibilityLabel).includes('Альфа-Банк'),
    );
    expect(alfaPressable).toBeDefined();

    await act(async () => {
      alfaPressable?.props.onPress();
    });

    // После клика отображаются кнопки прямого запуска и веб-банка
    const launchDirectBtn = renderer.root.findByProps({ testID: 'launch-Альфа-Банк-direct' });
    const openWebBtn = renderer.root.findByProps({ testID: 'open-Альфа-Банк-web' });

    expect(launchDirectBtn).toBeDefined();
    expect(openWebBtn).toBeDefined();

    act(() => {
      launchDirectBtn.props.onPress();
      openWebBtn.props.onPress();
    });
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
});
