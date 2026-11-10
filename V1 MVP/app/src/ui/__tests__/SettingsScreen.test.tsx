import SettingsScreen from '@/../app/(tabs)/settings';
import { useBakerySettingsStore } from '@/core/store/settings-store';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('SettingsScreen Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBakerySettingsStore.setState({
      settings: {
        id: 'settings_default',
        userId: 'local_user',
        bakeryName: 'Моя Кондитерская',
        laborHourlyRateRub: 450,
        defaultTaxRatePercent: 4,
        kitchenOverheadPercent: 8,
        defaultMarginPercent: 50,
        defaultPackagingCostRub: 280,
        currency: 'RUB',
        enableKeepAwake: true,
        sbpPhone: null,
        sbpBankName: null,
        sbpRecipientName: null,
        bankAccount: null,
        bankBic: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      isLoading: false,
    });
  });

  it('рендерит разделы настроек без упоминания названий баз данных', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<SettingsScreen />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    // Заголовки и названия параметров
    expect(textValues).toContain('Настройки');
    expect(textValues).toContain('Финансы');
    expect(textValues).toContain('Стоимость часа');
    expect(textValues).toContain('100% Офлайн');

    // Проверяем, что нет технических названий СУБД для пользователя
    expect(textValues.some((t) => t.includes('SQLite'))).toBe(false);
  });

  it('отображает модальное окно с нейтральным кулинарным описанием', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<SettingsScreen />);
    });

    const pressable = renderer.root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        typeof node.props.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.includes('Стоимость часа'),
    );

    await act(async () => {
      pressable.props.onPress();
    });

    const allText = renderer.root
      .findAll((node) => (node.type as unknown) === 'Text')
      .map((node) => {
        const c = node.props.children;
        if (Array.isArray(c)) {
          return c.filter((x) => typeof x === 'string').join(' ');
        }
        return typeof c === 'string' ? c : '';
      })
      .filter(Boolean);

    expect(allText).toContain('Стоимость часа работы');
    expect(allText).toContain('Базовые параметры расчета себестоимости');
    expect(allText.some((t) => t.includes('bakery_settings'))).toBe(false);
  });
});
