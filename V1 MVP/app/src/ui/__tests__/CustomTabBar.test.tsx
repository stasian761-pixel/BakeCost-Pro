import { ALLOWED_TABS, CustomTabBar } from '@/../app/(tabs)/_layout';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React from 'react';
import { Keyboard } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('CustomTabBar Component (Ergonomic Kitchen Bottom Navigation & Design System)', () => {
  const navigateMock = vi.fn();
  const emitMock = vi.fn().mockReturnValue({ defaultPrevented: false });

  const mockProps: BottomTabBarProps = {
    state: {
      index: 0,
      routes: [
        { key: 'route-index', name: 'index' },
        { key: 'route-desserts', name: 'desserts' },
        { key: 'route-pantry', name: 'pantry' },
        { key: 'route-orders', name: 'orders' },
        { key: 'route-settings', name: 'settings' },
        { key: 'route-calc', name: 'calculator' },
        { key: 'route-cal', name: 'calendar' },
      ],
      routeNames: ['index', 'desserts', 'pantry', 'orders', 'settings', 'calculator', 'calendar'],
      history: [],
      preloadedRouteKeys: [],
      type: 'tab',
      key: 'tab-state',
      stale: false,
    },
    descriptors: {
      'route-index': {
        options: { title: 'Главная', tabBarIcon: vi.fn(() => null) },
      } as unknown as BottomTabBarProps['descriptors'][string],
      'route-desserts': {
        options: { title: 'Десерты', tabBarIcon: vi.fn(() => null) },
      } as unknown as BottomTabBarProps['descriptors'][string],
      'route-pantry': {
        options: { title: 'Кладовая', tabBarIcon: vi.fn(() => null) },
      } as unknown as BottomTabBarProps['descriptors'][string],
      'route-orders': {
        options: { title: 'Заказы', tabBarIcon: vi.fn(() => null) },
      } as unknown as BottomTabBarProps['descriptors'][string],
      'route-settings': {
        options: { title: 'Настройки', tabBarIcon: vi.fn(() => null) },
      } as unknown as BottomTabBarProps['descriptors'][string],
      'route-calc': {
        options: { href: null, tabBarItemStyle: { display: 'none' } },
      } as unknown as BottomTabBarProps['descriptors'][string],
      'route-cal': {
        options: { href: null, tabBarItemStyle: { display: 'none' } },
      } as unknown as BottomTabBarProps['descriptors'][string],
    },
    navigation: {
      navigate: navigateMock,
      emit: emitMock,
    } as unknown as BottomTabBarProps['navigation'],
    insets: { top: 0, left: 0, right: 0, bottom: 20 },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('содержит ровно 5 утвержденных вкладок в ALLOWED_TABS', () => {
    expect(ALLOWED_TABS).toEqual(['index', 'desserts', 'pantry', 'orders', 'settings']);
  });

  it('рендерит строго 5 утвержденных вкладок, исключая calculator и calendar', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<CustomTabBar {...mockProps} />);
    });

    const root = renderer.root;
    const textNodes = root.findAll(
      (node) =>
        (node.type as unknown as string) === 'Text' && typeof node.props.children === 'string',
    );
    const labels = textNodes.map((n) => n.props.children as string);

    expect(labels).toHaveLength(5);
    expect(labels).toEqual(['Главная', 'Десерты', 'Кладовая', 'Заказы', 'Настройки']);
    expect(labels).not.toContain('calculator');
    expect(labels).not.toContain('calendar');
  });

  it('вызывает навигацию при нажатии на неактивную вкладку', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<CustomTabBar {...mockProps} />);
    });

    const root = renderer.root;
    const pressables = root.findAll(
      (node) =>
        (node.type as unknown as string) === 'Pressable' &&
        node.props.accessibilityRole === 'button',
    );

    expect(pressables).toHaveLength(5);

    // Нажимаем на вкладку "Десерты" (индекс 1)
    act(() => {
      pressables[1].props.onPress();
    });

    expect(emitMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'tabPress',
        target: 'route-desserts',
      }),
    );
    expect(navigateMock).toHaveBeenCalledWith('desserts', undefined);
  });

  it('не выполняет навигацию, если нажата уже активная вкладка', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<CustomTabBar {...mockProps} />);
    });

    const root = renderer.root;
    const pressables = root.findAll(
      (node) =>
        (node.type as unknown as string) === 'Pressable' &&
        node.props.accessibilityRole === 'button',
    );

    // Нажимаем на вкладку "Главная" (индекс 0, активная)
    act(() => {
      pressables[0].props.onPress();
    });

    expect(emitMock).toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('скрывает таб-бар при наступлении события открытия клавиатуры', () => {
    let keyboardCallback: (() => void) | null = null;
    vi.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, cb: () => void) => {
      if (event === 'keyboardDidShow' || event === 'keyboardWillShow') {
        keyboardCallback = cb;
      }
      return { remove: vi.fn() };
    }) as unknown as typeof Keyboard.addListener);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<CustomTabBar {...mockProps} />);
    });

    expect(renderer.toJSON()).not.toBeNull();

    // Симулируем появление клавиатуры
    act(() => {
      if (keyboardCallback) {
        (keyboardCallback as () => void)();
      }
    });

    expect(renderer.toJSON()).toBeNull();
  });
});
