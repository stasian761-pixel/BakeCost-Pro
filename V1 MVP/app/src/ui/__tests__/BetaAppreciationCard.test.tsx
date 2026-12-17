import { useBetaAccessStore } from '@/core/store/beta-access-store';
import { BetaAppreciationCard } from '@/ui';
import React from 'react';
import { Alert, Linking } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('BetaAppreciationCard Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBetaAccessStore.setState({
      status: 'active',
      isActivated: true,
      daysRemaining: 28,
      activatedKey: 'CHEF-2026-05',
      expiresAt: '2026-12-10T00:00:00.000Z',
      warningMessage: null,
      isLoading: false,
      errorMessage: null,
      isWarningDismissed: false,
    });
  });

  it('отображает бейдж бета-теста, заголовок благодарности и ключ шефа', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(<BetaAppreciationCard />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    expect(textValues).toContain('Спасибо за участие!');
    expect(textValues).toContain('Закрытый бета-тест • 15 шефов');
    expect(textValues).toContain('CHEF-2026-05');
    expect(textValues).toContain('28 дн.');
    expect(textValues).toContain('100% Офлайн');
  });

  it('рендерит кнопку обратной связи с корректными accessibility атрибутами', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(<BetaAppreciationCard />);
    });

    const button = renderer.root.findByProps({ testID: 'beta-feedback-button' });
    expect(button).toBeDefined();
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityLabel).toBe('Написать автору или поделиться идеей');
  });

  it('обрабатывает нажатие на кнопку обратной связи через Linking', async () => {
    const openURLSpy = vi.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
    const canOpenURLSpy = vi.spyOn(Linking, 'canOpenURL').mockResolvedValue(true as never);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<BetaAppreciationCard />);
    });

    const button = renderer.root.findByProps({ testID: 'beta-feedback-button' });
    await act(async () => {
      button.props.onPress();
    });

    expect(canOpenURLSpy).toHaveBeenCalledWith('https://t.me/Bake_inform_bot?start=feedback');
    expect(openURLSpy).toHaveBeenCalledWith('https://t.me/Bake_inform_bot?start=feedback');
  });

  it('показывает Alert с юзернеймом @Bake_inform_bot, если Telegram не установлен', async () => {
    vi.spyOn(Linking, 'canOpenURL').mockResolvedValue(false as never);
    const alertSpy = vi.spyOn(Alert, 'alert').mockImplementation(() => {});

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<BetaAppreciationCard />);
    });

    const button = renderer.root.findByProps({ testID: 'beta-feedback-button' });
    await act(async () => {
      button.props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledWith(
      'Обратная связь',
      expect.stringContaining('@Bake_inform_bot'),
    );
  });

  it('отображает плашку PRO 3 мес и «Без лимита» при выдаче награды и graceUnlocked', () => {
    useBetaAccessStore.setState({
      rewardTier: 'founding_chef_pro_3m',
      graceUnlocked: true,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<BetaAppreciationCard />);
    });

    const allTextNodes = renderer.root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    expect(textValues).toContain('Без лимита');
    expect(textValues).toContain('PRO 3 мес + скидка');
  });
});
