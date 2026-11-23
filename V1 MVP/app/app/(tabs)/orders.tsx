import {
  type CatalogDessertItem,
  getCatalogDesserts,
} from '@/core/repositories/desserts-repository';
import {
  type CreateOrderDto,
  type OrderRecord,
  type OrderWithInflationView,
  createOrder,
  getOrdersWithInflation,
  recordOrderHandover,
} from '@/core/repositories/orders-repository';
import { calculateHandoverBalance } from '@/core/services/weight-buffer';
import { KitchenButton, KitchenScreen } from '@/ui';
import { formatCurrency } from '@/utils/currency';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  Phone,
  Plus,
  Scale,
  Share2,
  Sparkles,
  TrendingDown,
  X,
} from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

dayjs.locale('ru');

const ORDER_STATUS_LABELS: Record<OrderRecord['status'], string> = {
  inquiry: 'Запрос',
  confirmed: 'Подтвержден',
  baking: 'В работе',
  stabilization: 'Стабилизация',
  decorating: 'Декор',
  ready: 'Готов',
  delivered: 'Выдан',
  cancelled: 'Отменен',
};

function formatDueDateLabel(dueDateIso: string): string {
  const target = dayjs(dueDateIso);
  if (!target.isValid()) return 'Дата не указана';

  const now = dayjs();
  const timePart = target.format('HH:mm');

  if (target.isSame(now, 'day')) {
    return `Сегодня · ${timePart}`;
  }
  if (target.isSame(now.add(1, 'day'), 'day')) {
    return `Завтра · ${timePart}`;
  }
  return `${target.format('D MMMM')} · ${timePart}`;
}

