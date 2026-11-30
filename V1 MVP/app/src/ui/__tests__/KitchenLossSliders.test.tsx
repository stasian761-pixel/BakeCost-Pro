import { KitchenLossSliders } from '@/ui/KitchenLossSliders';
import { NBSP } from '@/utils/currency';
import * as Haptics from 'expo-haptics';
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

describe('KitchenLossSliders (VF-004: Кулинарные потери и пресеты категорий)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('рендерит пресеты категорий с тач-таргетами >= 48dp и корректный расчёт потерь', async () => {
    const onBakeLossChange = vi.fn();
    const onTrimLossChange = vi.fn();
    const onSelectCategoryPreset = vi.fn();

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <KitchenLossSliders
          bakeLossPct={10}
          trimLossPct={12}
          rawCostRub={220}
          rawBatchWeightGrams={700}
          category="sponge"
          onBakeLossChange={onBakeLossChange}
          onTrimLossChange={onTrimLossChange}
          onSelectCategoryPreset={onSelectCategoryPreset}
        />,
      );
    });

    const root = renderer.root;
    const textValues = extractAllText(root);

    expect(textValues).toContain('Кулинарные потери выпечки');
    expect(textValues).toContain('Упёк в печи (влагопотери)');
    expect(textValues).toContain('Срезка купола и боков бисквита');
    expect(textValues).toContain('Полезный бисквит:');
    expect(textValues.join('')).toContain(
      'Потери влаги для кремов и начинок настраиваются в карточке заготовки',
    );
    expect(textValues.join('')).toContain(`+57.77${NBSP}₽`);

    const spongeBtn = root.find((node) => node.props.testID === 'loss-preset-sponge');
    const noBakeBtn = root.find((node) => node.props.testID === 'loss-preset-cream');
    expect(spongeBtn.props.className).toContain('min-h-[48px]');
    expect(noBakeBtn.props.className).toContain('min-h-[48px]');
    expect(extractAllText(noBakeBtn).join('')).toContain('Без выпечки');

    await act(async () => {
      noBakeBtn.props.onPress();
    });

    expect(Haptics.impactAsync).toHaveBeenCalled();
    expect(onSelectCategoryPreset).toHaveBeenCalledWith('cream', {
      bakeLossPct: 0,
      trimLossPct: 0,
    });
  });

  it('вызывает onBakeLossChange и Haptics при изменении слайдера упёка', async () => {
    const onBakeLossChange = vi.fn();
    const onTrimLossChange = vi.fn();

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <KitchenLossSliders
          bakeLossPct={0}
          trimLossPct={0}
          rawCostRub={500}
          rawBatchWeightGrams={1000}
          category="cream"
          onBakeLossChange={onBakeLossChange}
          onTrimLossChange={onTrimLossChange}
        />,
      );
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    expect(allTextNodes.map((n) => n.props.children as string)).toContain('Полезный выход:');

    const bakeSlider = root.find(
      (node) => node.props.accessibilityLabel === 'Слайдер упёка в печи',
    );
    await act(async () => {
      bakeSlider.props.onValueChange(15);
      bakeSlider.props.onSlidingComplete(15);
    });

    expect(onBakeLossChange).toHaveBeenCalledWith(15);
    expect(Haptics.impactAsync).toHaveBeenCalled();
  });
});
