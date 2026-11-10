import { KitchenButton, KitchenCard, KitchenScreen } from '@/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Cake } from 'lucide-react-native';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';

export default function DessertDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <KitchenCard className="mb-4">
          <View className="flex-row items-center mb-2">
            <Cake size={24} color="#D97706" />
            <Text className="text-xl font-bold text-kitchen-textPrimary ml-2">Десерт: {id}</Text>
          </View>
          <Text className="text-sm text-kitchen-textSecondary">
            Параметры рецептуры, технологические срезки (12%), упёк бисквита (10%) и себестоимость
            полуфабрикатов.
          </Text>
        </KitchenCard>

        <KitchenCard className="mb-6">
          <Text className="font-bold text-kitchen-textPrimary text-base mb-2">
            Полуфабрикаты в составе:
          </Text>
          <View className="space-y-1">
            <Text className="text-sm text-kitchen-textSecondary">
              • Шоколадный шифон (d=18 см, 550 г)
            </Text>
            <Text className="text-sm text-kitchen-textSecondary">
              • Крем-чиз на сливках (650 г)
            </Text>
            <Text className="text-sm text-kitchen-textSecondary">
              • Домашняя карамель с арахисом (350 г)
            </Text>
          </View>
        </KitchenCard>

        <KitchenButton
          title="Вернуться назад"
          variant="secondary"
          size="large"
          icon={<ArrowLeft color="#111827" size={20} />}
          onPress={() => router.back()}
        />
      </ScrollView>
    </KitchenScreen>
  );
}
