import * as Haptics from 'expo-haptics';
import type React from 'react';
import { type GestureResponderEvent, Platform, Pressable, View } from 'react-native';

export interface KitchenCardProps {
  children: React.ReactNode;
  onPress?: (event?: GestureResponderEvent) => void;
  className?: string;
  testID?: string;
}

export const KitchenCard: React.FC<KitchenCardProps> = ({
  children,
  onPress,
  className = '',
  testID,
}) => {
  const handlePress = (event?: GestureResponderEvent) => {
    if (!onPress) return;
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } catch {
        // Safe fallback on devices without vibration motor
      }
    }
    onPress(event);
  };

  const containerClasses = `rounded-2xl border border-border bg-surface/85 bg-kitchen-surface backdrop-blur-xl p-4 shadow-sm ${className}`;

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        onPress={handlePress}
        className={`${containerClasses} active:scale-[0.98] min-h-[48px]`}
        accessibilityRole="button"
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View testID={testID} className={containerClasses}>
      {children}
    </View>
  );
};
