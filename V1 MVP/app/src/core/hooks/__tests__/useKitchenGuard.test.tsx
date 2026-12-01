import { KITCHEN_GUARD_TAG, useKitchenGuard } from '@/core/hooks/useKitchenGuard';
import { useBakerySettingsStore } from '@/core/store/settings-store';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import React from 'react';
import { AppState, type AppStateStatus, View } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

function TestGuardComponent({ isProduction = true }: { isProduction?: boolean }) {
  useKitchenGuard(isProduction);
  return <View testID="test-guard-node" />;
}

describe('useKitchenGuard (VF-012: Kitchen Guard Screen Wake Lock)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBakerySettingsStore.setState({
      settings: {
        id: 'default',
        userId: 'local_user',
        bakeryName: 'Моя Кондитерская',
        chefName: 'Шеф',
        laborHourlyRateRub: 400,
        defaultTaxRatePercent: 4,
        kitchenOverheadPercent: 5,
        defaultMarginPercent: 50,
        defaultPackagingCostRub: 280,
        sbpPhone: null,
        sbpBankName: null,
        sbpRecipientName: null,
        bankAccount: null,
        bankBic: null,
        sbpPaymentUrl: null,
        currency: 'RUB',
        enableKeepAwake: true,
        createdAt: '2026-10-15T12:00:00.000Z',
        updatedAt: '2026-10-15T12:00:00.000Z',
      },
    });
  });

  it('активирует wake lock при входе на рабочий экран кухни с включенной настройкой', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<TestGuardComponent isProduction={true} />);
    });

    expect(activateKeepAwakeAsync).toHaveBeenCalledWith(KITCHEN_GUARD_TAG);
    renderer.unmount();
  });

  it('НЕ активирует wake lock, если настройка enableKeepAwake отключена в настройках', () => {
    useBakerySettingsStore.setState({
      settings: {
        ...useBakerySettingsStore.getState().settings!,
        enableKeepAwake: false,
      },
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<TestGuardComponent isProduction={true} />);
    });

    expect(activateKeepAwakeAsync).not.toHaveBeenCalled();
    expect(deactivateKeepAwake).toHaveBeenCalledWith(KITCHEN_GUARD_TAG);
    renderer.unmount();
  });

  it('НЕ активирует wake lock на пассивных экранах (isProduction = false)', () => {
    vi.clearAllMocks();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<TestGuardComponent isProduction={false} />);
    });

    expect(activateKeepAwakeAsync).not.toHaveBeenCalled();
    expect(deactivateKeepAwake).toHaveBeenCalledWith(KITCHEN_GUARD_TAG);
    renderer.unmount();
  });

  it('автоматически освобождает wake lock при уходе в фон и возобновляет при возврате', () => {
    let appStateListener: ((state: AppStateStatus) => void) | undefined;
    vi.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
      appStateListener = listener as (state: AppStateStatus) => void;
      return { remove: vi.fn() };
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<TestGuardComponent isProduction={true} />);
    });

    expect(activateKeepAwakeAsync).toHaveBeenCalledWith(KITCHEN_GUARD_TAG);

    // Приложение уходит в фон
    act(() => {
      appStateListener?.('background');
    });
    expect(deactivateKeepAwake).toHaveBeenCalledWith(KITCHEN_GUARD_TAG);

    // Приложение возвращается в активный режим
    act(() => {
      appStateListener?.('active');
    });
    expect(activateKeepAwakeAsync).toHaveBeenCalledTimes(2);

    // Размонтирование компонента
    act(() => {
      renderer.unmount();
    });
    expect(deactivateKeepAwake).toHaveBeenCalled();
  });
});
