import { getAllPackagingPresets } from '@/core/services/packaging-bundles';
import { PackagingBundleSelector } from '@/ui/PackagingBundleSelector';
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

describe('PackagingBundleSelector (VF-005: Упаковка и тара)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('рендерит пресеты с тач-таргетами >= 48dp и переключает выбранный пресет с Haptics', async () => {
    const onSelectPreset = vi.fn();
    const onToggleItem = vi.fn();

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <PackagingBundleSelector
          presets={getAllPackagingPresets()}
          selectedPresetId="standard_cake_d24"
          activeItemIds={['p_box_d24', 'p_base_d24', 'p_ribbon', 'p_bag', 'p_sticker']}
          onSelectPreset={onSelectPreset}
          onToggleItem={onToggleItem}
        />,
      );
    });

    const root = renderer.root;
    const textJoined = extractAllText(root).join(' ');
    expect(textJoined).toContain('Упаковка и тара');
    expect(textJoined).toContain(`280${NBSP}₽`);

    const bentoChip = root.find((n) => n.props.testID === 'packaging-preset-bento_cake');
    expect(bentoChip.props.className).toContain('min-h-[48px]');

    await act(async () => {
      bentoChip.props.onPress();
    });

    expect(Haptics.impactAsync).toHaveBeenCalled();
    expect(onSelectPreset).toHaveBeenCalledWith('bento_cake');
  });

  it('раскрывает аккордеон состава, переключает элементы чеклиста и добавляет свой расходник', async () => {
    const onSelectPreset = vi.fn();
    const onToggleItem = vi.fn();
    const onAddCustomItem = vi.fn();

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <PackagingBundleSelector
          presets={getAllPackagingPresets()}
          selectedPresetId="standard_cake_d24"
          activeItemIds={['p_box_d24', 'p_base_d24', 'p_ribbon', 'p_bag', 'p_sticker']}
          onSelectPreset={onSelectPreset}
          onToggleItem={onToggleItem}
          onAddCustomItem={onAddCustomItem}
        />,
      );
    });

    const root = renderer.root;
    const accordionBtn = root.find(
      (n) => n.props.accessibilityLabel === 'Состав комплекта упаковки',
    );
    expect(accordionBtn.props.className).toContain('min-h-[48px]');

    await act(async () => {
      accordionBtn.props.onPress();
    });

    const bagRow = root.find((n) => n.props.testID === 'packaging-item-p_bag');
    expect(bagRow.props.className).toContain('min-h-[48px]');
    await act(async () => {
      bagRow.props.onPress();
    });
    expect(onToggleItem).toHaveBeenCalledWith('p_bag');

    const toggleFormBtn = root.find((n) => n.props.testID === 'add-custom-packaging-toggle');
    await act(async () => {
      toggleFormBtn.props.onPress();
    });

    const nameInput = root.find(
      (n) => n.props.accessibilityLabel === 'Название расходника упаковки',
    );
    const priceInput = root.find((n) => n.props.accessibilityLabel === 'Цена расходника упаковки');
    const submitBtn = root.find((n) => n.props.testID === 'submit-custom-packaging-item');

    await act(async () => {
      nameInput.props.onChangeText('Акриловый топпер');
      priceInput.props.onChangeText('150');
    });
    await act(async () => {
      submitBtn.props.onPress();
    });

    expect(onAddCustomItem).toHaveBeenCalledWith('Акриловый топпер', 150);
  });
});
