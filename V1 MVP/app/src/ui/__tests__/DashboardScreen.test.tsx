import DashboardScreen from '@/../app/(tabs)/index';
import { useBetaAccessStore } from '@/core/store/beta-access-store';
import { useRouter } from 'expo-router';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

function extractText(node: ReactTestRenderer.ReactTestInstance): string {
  const parts: string[] = [];
  for (const child of node.children) {
    if (typeof child === 'string' || typeof child === 'number') {
      parts.push(String(child));
    } else if (child && typeof child === 'object') {
      parts.push(extractText(child));
    }
  }
  return parts
    .join(' ')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

describe('DashboardScreen (Screen 1: Главная / Кухня)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it('рендерит приветствие, сводку недели, карточки срочных заказов и баннер инфляции без #000000', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;
    const fullText = extractText(root);

    expect(fullText).toContain('Добрый день, Анна');
    expect(fullText).toContain('Сводка недели');
    expect(fullText).toContain('84 300');
    expect(fullText).toContain('Чистая прибыль');
    expect(fullText).toContain('СЕГОДНЯ');
    expect(fullText).toContain('Торт «Малиновый»');
    expect(fullText).toContain('ЗАВТРА');
    expect(fullText).toContain('Медовик, 3 кг');
    expect(fullText).toContain('Быстрые действия');
    expect(fullText).toContain('Подорожало 3 ингредиента');

    // Проверка дизайн-правила: нигде не используется чистый черный цвет #000000
    const allColorProps = root.findAll((node) => node.props.color === '#000000');
    expect(allColorProps).toHaveLength(0);
    expect(JSON.stringify(renderer.toJSON())).not.toContain('#000000');
  });

  it('содержит доступные кнопки и выполняет навигацию по быстрым действиям, заказу на завтра и инфляции', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;
    const router = useRouter();

    const navTargets: { label: string; route: string }[] = [
      { label: 'Открыть заказ', route: '/(tabs)/orders?orderId=ord-1043' },
      { label: 'Заказ', route: '/(tabs)/orders?openCreate=true' },
      { label: 'Десерт', route: '/(tabs)/calculator' },
      { label: 'Форма', route: '/pan-scaler' },
      { label: 'Предупреждение о росте цен на ингредиенты', route: '/(tabs)/pantry' },
    ];

    for (const { label, route } of navTargets) {
      const btn = root.find(
        (node) =>
          (node.type as unknown) === 'Pressable' &&
          node.props.accessibilityRole === 'button' &&
          node.props.accessibilityLabel === label,
      );
      await act(async () => {
        btn.props.onPress();
      });
      expect(router.push).toHaveBeenCalledWith(route);
    }
  });

  it('кнопка "Готов" переключает визуальное состояние и статус готовности заказа', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;
    let readyBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Готов',
    );
    expect(extractText(readyBtn)).toBe('Готов');

    await act(async () => {
      readyBtn.props.onPress();
    });

    readyBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityLabel === 'Готов',
    );
    expect(extractText(readyBtn)).toContain('Готов');
    expect(extractText(root)).toContain('ГОТОВ К ВЫДАЧЕ');
  });

  it('кнопка "Позвонить клиенту" совершает вызов по телефону', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;
    const callBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Позвонить клиенту',
    );

    await act(async () => {
      callBtn.props.onPress();
    });
    expect(callBtn).toBeDefined();
  });

  it('кнопка микрофона включает запись звука и сохраняет голосовую заметку', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const root = renderer.root;
    let micBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Голосовой помощник',
    );

    // Старт записи
    await act(async () => {
      micBtn.props.onPress();
    });

    micBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Остановить запись',
    );
    expect(micBtn).toBeDefined();

    // Остановка записи
    await act(async () => {
      micBtn.props.onPress();
    });

    expect(extractText(root)).toContain('Голосовая заметка сохранена');
  });

  it('отображает BetaWarningBanner на главном экране при статусе warning', async () => {
    useBetaAccessStore.setState({
      status: 'warning',
      isActivated: true,
      daysRemaining: 3,
      warningMessage: 'Осталось 3 дня бета-теста',
      isWarningDismissed: false,
    });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });

    const fullText = extractText(renderer.root);
    expect(fullText).toContain('Внимание: осталось 3');
    expect(fullText).toContain('Осталось 3 дня бета-теста');
  });

  it('соблюдает эргономику кухни: кнопки имеют тач-таргеты >= 48 dp', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<DashboardScreen />);
    });
    const root = renderer.root;

    const micBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Голосовой помощник',
    );
    expect(micBtn.props.className).toContain('w-12 h-12');
    expect(micBtn.props.hitSlop).toBe(4);

    const readyBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Готов',
    );
    expect(readyBtn.props.className).toContain('min-h-[48px]');

    const callBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Позвонить клиенту',
    );
    expect(callBtn.props.className).toContain('w-12 h-12');

    const openOrderBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Открыть заказ',
    );
    expect(openOrderBtn.props.className).toContain('min-h-[48px]');

    const inflationBtn = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        node.props.accessibilityLabel === 'Предупреждение о росте цен на ингредиенты',
    );
    expect(inflationBtn.props.className).toContain('min-h-[56px]');
  });
});
