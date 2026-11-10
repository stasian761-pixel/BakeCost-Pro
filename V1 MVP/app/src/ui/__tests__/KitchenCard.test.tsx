import { fireEvent, render } from '@/test/test-utils';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Text } from 'react-native';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KitchenCard } from '../KitchenCard';

describe('KitchenCard Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('рендерит статичную карточку со скруглением и рамкой', () => {
    const { getByText, getByTestId } = render(
      <KitchenCard testID="static-card">
        <Text>Статичная инфо-карточка</Text>
      </KitchenCard>,
    );

    expect(getByText('Статичная инфо-карточка')).toBeTruthy();
    const card = getByTestId('static-card');
    expect(card.props.className).toContain('rounded-2xl');
    expect(card.props.className).toContain('bg-kitchen-surface');
  });

  it('обрабатывает нажатие и вызывает Haptics.impactAsync при наличии onPress', () => {
    const onPressMock = vi.fn();
    const { getByTestId } = render(
      <KitchenCard testID="pressable-card" onPress={onPressMock}>
        <Text>Кликабельная карточка</Text>
      </KitchenCard>,
    );

    const card = getByTestId('pressable-card');
    expect(card.props.accessibilityRole).toBe('button');
    expect(card.props.className).toContain('min-h-[48px]');

    fireEvent.press(card);

    expect(onPressMock).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  });
});
