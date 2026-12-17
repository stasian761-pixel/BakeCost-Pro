import { useBetaAccessStore } from '@/core/store/beta-access-store';
import { BetaAccessGate, BetaWarningBanner } from '@/ui';
import * as Haptics from 'expo-haptics';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('BetaAccessGate & BetaWarningBanner (UI компоненты закрытого бета-теста)', () => {
  beforeEach(() => {
    useBetaAccessStore.setState({
      status: 'unactivated',
      isActivated: false,
      daysRemaining: 0,
      activatedKey: null,
      expiresAt: null,
      warningMessage: null,
      isLoading: false,
      errorMessage: null,
      isWarningDismissed: false,
    });
  });

  it('BetaAccessGate отображает форму ввода ключа шефа при статусе unactivated', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<BetaAccessGate />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    expect(textValues).toContain('Закрытый клуб шефов');
    expect(textValues).toContain('BakeCost Pro');
    expect(textValues).toContain('Активировать доступ');
  });

  it('BetaAccessGate отображает блокирующий экран без контактов при статусе revoked', async () => {
    useBetaAccessStore.setState({
      status: 'revoked',
      isActivated: true,
      daysRemaining: 0,
      warningMessage: 'Участие в закрытом пуле завершено',
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<BetaAccessGate />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    expect(textValues).toContain('Участие в закрытом пуле завершено');
    expect(textValues.join(' ')).toContain(
      'Все ваши рецепты и расчёты сохранены в памяти телефона',
    );
    expect(textValues.join(' ')).not.toContain('организатор');
    expect(root.findAll((node) => node.props.accessibilityRole === 'button')).toHaveLength(0);
  });

  it('BetaAccessGate отображает блокирующий экран с благодарностью при статусе expired', async () => {
    useBetaAccessStore.setState({
      status: 'expired',
      isActivated: true,
      daysRemaining: 0,
      warningMessage: 'Тестовый период закрытого бета-теста завершен. Спасибо за участие!',
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<BetaAccessGate />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    expect(textValues).toContain('Тестовый период завершен');
    expect(textValues).toContain(
      'Тестовый период закрытого бета-теста завершен. Спасибо за участие!',
    );
  });

  it('BetaAccessGate ничего не рендерит, если приложение активно', async () => {
    useBetaAccessStore.setState({
      status: 'active',
      isActivated: true,
      daysRemaining: 30,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<BetaAccessGate />);
    });

    expect(renderer.toJSON()).toBeNull();
  });

  it('BetaWarningBanner отображает предупреждение при статусе warning', async () => {
    useBetaAccessStore.setState({
      status: 'warning',
      isActivated: true,
      daysRemaining: 4,
      warningMessage: 'Тестовый период закрытого бета-теста завершен. Спасибо за участие!',
      isWarningDismissed: false,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<BetaWarningBanner />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => (node.type as unknown as string) === 'Text');
    const textValues = allTextNodes.map((n) =>
      Array.isArray(n.props.children) ? n.props.children.join('') : (n.props.children as string),
    );

    expect(textValues).toContain('Внимание: осталось 4 дн.');
    expect(textValues).toContain(
      'Тестовый период закрытого бета-теста завершен. Спасибо за участие!',
    );
  });

  it('BetaWarningBanner скрывается после dismissWarning', async () => {
    useBetaAccessStore.setState({
      status: 'warning',
      isActivated: true,
      daysRemaining: 4,
      isWarningDismissed: true,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<BetaWarningBanner />);
    });

    expect(renderer.toJSON()).toBeNull();
  });

  it('BetaAccessGate валидирует пустой ввод, обрабатывает успешную активацию и неверный ключ с Haptics', async () => {
    const activateMock = vi
      .fn()
      .mockResolvedValueOnce({ success: false, error: 'Неверный ключ доступа' })
      .mockResolvedValueOnce({ success: true });
    useBetaAccessStore.setState({ activate: activateMock });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<BetaAccessGate />);
    });

    const root = renderer.root;
    const activateBtn = root.findByProps({ accessibilityLabel: 'Активировать доступ' });

    // 1. Пустое поле -> локальная ошибка без вызова activate
    await act(async () => {
      await activateBtn.props.onPress();
    });
    expect(activateMock).not.toHaveBeenCalled();
    const emptyErrTexts = root
      .findAll((n) => typeof n.props.children === 'string')
      .map((n) => n.props.children as string);
    expect(emptyErrTexts).toContain('Пожалуйста, введите ключ шефа');

    // 2. Неверный ключ -> сообщение об ошибке и Error Haptics
    const input = root.findByProps({ accessibilityLabel: 'Поле ввода ключа шефа' });
    await act(async () => {
      input.props.onChangeText('BAD-KEY');
    });
    await act(async () => {
      await activateBtn.props.onPress();
    });

    expect(activateMock).toHaveBeenCalledWith('BAD-KEY');
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);

    // 3. Валидный ключ -> Success Haptics
    await act(async () => {
      input.props.onChangeText('CHEF-2026-01');
    });
    await act(async () => {
      await activateBtn.props.onPress();
    });

    expect(activateMock).toHaveBeenCalledWith('CHEF-2026-01');
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  it('кнопка закрытия BetaWarningBanner скрывает баннер через dismissWarning', async () => {
    useBetaAccessStore.setState({
      status: 'warning',
      isActivated: true,
      daysRemaining: 4,
      warningMessage: 'Осталось 4 дня',
      isWarningDismissed: false,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<BetaWarningBanner />);
    });

    const dismissBtn = renderer.root.findByProps({
      accessibilityLabel: 'Закрыть уведомление о сроке бета-теста',
    });
    await act(async () => {
      dismissBtn.props.onPress();
    });

    expect(useBetaAccessStore.getState().isWarningDismissed).toBe(true);
    expect(renderer.toJSON()).toBeNull();
  });

  it('экран expired сообщает о сохранности базы и позволяет проверить продление доступа', async () => {
    const syncSpy = vi.fn().mockResolvedValue({
      status: 'active',
      isActivated: true,
      daysRemaining: 90,
      activatedKey: 'CHEF-2026-01',
      expiresAt: '2027-03-17T00:00:00.000Z',
      rewardTier: 'founding_chef_pro_3m',
      graceUnlocked: false,
      warningMessage: null,
    });
    useBetaAccessStore.setState({
      status: 'expired',
      isActivated: true,
      daysRemaining: 0,
      warningMessage: 'Тестовый период закрытого бета-теста завершен. Спасибо за участие!',
      syncPulse: syncSpy,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<BetaAccessGate />);
    });

    const textValues = renderer.root
      .findAll((node) => typeof node.props.children === 'string')
      .map((n) => n.props.children as string);
    expect(textValues.join(' ')).toContain(
      'Все ваши рецепты, заказы и база клиентов надёжно сохранены',
    );

    const checkBtn = renderer.root.findByProps({ title: 'Проверить продление доступа' });
    await act(async () => {
      await checkBtn.props.onPress();
    });

    expect(syncSpy).toHaveBeenCalledTimes(1);
  });
});
