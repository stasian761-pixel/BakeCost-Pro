import { QuoteCardView } from '@/ui/QuoteCardView';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { describe, expect, it } from 'vitest';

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

describe('QuoteCardView component (VF-009)', () => {
  const baseProps = {
    bakeryName: 'Sweet Dreams',
    orderNumber: 'ORD-042',
    clientName: 'Екатерина В.',
    dessertTitle: 'Торт Сникерс с арахисом',
    baseWeightKg: 2.0,
    weightBufferG: 150,
    diameterCm: 18,
    flavorDescription: 'Шоколадный бисквит, крем-чиз, соленая карамель и дробленый арахис',
    dueDateFormatted: '28 сентября 2026, 15:00',
    totalPriceRub: 3950,
    depositRub: 1975,
    sbpQrString: 'sbp://pay?phone=+79991234567&amount=1975.00',
  };

  it('корректно рендерит все ключевые блоки спецификации заказа', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteCardView {...baseProps} />);
    });

    const root = renderer.root;
    const allText = extractAllText(root).join(' ');

    // 1. Шапка кондитерской
    expect(allText).toContain('SWEET DREAMS');
    expect(allText).toContain('СПЕЦИФИКАЦИЯ ЗАКАЗА #ORD-042');

    // 2. Параметры клиента и выдачи
    expect(allText).toContain('Заказчик:');
    expect(allText).toContain('Екатерина В.');
    expect(allText).toContain('Выдача:');
    expect(allText).toContain('28 сентября 2026, 15:00');

    // 3. Весовой допуск и диаметр формы
    expect(allText).toContain('Вес:');
    expect(allText).toContain('2');
    expect(allText).toContain('±150');
    expect(allText).toContain('Форма:');
    expect(allText).toContain('Ø 18');

    // 4. Описание начинки
    expect(allText).toContain('НАЧИНКА И СОСТАВ:');
    expect(allText).toContain('Шоколадный бисквит, крем-чиз');

    // 5. Памятка по перевозке на полу авто
    expect(allText).toContain('Перевозить строго на горизонтальном полу автомобиля');
    expect(allText).toContain('Хранить в холодильнике при температуре +2...+5°C');

    // 6. Финансовый блок и задаток 50%
    expect(allText).toContain('ИТОГО К ОПЛАТЕ:');
    expect(allText).toContain('ЗАДАТОК 50%:');
    expect(allText).toContain('Остаток при получении:');

    // 7. QR-код СБП
    const qrNode = root.findByProps({ testID: 'qrcode-svg' });
    expect(qrNode).toBeDefined();
    expect(qrNode.props.value).toBe('sbp://pay?phone=+79991234567&amount=1975.00');
    expect(qrNode.props.size).toBe(190);
  });

  it('имеет строго фиксированные габариты 1080x1350 px (формат 4:5)', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<QuoteCardView {...baseProps} />);
    });

    const container = renderer.root.findByProps({ testID: 'quote-card-view' });
    const flattened = Object.assign({}, ...[].concat(container.props.style).filter(Boolean));

    expect(flattened.width).toBe(1080);
    expect(flattened.height).toBe(1350);
    expect(container.props.collapsable).toBe(false);
  });

  it('рендерит фото десерта при наличии photoUri и плейсхолдер при отсутствии', () => {
    let rendererWithPhoto!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      rendererWithPhoto = ReactTestRenderer.create(
        <QuoteCardView {...baseProps} photoUri="file:///photos/snickers.jpg" />,
      );
    });

    const imageNode = rendererWithPhoto.root.findByProps({ testID: 'expo-image' });
    expect(imageNode.props.source).toEqual({ uri: 'file:///photos/snickers.jpg' });

    let rendererWithoutPhoto!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      rendererWithoutPhoto = ReactTestRenderer.create(
        <QuoteCardView {...baseProps} photoUri={null} />,
      );
    });

    const textWithout = extractAllText(rendererWithoutPhoto.root).join(' ');
    expect(textWithout).toContain('🎂');
    expect(textWithout).toContain('Торт Сникерс с арахисом');
  });

  it('поддерживает переключение тем «Светлая» и «Темная» без использования чистого черного #000000', () => {
    let lightRenderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      lightRenderer = ReactTestRenderer.create(<QuoteCardView {...baseProps} theme="light" />);
    });

    const lightContainer = lightRenderer.root.findByProps({ testID: 'quote-card-view' });
    const lightStyle = Object.assign({}, ...[].concat(lightContainer.props.style).filter(Boolean));
    expect(lightStyle.backgroundColor).toBe('#FFFFFF');

    const lightColors = findColorsInStyles(lightRenderer.root);
    expect(lightColors).not.toContain('#000000');
    expect(lightColors).not.toContain('rgb(0, 0, 0)');
    expect(lightColors).not.toContain('rgba(0, 0, 0, 1)');

    let darkRenderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      darkRenderer = ReactTestRenderer.create(<QuoteCardView {...baseProps} theme="dark" />);
    });

    const darkContainer = darkRenderer.root.findByProps({ testID: 'quote-card-view' });
    const darkStyle = Object.assign({}, ...[].concat(darkContainer.props.style).filter(Boolean));
    expect(darkStyle.backgroundColor).toBe('#1C1917');

    const darkColors = findColorsInStyles(darkRenderer.root);
    expect(darkColors).not.toContain('#000000');
    expect(darkColors).not.toContain('rgb(0, 0, 0)');
  });
});
