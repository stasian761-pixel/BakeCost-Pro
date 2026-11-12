import RootLayout from '@/../app/_layout';
import Index from '@/../app/index';
import * as bootstrapModule from '@/core/bootstrap/bootstrap-service';
import * as dbClientModule from '@/core/database/client';
import { useBetaAccessStore } from '@/core/store/beta-access-store';
import { useDrizzleStudio } from 'expo-drizzle-studio-plugin';
import { Redirect, Stack } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Platform } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/../global.css', () => ({}));
vi.mock('expo-drizzle-studio-plugin', () => ({
  useDrizzleStudio: vi.fn(),
}));
vi.mock('expo-status-bar', () => ({
  StatusBar: (props: Record<string, unknown>) => React.createElement('StatusBar', props),
}));

describe('RootLayout & Index Entrypoint', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('__DEV__', true);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    useBetaAccessStore.setState({
      status: 'active',
      isActivated: true,
      daysRemaining: 30,
      activatedKey: 'CHEF-2026-01',
      expiresAt: '2026-12-01T00:00:00.000Z',
      warningMessage: null,
      isLoading: false,
      errorMessage: null,
      isWarningDismissed: false,
    });
  });

  afterEach(() => {
    (Platform as { OS: string }).OS = originalOs;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('Index редиректит корневой маршрут на /(tabs)', async () => {
    await act(async () => {
      ReactTestRenderer.create(<Index />);
    });

    expect(Redirect).toHaveBeenCalled();
    const firstCallProps = vi.mocked(Redirect).mock.calls[0]?.[0] as { href?: string };
    expect(firstCallProps.href).toBe('/(tabs)');
  });

  it('RootLayout показывает индикатор загрузки до завершения bootstrap и затем рендерит Stack с 4 маршрутами и BetaAccessGate', async () => {
    let resolveBoot!: (val: bootstrapModule.BootstrapResult) => void;
    const pendingBoot = new Promise<bootstrapModule.BootstrapResult>((resolve) => {
      resolveBoot = resolve;
    });

    const bootSpy = vi.spyOn(bootstrapModule, 'bootstrapApplication').mockReturnValue(pendingBoot);
    const refreshSpy = vi.spyOn(useBetaAccessStore.getState(), 'refreshStatus').mockResolvedValue({
      status: 'active',
      isActivated: true,
      daysRemaining: 30,
      activatedKey: 'CHEF-2026-01',
      expiresAt: '2026-12-01T00:00:00.000Z',
      warningMessage: null,
    });
    const fakeSqlite = { execSync: vi.fn() };
    vi.spyOn(dbClientModule, 'getExpoSqlite').mockReturnValue(
      fakeSqlite as unknown as ReturnType<typeof dbClientModule.getExpoSqlite>,
    );

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<RootLayout />);
    });

    // Пока инициализация не завершена, показывается ActivityIndicator
    const spinner = renderer.root.findByType(ActivityIndicator);
    expect(spinner.props.color).toBe('#C4552D');
    expect(useDrizzleStudio).toHaveBeenCalledWith(fakeSqlite);

    await act(async () => {
      resolveBoot({ isFirstLaunch: true, durationMs: 12 });
      await pendingBoot;
    });

    expect(bootSpy).toHaveBeenCalledTimes(1);
    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(renderer.root.findAllByType(ActivityIndicator)).toHaveLength(0);
    expect(Stack).toHaveBeenCalled();

    const stackProps = vi.mocked(Stack).mock.calls[0]?.[0] as { children?: React.ReactNode };
    const screenNames = React.Children.toArray(stackProps.children)
      .filter((child): child is React.ReactElement<{ name?: string }> =>
        React.isValidElement(child),
      )
      .map((child) => child.props.name);
    expect(screenNames).toEqual(
      expect.arrayContaining(['(tabs)', 'dessert/[id]', 'quote/[orderId]', 'pan-scaler']),
    );
  });

  it('RootLayout отключает Drizzle Studio на Web и открывает UI даже при ошибке bootstrapApplication', async () => {
    (Platform as { OS: string }).OS = 'web';

    vi.spyOn(bootstrapModule, 'bootstrapApplication').mockRejectedValue(new Error('Boot failure'));
    vi.spyOn(useBetaAccessStore.getState(), 'refreshStatus').mockRejectedValue(
      new Error('Beta status failure'),
    );

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<RootLayout />);
    });

    expect(useDrizzleStudio).toHaveBeenCalledWith(null);
    expect(renderer.root.findAllByType(ActivityIndicator)).toHaveLength(0);
    expect(Stack).toHaveBeenCalled();
  });
});
