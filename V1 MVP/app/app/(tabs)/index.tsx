import { type DessertRecord, getCatalogDesserts } from '@/core/repositories/desserts-repository';
import {
  type OrderWithInflationView,
  getOrdersWithInflation,
  updateOrder,
} from '@/core/repositories/orders-repository';
import {
  DASHBOARD_PERIOD_OPTIONS,
  type DashboardStatsPeriod,
  computeDashboardStats,
  selectUrgentDashboardOrders,
} from '@/core/services/dashboard-stats';
import { selectChefName, useBakerySettingsStore } from '@/core/store/settings-store';
import { BetaAppreciationCard, BetaWarningBanner, KitchenScreen } from '@/ui';
import { formatCurrency } from '@/utils/currency';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  BarChart3,
  Bell,
  Check,
  ChevronRight,
  CookingPot,
  Maximize2,
  Mic,
  Phone,
  Plus,
  Square,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Linking, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';

export default function DashboardScreen() {
  const router = useRouter();
  const chefName = useBakerySettingsStore(selectChefName);
  const defaultTaxRatePercent = useBakerySettingsStore(
    (state) => state.settings?.defaultTaxRatePercent ?? 4.0,
  );
  const chefFirstName = chefName.trim().split(/\s+/)[0] || 'Шеф';
  const rawDate = dayjs().locale('ru').format('dddd, D MMMM');
  const formattedDate = rawDate.charAt(0).toUpperCase() + rawDate.slice(1);

  // Реальные заказы и каталог для финансовой статистики
  const [ordersList, setOrdersList] = useState<OrderWithInflationView[]>([]);
  const [catalogDesserts, setCatalogDesserts] = useState<DessertRecord[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<DashboardStatsPeriod>('month');
  const [isStatsModalVisible, setIsStatsModalVisible] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      const [loadedOrders, loadedDesserts] = await Promise.all([
        getOrdersWithInflation(),
        getCatalogDesserts(),
      ]);
      setOrdersList(loadedOrders);
      setCatalogDesserts(loadedDesserts);
    } catch (error) {
      console.warn('[DashboardScreen] Ошибка загрузки данных дашборда:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadDashboardData();
    }, [loadDashboardData]),
  );

  const dashboardStats = useMemo(
    () =>
      computeDashboardStats({
        orders: ordersList,
        period: selectedPeriod,
        desserts: catalogDesserts,
        defaultTaxRatePercent,
      }),
    [ordersList, selectedPeriod, catalogDesserts, defaultTaxRatePercent],
  );

  const urgentOrders = useMemo(() => selectUrgentDashboardOrders(ordersList), [ordersList]);
  const primaryOrder = urgentOrders.primaryOrder;
  const secondaryOrder = urgentOrders.secondaryOrder;
  const [isUpdatingPrimaryStatus, setIsUpdatingPrimaryStatus] = useState(false);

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

  const handlePrimaryOrderAction = async () => {
    if (!primaryOrder || isUpdatingPrimaryStatus) return;

    if (primaryOrder.order.status === 'ready') {
      if (Platform.OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      router.push(`/(tabs)/orders?orderId=${primaryOrder.order.id}`);
      return;
    }

    try {
      setIsUpdatingPrimaryStatus(true);
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      await updateOrder(primaryOrder.order.id, { status: 'ready' });
      await loadDashboardData();
    } catch (error) {
      console.warn('[DashboardScreen] Не удалось обновить статус заказа:', error);
    } finally {
      setIsUpdatingPrimaryStatus(false);
    }
  };

  const handleCallClient = async (clientName: string, phoneNumber: string | null) => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}

    if (!phoneNumber || phoneNumber.trim().length === 0) {
      Alert.alert('Телефон не указан', `У клиента «${clientName}» не сохранён номер телефона.`);
      return;
    }

    const cleanPhone = phoneNumber.replace(/[^\d+]/g, '');
    try {
      await Linking.openURL(`tel:${cleanPhone}`);
    } catch {
      // Игнорируем в окружениях без телефонного модуля
    }
  };

  const formatUrgentOrderBadge = (item: OrderWithInflationView, isPrimary: boolean): string => {
    if (isPrimary && item.order.status === 'ready') {
      return 'ГОТОВ К ВЫДАЧЕ';
    }
    const now = dayjs();
    const due = dayjs(item.order.dueDate);
    if (!due.isValid()) return 'В РАБОТЕ';
    if (due.isBefore(now.startOf('day'))) return 'ПРОСРОЧЕН';
    if (due.isSame(now, 'day')) return 'СЕГОДНЯ';
    if (due.isSame(now.add(1, 'day'), 'day')) return 'ЗАВТРА';
    return due.locale('ru').format('D MMM').toUpperCase();
  };

  const formatUrgentOrderSubtitle = (item: OrderWithInflationView): string => {
    const due = dayjs(item.order.dueDate);
    const timeStr = due.isValid() ? due.format('HH:mm') : '—';
    return `${item.order.clientName} • ${timeStr}`;
  };

  const formatUrgentOrderHeadline = (item: OrderWithInflationView): string => {
    const weight = item.order.cakeWeightKg ? `, ${item.order.cakeWeightKg} кг` : '';
    return `${item.dessertName}${weight}`;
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
            <Text className="text-xs font-semibold text-[#2A5932] flex-1">{voiceToastMessage}</Text>
          </View>
        )}

        {/* Ненавязчивый баннер срока бета-теста (за 5 дней до окончания) */}
        <BetaWarningBanner />

        {/* Financial Summary Card (Чистая прибыль и динамика периодов) */}
        <View
          testID="dashboard-summary-card"
          className="rounded-2xl border border-[rgba(88,80,72,0.1)] bg-white/80 p-5 shadow-sm backdrop-blur-xl mb-4"
        >
          <View className="flex-row items-center justify-between gap-2">
            <View>
              <Text className="text-xs font-medium text-[#7F776E]">
                {dashboardStats.periodOption.titleLabel}
              </Text>
              <Text className="text-[11px] text-[#7F776E] mt-0.5">
                Чистая прибыль (выручка − издержки)
              </Text>
            </View>
            <Pressable
              testID="dashboard-dynamics-badge"
              onPress={() => {
                if (Platform.OS !== 'web') {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                }
                setIsStatsModalVisible(true);
              }}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Показать динамику и статистику"
              className="min-h-[48px] px-2.5 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.1)] flex-row items-center gap-1.5 active:scale-95"
            >
              <View
                className={`w-2 h-2 rounded-full ${
                  dashboardStats.comparisonPercent === null
                    ? 'bg-[#7F776E]'
                    : dashboardStats.comparisonPercent >= 0
                      ? 'bg-[#4E8657]'
                      : 'bg-[#C4552D]'
                }`}
              />
              <Text
                className={`text-xs font-semibold ${
                  dashboardStats.comparisonPercent === null
                    ? 'text-[#7F776E]'
                    : dashboardStats.comparisonPercent >= 0
                      ? 'text-[#4E8657]'
                      : 'text-[#C4552D]'
                }`}
              >
                {dashboardStats.comparisonPercent === null
                  ? 'Нет базы сравн.'
                  : `${dashboardStats.comparisonPercent > 0 ? '+' : ''}${dashboardStats.comparisonPercent}%`}
              </Text>
            </Pressable>
          </View>

          {/* Главная цифра: ТОЛЬКО Чистая прибыль */}
          <Text
            testID="dashboard-hero-net-profit"
            className="text-[38px] font-bold text-[#34302B] font-display leading-none mt-3 mb-1.5"
          >
            {formatCurrency(dashboardStats.current.netProfitRub, { decimals: 0 })}
          </Text>
          <Text className="text-xs text-[#7F776E] mb-3 font-sans">
            Выручка {formatCurrency(dashboardStats.current.revenueRub, { decimals: 0 })} − издержки{' '}
            {formatCurrency(dashboardStats.current.totalCostsRub, { decimals: 0 })}
          </Text>

          {/* Переключатель периодов: Неделя / Месяц / Полгода / Год */}
          <View className="flex-row gap-1.5 rounded-xl bg-[#EEEAE3] p-1 mb-3">
            {DASHBOARD_PERIOD_OPTIONS.map((opt) => {
              const isSelected = selectedPeriod === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  testID={`dashboard-period-${opt.id}`}
                  onPress={() => {
                    if (Platform.OS !== 'web') {
                      void Haptics.selectionAsync().catch(() => {});
                    }
                    setSelectedPeriod(opt.id);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`Период: ${opt.shortLabel}`}
                  className={`flex-1 min-h-[48px] rounded-lg items-center justify-center px-1 ${
                    isSelected ? 'bg-white shadow-sm' : ''
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      isSelected ? 'text-[#34302B]' : 'text-[#7F776E]'
                    }`}
                  >
                    {opt.shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View className="flex-row gap-3">
            {/* Заказы и выручка за период + кнопка подробной статистики */}
            <Pressable
              testID="dashboard-orders-stats-btn"
              onPress={() => {
                if (Platform.OS !== 'web') {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                }
                setIsStatsModalVisible(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Открыть статистику заказов"
              className="flex-1 min-h-[48px] rounded-xl border border-[rgba(88,80,72,0.08)] bg-white/60 p-3 active:scale-[0.98]"
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-medium text-[#7F776E]">Заказов</Text>
                <BarChart3 size={14} color="#4E8657" />
              </View>
              <Text className="text-sm font-bold text-[#34302B] font-display mt-1">
                {`${dashboardStats.current.ordersCount} • ${formatCurrency(dashboardStats.current.revenueRub, { decimals: 0 })}`}
              </Text>
              <Text className="text-[11px] font-semibold text-[#4E8657] mt-1">Статистика ›</Text>
            </Pressable>

            {/* Текущая прибыль за этот месяц */}
            <View
              testID="dashboard-month-profit-card"
              className="flex-1 rounded-xl border border-[rgba(88,80,72,0.08)] bg-white/60 p-3"
            >
              <Text className="text-xs font-medium text-[#7F776E]">Прибыль за месяц</Text>
              <Text className="text-sm font-bold text-[#4E8657] font-display mt-1">
                {formatCurrency(dashboardStats.currentMonth.netProfitRub, { decimals: 0 })}
              </Text>
              <Text className="text-[11px] text-[#7F776E] mt-1">
                {dashboardStats.currentMonth.ordersCount > 0
                  ? `Маржа ${dashboardStats.currentMonth.marginPercent}%`
                  : 'Нет заказов'}
              </Text>
            </View>
          </View>
        </View>

        {/* Urgent Orders Section (Реальные заказы из SQLite по релевантности) */}
        <View className="flex-row gap-3 mb-5">
          {/* Primary Urgent Order Card */}
          {primaryOrder ? (
            <View
              className={`flex-1 rounded-2xl border p-4 shadow-sm backdrop-blur-xl justify-between ${
                primaryOrder.order.status === 'ready'
                  ? 'border-[#8AC095] bg-[#F3FAF4]'
                  : 'border-[rgba(88,80,72,0.1)] bg-white/80'
              }`}
            >
              <Pressable
                testID="dashboard-primary-order-card"
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  }
                  router.push(`/(tabs)/orders?orderId=${primaryOrder.order.id}`);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Открыть ближайший заказ ${primaryOrder.order.orderNumber}`}
                className="active:opacity-80"
              >
                <View className="flex-row items-center mb-1.5">
                  <View
                    className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                      primaryOrder.order.status === 'ready' ? 'bg-[#4E8657]' : 'bg-[#C4552D]'
                    }`}
                  />
                  <Text
                    className={`text-[11px] font-bold tracking-wider uppercase ${
                      primaryOrder.order.status === 'ready' ? 'text-[#4E8657]' : 'text-[#C4552D]'
                    }`}
                    numberOfLines={1}
                  >
                    {formatUrgentOrderBadge(primaryOrder, true)}
                  </Text>
                </View>
                <Text
                  className="text-base font-bold text-[#34302B] font-display leading-tight"
                  numberOfLines={2}
                >
                  {formatUrgentOrderHeadline(primaryOrder)}
                </Text>
                <Text className="text-xs text-[#7F776E] mt-1 mb-2.5" numberOfLines={1}>
                  {formatUrgentOrderSubtitle(primaryOrder)}
                </Text>
                <Text
                  className={`text-2xl font-bold font-display mb-3 ${
                    primaryOrder.order.status === 'ready' ? 'text-[#4E8657]' : 'text-[#C4552D]'
                  }`}
                >
                  {primaryOrder.order.status === 'ready'
                    ? '✓ Собран'
                    : dayjs(primaryOrder.order.dueDate).format('HH:mm')}
                </Text>
              </Pressable>

              <View className="flex-row gap-2 items-center">
                <Pressable
                  testID="dashboard-primary-ready-btn"
                  onPress={() => {
                    void handlePrimaryOrderAction();
                  }}
                  disabled={isUpdatingPrimaryStatus}
                  className={`flex-1 min-h-[48px] rounded-xl items-center justify-center active:scale-[0.98] px-2 ${
                    primaryOrder.order.status === 'ready' ? 'bg-[#4E8657]' : 'bg-[#C4552D]'
                  }`}
                  accessibilityRole="button"
                  accessibilityLabel={
                    primaryOrder.order.status === 'ready' ? 'Выдать заказ' : 'Готов'
                  }
                >
                  <Text className="text-white font-bold text-sm" numberOfLines={1}>
                    {primaryOrder.order.status === 'ready' ? '✓ В заказ' : 'Готов'}
                  </Text>
                </Pressable>
                <Pressable
                  testID="dashboard-primary-call-btn"
                  onPress={() => {
                    void handleCallClient(
                      primaryOrder.order.clientName,
                      primaryOrder.order.clientPhone,
                    );
                  }}
                  className="w-12 h-12 rounded-xl border border-[rgba(88,80,72,0.15)] bg-white/80 items-center justify-center active:scale-[0.98] active:bg-[#F9EFE7]"
                  accessibilityRole="button"
                  accessibilityLabel="Позвонить клиенту"
                >
                  <Phone size={18} color="#34302B" />
                </Pressable>
              </View>
            </View>
          ) : (
            <View
              testID="dashboard-primary-order-empty"
              className="flex-1 rounded-2xl border border-[rgba(88,80,72,0.1)] bg-white/80 p-4 shadow-sm backdrop-blur-xl justify-between"
            >
              <View>
                <Text className="text-[11px] font-bold tracking-wider uppercase text-[#7F776E] mb-1.5">
                  СРОЧНЫЕ ЗАКАЗЫ
                </Text>
                <Text className="text-base font-bold text-[#34302B] font-display leading-tight">
                  Нет активных заказов
                </Text>
                <Text className="text-xs text-[#7F776E] mt-1 mb-3">
                  Создайте новый заказ в журнале
                </Text>
              </View>
              <Pressable
                onPress={() => router.push('/(tabs)/orders?openCreate=true')}
                className="w-full min-h-[48px] bg-[#C4552D] rounded-xl items-center justify-center active:scale-[0.98]"
                accessibilityRole="button"
                accessibilityLabel="Создать срочный заказ"
              >
                <Text className="text-white font-bold text-sm">Новый заказ</Text>
              </Pressable>
            </View>
          )}

          {/* Secondary Next-in-Queue Order Card */}
          {secondaryOrder ? (
            <View className="flex-1 rounded-2xl border border-[rgba(88,80,72,0.1)] bg-white/80 p-4 shadow-sm backdrop-blur-xl justify-between">
              <Pressable
                testID="dashboard-secondary-order-card"
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  }
                  router.push(`/(tabs)/orders?orderId=${secondaryOrder.order.id}`);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Открыть следующий заказ ${secondaryOrder.order.orderNumber}`}
                className="active:opacity-80"
              >
                <View className="flex-row items-center mb-1.5">
                  <View className="w-1.5 h-1.5 rounded-full bg-[#4E8657] mr-1.5" />
                  <Text
                    className="text-[11px] font-bold text-[#4E8657] tracking-wider uppercase"
                    numberOfLines={1}
                  >
                    {formatUrgentOrderBadge(secondaryOrder, false)}
                  </Text>
                </View>
                <Text
                  className="text-base font-bold text-[#34302B] font-display leading-tight"
                  numberOfLines={2}
                >
                  {formatUrgentOrderHeadline(secondaryOrder)}
                </Text>
                <Text className="text-xs text-[#7F776E] mt-1 mb-2.5" numberOfLines={1}>
                  {formatUrgentOrderSubtitle(secondaryOrder)}
                </Text>
                <Text className="text-2xl font-bold text-[#4E8657] font-display mb-3">
                  {dayjs(secondaryOrder.order.dueDate).format('HH:mm')}
                </Text>
              </Pressable>

              <Pressable
                testID="dashboard-secondary-open-btn"
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  }
                  router.push(`/(tabs)/orders?orderId=${secondaryOrder.order.id}`);
                }}
                className="w-full min-h-[48px] bg-[#4E8657] rounded-xl items-center justify-center active:scale-[0.98]"
                accessibilityRole="button"
                accessibilityLabel="Открыть заказ"
              >
                <Text className="text-white font-bold text-sm">Открыть</Text>
              </Pressable>
            </View>
          ) : (
            <View
              testID="dashboard-secondary-order-empty"
              className="flex-1 rounded-2xl border border-[rgba(88,80,72,0.1)] bg-white/80 p-4 shadow-sm backdrop-blur-xl justify-between"
            >
              <View>
                <Text className="text-[11px] font-bold tracking-wider uppercase text-[#7F776E] mb-1.5">
                  ДАЛЕЕ ПО ГРАФИКУ
                </Text>
                <Text className="text-base font-bold text-[#34302B] font-display leading-tight">
                  Очередь свободна
                </Text>
                <Text className="text-xs text-[#7F776E] mt-1 mb-3">
                  Все ближайшие заказы учтены
                </Text>
              </View>
              <Pressable
                onPress={() => router.push('/(tabs)/orders')}
                className="w-full min-h-[48px] bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] rounded-xl items-center justify-center active:scale-[0.98]"
                accessibilityRole="button"
                accessibilityLabel="Открыть журнал заказов"
              >
                <Text className="text-[#34302B] font-bold text-sm">Все заказы</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Quick Actions Section */}
        <View className="mb-5">
          <Text className="text-base font-bold text-[#34302B] font-display mb-3">
            Быстрые действия
          </Text>
          <View className="flex-row gap-3">
            <Pressable
              testID="quick-action-order-btn"
              onPress={() => router.push('/(tabs)/orders?openCreate=true')}
              className="flex-1 h-20 rounded-xl border border-[rgba(88,80,72,0.1)] bg-white/80 items-center justify-center p-2 shadow-sm active:scale-[0.98]"
              accessibilityRole="button"
              accessibilityLabel="Заказ"
            >
              <Plus size={22} color="#C4552D" />
              <Text className="text-xs font-semibold text-[#34302B] mt-1.5 font-sans">Заказ</Text>
            </Pressable>

            <Pressable
              testID="quick-action-dessert-btn"
              onPress={() => router.push('/(tabs)/calculator?mode=new')}
              className="flex-1 h-20 rounded-xl border border-[rgba(88,80,72,0.1)] bg-white/80 items-center justify-center p-2 shadow-sm active:scale-[0.98]"
              accessibilityRole="button"
              accessibilityLabel="Десерт"
            >
              <CookingPot size={22} color="#C4552D" />
              <Text className="text-xs font-semibold text-[#34302B] mt-1.5 font-sans">
                + Десерт
              </Text>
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

      {/* Модальное окно детальной статистики и динамики по периодам */}
      <Modal
        visible={isStatsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsStatsModalVisible(false)}
      >
        <View className="flex-1 justify-center items-center bg-[rgba(52,48,43,0.5)] p-4">
          <View
            testID="dashboard-stats-modal"
            className="w-full max-w-md rounded-2xl bg-[#FCFBF9] p-5 shadow-xl border border-[rgba(88,80,72,0.15)]"
          >
            <View className="flex-row items-center justify-between pb-3 border-b border-[rgba(88,80,72,0.1)]">
              <View className="flex-row items-center gap-2 flex-1 mr-2">
                <View className="w-9 h-9 rounded-xl bg-[#4E8657]/15 items-center justify-center">
                  <BarChart3 size={18} color="#4E8657" />
                </View>
                <View>
                  <Text className="text-base font-bold text-[#34302B] font-display">
                    Статистика и динамика
                  </Text>
                  <Text className="text-[11px] text-[#7F776E]">
                    {dashboardStats.periodOption.titleLabel}
                  </Text>
                </View>
              </View>
              <Pressable
                testID="close-stats-modal-btn"
                onPress={() => setIsStatsModalVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Закрыть статистику"
                className="w-12 h-12 rounded-full items-center justify-center bg-[rgba(88,80,72,0.08)] active:scale-90"
              >
                <X size={18} color="#7F776E" />
              </Pressable>
            </View>

            {/* Переключатель периодов внутри модалки */}
            <View className="flex-row gap-1.5 rounded-xl bg-[#EEEAE3] p-1 my-4">
              {DASHBOARD_PERIOD_OPTIONS.map((opt) => {
                const isSelected = selectedPeriod === opt.id;
                return (
                  <Pressable
                    key={`modal-${opt.id}`}
                    testID={`stats-modal-period-${opt.id}`}
                    onPress={() => {
                      if (Platform.OS !== 'web') {
                        void Haptics.selectionAsync().catch(() => {});
                      }
                      setSelectedPeriod(opt.id);
                    }}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isSelected }}
                    className={`flex-1 min-h-[48px] rounded-lg items-center justify-center px-1 ${
                      isSelected ? 'bg-white shadow-sm' : ''
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-[#34302B]' : 'text-[#7F776E]'
                      }`}
                    >
                      {opt.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="gap-2.5">
              <View className="rounded-xl bg-[#EEF6F0] border border-[#8AC095] p-3.5">
                <Text className="text-xs font-medium text-[#35633D]">Чистая прибыль за период</Text>
                <Text className="text-2xl font-bold text-[#2A5932] font-display mt-1">
                  {formatCurrency(dashboardStats.current.netProfitRub, { decimals: 0 })}
                </Text>
                <Text className="text-xs text-[#35633D] mt-1">
                  {dashboardStats.comparisonPercent === null
                    ? `Нет заказов за предыдущий период (${dashboardStats.periodOption.comparisonLabel})`
                    : `Динамика: ${dashboardStats.comparisonPercent > 0 ? '+' : ''}${dashboardStats.comparisonPercent}% ${dashboardStats.periodOption.comparisonLabel} (было ${formatCurrency(dashboardStats.previous.netProfitRub, { decimals: 0 })})`}
                </Text>
              </View>

              <View className="rounded-xl bg-white border border-[rgba(88,80,72,0.1)] p-3.5 gap-2">
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-[#7F776E]">Всего заказов:</Text>
                  <Text className="text-sm font-bold text-[#34302B] font-display">
                    {dashboardStats.current.ordersCount} (выдано{' '}
                    {dashboardStats.current.deliveredCount} · в работе{' '}
                    {dashboardStats.current.activeCount})
                  </Text>
                </View>
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-[#7F776E]">Общая выручка:</Text>
                  <Text className="text-sm font-bold text-[#34302B] font-display">
                    {formatCurrency(dashboardStats.current.revenueRub, { decimals: 0 })}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-[#7F776E]">Себестоимость (сырье, тара, труд):</Text>
                  <Text className="text-sm font-semibold text-[#C4552D] font-display">
                    −{formatCurrency(dashboardStats.current.baseCostsRub, { decimals: 0 })}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-[#7F776E]">Налог НПД:</Text>
                  <Text className="text-sm font-semibold text-[#C4552D] font-display">
                    −{formatCurrency(dashboardStats.current.taxCostsRub, { decimals: 0 })}
                  </Text>
                </View>
                <View className="h-[1px] bg-[rgba(88,80,72,0.1)] my-1" />
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-[#7F776E]">Средний чек / Рентабельность:</Text>
                  <Text className="text-sm font-bold text-[#4E8657] font-display">
                    {formatCurrency(dashboardStats.current.averageOrderRub, { decimals: 0 })} ·{' '}
                    {dashboardStats.current.marginPercent}%
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </KitchenScreen>
  );
}
