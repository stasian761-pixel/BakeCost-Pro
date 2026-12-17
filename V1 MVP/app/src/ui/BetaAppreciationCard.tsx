import { useBetaAccessStore } from '@/core/store/beta-access-store';
import { Heart, KeyRound, MessageCircle, ShieldCheck, Sparkles, Timer } from 'lucide-react-native';
import type React from 'react';
import { Alert, Linking, Platform, Pressable, Text, View } from 'react-native';

export interface BetaAppreciationCardProps {
  className?: string;
  testID?: string;
}

export const BetaAppreciationCard: React.FC<BetaAppreciationCardProps> = ({
  className = '',
  testID = 'beta-appreciation-card',
}) => {
  const { activatedKey, daysRemaining, rewardTier, graceUnlocked } = useBetaAccessStore();
  const durationLabel = graceUnlocked
    ? 'Без лимита'
    : daysRemaining > 0
      ? `${daysRemaining} дн.`
      : '35 дн.';

  const handleFeedbackPress = async () => {
    const feedbackUrl = 'https://t.me/Bake_inform_bot?start=feedback';
    try {
      const supported = await Linking.canOpenURL(feedbackUrl);
      if (supported) {
        await Linking.openURL(feedbackUrl);
      } else {
        if (Platform.OS === 'web') {
          window.open(feedbackUrl, '_blank');
        } else {
          Alert.alert(
            'Обратная связь',
            'Напишите ваши предложения и пожелания разработчикам BakeCost Pro в Telegram: @Bake_inform_bot',
          );
        }
      }
    } catch {
      // Fallback
      if (Platform.OS === 'web') {
        window.open(feedbackUrl, '_blank');
      }
    }
  };

  return (
    <View
      testID={testID}
      className={`rounded-2xl border border-[rgba(88,80,72,0.12)] bg-white/85 p-5 shadow-sm backdrop-blur-xl mt-4 mb-2 ${className}`}
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.88)',
        borderColor: 'rgba(88, 80, 72, 0.12)',
        borderWidth: 1,
        borderRadius: 16,
      }}
    >
      {/* Верхний бейдж и статус закрытого тестирования */}
      <View className="flex-row items-center justify-between mb-2.5">
        <View className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E8CBB5]/35 border border-[#E8CBB5]/60">
          <Sparkles size={13} color="#C4552D" />
          <Text className="text-[11px] font-bold text-[#6E331A] uppercase tracking-wider font-display">
            Закрытый бета-тест • 15 шефов
          </Text>
        </View>
        <View className="flex-row items-center gap-1">
          <View className="w-2 h-2 rounded-full bg-[#4E8657]" />
          <Text className="text-xs font-semibold text-[#4E8657] font-sans">Активен</Text>
        </View>
      </View>

      {/* Заголовок благодарности */}
      <View className="flex-row items-center gap-2 mb-1.5">
        <Heart size={20} color="#C4552D" fill="#C4552D" />
        <Text className="text-lg font-bold text-[#34302B] font-display">Спасибо за участие!</Text>
      </View>

      {/* Текст обращения к шеф-кондитеру */}
      <Text className="text-xs text-[#7F776E] leading-relaxed font-sans mb-3.5">
        Вы тестируете закрытую версию BakeCost Pro. Ваши расчёты себестоимости и отзывы помогают нам
        создать идеальный кухонный инструмент. Приложение работает на 100% офлайн — ваши рецепты и
        данные остаются исключительно на вашем устройстве.
      </Text>

      {/* Информационные плашки: Дни, Ключ, Offline */}
      <View className="flex-row flex-wrap gap-2 mb-3.5">
        <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.1)]">
          <Timer size={14} color="#C4552D" />
          <Text className="text-xs font-medium text-[#34302B] font-sans">
            Осталось: <Text className="font-bold text-[#C4552D] font-display">{durationLabel}</Text>
          </Text>
        </View>

        {rewardTier === 'founding_chef_pro_3m' && (
          <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#4E8657]/10 border border-[#4E8657]/25">
            <Sparkles size={14} color="#4E8657" />
            <Text className="text-xs font-bold text-[#4E8657] font-display">
              PRO 3 мес + скидка
            </Text>
          </View>
        )}

        <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.1)]">
          <KeyRound size={14} color="#526D4E" />
          <Text className="text-xs font-medium text-[#34302B] font-sans">
            Ключ:{' '}
            <Text className="font-bold text-[#526D4E] font-display">
              {activatedKey ?? 'CHEF-2026-01'}
            </Text>
          </Text>
        </View>

        <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.1)]">
          <ShieldCheck size={14} color="#4E8657" />
          <Text className="text-xs font-medium text-[#4E8657] font-sans">100% Офлайн</Text>
        </View>
      </View>

      {/* CTA-кнопка обратной связи (высота >= 48 dp по кухонной эргономике) */}
      <Pressable
        onPress={handleFeedbackPress}
        testID="beta-feedback-button"
        accessibilityRole="button"
        accessibilityLabel="Написать автору или поделиться идеей"
        className="w-full min-h-[48px] h-12 rounded-xl border border-[rgba(88,80,72,0.14)] bg-white/95 items-center justify-center flex-row gap-2 active:bg-[#FAF7F2] active:scale-[0.99] shadow-sm"
      >
        <MessageCircle size={18} color="#C4552D" />
        <Text className="text-sm font-bold text-[#34302B] font-sans">
          Задать вопрос или предложить идею
        </Text>
      </Pressable>
    </View>
  );
};
