import * as Haptics from 'expo-haptics';
import type React from 'react';
import {
  ActivityIndicator,
  type GestureResponderEvent,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';

export interface KitchenButtonProps {
  title: string;
  onPress: (event?: GestureResponderEvent) => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  size?: 'base' | 'large';
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  testID?: string;
  className?: string;
  accessibilityLabel?: string;
}

export const KitchenButton: React.FC<KitchenButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'large',
  disabled = false,
  loading = false,
  icon,
  testID,
  className = '',
  accessibilityLabel,
}) => {
  const handlePress = (event?: GestureResponderEvent) => {
    if (disabled || loading) return;
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      } catch {
        // Safe fallback on devices without vibration motor
      }
    }
    onPress(event);
  };

  // Kitchen First: base >= 48dp, large (CTA) >= 56dp
  const baseStyle =
    size === 'large'
      ? 'min-h-[56px] min-w-[56px] px-3.5 py-3'
      : 'min-h-[48px] min-w-[48px] px-3 py-2';

  const variantStyles = {
    primary: 'bg-primary active:opacity-90',
    secondary: 'bg-secondary/40 active:bg-secondary/60 border border-border',
    danger: 'bg-destructive active:opacity-90',
    success: 'bg-success active:opacity-90',
  };

  const textVariantStyles = {
    primary: 'text-primary-foreground',
    secondary: 'text-foreground',
    danger: 'text-primary-foreground',
    success: 'text-success-foreground',
  };

  const spinnerColor = variant === 'secondary' ? '#111827' : '#FFFFFF';

  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      disabled={disabled || loading}
      className={`flex-row items-center justify-center rounded-2xl active:scale-[0.98] ${baseStyle} ${variantStyles[variant]} ${
        disabled ? 'opacity-40' : 'opacity-100'
      } ${className}`}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator
          color={spinnerColor}
          testID={testID ? `${testID}-loading` : 'kitchen-button-loading'}
        />
      ) : (
        <>
          {icon ? <View className="mr-2">{icon}</View> : null}
          <Text
            maxFontSizeMultiplier={1.25}
            numberOfLines={1}
            className={`font-bold text-center ${
              size === 'large' ? 'text-base' : 'text-sm'
            } ${textVariantStyles[variant]}`}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
};
