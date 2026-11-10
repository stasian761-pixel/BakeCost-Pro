import { useBetaAccessStore } from '@/core/store/beta-access-store';
import { AlertTriangle, X } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

export function BetaWarningBanner() {
  const { status, daysRemaining, warningMessage, isWarningDismissed, dismissWarning } =
    useBetaAccessStore();

  if (status !== 'warning' || isWarningDismissed) {
    return null;
  }

  return (
    <View className="mb-3 p-3.5 rounded-2xl bg-[#FFF7ED] border border-[#F97316]/30 flex-row items-center justify-between shadow-sm">
      <View className="flex-row items-start gap-2.5 flex-1 mr-2">
        <View className="mt-0.5">
          <AlertTriangle size={18} color="#EA580C" />
        </View>
        <View className="flex-1">
          <Text className="text-xs font-bold text-[#9A3412] font-display">
            Внимание: осталось {daysRemaining} дн.
          </Text>
          <Text className="text-xs text-[#C2410C] font-sans mt-0.5 leading-snug">
            {warningMessage ?? 'Тестовый период закрытого бета-теста завершен. Спасибо за участие!'}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={dismissWarning}
        accessibilityRole="button"
        accessibilityLabel="Закрыть уведомление о сроке бета-теста"
        className="w-12 h-12 items-center justify-center rounded-xl active:bg-[#FFEDD5]"
      >
        <X size={18} color="#9A3412" />
      </Pressable>
    </View>
  );
}
