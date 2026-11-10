import { useBetaAccessStore } from '@/core/store/beta-access-store';
import { BetaAccessGate, BetaWarningBanner } from '@/ui';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it } from 'vitest';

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
});
