import { makePhoneCall, openWhatsAppChat } from '@/core/services/client-contact-service';
import {
  type CalendarOrderCard,
  type CalendarSection,
  getChronologicalOrders,
} from '@/core/services/orders-calendar-service';
import { KitchenButton, KitchenScreen, OrderCardItem } from '@/ui';
import { formatCurrency } from '@/utils/currency';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { AlertTriangle, CalendarDays, Clock, Filter, Plus, RefreshCw } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

export type CalendarStatusFilter = 'all' | 'active' | 'ready' | 'delivered' | 'overdue';

export default function CalendarScreen() {
  const router = useRouter();
  const [sections, setSections] = useState<CalendarSection[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [selectedFilter, setSelectedFilter] = useState<CalendarStatusFilter>('all');

  const loadCalendar = useCallback(async () => {
    try {
      const data = await getChronologicalOrders();
      setSections(data);
    } catch (error) {
      console.warn('[CalendarScreen] Ошибка загрузки календаря:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadCalendar();
    }, [loadCalendar]),
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadCalendar();
  };

  // Фильтрация заказов внутри секций
  const filteredSections = useMemo(() => {
    if (selectedFilter === 'all') {
      return sections.filter((s) => s.orders.length > 0);
    }

    return sections
      .map((section) => {
        let matchingOrders: CalendarOrderCard[] = [];

        if (selectedFilter === 'overdue') {
          matchingOrders = section.orders.filter(
            (o) => o.urgencyLevel === 'overdue' && o.status !== 'delivered',
          );
        } else if (selectedFilter === 'ready') {
          matchingOrders = section.orders.filter((o) => o.status === 'ready');
        } else if (selectedFilter === 'delivered') {
          matchingOrders = section.orders.filter((o) => o.status === 'delivered');
        } else if (selectedFilter === 'active') {
          matchingOrders = section.orders.filter(
            (o) => o.status !== 'delivered' && o.status !== 'cancelled',
          );
        }

        return {
          ...section,
          totalCakesCount: matchingOrders.length,
          totalRevenueRub: matchingOrders.reduce((sum, o) => sum + o.agreedPriceRub, 0),
          orders: matchingOrders,
        };
      })
      .filter((s) => s.orders.length > 0);
  }, [sections, selectedFilter]);

  // Общие метрики по всем заказам календаря
  const totalSummary = useMemo(() => {
    let cakes = 0;
    let revenue = 0;
    let urgentCount = 0;

    for (const section of sections) {
      for (const o of section.orders) {
        if (o.status !== 'cancelled') {
          cakes += 1;
          revenue += o.agreedPriceRub;
          if (o.urgencyLevel === 'urgent' || o.urgencyLevel === 'overdue') {
            urgentCount += 1;
          }
        }
      }
    }
    return { cakes, revenue, urgentCount };
  }, [sections]);

  const handleFilterPress = (filterKey: CalendarStatusFilter) => {
    void Haptics.selectionAsync().catch(() => {});
    setSelectedFilter(filterKey);
  };

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void handleRefresh()}
            tintColor="#C4552D"
            colors={['#C4552D']}
          />
        }
      >
        {/* Шапка календаря */}
        <View className="mb-4 pt-2">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-xs font-bold text-kitchen-textSecondary uppercase tracking-wider">
                Производственный план · VF-011
              </Text>
              <Text className="text-2xl font-extrabold text-kitchen-textPrimary mt-0.5 font-display">
                Календарь дедлайнов
              </Text>
            </View>

            <KitchenButton
              title="Новый заказ"
              variant="primary"
              size="base"
              icon={<Plus size={16} color="#FFFFFF" />}
              onPress={() => router.push('/(tabs)/orders?openCreate=true')}
              className="px-3.5"
              testID="calendar-add-order-btn"
            />
          </View>

          {/* Плашка сводки */}
          <View className="mt-3 bg-stone-100/90 rounded-2xl p-3 border border-stone-200/70 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <CalendarDays size={18} color="#C4552D" />
              <Text className="text-xs font-semibold text-stone-700">
                Запланировано:{' '}
                <Text className="font-extrabold text-stone-900">
                  {totalSummary.cakes} шт · {formatCurrency(totalSummary.revenue)}
                </Text>
              </Text>
            </View>

            {totalSummary.urgentCount > 0 && (
              <View className="flex-row items-center gap-1 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-300">
                <AlertTriangle size={12} color="#BE123C" />
                <Text className="text-[11px] font-black text-rose-800">
                  {totalSummary.urgentCount} срочных
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Чипы фильтрации (эргономика кухни >= 48 dp) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-4"
          contentContainerStyle={{ gap: 8 }}
        >
          <Pressable
            testID="calendar-filter-all"
            onPress={() => handleFilterPress('all')}
            className={`min-h-[48px] px-4 rounded-xl items-center justify-center border ${
              selectedFilter === 'all'
                ? 'bg-stone-800 border-stone-800'
                : 'bg-white border-stone-200'
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                selectedFilter === 'all' ? 'text-white' : 'text-stone-700'
              }`}
            >
              Все заказы
            </Text>
          </Pressable>

          <Pressable
            testID="calendar-filter-active"
            onPress={() => handleFilterPress('active')}
            className={`min-h-[48px] px-4 rounded-xl items-center justify-center border ${
              selectedFilter === 'active'
                ? 'bg-stone-800 border-stone-800'
                : 'bg-white border-stone-200'
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                selectedFilter === 'active' ? 'text-white' : 'text-stone-700'
              }`}
            >
              В работе
            </Text>
          </Pressable>

          <Pressable
            testID="calendar-filter-ready"
            onPress={() => handleFilterPress('ready')}
            className={`min-h-[48px] px-4 rounded-xl items-center justify-center border ${
              selectedFilter === 'ready'
                ? 'bg-stone-800 border-stone-800'
                : 'bg-white border-stone-200'
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                selectedFilter === 'ready' ? 'text-white' : 'text-stone-700'
              }`}
            >
              Готовы к выдаче
            </Text>
          </Pressable>

          <Pressable
            testID="calendar-filter-delivered"
            onPress={() => handleFilterPress('delivered')}
            className={`min-h-[48px] px-4 rounded-xl items-center justify-center border ${
              selectedFilter === 'delivered'
                ? 'bg-stone-800 border-stone-800'
                : 'bg-white border-stone-200'
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                selectedFilter === 'delivered' ? 'text-white' : 'text-stone-700'
              }`}
            >
              Выданы
            </Text>
          </Pressable>

          <Pressable
            testID="calendar-filter-overdue"
            onPress={() => handleFilterPress('overdue')}
            className={`min-h-[48px] px-4 rounded-xl items-center justify-center border ${
              selectedFilter === 'overdue'
                ? 'bg-rose-700 border-rose-700'
                : 'bg-rose-50 border-rose-200'
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                selectedFilter === 'overdue' ? 'text-white' : 'text-rose-800'
              }`}
            >
              ⚠️ Просрочено
            </Text>
          </Pressable>
        </ScrollView>

        {/* Контент календаря */}
        {isLoading ? (
          <View className="py-20 items-center justify-center">
            <ActivityIndicator size="large" color="#C4552D" />
            <Text className="text-xs text-stone-500 mt-2 font-medium">
              Синхронизация дедлайнов кухни...
            </Text>
          </View>
        ) : filteredSections.length === 0 ? (
          <View className="bg-white rounded-2xl border border-stone-200 p-8 items-center justify-center my-6">
            <Clock size={36} color="#A8A29E" />
            <Text className="text-base font-bold text-stone-800 mt-3 text-center">
              Нет заказов по выбранному фильтру
            </Text>
            <Text className="text-xs text-stone-500 text-center mt-1 max-w-[260px]">
              Создайте новый заказ или переключите фильтр на «Все заказы»
            </Text>
            <KitchenButton
              title="Сбросить фильтры"
              variant="secondary"
              size="base"
              onPress={() => setSelectedFilter('all')}
              className="mt-4 px-5"
            />
          </View>
        ) : (
          <View className="gap-6">
            {filteredSections.map((section) => (
              <View key={section.dateKey} testID={`calendar-section-${section.dateKey}`}>
                {/* Заголовок секции с датой, счетчиком тортов и выручкой */}
                <View className="flex-row items-center justify-between mb-2.5 px-1">
                  <View className="flex-row items-center gap-1.5 flex-1 mr-2">
                    <Text
                      className={`text-xs font-black uppercase tracking-wider ${
                        section.dateKey === 'overdue'
                          ? 'text-rose-700'
                          : section.dateKey === 'today'
                            ? 'text-stone-900'
                            : 'text-stone-600'
                      }`}
                    >
                      {section.title}
                    </Text>
                  </View>

                  <View className="bg-stone-100 px-2.5 py-0.5 rounded-full">
                    <Text className="text-xs font-bold text-stone-700">
                      {section.totalCakesCount} шт · {formatCurrency(section.totalRevenueRub)}
                    </Text>
                  </View>
                </View>

                {/* Список карточек заказов в секции */}
                <View>
                  {section.orders.map((card) => (
                    <OrderCardItem
                      key={card.id}
                      card={card}
                      onPressCard={() => router.push(`/quote/${card.id}`)}
                      onPressCall={() => void makePhoneCall(card.clientPhone)}
                      onPressWhatsApp={() =>
                        void openWhatsAppChat(card.clientPhone, card.clientName, card.orderNumber)
                      }
                      onPressHandover={() => router.push(`/(tabs)/orders?openHandover=${card.id}`)}
                    />
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </KitchenScreen>
  );
}
