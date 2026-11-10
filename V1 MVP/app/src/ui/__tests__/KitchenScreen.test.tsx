import { render } from '@/test/test-utils';
import * as KeepAwake from 'expo-keep-awake';
import React from 'react';
import { Platform, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KitchenScreen } from '../KitchenScreen';

describe('KitchenScreen Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('рендерит дочерние элементы и применяет фон кухни #F9FAFB', () => {
    const { getByText, getByTestId } = render(
      <KitchenScreen testID="kitchen-screen">
        <Text>Содержимое экрана</Text>
      </KitchenScreen>,
    );

    expect(getByText('Содержимое экрана')).toBeTruthy();
    const screen = getByTestId('kitchen-screen');
    expect(screen.props.className).toContain('bg-kitchen-bg');
  });

  it('автоматически активирует Keep-Awake при монтировании и деактивирует при размонтировании', () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <KitchenScreen keepAwake>
          <Text>Готовка на кухне</Text>
        </KitchenScreen>,
      );
    });

    expect(KeepAwake.activateKeepAwakeAsync).toHaveBeenCalledWith('KITCHEN_ACTIVE_SCREEN');

    act(() => {
      renderer.unmount();
    });

    expect(KeepAwake.deactivateKeepAwake).toHaveBeenCalledWith('KITCHEN_ACTIVE_SCREEN');
  });

  it('не активирует Keep-Awake, если флаг keepAwake равен false', () => {
    render(
      <KitchenScreen keepAwake={false}>
        <Text>Обычный экран</Text>
      </KitchenScreen>,
    );

    expect(KeepAwake.activateKeepAwakeAsync).not.toHaveBeenCalled();
  });

  it('не активирует Keep-Awake на платформе Web во избежание ошибок WakeLock', () => {
    const originalOS = Platform.OS;
    try {
      (Platform as { OS: string }).OS = 'web';
      render(
        <KitchenScreen keepAwake>
          <Text>Веб-версия кухни</Text>
        </KitchenScreen>,
      );

      expect(KeepAwake.activateKeepAwakeAsync).not.toHaveBeenCalled();
    } finally {
      (Platform as { OS: string }).OS = originalOS;
    }
  });
});