export default function OrdersScreen() {
  const router = useRouter();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [ordersList, setOrdersList] = useState<OrderWithInflationView[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Модальное окно взвешивания на весах и выдачи заказа (VF-007)
  const [selectedOrderForHandover, setSelectedOrderForHandover] =
    useState<OrderWithInflationView | null>(null);
  const [actualWeightInputGrams, setActualWeightInputGrams] = useState<string>('2000');
  const [isSubmittingHandover, setIsSubmittingHandover] = useState<boolean>(false);
  const [isHandedOverSuccess, setIsHandedOverSuccess] = useState<boolean>(false);

  // Модальное окно создания нового заказа (VF-011)
  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [catalogDesserts, setCatalogDesserts] = useState<CatalogDessertItem[]>([]);
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [selectedDessertId, setSelectedDessertId] = useState<string | null>(null);
  const [customDessertTitle, setCustomDessertTitle] = useState('');
  const [newCakeWeightKg, setNewCakeWeightKg] = useState('2.0');
  const [newAgreedPriceRub, setNewAgreedPriceRub] = useState('4000');
  const [newDueDate, setNewDueDate] = useState<string>(() =>
    dayjs().add(1, 'day').format('YYYY-MM-DD'),
  );
  const [newDueTime, setNewDueTime] = useState<string>('15:00');
  const [isDepositPrepaid, setIsDepositPrepaid] = useState(false);
  const [newDecorNotes, setNewDecorNotes] = useState('');
  const [createFormError, setCreateFormError] = useState<string | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  const handleOpenCreateModal = useCallback(async (initialDate?: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setCreateFormError(null);
    setNewClientName('');
    setNewClientPhone('');
    setSelectedDessertId(null);
    setCustomDessertTitle('');
    setNewCakeWeightKg('2.0');
    setNewAgreedPriceRub('4000');
    setIsDepositPrepaid(false);
    setNewDecorNotes('');
    setNewDueDate(initialDate ?? dayjs().add(1, 'day').format('YYYY-MM-DD'));
    setNewDueTime('15:00');
    setIsCreateModalVisible(true);

    try {
      const desserts = await getCatalogDesserts();
      setCatalogDesserts(desserts);
      if (desserts.length > 0) {
        const first = desserts[0];
        setSelectedDessertId(first.id);
        setCustomDessertTitle(first.title);
        if (first.targetWeightGrams) {
          setNewCakeWeightKg(String(first.targetWeightGrams / 1000));
        }
        if (first.recommendedPriceRub) {
          setNewAgreedPriceRub(String(Math.round(first.recommendedPriceRub)));
        }
      }
    } catch (e) {
      console.warn('[OrdersScreen] Ошибка загрузки каталога десертов:', e);
    }
  }, []);

  const handleSelectDessert = (item: CatalogDessertItem) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    setSelectedDessertId(item.id);
    setCustomDessertTitle(item.title);
    if (item.targetWeightGrams) {
      setNewCakeWeightKg(String(item.targetWeightGrams / 1000));
    }
    if (item.recommendedPriceRub) {
      setNewAgreedPriceRub(String(Math.round(item.recommendedPriceRub)));
    }
  };

  const handleSaveNewOrder = async () => {
    const trimmedName = newClientName.trim();
    const trimmedTitle = customDessertTitle.trim();
    const parsedPrice = parseFloat(newAgreedPriceRub.replace(',', '.'));
    const parsedWeight = parseFloat(newCakeWeightKg.replace(',', '.'));

    if (!trimmedName) {
      setCreateFormError('Укажите имя клиента');
      return;
    }
    if (!trimmedTitle) {
      setCreateFormError('Укажите название торта или выберите десерт');
      return;
    }
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      setCreateFormError('Укажите корректную стоимость заказа');
      return;
    }
    if (isNaN(parsedWeight) || parsedWeight <= 0) {
      setCreateFormError('Укажите вес торта (кг)');
      return;
    }

    try {
      setIsSubmittingOrder(true);
      setCreateFormError(null);

      const parsedDue = dayjs(`${newDueDate} ${newDueTime}`);
      const dueDateIso = parsedDue.isValid()
        ? parsedDue.toISOString()
        : dayjs().add(1, 'day').hour(15).minute(0).toISOString();

      const created = await createOrder({
        clientName: trimmedName,
        clientPhone: newClientPhone.trim() || undefined,
        dessertId: selectedDessertId ?? undefined,
        dessertTitleSnapshot: trimmedTitle,
        cakeWeightKg: parsedWeight,
        agreedPriceRub: parsedPrice,
        dueDate: dueDateIso,
        isDepositPaid: isDepositPrepaid,
        decorNotes: newDecorNotes.trim() || undefined,
      });

      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }

      setIsCreateModalVisible(false);
      await loadOrders();

      // Переход к смете созданного заказа (VF-005)
      router.push(`/quote/${created.id}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Не удалось сохранить заказ';
      setCreateFormError(msg);
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const handleOpenHandoverModal = (item: OrderWithInflationView) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setSelectedOrderForHandover(item);
    const targetGrams = Math.round((item.order.cakeWeightKg ?? 2.0) * 1000);
    setActualWeightInputGrams(String(targetGrams));
  };

  const handoverCalculation = useMemo(() => {
    if (!selectedOrderForHandover) return null;
    const parsedGrams = Number(actualWeightInputGrams) || 0;
    const actualKg = parsedGrams / 1000;
    const targetKg = selectedOrderForHandover.order.cakeWeightKg ?? 2.0;
    const agreedPrice = selectedOrderForHandover.order.agreedPriceRub;
    const depositPaid = selectedOrderForHandover.order.depositPaidRub;
    const pricePerKg = targetKg > 0 ? agreedPrice / targetKg : 2000;

    return calculateHandoverBalance(agreedPrice, depositPaid, targetKg, actualKg, 150, pricePerKg);
  }, [selectedOrderForHandover, actualWeightInputGrams]);

  const handleConfirmHandover = async () => {
    if (!selectedOrderForHandover || !handoverCalculation) return;
    try {
      setIsSubmittingHandover(true);
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      await recordOrderHandover({
        orderId: selectedOrderForHandover.order.id,
        actualWeightKg: handoverCalculation.actualWeightKg,
        finalPaymentRub: handoverCalculation.remainingBalanceRub,
        status: 'delivered',
      });
      setIsHandedOverSuccess(true);
      setTimeout(async () => {
        setIsHandedOverSuccess(false);
        setSelectedOrderForHandover(null);
        await loadOrders();
      }, 700);
    } catch {
      Alert.alert('Ошибка', 'Не удалось зафиксировать выдачу заказа');
    } finally {
      setIsSubmittingHandover(false);
    }
  };

  const loadOrders = useCallback(async () => {
    try {
      const data = await getOrdersWithInflation();
      setOrdersList(data);
    } catch (error) {
      console.error('[OrdersScreen] Ошибка загрузки заказов:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadOrders();
    }, [loadOrders]),
  );

  const currentMonthTitle = useMemo(() => {
    const raw = dayjs().format('MMMM YYYY');
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, []);

  const orderDaysSet = useMemo(() => {
    const days = new Set<number>();
    const currentMonth = dayjs();
    for (const item of ordersList) {
      const d = dayjs(item.order.dueDate);
      if (d.isValid() && d.isSame(currentMonth, 'month')) {
        days.add(d.date());
      }
    }
    return days;
  }, [ordersList]);

  const calendarCells = useMemo(() => {
    const startOfMonth = dayjs().startOf('month');
    const daysInMonth = startOfMonth.daysInMonth();
    const mondayOffset = (startOfMonth.day() + 6) % 7;
    const totalSlots = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;

    return Array.from({ length: totalSlots }, (_, index) => {
      const dayNumber = index - mondayOffset + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) {
        return { key: `empty-${index}`, dayNumber: null };
      }
      return { key: `day-${dayNumber}`, dayNumber };
    });
  }, []);

  const handleCall = async (clientName: string, clientPhone: string | null) => {
    if (!clientPhone) {
      Alert.alert('Телефон не указан', `У клиента «${clientName}» не сохранен номер телефона.`);
      return;
    }
    const cleanPhone = clientPhone.replace(/[^\d+]/g, '');
    const telUrl = `tel:${cleanPhone}`;
    try {
      const canOpen = await Linking.canOpenURL(telUrl);
      if (canOpen) {
        await Linking.openURL(telUrl);
      } else {
        Alert.alert('Звонок клиенту', `${clientName}: ${clientPhone}`);
      }
    } catch {
      Alert.alert('Звонок клиенту', `${clientName}: ${clientPhone}`);
    }
  };

  const todayDate = dayjs().date();

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 }}
      >
        {/* App Header */}
        <View className="flex-row items-center justify-between pt-2 pb-3">
          <View>
            <Text className="text-xs font-semibold text-[#4E8657]">{currentMonthTitle}</Text>
            <Text className="font-display text-2xl font-semibold text-[#34302B]">
              Журнал заказов
            </Text>
          </View>
          <Pressable
            testID="open-create-order-button"
            onPress={() => void handleOpenCreateModal()}
            className="w-12 h-12 rounded-full bg-[#C4552D] items-center justify-center active:scale-95 shadow-sm"
            accessibilityRole="button"
            accessibilityLabel="Новый заказ"
          >
            <Plus size={20} color="#FCFBF9" />
          </Pressable>
        </View>

        {/* Segment Switcher (>= 48 dp) */}
        <View className="flex-row rounded-xl bg-[#EEEAE3] p-1 mt-2 mb-4">
          <Pressable
            onPress={() => setView('list')}
            className={`flex-1 min-h-[48px] rounded-lg items-center justify-center ${
              view === 'list' ? 'bg-white shadow-sm' : ''
            }`}
            accessibilityRole="tab"
            accessibilityState={{ selected: view === 'list' }}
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
            className={`flex-1 min-h-[48px] rounded-lg items-center justify-center ${
              view === 'calendar' ? 'bg-white shadow-sm' : ''
            }`}
            accessibilityRole="tab"
            accessibilityState={{ selected: view === 'calendar' }}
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

        {isLoading ? (
          <View className="py-16 items-center justify-center">
            <ActivityIndicator size="large" color="#C4552D" />
          </View>
        ) : view === 'calendar' ? (
          /* Calendar Grid */
          <View className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/80 p-4 shadow-sm">
            <View className="flex-row justify-between pb-2 border-b border-[rgba(88,80,72,0.08)]">
              {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day) => (
                <Text key={day} className="w-10 text-center text-xs font-semibold text-[#7F776E]">
                  {day}
                </Text>
              ))}
            </View>
            <View className="flex-row flex-wrap justify-between mt-2 gap-y-2">
              {calendarCells.map((cell) => {
                const isToday = cell.dayNumber === todayDate;
                const hasOrder = cell.dayNumber !== null && orderDaysSet.has(cell.dayNumber);
                const cellDay = cell.dayNumber;
                return (
                  <Pressable
                    key={cell.key}
                    disabled={cellDay === null}
                    onPress={() => {
                      if (cellDay !== null) {
                        const targetDate = dayjs().date(cellDay).format('YYYY-MM-DD');
                        void handleOpenCreateModal(targetDate);
                      }
                    }}
                    testID={cellDay !== null ? `calendar-day-${cellDay}` : undefined}
                    className={`w-10 h-10 rounded-lg items-center justify-center active:scale-95 ${
                      isToday ? 'bg-[#C4552D]' : hasOrder ? 'bg-[#CAE6CF]' : 'bg-[#FAF7F2]'
                    }`}
                    accessibilityRole={cellDay !== null ? 'button' : undefined}
                    accessibilityLabel={cellDay !== null ? `Выбрать дату ${cellDay}` : undefined}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        isToday ? 'text-[#FCFBF9]' : hasOrder ? 'text-[#4E8657]' : 'text-[#34302B]'
                      }`}
                    >
                      {cellDay ?? ''}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : ordersList.length === 0 ? (
          <View className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/80 p-6 items-center">
            <Text className="font-display font-semibold text-base text-[#34302B] text-center">
              Пока нет запланированных заказов
            </Text>
            <Text className="text-xs text-[#7F776E] text-center mt-1">
              Добавьте первый заказ, чтобы отслеживать предоплату и защиту маржи
            </Text>
          </View>
        ) : (
          /* Orders List */
          <View className="gap-3">
            {ordersList.map((item) => {
              const { order, dessertName, balanceDueRub, inflationImpact } = item;
              const statusLabel = ORDER_STATUS_LABELS[order.status] ?? 'В работе';
              const hasInflationShift = Math.abs(inflationImpact.inflationDeltaRub) >= 0.01;
              const isCostIncrease = inflationImpact.inflationDeltaRub > 0;

              return (
                <View
                  key={order.id}
                  testID={`order-card-${order.orderNumber}`}
                  className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/80 p-4 shadow-sm"
                >
                  <Pressable
                    onPress={() =>
                      router.push(
                        order.dessertId ? `/dessert/${order.dessertId}` : '/(tabs)/desserts',
                      )
                    }
                    className="active:opacity-90"
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="text-xs font-bold text-[#C4552D]">
                        {order.orderNumber} · {formatDueDateLabel(order.dueDate)}
                      </Text>
                      <Text className="text-[11px] font-bold text-[#4E8657]">{statusLabel}</Text>
                    </View>
                    <Text className="mt-2 font-display text-base font-semibold text-[#34302B]">
                      {dessertName}
                    </Text>
                    <Text className="text-xs text-[#7F776E] mt-0.5">{order.clientName}</Text>

                    {/* Order Price Protection Guard */}
                    <View
                      testID={`order-price-guard-${order.orderNumber}`}
                      className="mt-2.5 self-start rounded-lg bg-[#EEF6F0] border border-[#CAE6CF] px-2.5 py-1.5 flex-row items-center gap-1.5"
                    >
                      <Lock size={13} color="#4E8657" />
                      <Text
                        className="text-xs font-semibold text-[#35633D]"
                        style={{ flexShrink: 0 }}
                      >
                        Цена: {formatCurrency(order.agreedPriceRub, { decimals: 0 })}{' '}
                        (зафиксирована)
                      </Text>
                    </View>

                    {/* Фактический вес готового торта с весов (VF-007) */}
                    {order.actualWeightKg !== null && order.actualWeightKg !== undefined && (
                      <View
                        testID={`order-actual-weight-${order.orderNumber}`}
                        className="mt-2 self-start rounded-lg bg-[#EEF6F0] border border-[#CAE6CF] px-2.5 py-1 flex-row items-center gap-1.5"
                      >
                        <Scale size={13} color="#4E8657" />
                        <Text className="text-xs font-semibold text-[#35633D]">
                          Факт на весах: {order.actualWeightKg} кг (доплата:{' '}
                          {formatCurrency(order.finalPaymentRub, { decimals: 0 })})
                        </Text>
                      </View>
                    )}

                    {/* Индикация инфляции / удешевления сырья */}
                    {hasInflationShift && (
                      <View
                        testID={`order-inflation-alert-${order.orderNumber}`}
                        className={`mt-2.5 rounded-xl px-3 py-2.5 border flex-row items-start gap-2 ${
                          isCostIncrease
                            ? 'bg-[#FFF5EC] border-[#E8CBB5]'
                            : 'bg-[#EEF6F0] border-[#8AC095]'
                        }`}
                      >
                        {isCostIncrease ? (
                          <AlertTriangle size={16} color="#C4552D" />
                        ) : (
                          <TrendingDown size={16} color="#4E8657" />
                        )}
                        <Text
                          className={`text-xs font-semibold flex-1 ${
                            isCostIncrease ? 'text-[#9A3F1F]' : 'text-[#35633D]'
                          }`}
                        >
                          {`${
                            isCostIncrease
                              ? `Сырье подорожало на +${formatCurrency(inflationImpact.inflationDeltaRub, { decimals: 'auto' })}`
                              : `Сырье подешевело на ${formatCurrency(inflationImpact.inflationDeltaRub, { decimals: 'auto' })}`
                          } · Чистая прибыль: ${formatCurrency(inflationImpact.adjustedNetProfitRub, { decimals: 'auto' })} вместо ${formatCurrency(inflationImpact.originalNetProfitRub, { decimals: 'auto' })}`}
                        </Text>
                      </View>
                    )}

                    <View className="mt-3 pt-3 border-t border-[rgba(88,80,72,0.08)] flex-row justify-between items-end gap-2">
                      <View className="flex-1 mr-2">
                        <Text className="text-[11px] text-[#7F776E]">Предоплата</Text>
                        <Text
                          className="text-sm font-bold text-[#34302B] shrink-0"
                          style={{ flexShrink: 0 }}
                        >
                          {formatCurrency(order.depositPaidRub, { decimals: 0 })}
                        </Text>
                      </View>
                      <View className="items-end shrink-0" style={{ flexShrink: 0 }}>
                        <Text className="text-[11px] text-[#7F776E]">Остаток</Text>
                        <Text
                          className="text-sm font-bold text-[#34302B] shrink-0"
                          style={{ flexShrink: 0 }}
                        >
                          {balanceDueRub === 0
                            ? 'Оплачен 100%'
                            : formatCurrency(balanceDueRub, { decimals: 0 })}
                        </Text>
                      </View>
                    </View>
                  </Pressable>

                  <View className="mt-3 flex-row gap-2.5 pt-2">
                    <Pressable
                      onPress={() => void handleCall(order.clientName, order.clientPhone)}
                      className="flex-1 min-h-[48px] rounded-xl border border-[rgba(88,80,72,0.14)] bg-white/75 flex-row items-center justify-center gap-1.5 active:scale-95"
                      accessibilityRole="button"
                      accessibilityLabel={`Позвонить ${order.clientName}`}
                    >
                      <Phone size={15} color="#34302B" />
                      <Text className="text-xs font-semibold text-[#34302B]">Звонок</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => router.push(`/quote/${order.id}`)}
                      className="flex-1 min-h-[48px] rounded-xl bg-[#E8CBB5] flex-row items-center justify-center gap-1.5 active:scale-95"
                      accessibilityRole="button"
                      accessibilityLabel={`Открыть смету заказа ${order.orderNumber}`}
                    >
                      <Share2 size={15} color="#6E331A" />
                      <Text className="text-xs font-semibold text-[#6E331A]">Смета</Text>
                    </Pressable>
                    {order.status !== 'delivered' && (
                      <Pressable
                        testID={`order-handover-button-${order.orderNumber}`}
                        onPress={() => handleOpenHandoverModal(item)}
                        className="flex-1 min-h-[48px] rounded-xl bg-[#CAE6CF] border border-[#8AC095] flex-row items-center justify-center gap-1.5 active:scale-95"
                        accessibilityRole="button"
                        accessibilityLabel={`Взвесить заказ ${order.orderNumber}`}
                      >
                        <Scale size={15} color="#35633D" />
                        <Text className="text-xs font-bold text-[#35633D]">Выдать</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Модальное окно взвешивания на весах и выдачи заказа (VF-007) */}
      <Modal
        visible={Boolean(selectedOrderForHandover)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedOrderForHandover(null)}
      >
        <View className="flex-1 justify-center items-center bg-black/50 p-4">
          <View
            testID="order-handover-modal"
            className="w-full max-w-sm rounded-2xl bg-[#FCFBF9] p-5 shadow-xl border border-[rgba(88,80,72,0.15)]"
          >
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <View className="w-8 h-8 rounded-lg bg-[#D97706]/15 items-center justify-center">
                  <Scale size={18} color="#D97706" />
                </View>
                <Text className="text-base font-bold text-[#34302B] font-display">
                  Взвешивание на выдаче
                </Text>
              </View>
              <Pressable
                onPress={() => setSelectedOrderForHandover(null)}
                className="w-8 h-8 rounded-full items-center justify-center bg-[rgba(88,80,72,0.08)] active:scale-90"
                accessibilityRole="button"
                accessibilityLabel="Закрыть окно взвешивания"
              >
                <X size={16} color="#7F776E" />
              </Pressable>
            </View>

            {selectedOrderForHandover && handoverCalculation && (
              <View className="gap-3">
                <View className="bg-white p-3 rounded-xl border border-[rgba(88,80,72,0.1)]">
                  <Text className="text-xs text-[#7F776E] font-sans">
                    Заказ #{selectedOrderForHandover.order.orderNumber} ·{' '}
                    {selectedOrderForHandover.order.clientName}
                  </Text>
                  <Text className="text-base font-bold text-[#34302B] font-display mt-0.5">
                    {selectedOrderForHandover.dessertName}
                  </Text>
                  <Text className="text-xs text-[#526D4E] font-sans mt-0.5">
                    Целевой вес: {selectedOrderForHandover.order.cakeWeightKg ?? 2.0} кг (буфер ±150
                    г)
                  </Text>
                </View>

                {/* Поле ввода фактического веса с весов */}
                <View>
                  <Text className="text-xs font-semibold text-[#34302B] font-sans mb-1.5">
                    Фактический вес на весах (в граммах):
                  </Text>
                  <TextInput
                    testID="handover-weight-input"
                    value={actualWeightInputGrams}
                    onChangeText={setActualWeightInputGrams}
                    keyboardType="numeric"
                    placeholder="Например: 2050"
                    placeholderTextColor="#9CA3AF"
                    className="min-h-[50px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-lg font-bold text-[#34302B]"
                  />
                </View>

                {/* Индикатор статуса допуска */}
                <View
                  testID="handover-status-badge"
                  className={`rounded-xl p-3 border flex-row items-center gap-2 ${
                    handoverCalculation.statusBadge === 'within_tolerance'
                      ? 'bg-[#EEF6F0] border-[#8AC095]'
                      : handoverCalculation.statusBadge === 'excess'
                        ? 'bg-[#FFF5EC] border-[#E8CBB5]'
                        : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.15)]'
                  }`}
                >
                  {handoverCalculation.statusBadge === 'within_tolerance' ? (
                    <CheckCircle2 size={18} color="#4E8657" />
                  ) : (
                    <AlertTriangle size={18} color="#C4552D" />
                  )}
                  <Text
                    className={`text-xs font-semibold flex-1 ${
                      handoverCalculation.statusBadge === 'within_tolerance'
                        ? 'text-[#35633D]'
                        : 'text-[#9A3F1F]'
                    }`}
                  >
                    {handoverCalculation.statusDescription}
                  </Text>
                </View>

                {/* Финансовый расчет */}
                <View className="bg-white p-3 rounded-xl border border-[rgba(88,80,72,0.1)] gap-1">
                  <View className="flex-row justify-between items-center">
                    <Text className="text-xs text-[#7F776E]">Итого к оплате:</Text>
                    <Text className="text-sm font-bold text-[#34302B]">
                      {formatCurrency(handoverCalculation.finalRecalculatedTotalRub, {
                        decimals: 0,
                      })}
                    </Text>
                  </View>
                  <View className="flex-row justify-between items-center">
                    <Text className="text-xs text-[#7F776E]">Внесенный задаток:</Text>
                    <Text className="text-sm font-bold text-[#4E8657]">
                      -{formatCurrency(handoverCalculation.depositPaidRub, { decimals: 0 })}
                    </Text>
                  </View>
                  <View className="h-[1px] bg-[rgba(88,80,72,0.1)] my-1" />
                  <View className="flex-row justify-between items-center">
                    <Text className="text-sm font-bold text-[#34302B]">Остаток к доплате:</Text>
                    <Text className="text-lg font-black text-[#C4552D]">
                      {formatCurrency(handoverCalculation.remainingBalanceRub, { decimals: 0 })}
                    </Text>
                  </View>
                </View>

                <KitchenButton
                  title={
                    isHandedOverSuccess
                      ? '✓ Заказ выдан!'
                      : `Заказ выдан (${formatCurrency(handoverCalculation.remainingBalanceRub, { decimals: 0 })})`
                  }
                  variant={isHandedOverSuccess ? 'success' : 'primary'}
                  size="large"
                  icon={
                    isHandedOverSuccess ? (
                      <CheckCircle2 color="#FFFFFF" size={20} />
                    ) : undefined
                  }
                  onPress={handleConfirmHandover}
                  loading={isSubmittingHandover}
                  testID="confirm-handover-button"
                />
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Модальное окно создания нового заказа (VF-011) */}
      <Modal
        visible={isCreateModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsCreateModalVisible(false)}
      >
        <View className="flex-1 justify-center items-center bg-[rgba(52,48,43,0.5)] p-4">
          <View
            testID="create-order-modal"
            className="w-full max-w-lg max-h-[90%] rounded-2xl bg-[#FCFBF9] p-5 shadow-xl border border-[rgba(88,80,72,0.15)]"
          >
            {/* Header */}
            <View className="flex-row items-center justify-between pb-3 border-b border-[rgba(88,80,72,0.1)]">
              <View className="flex-row items-center gap-2">
                <View className="w-8 h-8 rounded-lg bg-[#C4552D]/15 items-center justify-center">
                  <Calendar size={18} color="#C4552D" />
                </View>
                <Text className="text-base font-bold text-[#34302B] font-display">
                  Новый заказ (VF-011)
                </Text>
              </View>
              <Pressable
                onPress={() => setIsCreateModalVisible(false)}
                className="w-10 h-10 rounded-full items-center justify-center bg-[rgba(88,80,72,0.08)] active:scale-90"
                accessibilityRole="button"
                accessibilityLabel="Закрыть окно создания заказа"
              >
                <X size={18} color="#7F776E" />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingTop: 14, paddingBottom: 20, gap: 14 }}
            >
              {/* Ошибка формы */}
              {createFormError && (
                <View
                  testID="create-order-form-error"
                  className="bg-[#FFF5EC] border border-[#E8CBB5] p-3 rounded-xl flex-row items-center gap-2"
                >
                  <AlertTriangle size={16} color="#C4552D" />
                  <Text className="text-xs font-semibold text-[#9A3F1F] flex-1">
                    {createFormError}
                  </Text>
                </View>
              )}

              {/* Имя клиента */}
              <View>
                <Text className="text-xs font-semibold text-[#34302B] mb-1">
                  Имя клиента *
                </Text>
                <TextInput
                  testID="create-order-client-name"
                  value={newClientName}
                  onChangeText={setNewClientName}
                  placeholder="Например: Дарья Смирнова"
                  placeholderTextColor="#9CA3AF"
                  className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-semibold text-[#34302B]"
                />
              </View>

              {/* Телефон клиента */}
              <View>
                <Text className="text-xs font-semibold text-[#34302B] mb-1">
                  Телефон клиента
                </Text>
                <TextInput
                  testID="create-order-client-phone"
                  value={newClientPhone}
                  onChangeText={setNewClientPhone}
                  placeholder="+7 (999) 000-00-00"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="phone-pad"
                  className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-semibold text-[#34302B]"
                />
              </View>

              {/* Выбор десерта из каталога */}
              <View>
                <Text className="text-xs font-semibold text-[#34302B] mb-1.5">
                  Торт или десерт *
                </Text>
                {catalogDesserts.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="flex-row gap-2 mb-2"
                    contentContainerStyle={{ gap: 8 }}
                  >
                    {catalogDesserts.map((dessert) => {
                      const isSelected = selectedDessertId === dessert.id;
                      return (
                        <Pressable
                          key={dessert.id}
                          onPress={() => handleSelectDessert(dessert)}
                          className={`px-3 py-2 rounded-lg border active:scale-95 ${
                            isSelected
                              ? 'bg-[#C4552D] border-[#C4552D]'
                              : 'bg-white border-[rgba(88,80,72,0.2)]'
                          }`}
                        >
                          <Text
                            className={`text-xs font-semibold ${
                              isSelected ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                            }`}
                          >
                            {dessert.title}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                )}
                <TextInput
                  testID="create-order-dessert-title"
                  value={customDessertTitle}
                  onChangeText={(val) => {
                    setCustomDessertTitle(val);
                    setSelectedDessertId(null);
                  }}
                  placeholder="Название торта (напр. Торт Сникерс)"
                  placeholderTextColor="#9CA3AF"
                  className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-semibold text-[#34302B]"
                />
              </View>

              {/* Вес и Стоимость */}
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Text className="text-xs font-semibold text-[#34302B] mb-1">
                    Вес (кг) *
                  </Text>
                  <TextInput
                    testID="create-order-cake-weight"
                    value={newCakeWeightKg}
                    onChangeText={setNewCakeWeightKg}
                    placeholder="2.0"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                    className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-bold text-[#34302B]"
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-semibold text-[#34302B] mb-1">
                    Стоимость (₽) *
                  </Text>
                  <TextInput
                    testID="create-order-agreed-price"
                    value={newAgreedPriceRub}
                    onChangeText={setNewAgreedPriceRub}
                    placeholder="4000"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                    className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-bold text-[#34302B]"
                  />
                </View>
              </View>

              {/* Задаток превью */}
              <View className="rounded-xl bg-[#EEF6F0] border border-[#CAE6CF] px-3 py-2 flex-row items-center justify-between">
                <Text className="text-xs font-semibold text-[#35633D]">
                  Рекомендуемый задаток (50%):
                </Text>
                <Text className="text-xs font-bold text-[#35633D]">
                  {formatCurrency(
                    isNaN(parseFloat(newAgreedPriceRub.replace(',', '.')))
                      ? 0
                      : Math.round(parseFloat(newAgreedPriceRub.replace(',', '.')) * 0.5),
                    { decimals: 0 },
                  )}
                </Text>
              </View>

              {/* Дата готовности */}
              <View>
                <Text className="text-xs font-semibold text-[#34302B] mb-1.5">
                  Дата и время готовности *
                </Text>
                <View className="flex-row gap-2 mb-2">
                  <Pressable
                    onPress={() => setNewDueDate(dayjs().format('YYYY-MM-DD'))}
                    className="px-2.5 py-1.5 rounded-lg bg-[#EEEAE3] active:scale-95"
                  >
                    <Text className="text-[11px] font-semibold text-[#34302B]">Сегодня</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setNewDueDate(dayjs().add(1, 'day').format('YYYY-MM-DD'))}
                    className="px-2.5 py-1.5 rounded-lg bg-[#EEEAE3] active:scale-95"
                  >
                    <Text className="text-[11px] font-semibold text-[#34302B]">Завтра</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      const saturday = dayjs().day(6).isBefore(dayjs())
                        ? dayjs().add(1, 'week').day(6)
                        : dayjs().day(6);
                      setNewDueDate(saturday.format('YYYY-MM-DD'));
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#EEEAE3] active:scale-95"
                  >
                    <Text className="text-[11px] font-semibold text-[#34302B]">Суббота</Text>
                  </Pressable>
                </View>
                <View className="flex-row gap-3">
                  <View className="flex-[3]">
                    <TextInput
                      testID="create-order-due-date"
                      value={newDueDate}
                      onChangeText={setNewDueDate}
                      placeholder="ГГГГ-ММ-ДД"
                      placeholderTextColor="#9CA3AF"
                      className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-semibold text-[#34302B]"
                    />
                  </View>
                  <View className="flex-[2]">
                    <TextInput
                      testID="create-order-due-time"
                      value={newDueTime}
                      onChangeText={setNewDueTime}
                      placeholder="15:00"
                      placeholderTextColor="#9CA3AF"
                      className="min-h-[48px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white px-4 text-sm font-semibold text-[#34302B]"
                    />
                  </View>
                </View>
                <View className="flex-row gap-2 mt-2">
                  {['12:00', '15:00', '18:00', '20:00'].map((time) => (
                    <Pressable
                      key={time}
                      onPress={() => setNewDueTime(time)}
                      className="px-2 py-1 rounded-md bg-[#EEEAE3] active:scale-95"
                    >
                      <Text className="text-[11px] font-medium text-[#7F776E]">{time}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Чекбокс внесенного задатка */}
              <Pressable
                testID="create-order-deposit-checkbox"
                onPress={() => setIsDepositPrepaid(!isDepositPrepaid)}
                className="flex-row items-center gap-3 p-3 rounded-xl border border-[rgba(88,80,72,0.15)] bg-white active:scale-98 min-h-[48px]"
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isDepositPrepaid }}
              >
                <View
                  className={`w-6 h-6 rounded-md border items-center justify-center ${
                    isDepositPrepaid
                      ? 'bg-[#4E8657] border-[#4E8657]'
                      : 'border-[rgba(88,80,72,0.3)] bg-white'
                  }`}
                >
                  {isDepositPrepaid && <Check size={16} color="#FCFBF9" />}
                </View>
                <Text className="text-xs font-semibold text-[#34302B] flex-1">
                  Задаток 50% уже получен от клиента
                </Text>
              </Pressable>

              {/* Примечания и декор */}
              <View>
                <Text className="text-xs font-semibold text-[#34302B] mb-1">
                  Пожелания по декору и начинке
                </Text>
                <TextInput
                  testID="create-order-decor-notes"
                  value={newDecorNotes}
                  onChangeText={setNewDecorNotes}
                  placeholder="Например: надпись «С днем рождения!», живые ягоды..."
                  placeholderTextColor="#9CA3AF"
                  multiline
                  numberOfLines={3}
                  className="min-h-[72px] w-full rounded-xl border border-[rgba(88,80,72,0.2)] bg-white p-3 text-sm text-[#34302B]"
                />
              </View>

              {/* Кнопка создания */}
              <KitchenButton
                testID="save-create-order-button"
                title="Сохранить и сформировать смету"
                size="large"
                variant="primary"
                loading={isSubmittingOrder}
                onPress={handleSaveNewOrder}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KitchenScreen>
  );
}
