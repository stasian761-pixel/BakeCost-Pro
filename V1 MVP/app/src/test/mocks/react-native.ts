import React from 'react';
import { vi } from 'vitest';

export interface GestureResponderEvent {
  nativeEvent: {
    changedTouches: readonly unknown[];
    identifier: string;
    locationX: number;
    locationY: number;
    pageX: number;
    pageY: number;
    target: string;
    timestamp: number;
    touches: readonly unknown[];
  };
}

export interface PressableMockProps {
  onPress?: (event?: GestureResponderEvent) => void;
  disabled?: boolean;
  children?: React.ReactNode | ((state: { pressed: boolean }) => React.ReactNode);
  testID?: string;
  accessibilityRole?: string;
  accessibilityLabel?: string;
  accessibilityState?: { disabled?: boolean; busy?: boolean };
  className?: string;
  style?: unknown;
}

export interface MockComponentProps {
  children?: React.ReactNode;
  testID?: string;
  className?: string;
  accessibilityRole?: string;
  accessibilityLabel?: string;
  style?: unknown;
  visible?: boolean;
  transparent?: boolean;
  animationType?: string;
  onRequestClose?: () => void;
}

function createMockComponent(name: string) {
  const Component = React.forwardRef<unknown, MockComponentProps>((props, ref) => {
    const { children, ...rest } = props;
    React.useImperativeHandle(ref, () => ({
      name,
      props,
      measure: (_cb: unknown) => {},
      measureInWindow: (_cb: unknown) => {},
    }));
    return React.createElement(name, { ...rest, ref }, children);
  });
  Component.displayName = name;
  return Component;
}

export const View = createMockComponent('View');
export const Text = createMockComponent('Text');
export const ActivityIndicator = createMockComponent('ActivityIndicator');
export const StatusBar = createMockComponent('StatusBar');
export const TextInput = createMockComponent('TextInput');
export const ScrollView = createMockComponent('ScrollView');
export const Image = createMockComponent('Image');
export const Modal = createMockComponent('Modal');
export const KeyboardAvoidingView = createMockComponent('KeyboardAvoidingView');
export const RefreshControl = createMockComponent('RefreshControl');

export const Keyboard = {
  addListener: vi.fn(() => ({ remove: vi.fn() })),
  removeListener: vi.fn(),
  dismiss: vi.fn(),
};

export const AppState = {
  currentState: 'active',
  addEventListener: vi.fn(() => ({ remove: vi.fn() })),
};

export interface FlatListMockProps<T> {
  data?: readonly T[] | null;
  renderItem?: (info: { item: T; index: number }) => React.ReactElement | null;
  keyExtractor?: (item: T, index: number) => string;
  ListEmptyComponent?: React.ComponentType<unknown> | React.ReactElement | null;
  contentContainerStyle?: unknown;
  showsVerticalScrollIndicator?: boolean;
}

export function FlatList<T>(props: FlatListMockProps<T>): React.ReactElement {
  if (!props.data || props.data.length === 0) {
    if (React.isValidElement(props.ListEmptyComponent)) {
      return props.ListEmptyComponent;
    }
    return React.createElement('View', null);
  }
  return React.createElement(
    'View',
    null,
    props.data.map((item, index) => (props.renderItem ? props.renderItem({ item, index }) : null)),
  );
}

export const Pressable = React.forwardRef<unknown, PressableMockProps>(
  ({ onPress, disabled, children, ...props }, ref) => {
    const renderedChildren: React.ReactNode =
      typeof children === 'function' ? children({ pressed: false }) : children;

    return React.createElement(
      'Pressable',
      {
        ...props,
        ref,
        disabled,
        onPress: disabled ? undefined : onPress,
      },
      renderedChildren,
    );
  },
);
Pressable.displayName = 'Pressable';

export const StyleSheet = {
  create: <T extends Record<string, unknown>>(styles: T): T => styles,
  flatten: <T extends Record<string, unknown>>(style: T): T => style,
};

export const Platform = {
  OS: 'ios' as const,
  select: <T>(objs: { ios?: T; android?: T; default?: T }): T | undefined =>
    objs.ios ?? objs.default,
};

export const Linking = {
  openURL: (url: string) => Promise.resolve(true),
  canOpenURL: (url: string) => Promise.resolve(true),
  addEventListener: () => ({ remove: () => {} }),
  removeEventListener: () => {},
  getInitialURL: () => Promise.resolve(null),
};

export const Alert = {
  alert: (title: string, message?: string) => {},
};

export const Dimensions = {
  get: (_dim: 'window' | 'screen') => ({
    width: 390,
    height: 844,
    scale: 3,
    fontScale: 1,
  }),
  set: () => {},
  addEventListener: () => ({ remove: () => {} }),
  removeEventListener: () => {},
};

export const useWindowDimensions = () => ({
  width: 390,
  height: 844,
  scale: 3,
  fontScale: 1,
});

export const Share = {
  share: (
    content: { title?: string; message: string; url?: string },
    options?: { dialogTitle?: string },
  ) => Promise.resolve({ action: 'sharedAction' }),
  sharedAction: 'sharedAction' as const,
  dismissedAction: 'dismissedAction' as const,
};

export default {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StatusBar,
  TextInput,
  ScrollView,
  Image,
  Modal,
  FlatList,
  StyleSheet,
  Platform,
  Linking,
  Alert,
  Dimensions,
  useWindowDimensions,
  Share,
};
