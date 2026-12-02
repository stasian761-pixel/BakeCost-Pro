import dayjs from 'dayjs';
import React from 'react';
import { vi } from 'vitest';
import 'dayjs/locale/ru';

dayjs.locale('ru');

(globalThis as { React?: typeof React }).React = React;

// 1. Мокирование Expo Haptics
vi.mock('expo-haptics', () => ({
  impactAsync: vi.fn().mockResolvedValue(undefined),
  notificationAsync: vi.fn().mockResolvedValue(undefined),
  selectionAsync: vi.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: {
    Light: 'light',
    Medium: 'medium',
    Heavy: 'heavy',
  },
  NotificationFeedbackType: {
    Success: 'success',
    Warning: 'warning',
    Error: 'error',
  },
}));

// 2. Мокирование Expo Keep-Awake
vi.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: vi.fn().mockResolvedValue(undefined),
  deactivateKeepAwake: vi.fn().mockResolvedValue(undefined),
  deactivateKeepAwakeAsync: vi.fn().mockResolvedValue(undefined),
  useKeepAwake: vi.fn(),
}));

// 3. Мокирование Expo Router
vi.mock('expo-router', () => {
  const pushMock = vi.fn();
  const replaceMock = vi.fn();
  const backMock = vi.fn();
  const ScreenMock = vi.fn(() => null);
  const ComponentWithScreen = <T extends (...args: unknown[]) => unknown>(mock: T) =>
    Object.assign(mock, { Screen: ScreenMock });

  return {
    useRouter: () => ({
      push: pushMock,
      replace: replaceMock,
      back: backMock,
      setParams: vi.fn(),
    }),
    useLocalSearchParams: vi.fn(() => ({})),
    useFocusEffect: vi.fn((callback: () => void) => {
      React.useEffect(() => {
        const cleanup = callback() as unknown;
        return typeof cleanup === 'function' ? (cleanup as () => void) : undefined;
      }, [callback]);
    }),
    useSegments: vi.fn(() => []),
    usePathname: vi.fn(() => '/'),
    Link: 'Link',
    Redirect: vi.fn(() => null),
    Tabs: ComponentWithScreen(vi.fn(() => null)),
    Stack: ComponentWithScreen(vi.fn(() => null)),
    router: {
      push: pushMock,
      replace: replaceMock,
      back: backMock,
    },
  };
});

// 4. Мокирование Safe Area Context
interface MockSafeAreaProps {
  children?: React.ReactNode;
  [key: string]: unknown;
}

vi.mock('react-native-safe-area-context', () => {
  return {
    SafeAreaView: ({ children, ...props }: MockSafeAreaProps) =>
      React.createElement('SafeAreaView', props, children),
    SafeAreaProvider: ({ children }: MockSafeAreaProps) => children,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

// 4.1. Мокирование @react-native-community/slider
vi.mock('@react-native-community/slider', () => {
  const MockSlider = (props: Record<string, unknown>) =>
    React.createElement('Slider', { ...props, testID: props.testID ?? 'community-slider' });
  return {
    __esModule: true,
    default: MockSlider,
  };
});

// 4.2. Мокирование react-native-qrcode-svg
vi.mock('react-native-qrcode-svg', () => {
  const MockQRCode = (props: Record<string, unknown>) =>
    React.createElement('QRCode', { ...props, testID: props.testID ?? 'qrcode-svg' });
  return {
    __esModule: true,
    default: MockQRCode,
  };
});

// 4.3. Мокирование react-native-view-shot
vi.mock('react-native-view-shot', () => ({
  captureRef: vi.fn().mockResolvedValue('file:///tmp/mock-capture.png'),
}));

// 4.4. Мокирование expo-sharing
vi.mock('expo-sharing', () => ({
  isAvailableAsync: vi.fn().mockResolvedValue(true),
  shareAsync: vi.fn().mockResolvedValue(undefined),
}));

// 4.5. Мокирование expo-image-manipulator
vi.mock('expo-image-manipulator', () => ({
  manipulateAsync: vi.fn().mockResolvedValue({
    uri: 'file:///tmp/mock-sanitized.png',
    width: 1080,
    height: 1350,
  }),
  SaveFormat: {
    PNG: 'png',
    JPEG: 'jpeg',
  },
}));

// 4.6. Мокирование expo-file-system
vi.mock('expo-file-system', () => ({
  cacheDirectory: 'file:///tmp/cache/',
  documentDirectory: 'file:///tmp/documents/',
  readDirectoryAsync: vi.fn().mockResolvedValue([]),
  getInfoAsync: vi.fn().mockResolvedValue({ exists: true, modificationTime: Date.now() / 1000 }),
  deleteAsync: vi.fn().mockResolvedValue(undefined),
}));

// 4.7. Мокирование expo-image
vi.mock('expo-image', () => {
  const MockImage = (props: Record<string, unknown>) =>
    React.createElement('Image', { ...props, testID: props.testID ?? 'expo-image' });
  return {
    __esModule: true,
    Image: MockImage,
    default: MockImage,
  };
});

// 4.8. Мокирование expo-linking
vi.mock('expo-linking', () => ({
  openURL: vi.fn().mockResolvedValue(true),
  canOpenURL: vi.fn().mockResolvedValue(true),
  createURL: vi.fn((path: string) => `bakecost://${path}`),
}));

// 4.9. Мокирование expo-speech и expo-speech-recognition
vi.mock('expo-speech', () => ({
  VoiceQuality: {
    Default: 'Default',
    Enhanced: 'Enhanced',
  },
  speak: vi.fn((_text: string, options?: { onDone?: () => void }) => {
    options?.onDone?.();
  }),
  stop: vi.fn().mockResolvedValue(undefined),
  isSpeakingAsync: vi.fn().mockResolvedValue(false),
  getAvailableVoicesAsync: vi.fn().mockResolvedValue([]),
}));

vi.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    isRecognitionAvailable: vi.fn().mockReturnValue(true),
    getSpeechRecognitionServices: vi
      .fn()
      .mockReturnValue(['com.google.android.googlequicksearchbox']),
    getDefaultRecognitionService: vi.fn().mockReturnValue({
      packageName: 'com.google.android.googlequicksearchbox',
    }),
    requestPermissionsAsync: vi.fn().mockResolvedValue({ granted: true, status: 'granted' }),
    start: vi.fn(),
    stop: vi.fn(),
    abort: vi.fn(),
  },
  useSpeechRecognitionEvent: vi.fn(),
}));

