import { KitchenScreen } from '@/ui';
import { withNonBreakingRuble } from '@/utils/currency';
import { useRouter } from 'expo-router';
import { CalendarDays, Phone, Plus, Share2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

const ordersData = [
  {
    id: 'ord-1',
    date: 'Сегодня · 18:30',
    name: 'Малиновый шёлк',
    client: 'Марина Волкова',
    sum: withNonBreakingRuble('3 500 ₽'),
    balance: withNonBreakingRuble('1 750 ₽'),
    status: 'В работе',
  },
  {
    id: 'ord-2',
    date: 'Завтра · 14:00',
    name: 'Медовик с грушей',
    client: 'cafe Lume',
    sum: withNonBreakingRuble('4 900 ₽'),
    balance: withNonBreakingRuble('2 450 ₽'),
    status: 'Новый',
  },
  {
    id: 'ord-3',
    date: '26 сентября · 12:00',
    name: 'Бенто «Фисташка»',
    client: 'Елена Смирнова',
    sum: withNonBreakingRuble('1 450 ₽'),
    balance: withNonBreakingRuble('0 ₽'),
    status: 'Оплачен',
  },
];

export default function OrdersScreen() {
  const router = useRouter();
  const [view, setView] = useState<'list' | 'calendar'>('list');

  const handleCall = (client: string) => {
    Alert.alert('Звонок клиенту', `Выполняется вызов: ${client}`);
  };

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 }}
      >
        {/* App Header */}
        <View className="flex-row items-center justify-between pt-2 pb-3">
          <View>
            <Text className="text-xs font-semibold text-[#4E8657]">Сентябрь 2026</Text>
            <Text className="font-display text-2xl font-semibold text-[#34302B]">
              Журнал заказов
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/(tabs)/calendar')}
            className="w-10 h-10 rounded-full bg-[#C4552D] items-center justify-center active:scale-95 shadow-sm"
            accessibilityRole="button"
            accessibilityLabel="Новый заказ"
          >
            <Plus size={20} color="#FCFBF9" />
          </Pressable>
        </View>

        {/* Segment Switcher */}
        <View className="flex-row rounded-lg bg-[#EEEAE3] p-1 mt-2 mb-4">
          <Pressable
            onPress={() => setView('list')}
            className={`flex-1 py-2 rounded-md items-center justify-center ${
              view === 'list' ? 'bg-white shadow-sm' : ''
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                view === 'list' ? 'text-[#34302B]' : 'text-[#7F776E]'
              }`}
            >
              Список
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setView('calendar')}
            className={`flex-1 py-2 rounded-md items-center justify-center ${
              view === 'calendar' ? 'bg-white shadow-sm' : ''
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                view === 'calendar' ? 'text-[#34302B]' : 'text-[#7F776E]'
              }`}
            >
              Календарь
            </Text>
          </Pressable>
        </View>

        {view === 'calendar' ? (
          /* Calendar Grid */
          <View className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 p-4 shadow-sm">
            <View className="flex-row justify-between pb-2 border-b border-[rgba(88,80,72,0.08)]">
              {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day) => (
                <Text key={day} className="w-10 text-center text-xs font-semibold text-[#7F776E]">
                  {day}
                </Text>
              ))}
            </View>
            <View className="flex-row flex-wrap justify-between mt-2 gap-y-2">
              {Array.from({ length: 35 }, (_, index) => {
                const dayNum = index < 2 ? '' : `${index - 1}`;
                const isToday = index === 22;
                const hasOrder = index === 23 || index === 25;
                const cellId = `cell-slot-${index}`;
                return (
                  <View
                    key={cellId}
                    className={`w-10 h-10 rounded-lg items-center justify-center ${
                      isToday ? 'bg-[#C4552D]' : hasOrder ? 'bg-[#CAE6CF]' : ''
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        isToday ? 'text-[#FCFBF9]' : hasOrder ? 'text-[#4E8657]' : 'text-[#34302B]'
                      }`}
                    >
                      {dayNum}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : (
          /* Orders List */
          <View className="gap-3">
            {ordersData.map((order) => (
              <View
                key={order.id}
                className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 p-4 shadow-sm"
              >
                <Pressable
                  onPress={() => router.push('/(tabs)/calendar')}
                  className="active:opacity-90"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs font-bold text-[#C4552D]">{order.date}</Text>
                    <Text className="text-[10px] font-bold text-[#4E8657]">{order.status}</Text>
                  </View>
                  <Text className="mt-2 font-display text-base font-semibold text-[#34302B]">
                    {order.name}
                  </Text>
                  <Text className="text-xs text-[#7F776E] mt-0.5">{order.client}</Text>

                  <View className="mt-3 pt-3 border-t border-[rgba(88,80,72,0.08)] flex-row justify-between items-end gap-2">
                    <View className="flex-1 mr-2">
                      <Text className="text-[10px] text-[#7F776E]">Итого</Text>
                      <Text
                        className="text-sm font-bold text-[#34302B] shrink-0"
                        style={{ flexShrink: 0 }}
                      >
                        {order.sum}
                      </Text>
                    </View>
                    <View className="items-end shrink-0" style={{ flexShrink: 0 }}>
                      <Text className="text-[10px] text-[#7F776E]">Остаток</Text>
                      <Text
                        className="text-sm font-bold text-[#34302B] shrink-0"
                        style={{ flexShrink: 0 }}
                      >
                        {order.balance}
                      </Text>
                    </View>
                  </View>
                </Pressable>

                <View className="mt-3 flex-row gap-2 pt-2">
                  <Pressable
                    onPress={() => handleCall(order.client)}
                    className="flex-1 h-9 rounded-md border border-[rgba(88,80,72,0.14)] bg-white/60 flex-row items-center justify-center gap-1.5 active:scale-95"
                  >
                    <Phone size={14} color="#34302B" />
                    <Text className="text-xs font-semibold text-[#34302B]">Звонок</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => router.push('/(tabs)/calendar')}
                    className="flex-1 h-9 rounded-md bg-[#E8CBB5] flex-row items-center justify-center gap-1.5 active:scale-95"
                  >
                    <Share2 size={14} color="#6E331A" />
                    <Text className="text-xs font-semibold text-[#6E331A]">Смета</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </KitchenScreen>
  );
}
