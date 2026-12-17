import { useBetaAccessStore } from '@/core/store/beta-access-store';
import { KitchenButton } from '@/ui/KitchenButton';
import { KitchenCard } from '@/ui/KitchenCard';
import * as Haptics from 'expo-haptics';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Text,
  TextInput,
  View,
} from 'react-native';

export function BetaAccessGate() {
  const { status, isActivated, isLoading, errorMessage, activate, syncPulse } =
    useBetaAccessStore();
  const [code, setCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isCheckingExtension, setIsCheckingExtension] = useState(false);

  // Если приложение активно или находится в режиме предупреждения (<= 5 дней), не блокируем экран
  if (status === 'active' || status === 'warning') {
    return null;
  }

  // Пока идет начальная загрузка статуса из SQLite/localStorage, скрываем модалку
  if (isLoading && isActivated) {
    return null;
  }

  const handleActivate = async () => {
    if (!code.trim()) {
      setLocalError('Пожалуйста, введите ключ шефа');
      return;
    }
    setLocalError(null);

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    const res = await activate(code);
    if (res.success) {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } else if (res.error) {
      setLocalError(res.error);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    }
  };

  // ЭКРАН 0: Ключ отозван из-за неактивности или нарушения привязки к устройству (Revoked Screen без контактов)
  if (status === 'revoked') {
    return (
      <Modal visible animationType="fade" transparent={false}>
        <View className="flex-1 bg-[#FAF7F2] justify-center items-center px-6">
          <KitchenCard className="w-full max-w-[420px] bg-white/95 border border-[rgba(88,80,72,0.15)] shadow-md p-6 items-center">
            <View className="w-16 h-16 rounded-2xl bg-[#C4552D]/10 items-center justify-center mb-4">
              <Lock size={32} color="#C4552D" />
            </View>

            <Text className="text-xl font-bold text-[#34302B] font-display text-center mb-2">
              Участие в закрытом пуле завершено
            </Text>

            <Text className="text-xs text-[#7F776E] font-sans text-center leading-relaxed">
              Место в тестовой группе из 15 мастеров передано следующему участнику из листа
              ожидания. Все ваши рецепты и расчёты сохранены в памяти телефона — вы сможете
              продолжить работу с ними в публичном релизе приложения.
            </Text>
          </KitchenCard>
        </View>
      </Modal>
    );
  }

  // ЭКРАН 1: Тайм-лимит 35 дней истек (Expired Screen)
  if (status === 'expired') {
    const handleCheckExtension = async () => {
      setIsCheckingExtension(true);
      try {
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        await syncPulse();
      } finally {
        setIsCheckingExtension(false);
      }
    };

    return (
      <Modal visible animationType="fade" transparent={false}>
        <View className="flex-1 bg-[#FAF7F2] justify-center items-center px-6">
          <KitchenCard className="w-full max-w-[420px] bg-white/95 border border-[rgba(88,80,72,0.15)] shadow-md p-6 items-center">
            <View className="w-16 h-16 rounded-2xl bg-[#C4552D]/10 items-center justify-center mb-4">
              <Lock size={32} color="#C4552D" />
            </View>

            <Text className="text-xl font-bold text-[#34302B] font-display text-center mb-2">
              Тестовый период завершен
            </Text>

            <Text className="text-sm font-semibold text-[#C4552D] font-sans text-center mb-3">
              Тестовый период закрытого бета-теста завершен. Спасибо за участие!
            </Text>

            <Text className="text-xs text-[#7F776E] font-sans text-center leading-relaxed mb-6">
              Все ваши рецепты, заказы и база клиентов надёжно сохранены в памяти телефона и
              автоматически перенесутся в следующее обновление. Если вам начислены 3 месяца PRO или
              снято ограничение срока, нажмите кнопку ниже при подключённом интернете.
            </Text>

            <View className="w-full">
              <KitchenButton
                title={isCheckingExtension ? 'Проверяем доступ...' : 'Проверить продление доступа'}
                variant="primary"
                size="large"
                onPress={handleCheckExtension}
                disabled={isCheckingExtension}
              />
            </View>
          </KitchenCard>
        </View>
      </Modal>
    );
  }

  // ЭКРАН 2: Первичный ввод инвайт-ключа шефа (Activation Gate)
  if (status === 'unactivated') {
    return (
      <Modal visible animationType="fade" transparent={false}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 bg-[#FAF7F2] justify-center items-center px-6"
        >
          <KitchenCard className="w-full max-w-[420px] bg-white/95 border border-[rgba(88,80,72,0.15)] shadow-md p-6">
            <View className="flex-row items-center gap-3 mb-4">
              <View className="w-12 h-12 rounded-2xl bg-[#526D4E]/10 items-center justify-center">
                <KeyRound size={24} color="#526D4E" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-semibold text-[#526D4E] uppercase tracking-wider font-display">
                  Закрытый клуб шефов
                </Text>
                <Text className="text-lg font-bold text-[#34302B] font-display">BakeCost Pro</Text>
              </View>
            </View>

            <Text className="text-xs text-[#7F776E] font-sans leading-relaxed mb-4">
              Приложение находится на этапе закрытого тестирования с 15 кондитерами. Введите ваш
              персональный ключ шефа для активации доступа на 35 дней.
            </Text>

            <View className="mb-4">
              <Text className="text-xs font-semibold text-[#34302B] font-sans mb-1.5">
                Ключ доступа шефа:
              </Text>
              <TextInput
                value={code}
                onChangeText={(text) => {
                  setCode(text);
                  if (localError) setLocalError(null);
                }}
                placeholder="например: CHEF-2026-01"
                placeholderTextColor="#A8A29E"
                autoCapitalize="characters"
                autoCorrect={false}
                accessibilityLabel="Поле ввода ключа шефа"
                className="w-full min-h-[52px] px-4 rounded-xl border border-[rgba(88,80,72,0.2)] bg-[#FAF7F2] text-[#34302B] font-display font-bold text-base tracking-widest"
              />
              <Text className="text-[11px] text-[#7F776E] font-sans mt-1">
                Ключи выдаются лично организатором тестирования (15 шефов).
              </Text>
            </View>

            {(localError || errorMessage) && (
              <View className="mb-4 p-3 rounded-xl bg-[#FEE2E2] border border-[#EF4444]/20">
                <Text className="text-xs font-semibold text-[#B91C1C] font-sans text-center">
                  {localError ?? errorMessage}
                </Text>
              </View>
            )}

            <KitchenButton
              title={isLoading ? 'Проверка ключа...' : 'Активировать доступ'}
              variant="primary"
              size="large"
              icon={
                isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <ShieldCheck size={20} color="#FFFFFF" />
                )
              }
              onPress={handleActivate}
              disabled={isLoading}
            />
          </KitchenCard>
        </KeyboardAvoidingView>
      </Modal>
    );
  }

  return null;
}
