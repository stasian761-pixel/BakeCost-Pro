import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Tabs } from 'expo-router';
import { CalendarDays, CookingPot, Home, Settings, ShoppingBasket } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Строгий белый список утвержденных вкладок согласно дизайн-системе Serene UI (/ai-docs-design).
 * Служебные экраны (calculator, calendar и др.) исключаются из навбара.
 */
export const ALLOWED_TABS = ['index', 'desserts', 'pantry', 'orders', 'settings'] as const;
export type AllowedTab = (typeof ALLOWED_TABS)[number];

/**
 * Кастомная панель навигации (CustomTabBar) для устранения обрезки шрифта на Web и эргономики кухни (>= 52 dp).
 * Растягивается на 100% ширины экрана и автоматически скрывается при появлении экранной клавиатуры.
 */
export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'web' ? 14 : 8);

  const [isKeyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    if (!Keyboard?.addListener) return;
    const onShow = () => setKeyboardVisible(true);
    const onHide = () => setKeyboardVisible(false);

    const subs = [
      Keyboard.addListener('keyboardDidShow', onShow),
      Keyboard.addListener('keyboardDidHide', onHide),
      Keyboard.addListener('keyboardWillShow', onShow),
      Keyboard.addListener('keyboardWillHide', onHide),
    ];

    return () => {
      subs.forEach((s) => s?.remove?.());
    };
  }, []);

  // Если клавиатура открыта — скрываем нижний таб-бар, чтобы он не перекрывал поля ввода
  if (isKeyboardVisible) {
    return null;
  }

  return (
    <View
      className="flex-row items-center justify-around w-full"
      style={[
        styles.tabBarContainer,
        {
          paddingBottom: bottomPadding,
          width: windowWidth > 0 ? windowWidth : '100%',
        },
      ]}
    >
      {state.routes.map((route, index) => {
        // 1. Исключаем любые роуты, не входящие в утвержденный белый список вкладок
        if (!ALLOWED_TABS.includes(route.name as AllowedTab)) {
          return null;
        }

        const { options } = descriptors[route.key];

        // 2. Дополнительная защита: исключаем роуты со стилем display: 'none' или href === null
        const isHiddenByStyle =
          (options.tabBarItemStyle as { display?: string } | undefined)?.display === 'none';
        const isHiddenByHref = (options as { href?: unknown }).href === null;

        if (isHiddenByStyle || isHiddenByHref) {
          return null;
        }

        const isFocused = state.index === index;
        const color = isFocused ? '#C4552D' : '#7F776E';

        const label =
          options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        const onLongPress = () => {
          navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            testID={options.tabBarButtonTestID}
            onPress={onPress}
            onLongPress={onLongPress}
            className="flex-1 min-h-[52px] items-center justify-center py-0.5"
            style={({ pressed }) => [
              styles.tabItem,
              { width: `${100 / 5}%` },
              pressed && styles.tabItemPressed,
            ]}
          >
            {options.tabBarIcon
              ? options.tabBarIcon({
                  focused: isFocused,
                  color,
                  size: 22,
                })
              : null}
            <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
              {typeof label === 'string' ? label : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          width: '100%',
          alignSelf: 'stretch',
          backgroundColor: '#FAF7F2',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Главная',
          tabBarIcon: ({ color }) => <Home color={color} size={22} />,
        }}
      />
      <Tabs.Screen
        name="desserts"
        options={{
          title: 'Десерты',
          tabBarIcon: ({ color }) => <CookingPot color={color} size={22} />,
        }}
      />
      <Tabs.Screen
        name="pantry"
        options={{
          title: 'Кладовая',
          tabBarIcon: ({ color }) => <ShoppingBasket color={color} size={22} />,
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Заказы',
          tabBarIcon: ({ color }) => <CalendarDays color={color} size={22} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Настройки',
          tabBarIcon: ({ color }) => <Settings color={color} size={22} />,
        }}
      />
      <Tabs.Screen
        name="calculator"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    flexDirection: 'row',
    backgroundColor: '#FAF7F2',
    borderTopWidth: 1,
    borderTopColor: 'rgba(88, 80, 72, 0.12)',
    paddingTop: 6,
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    minWidth: '100%',
    alignSelf: 'stretch',
  },
  tabItem: {
    flex: 1,
    width: '20%',
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  tabItemPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    lineHeight: 13,
    marginTop: 3,
    textAlign: 'center',
    width: '100%',
  },
});
