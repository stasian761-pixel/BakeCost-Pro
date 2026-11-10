import { KitchenButton, KitchenCard, KitchenScreen } from '@/ui';
import { useRouter } from 'expo-router';
import { ArrowLeft, Scale } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

export default function PanScalerModal() {
  const router = useRouter();
  const [sourceDiameter] = useState(16);
  const [targetDiameter] = useState(22);

  // K = (target / source)^2 = (22 / 16)^2 = 1.89
  const ratio = ((targetDiameter * targetDiameter) / (sourceDiameter * sourceDiameter)).toFixed(2);

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <KitchenCard className="mb-4">
          <View className="flex-row items-center mb-2">
            <Scale size={24} color="#D97706" />
            <Text className="text-xl font-bold text-kitchen-textPrimary ml-2">
              Пересчет форм для выпечки
            </Text>
          </View>
          <Text className="text-sm text-kitchen-textSecondary">
            Экспресс-масштабирование рецептов по формуле K = D₂² / D₁² с округлением яиц до целых.
          </Text>
        </KitchenCard>

        <KitchenCard className="mb-6">
          <View className="flex-row justify-between items-center py-2">
            <Text className="text-base text-kitchen-textSecondary">Исходный диаметр (D₁):</Text>
            <Text className="text-lg font-bold text-kitchen-textPrimary">{sourceDiameter} см</Text>
          </View>
          <View className="flex-row justify-between items-center py-2">
            <Text className="text-base text-kitchen-textSecondary">Целевой диаметр (D₂):</Text>
            <Text className="text-lg font-bold text-kitchen-textPrimary">{targetDiameter} см</Text>
          </View>
          <View className="h-[1px] bg-kitchen-cardBorder my-2" />
          <View className="flex-row justify-between items-center py-2">
            <Text className="text-base font-bold text-kitchen-textPrimary">
              Коэффициент пересчета (K):
            </Text>
            <Text className="text-2xl font-black text-kitchen-accentCaramel">×{ratio}</Text>
          </View>
        </KitchenCard>

        <View className="gap-3">
          <KitchenButton
            title="Применить к десерту"
            variant="primary"
            size="large"
            onPress={() => router.back()}
          />
          <KitchenButton
            title="Закрыть"
            variant="secondary"
            size="large"
            icon={<ArrowLeft color="#111827" size={20} />}
            onPress={() => router.back()}
          />
        </View>
      </ScrollView>
    </KitchenScreen>
  );
}
