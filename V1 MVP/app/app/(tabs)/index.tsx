import { selectChefName, useBakerySettingsStore } from '@/core/store/settings-store';
import { BetaAppreciationCard, BetaWarningBanner, KitchenScreen } from '@/ui';
import { withNonBreakingRuble } from '@/utils/currency';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  Bell,
  Check,
  ChevronRight,
  CookingPot,
  Maximize2,
  Mic,
  Phone,
  Plus,
  Square,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';

export default function DashboardScreen() {
  const router = useRouter();
  const chefName = useBakerySettingsStore(selectChefName);
  const chefFirstName = chefName.trim().split(/\s+/)[0] || 'Шеф';
  const rawDate = dayjs().locale('ru').format('dddd, D MMMM');
  const formattedDate = rawDate.charAt(0).toUpperCase() + rawDate.slice(1);

  // Состояние статуса заказа на сегодня
  const [isTodayOrderReady, setIsTodayOrderReady] = useState(false);

  // Состояние локальной записи голосовой заметки
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceRecordSeconds, setVoiceRecordSeconds] = useState(0);
  const [voiceToastMessage, setVoiceToastMessage] = useState<string | null>(null);
  const voiceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRecordingVoice) {
      setVoiceRecordSeconds(0);
      voiceTimerRef.current = setInterval(() => {
        setVoiceRecordSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (voiceTimerRef.current) {
        clearInterval(voiceTimerRef.current);
        voiceTimerRef.current = null;
      }
    }
    return () => {
      if (voiceTimerRef.current) {
        clearInterval(voiceTimerRef.current);
      }
    };
  }, [isRecordingVoice]);

  const handleToggleVoiceRecord = async () => {
    if (!isRecordingVoice) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } catch {}
      setIsRecordingVoice(true);
      setVoiceToastMessage(null);
    } else {
      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}
      setIsRecordingVoice(false);
      setVoiceToastMessage('✓ Голосовая заметка сохранена');
      setTimeout(() => {
        setVoiceToastMessage(null);
      }, 3500);
    }
  };

  const handleToggleTodayOrderReady = async () => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
    setIsTodayOrderReady((prev) => !prev);
  };

  const handleCallClient = async (phoneNumber: string) => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await Linking.openURL(`tel:${phoneNumber}`);
    } catch {
      // Игнорируем в окружениях без телефонного модуля
    }
  };

  const formatVoiceTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 }}
      >
        {/* AppHeader Area: Eyebrow + Title + Hands-Free Mic Button */}
        <View className="flex-row justify-between items-start pt-1 pb-3">
          <View className="flex-1 mr-2">
            <Text className="text-xs font-semibold text-[#526D4E]">{formattedDate}</Text>
            <Text className="text-[26px] font-bold text-[#34302B] font-display mt-0.5">
              Добрый день, {chefFirstName}
            </Text>
          </View>

          <View className="items-end gap-1.5">
            <Pressable
              onPress={handleToggleVoiceRecord}
              className={`w-12 h-12 rounded-full border items-center justify-center shadow-sm active:scale-95 ${
                isRecordingVoice
                  ? 'bg-[#C4552D] border-[#C4552D]'
                  : 'border-[rgba(88,80,72,0.12)] bg-white/70'
              }`}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={isRecordingVoice ? 'Остановить запись' : 'Голосовой помощник'}
            >
              {isRecordingVoice ? (
                <Square size={18} color="#FFFFFF" />
              ) : (
                <Mic size={20} color="#C4552D" />
              )}
            </Pressable>

            {isRecordingVoice && (
              <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full bg-[#C4552D]/15">
                <View className="w-2 h-2 rounded-full bg-[#C4552D]" />
                <Text className="text-[11px] font-bold text-[#C4552D] font-mono">
                  {formatVoiceTime(voiceRecordSeconds)}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Уведомление о сохранении голосовой заметки */}
        {voiceToastMessage && (
          <View className="mb-3 px-3.5 py-2 rounded-xl bg-[#EAF5EC] border border-[#4E8657]/30 flex-row items-center gap-2 shadow-sm">
            <Check size={16} color="#2A5932" />
            <Text className="text-xs font-semibold text-[#2A5932] flex-1">
              {voiceToastMessage}
            </Text>
          </View>
        )}

        {/* Ненавязчивый баннер срока бета-теста (за 5 дней до окончания) */}
        <BetaWarningBanner />

        {/* Weekly Summary Card */}
        <View className="rounded-2xl border border-[rgba(88,80,72,0.1)] bg-white/80 p-5 shadow-sm backdrop-blur-xl mb-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-medium text-[#7F776E]">Сводка недели</Text>
            <View className="flex-row items-center gap-1">
              <View className="w-2 h-2 rounded-full bg-[#4E8657]" />
              <Text className="text-xs font-semibold text-[#4E8657]">+12%</Text>
            </View>
          </View>
          <Text className="text-[38px] font-bold text-[#34302B] font-display leading-none my-3">
            {withNonBreakingRuble('84 300 ₽')}
          </Text>
          <View className="flex-row gap-3">
            <View className="flex-1 rounded-xl border border-[rgba(88,80,72,0.08)] bg-white/60 p-3">
              <Text className="text-xs font-medium text-[#7F776E]">Заказов</Text>
              <Text className="text-sm font-bold text-[#34302B] font-display mt-1">
                {withNonBreakingRuble('8 • 61 200 ₽')}
              </Text>
            </View>
            <View className="flex-1 rounded-xl border border-[rgba(88,80,72,0.08)] bg-white/60 p-3">
              <Text className="text-xs font-medium text-[#7F776E]">Чистая прибыль</Text>
              <Text className="text-sm font-bold text-[#34302B] font-display mt-1">
                {withNonBreakingRuble('23 100 ₽')}
              </Text>
            </View>
          </View>
        </View>

        {/* Urgent Orders Section */}
        <View className="flex-row gap-3 mb-5">
          {/* Today Card */}
          <View
            className={`flex-1 rounded-2xl border p-4 shadow-sm backdrop-blur-xl ${
              isTodayOrderReady
                ? 'border-[#8AC095] bg-[#F3FAF4]'
                : 'border-[rgba(88,80,72,0.1)] bg-white/80'
            }`}
          >
            <View className="flex-row items-center mb-1.5">
              <View
                className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                  isTodayOrderReady ? 'bg-[#4E8657]' : 'bg-[#C4552D]'
                }`}
              />
              <Text
                className={`text-[11px] font-bold tracking-wider uppercase ${
                  isTodayOrderReady ? 'text-[#4E8657]' : 'text-[#C4552D]'
                }`}
              >
                {isTodayOrderReady ? 'ГОТОВ К ВЫДАЧЕ' : 'СЕГОДНЯ'}
              </Text>
            </View>
            <Text className="text-base font-bold text-[#34302B] font-display leading-tight">
              Торт «Малиновый»
            </Text>
            <Text className="text-xs text-[#7F776E] mt-1 mb-2.5">Марина • 18:30</Text>
            <Text
              className={`text-2xl font-bold font-display mb-3 ${
                isTodayOrderReady ? 'text-[#4E8657]' : 'text-[#C4552D]'
              }`}
            >
              {isTodayOrderReady ? '✓ Собран' : '00:24:10'}
            </Text>
            <View className="flex-row gap-2 items-center">
              <Pressable
                onPress={handleToggleTodayOrderReady}
                className={`flex-1 min-h-[48px] rounded-xl items-center justify-center active:scale-[0.98] ${
                  isTodayOrderReady ? 'bg-[#4E8657]' : 'bg-[#C4552D]'
                }`}
                accessibilityRole="button"
                accessibilityLabel="Готов"
              >
                <Text className="text-white font-bold text-sm">
                  {isTodayOrderReady ? '✓ Готов' : 'Готов'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => handleCallClient('+79134567890')}
                className="w-12 h-12 rounded-xl border border-[rgba(88,80,72,0.15)] bg-white/80 items-center justify-center active:scale-[0.98] active:bg-[#F9EFE7]"
                accessibilityRole="button"
                accessibilityLabel="Позвонить клиенту"
              >
                <Phone size={18} color="#34302B" />
              </Pressable>
            </View>
          </View>

          {/* Tomorrow Card */}
          <View className="flex-1 rounded-2xl border border-[rgba(88,80,72,0.1)] bg-white/80 p-4 shadow-sm backdrop-blur-xl">
            <View className="flex-row items-center mb-1.5">
              <View className="w-1.5 h-1.5 rounded-full bg-[#4E8657] mr-1.5" />
              <Text className="text-[11px] font-bold text-[#4E8657] tracking-wider uppercase">
                ЗАВТРА
              </Text>
            </View>
            <Text className="text-base font-bold text-[#34302B] font-display leading-tight">
              Медовик, 3 кг
            </Text>
            <Text className="text-xs text-[#7F776E] mt-1 mb-2.5">cafe Lume • 14:00</Text>
            <Text className="text-2xl font-bold text-[#4E8657] font-display mb-3">14:00</Text>
            <Pressable
              onPress={() => router.push('/(tabs)/orders?orderId=ord-1043')}
              className="w-full min-h-[48px] bg-[#4E8657] rounded-xl items-center justify-center active:scale-[0.98]"
              accessibilityRole="button"
              accessibilityLabel="Открыть заказ"
            >
              <Text className="text-white font-bold text-sm">Открыть</Text>
            </Pressable>
          </View>
        </View>

        {/* Quick Actions Section */}
        <View className="mb-5">
          <Text className="text-base font-bold text-[#34302B] font-display mb-3">
            Быстрые действия
          </Text>
          <View className="flex-row gap-3">
            <Pressable
              onPress={() => router.push('/(tabs)/orders?openCreate=true')}
              className="flex-1 h-20 rounded-xl border border-[rgba(88,80,72,0.1)] bg-white/80 items-center justify-center p-2 shadow-sm active:scale-[0.98]"
              accessibilityRole="button"
              accessibilityLabel="Заказ"
            >
              <Plus size={22} color="#C4552D" />
              <Text className="text-xs font-semibold text-[#34302B] mt-1.5 font-sans">+ Заказ</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/calculator')}
              className="flex-1 h-20 rounded-xl border border-[rgba(88,80,72,0.1)] bg-white/80 items-center justify-center p-2 shadow-sm active:scale-[0.98]"
              accessibilityRole="button"
              accessibilityLabel="Десерт"
            >
              <CookingPot size={22} color="#C4552D" />
              <Text className="text-xs font-semibold text-[#34302B] mt-1.5 font-sans">+ Десерт</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/pan-scaler')}
              className="flex-1 h-20 rounded-xl border border-[rgba(88,80,72,0.1)] bg-white/80 items-center justify-center p-2 shadow-sm active:scale-[0.98]"
              accessibilityRole="button"
              accessibilityLabel="Форма"
            >
              <Maximize2 size={22} color="#C4552D" />
              <Text className="text-xs font-semibold text-[#34302B] mt-1.5 font-sans">Форма</Text>
            </Pressable>
          </View>
        </View>

        {/* Inflation Alert Banner */}
        <Pressable
          onPress={() => router.push('/(tabs)/pantry')}
          className="min-h-[56px] rounded-2xl border border-[#E8CBB5] bg-[#F9EFE7] p-3.5 flex-row items-center shadow-sm active:scale-[0.99]"
          accessibilityRole="button"
          accessibilityLabel="Предупреждение о росте цен на ингредиенты"
        >
          <View className="w-12 h-12 rounded-xl bg-[#F0D5C3] items-center justify-center mr-3">
            <Bell size={20} color="#C4552D" />
          </View>
          <View className="flex-1">
            <Text className="font-bold text-sm text-[#34302B]">Подорожало 3 ингредиента</Text>
            <Text className="text-xs text-[#7F776E] mt-0.5">
              Сливки, масло и шоколад требуют внимания
            </Text>
          </View>
          <ChevronRight size={18} color="#7F776E" />
        </Pressable>

        {/* Напоминание и благодарность за участие в закрытом бета-тесте (35 дней) */}
        <BetaAppreciationCard />
      </ScrollView>
    </KitchenScreen>
  );
}
