import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export const KitchenHaptics = {
  /** Обычный тап по кнопке, чипу или строке списка (Medium impact) */
  tap: async (): Promise<void> => {
    try {
      if (Platform.OS !== 'web') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch {
      // Игнорируем устройства без вибромотора
    }
  },

  /** Тяжелый тап по важным переключателям (Heavy impact) */
  heavyTap: async (): Promise<void> => {
    try {
      if (Platform.OS !== 'web') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }
    } catch {}
  },

  /** Легкий тап при навигации и выборе элементов (Light impact) */
  lightTap: async (): Promise<void> => {
    try {
      if (Platform.OS !== 'web') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  },

  /** Успешное завершение операции: расчет сметы, сохранение заказа (Success notification) */
  success: async (): Promise<void> => {
    try {
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {}
  },

  /** Предупреждение: превышение квоты, невалидный вес, просрочка (Warning notification) */
  warning: async (): Promise<void> => {
    try {
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    } catch {}
  },

  /** Тактильный щелчок слайдера маржи или упёка (Selection tick) */
  sliderTick: async (): Promise<void> => {
    try {
      if (Platform.OS !== 'web') {
        await Haptics.selectionAsync();
      }
    } catch {}
  },
};
