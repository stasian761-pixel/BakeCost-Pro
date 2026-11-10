import { KitchenButton, KitchenCard, KitchenScreen } from '@/ui';
import { NBSP, formatCurrency } from '@/utils/currency';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, QrCode, Share2 } from 'lucide-react-native';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';

export default function QuoteScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const router = useRouter();

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <KitchenCard className="mb-4">
          <Text className="text-xs uppercase font-semibold text-kitchen-textSecondary">
            Смета к заказу: {orderId}
          </Text>
          <Text className="text-2xl font-bold text-kitchen-textPrimary mt-1">
            Торт Сникерс (2.0{NBSP}кг)
          </Text>
          <Text className="text-sm text-kitchen-textSecondary mt-1">
            Ручная работа, погрешность веса ±150{NBSP}г
          </Text>

          <View className="h-[1px] bg-kitchen-cardBorder my-3" />

          <View className="space-y-1">
            <View className="flex-row justify-between items-baseline py-1 gap-2">
              <Text className="text-sm text-kitchen-textSecondary flex-1 mr-2">
                Согласованная цена:
              </Text>
              <View className="shrink-0" style={{ flexShrink: 0 }}>
                <Text className="text-sm font-bold text-kitchen-textPrimary">
                  {formatCurrency(3950, { decimals: 0 })}
                </Text>
              </View>
            </View>
            <View className="flex-row justify-between items-baseline py-1 gap-2">
              <Text className="text-sm text-kitchen-textSecondary flex-1 mr-2">Задаток (50%):</Text>
              <View className="shrink-0" style={{ flexShrink: 0 }}>
                <Text className="text-sm font-bold text-kitchen-accentCaramel">
                  {formatCurrency(1975, { decimals: 0 })}
                </Text>
              </View>
            </View>
            <View className="flex-row justify-between items-baseline py-1 gap-2">
              <Text className="text-sm text-kitchen-textSecondary flex-1 mr-2">
                Остаток при получении:
              </Text>
              <View className="shrink-0" style={{ flexShrink: 0 }}>
                <Text className="text-sm font-bold text-kitchen-textPrimary">
                  {formatCurrency(1975, { decimals: 0 })}
                </Text>
              </View>
            </View>
          </View>
        </KitchenCard>

        {/* SBP QR Code Placeholder */}
        <KitchenCard className="items-center py-6 mb-6">
          <QrCode size={120} color="#D97706" />
          <Text className="font-bold text-kitchen-textPrimary text-base mt-3">
            Оплата задатка через СБП
          </Text>
          <Text className="text-xs text-kitchen-textSecondary text-center mt-1">
            Сканируйте QR-код в приложении любого банка РФ
          </Text>
        </KitchenCard>

        <View className="gap-3">
          <KitchenButton
            title="Поделиться сметой (Max / WA)"
            variant="primary"
            size="large"
            icon={<Share2 color="#FFFFFF" size={20} />}
            onPress={() => {}}
          />

          <KitchenButton
            title="Назад"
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
