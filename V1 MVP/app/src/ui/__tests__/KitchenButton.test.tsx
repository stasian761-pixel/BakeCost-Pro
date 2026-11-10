import { fireEvent, render } from '@/test/test-utils';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KitchenButton } from '../KitchenButton';

describe('KitchenButton Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('отображает переданный заголовок кнопки', () => {
    const { getByText } = render(
      <KitchenButton title="Посчитать себестоимость" onPress={() => {}} />,
    );

    expect(getByText('Посчитать себестоимость')).toBeTruthy();
  });

  it('вызывает onPress и Haptics.impactAsync при нажатии', () => {
    const onPressMock = vi.fn();
    const { getByRole } = render(<KitchenButton title="Главное действие" onPress={onPressMock} />);

    const button = getByRole('button');
    fireEvent.press(button);

    expect(onPressMock).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Medium);
  });

  it('не вызывает onPress и Haptics в состоянии disabled', () => {
    const onPressMock = vi.fn();
    const { getByRole } = render(
      <KitchenButton title="Недоступная кнопка" onPress={onPressMock} disabled />,
    );

    const button = getByRole('button');
    fireEvent.press(button);

    expect(onPressMock).not.toHaveBeenCalled();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });

  it('отображает ActivityIndicator и блокирует нажатия в состоянии loading', () => {
    const onPressMock = vi.fn();
    const { getByTestId, queryByText } = render(
      <KitchenButton testID="submit-btn" title="Сохранить" onPress={onPressMock} loading />,
    );

    expect(getByTestId('submit-btn-loading')).toBeTruthy();
    expect(queryByText('Сохранить')).toBeNull();

    const button = getByTestId('submit-btn');
    fireEvent.press(button);

    expect(onPressMock).not.toHaveBeenCalled();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });

  it('соблюдает стандарт Kitchen UI: size="base" >= 48dp', () => {
    const { getByTestId } = render(
      <KitchenButton testID="base-button" title="Второстепенная" size="base" onPress={() => {}} />,
    );

    const button = getByTestId('base-button');
    const className = button.props.className;

    expect(className).toContain('min-h-[48px]');
    expect(className).toContain('min-w-[48px]');
  });

  it('соблюдает стандарт Kitchen UI: size="large" (CTA) >= 56dp', () => {
    const { getByTestId } = render(
      <KitchenButton testID="cta-button" title="CTA Кнопка" size="large" onPress={() => {}} />,
    );

    const button = getByTestId('cta-button');
    const className = button.props.className;

    expect(className).toContain('min-h-[56px]');
    expect(className).toContain('min-w-[56px]');
  });

  it('содержит корректные accessibility-атрибуты', () => {
    const { getByRole } = render(
      <KitchenButton title="Удалить десерт" variant="danger" onPress={() => {}} />,
    );

    const button = getByRole('button');
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityLabel).toBe('Удалить десерт');
  });
});