// 5. Мокирование Expo SQLite делегировано __mocks__/expo-sqlite.ts через vitest alias

// 6. Мокирование lucide-react-native
vi.mock('lucide-react-native', () => {
  const createMockIcon = (name: string) => {
    const Icon = (props: Record<string, unknown>) =>
      React.createElement('Icon', { ...props, name });
    Icon.displayName = name;
    return Icon;
  };

  const icons = [
    'ArrowRight',
    'ArrowLeft',
    'FileText',
    'Sparkles',
    'Calendar',
    'CheckCircle2',
    'Clock',
    'Clock3',
    'Phone',
    'AlertTriangle',
    'Cake',
    'Scale',
    'TrendingUp',
    'TrendingDown',
    'ShieldAlert',
    'AlertCircle',
    'ArrowRightLeft',
    'Check',
    'Package',
    'Plus',
    'Search',
    'SlidersHorizontal',
    'X',
    'Archive',
    'Calculator',
    'LayoutDashboard',
    'QrCode',
    'Share2',
    'Bell',
    'ChevronRight',
    'ChevronDown',
    'ChevronUp',
    'Mic',
    'Receipt',
    'Maximize2',
    'Home',
    'Store',
    'FileEdit',
    'ChevronLeft',
    'ShoppingBag',
    'ShoppingBasket',
    'CookingPot',
    'CalendarDays',
    'Settings',
    'CreditCard',
    'CircleDollarSign',
    'Cloud',
    'Download',
    'Users',
    'Star',
    'RotateCcw',
    'ListFilter',
    'Milk',
    'Cookie',
    'Wheat',
    'Apple',
    'Layers',
    'LayoutGrid',
    'Flame',
    'Scissors',
    'Wallet',
    'Coins',
    'Minus',
    'Info',
    'Percent',
    'Box',
    'Lock',
    'KeyRound',
    'ShieldCheck',
    'Save',
    'Heart',
    'MessageCircle',
    'Timer',
    'Circle',
    'Square',
    'Copy',
    'Egg',
    'Zap',
    'Image',
    'Globe',
    'Link',
    'Link2',
    'ExternalLink',
  ];

  const mockExports: Record<string, unknown> = {
    __esModule: true,
  };
  for (const icon of icons) {
    mockExports[icon] = createMockIcon(icon);
  }

  return new Proxy(mockExports, {
    get: (target, prop: string) => {
      if (prop in target) return target[prop];
      if (typeof prop === 'string' && prop !== '__esModule' && prop !== 'then') {
        const dynamicIcon = createMockIcon(prop);
        target[prop] = dynamicIcon;
        return dynamicIcon;
      }
      return undefined;
    },
  });
});
