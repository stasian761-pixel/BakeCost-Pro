import CalculatorScreen from '@/../app/(tabs)/calculator';
import { NBSP } from '@/utils/currency';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { describe, expect, it } from 'vitest';

describe('CalculatorScreen (Экран калькулятора десерта, Этап 3)', () => {
  it('рендерит заголовок и карточку десерта', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    expect(textValues).toContain('Калькулятор десерта');
    expect(textValues).toContain('Расчет себестоимости');
  });

  it('использует неразрывный пробел в метке маржи "(маржа 50%):" и гарантирует защиту от разрыва', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const marginLabelNode = root.find(
      (node) =>
        (node.type as unknown as string) === 'Text' &&
        Array.isArray(node.props.children) &&
        node.props.children.join('').includes('Цена продажи'),
    );

    expect(marginLabelNode).toBeDefined();
    const joinedText = (marginLabelNode.props.children as string[]).join('');
    expect(joinedText).toBe(`Цена продажи (маржа${NBSP}50%):`);
    // Проверяем, что внутри скобок нет обычного пробела
    expect(joinedText).not.toContain('(маржа 50%):');
  });

  it('форматирует все цены с неразрывными пробелами и без отрыва символа ₽ по формуле VF-006', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    // Проверяем наличие сумм с NBSP
    expect(textValues).toContain(`780.50${NBSP}₽`);
    expect(textValues).toContain(`280.00${NBSP}₽`);
    expect(textValues).toContain(`1${NBSP}575.00${NBSP}₽`);
    expect(textValues).toContain(`2${NBSP}635.50${NBSP}₽`);
    expect(textValues).toContain(`5${NBSP}750.00${NBSP}₽`);

    // Ни одна сумма не должна содержать оторванный ₽ с обычным пробелом
    for (const text of textValues) {
      if (text.includes('₽')) {
        expect(text).not.toContain(' ₽');
        expect(text).toContain(`${NBSP}₽`);
      }
    }
  });

  it('контейнеры сумм защищены от сжатия через flexShrink: 0', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const priceTextNode = root.find(
      (node) =>
        (node.type as unknown as string) === 'Text' &&
        node.props.children === `5${NBSP}750.00${NBSP}₽`,
    );

    expect(priceTextNode).toBeDefined();
    // Ищем ближайший View-контейнер с flexShrink
    let current = priceTextNode.parent;
    while (current && (!current.props.style || current.props.style.flexShrink === undefined)) {
      current = current.parent;
    }
    expect(current).toBeDefined();
    expect(current?.props.style).toEqual(expect.objectContaining({ flexShrink: 0 }));
  });

  it('отображает кулинарные потери (VF-004), пресеты упаковки (VF-005) и чистую прибыль в Sticky Footer (VF-006)', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    // VF-004: Кулинарные потери
    expect(textValues).toContain('Кулинарные потери выпечки');
    expect(textValues).toContain('Упёк в печи (влагопотери)');
    expect(textValues).toContain('Срезка купола и боков бисквита');

    // VF-005: Пресеты упаковки
    expect(textValues).toContain('Упаковка и тара');

    // VF-006: Чистый доход «В карман» в Sticky Footer
    expect(textValues).toContain('В карман (чистая прибыль):');
    expect(textValues).toContain(`4${NBSP}459.50${NBSP}₽`);
  });

  it('содержит кнопки "Назад" и "Сохранить", по нажатию на "Сохранить" отображается подтверждение', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<CalculatorScreen />);
    });

    const root = renderer.root;

    // Проверяем наличие кнопки Назад
    const backBtn = root.find(
      (node) =>
        (node.type as unknown as string) === 'Pressable' &&
        node.props.accessibilityLabel === 'Назад',
    );
    expect(backBtn).toBeDefined();

    // Проверяем наличие кнопок Сохранить
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);
    expect(textValues).toContain('Сохранить');

    // Нажимаем Сохранить
    const saveHeaderBtn = root.find(
      (node) =>
        (node.type as unknown as string) === 'Pressable' &&
        node.props.accessibilityLabel === 'Сохранить расчет',
    );
    expect(saveHeaderBtn).toBeDefined();

    await act(async () => {
      saveHeaderBtn.props.onPress();
    });

    const updatedTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const updatedTexts = updatedTextNodes.map((n) => n.props.children as string);
    expect(updatedTexts).toContain('Расчет десерта успешно сохранен!');
  });
});
