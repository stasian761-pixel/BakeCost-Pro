import { KitchenButton, KitchenCard, KitchenScreen } from '@/ui';
import { withNonBreakingRuble } from '@/utils/currency';
import { useRouter } from 'expo-router';
import { Calendar as CalendarIcon, CheckCircle2, Clock, Phone } from 'lucide-react-native';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';

export default function CalendarScreen() {
  const router = useRouter();

  const orders = [
    {
      id: 'ord-1042',
      number: '#1042',
      client: 'Елена (WhatsApp)',
      dessert: 'Торт Сникерс 2 кг',
      due: 'Сегодня, 18:00',
      total: withNonBreakingRuble('3 950 ₽'),
      deposit: withNonBreakingRuble('2 000 ₽ (получен)'),
      status: 'В работе',
      urgent: true,
    },
    {
      id: 'ord-1043',
      number: '#1043',
      client: 'Алексей (Звонок)',
      dessert: 'Медовик 1.5 кг',
      due: 'Завтра, 12:00',
      total: withNonBreakingRuble('2 700 ₽'),
      deposit: withNonBreakingRuble('1 350 ₽ (получен)'),
      status: 'Ожидает сборки',
      urgent: false,
    },
  ];

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <View className="mb-4 pt-2">
          <Text className="text-sm font-semibold text-kitchen-textSecondary uppercase tracking-wider">
            Производственный план
          </Text>
          <Text className="text-2xl font-bold text-kitchen-textPrimary mt-1">
            Календарь заказов
          </Text>
        </View>

        <View className="gap-3">
          {orders.map((order) => (
            <KitchenCard
              key={order.id}
              onPress={() => router.push(`/quote/${order.id}`)}
              className={order.urgent ? 'border-l-4 border-l-amber-500' : ''}
            >
              <View className="flex-row justify-between items-start mb-2">
                <View>
                  <Text className="text-xs font-bold text-kitchen-accentCaramel">
                    {order.number}
                  </Text>
                  <Text className="text-base font-bold text-kitchen-textPrimary">
                    {order.dessert}
                  </Text>
                </View>
                <View className="bg-gray-100 px-2.5 py-1 rounded-full">
                  <Text className="text-xs font-semibold text-kitchen-textPrimary">
                    {order.status}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center text-xs text-kitchen-textSecondary mb-2">
                <Clock size={14} color="#4B5563" />
                <Text className="ml-1 text-xs text-kitchen-textSecondary font-medium">
                  {order.due}
                </Text>
                <Text className="mx-2 text-kitchen-cardBorder">•</Text>
                <Text className="text-xs text-kitchen-textSecondary">{order.client}</Text>
              </View>

              <View className="flex-row justify-between items-center pt-2 border-t border-kitchen-cardBorder gap-2">
                <Text className="text-sm text-kitchen-profitGreen font-bold flex-1 mr-2">
                  Итого: {order.total}
                </Text>
                <Text
                  className="text-xs text-kitchen-textSecondary shrink-0"
                  style={{ flexShrink: 0 }}
                >
                  Задаток: {order.deposit}
                </Text>
              </View>
            </KitchenCard>
          ))}
        </View>
      </ScrollView>
    </KitchenScreen>
  );
}
