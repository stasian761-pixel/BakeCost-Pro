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
  updateOrder,
} from '@/core/repositories/orders-repository';
import { makePhoneCall } from '@/core/services/client-contact-service';
import {
  DEFAULT_WEIGHT_TOLERANCE_GRAMS,
  WEIGHT_TOLERANCE_PRESETS,
  calculateHandoverBalance,
  getDefaultToleranceForCategory,
} from '@/core/services/weight-buffer';
import { useOrderTemplatesStore } from '@/core/store/order-templates-store';
import { KitchenButton, KitchenScreen } from '@/ui';
import { formatCurrency } from '@/utils/currency';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileEdit,
  Lock,
  Phone,
  Plus,
  Scale,
  Share2,
  Sparkles,
  TrendingDown,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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

  // Модальное окно создания и редактирования заказа
  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [editingOrderStatus, setEditingOrderStatus] = useState<OrderRecord['status']>('confirmed');
  const [catalogDesserts, setCatalogDesserts] = useState<CatalogDessertItem[]>([]);
  const [isTemplatePickerOpen, setIsTemplatePickerOpen] = useState(false);
  const templateIds = useOrderTemplatesStore((state) => state.templateIds);
  const toggleTemplate = useOrderTemplatesStore((state) => state.toggleTemplate);
  const removeTemplate = useOrderTemplatesStore((state) => state.removeTemplate);

  const displayTemplates = useMemo(() => {
    return catalogDesserts.filter((d) => templateIds.includes(d.id));
  }, [catalogDesserts, templateIds]);

  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [selectedDessertId, setSelectedDessertId] = useState<string | null>(null);
  const [customDessertTitle, setCustomDessertTitle] = useState('');
  const [newCakeWeightKg, setNewCakeWeightKg] = useState('2.0');
  const [newWeightBufferG, setNewWeightBufferG] = useState<number>(DEFAULT_WEIGHT_TOLERANCE_GRAMS);
  const [newAgreedPriceRub, setNewAgreedPriceRub] = useState('4000');
  const [newDueDate, setNewDueDate] = useState<string>(() =>
    dayjs().add(1, 'day').format('YYYY-MM-DD'),
  );
  const [newDueTime, setNewDueTime] = useState<string>('15:00');
  const [isDepositPrepaid, setIsDepositPrepaid] = useState(false);
  const [newDecorNotes, setNewDecorNotes] = useState('');
  const [createFormError, setCreateFormError] = useState<string | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  const handleOpenCreateModal = useCallback(
    async (initialDate?: string, initialClientName?: string) => {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      setCreateFormError(null);
      setEditingOrderId(null);
      setIsTemplatePickerOpen(false);
      setNewClientName(initialClientName?.trim() ?? '');
      setNewClientPhone('');
      setSelectedDessertId(null);
      setCustomDessertTitle('');
      setNewCakeWeightKg('2.0');
      setNewWeightBufferG(DEFAULT_WEIGHT_TOLERANCE_GRAMS);
      setNewAgreedPriceRub('4000');
      setIsDepositPrepaid(false);
      setNewDecorNotes('');
      setNewDueDate(initialDate ?? dayjs().add(1, 'day').format('YYYY-MM-DD'));
      setNewDueTime('15:00');
      setIsCreateModalVisible(true);

      try {
        const desserts = await getCatalogDesserts();
        setCatalogDesserts(desserts);
        const currentTemplateIds = useOrderTemplatesStore.getState().templateIds;
        const activeTemplates = desserts.filter((d) => currentTemplateIds.includes(d.id));
        if (activeTemplates.length > 0) {
          const first = activeTemplates[0];
          setSelectedDessertId(first.id);
          setCustomDessertTitle(first.name);
          if (first.baseWeightKg) {
            setNewCakeWeightKg(String(first.baseWeightKg));
          }
          if (first.recommendedSellingPriceRub) {
            setNewAgreedPriceRub(String(Math.round(first.recommendedSellingPriceRub)));
          }
          if (first.flavorDescription) {
            setNewDecorNotes(first.flavorDescription);
          }
        }
      } catch (e) {
        console.warn('[OrdersScreen] Ошибка загрузки каталога десертов:', e);
      }
    },
    [],
  );

  const handleOpenEditModal = useCallback(async (item: OrderWithInflationView) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setCreateFormError(null);
    setEditingOrderId(item.order.id);
    setEditingOrderStatus(item.order.status);
    setNewClientName(item.order.clientName);
    setNewClientPhone(item.order.clientPhone ?? '');
    setSelectedDessertId(item.order.dessertId ?? null);
    setCustomDessertTitle(item.order.dessertTitleSnapshot ?? item.dessertName);
    setNewCakeWeightKg(String(item.order.cakeWeightKg ?? 2.0));
    setNewAgreedPriceRub(String(Math.round(item.order.agreedPriceRub)));
    setIsDepositPrepaid(item.order.isDepositPaid);
    setNewDecorNotes(item.order.decorNotes ?? '');
    const due = dayjs(item.order.dueDate);
    if (due.isValid()) {
      setNewDueDate(due.format('YYYY-MM-DD'));
      setNewDueTime(due.format('HH:mm'));
    } else {
      setNewDueDate(dayjs().add(1, 'day').format('YYYY-MM-DD'));
      setNewDueTime('15:00');
    }
    setIsCreateModalVisible(true);

    try {
      const desserts = await getCatalogDesserts();
      setCatalogDesserts(desserts);
    } catch (e) {
      console.warn('[OrdersScreen] Ошибка загрузки каталога десертов:', e);
    }
  }, []);

  const handleSelectDessert = (item: CatalogDessertItem) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    setSelectedDessertId(item.id);
    setCustomDessertTitle(item.name);
    if (item.baseWeightKg) {
      setNewCakeWeightKg(String(item.baseWeightKg));
    }
    setNewWeightBufferG(item.weightBufferG ?? getDefaultToleranceForCategory(item.category));
    if (item.recommendedSellingPriceRub) {
      setNewAgreedPriceRub(String(Math.round(item.recommendedSellingPriceRub)));
    }
    if (item.flavorDescription) {
      setNewDecorNotes(item.flavorDescription);
    }
  };

  const handleSaveNewOrder = async () => {
    const trimmedName = newClientName.trim();
    const trimmedTitle = customDessertTitle.trim();
    const parsedPrice = Number.parseFloat(newAgreedPriceRub.replace(',', '.'));
    const parsedWeight = Number.parseFloat(newCakeWeightKg.replace(',', '.'));

    if (!trimmedName) {
      setCreateFormError('Укажите имя клиента');
      return;
    }
    if (!trimmedTitle) {
      setCreateFormError('Укажите название торта или выберите десерт');
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setCreateFormError('Укажите корректную стоимость заказа');
      return;
    }
    if (Number.isNaN(parsedWeight) || parsedWeight <= 0) {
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

      if (editingOrderId) {
        await updateOrder(editingOrderId, {
          clientName: trimmedName,
          clientPhone: newClientPhone.trim() || null,
          dessertId: selectedDessertId ?? null,
          dessertTitleSnapshot: trimmedTitle,
          cakeWeightKg: parsedWeight,
          agreedPriceRub: parsedPrice,
          dueDate: dueDateIso,
          isDepositPaid: isDepositPrepaid,
          decorNotes: newDecorNotes.trim() || null,
          status: editingOrderStatus,
        });

        if (Platform.OS !== 'web') {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }

        setIsCreateModalVisible(false);
        await loadOrders();
      } else {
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

        // Переход к смете созданного заказа с передачей выбранного весового буфера
        router.push({
          pathname: '/quote/[orderId]',
          params: {
            orderId: created.id,
            weightBufferG: String(newWeightBufferG),
          },
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Не удалось сохранить заказ';
      setCreateFormError(msg);
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const handleOpenHandoverModal = useCallback((item: OrderWithInflationView) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setSelectedOrderForHandover(item);
    const targetGrams = Math.round((item.order.cakeWeightKg ?? 2.0) * 1000);
    setActualWeightInputGrams(String(targetGrams));
  }, []);

  const handoverCalculation = useMemo(() => {
    if (!selectedOrderForHandover) return null;
    const parsedGrams = Number(actualWeightInputGrams) || 0;
    const actualKg = parsedGrams / 1000;
    const targetKg = selectedOrderForHandover.order.cakeWeightKg ?? 2.0;
    const agreedPrice = selectedOrderForHandover.order.agreedPriceRub;
    const depositPaid = selectedOrderForHandover.order.depositPaidRub;
    const pricePerKg = targetKg > 0 ? agreedPrice / targetKg : 2000;
    const bufferG = selectedOrderForHandover.dessertWeightBufferG ?? DEFAULT_WEIGHT_TOLERANCE_GRAMS;

    return calculateHandoverBalance(
      agreedPrice,
      depositPaid,
      targetKg,
      actualKg,
      bufferG,
      pricePerKg,
    );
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

  const routeParams = useLocalSearchParams<{
    openCreate?: string;
    orderId?: string;
    openHandover?: string;
    prefillName?: string;
  }>();

  useEffect(() => {
    if (routeParams.openCreate === 'true') {
      const prefill =
        typeof routeParams.prefillName === 'string' ? routeParams.prefillName : undefined;
      if (typeof router.setParams === 'function') {
        router.setParams({ openCreate: undefined, prefillName: undefined });
      }
      void handleOpenCreateModal(undefined, prefill);
    }
  }, [routeParams.openCreate, routeParams.prefillName, handleOpenCreateModal, router]);

  useEffect(() => {
    if (routeParams.openHandover && ordersList.length > 0) {
      const targetId = routeParams.openHandover;
      const match = ordersList.find(
        (item) => item.order.id === targetId || item.order.orderNumber === targetId,
      );
      if (typeof router.setParams === 'function') {
        router.setParams({ openHandover: undefined });
      }
      if (match) {
        handleOpenHandoverModal(match);
      }
    }
  }, [routeParams.openHandover, ordersList, handleOpenHandoverModal, router]);

  useEffect(() => {
    if (routeParams.orderId && ordersList.length > 0) {
      const targetId = routeParams.orderId;
      const match = ordersList.find(
        (item) =>
          item.order.id === targetId ||
          item.order.id.includes(targetId) ||
          item.order.orderNumber === targetId,
      );
      if (typeof router.setParams === 'function') {
        router.setParams({ orderId: undefined });
      }
      if (match) {
        void handleOpenEditModal(match);
      }
    }
  }, [routeParams.orderId, ordersList, handleOpenEditModal, router]);

  const [selectedMonthDate, setSelectedMonthDate] = useState(() => dayjs().startOf('month'));

  const handlePrevMonth = () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    setSelectedMonthDate((prev) => prev.subtract(1, 'month'));
  };

  const handleNextMonth = () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    setSelectedMonthDate((prev) => prev.add(1, 'month'));
  };

  const handleTodayMonth = () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    setSelectedMonthDate(dayjs().startOf('month'));
  };

  const currentMonthTitle = useMemo(() => {
    const raw = selectedMonthDate.format('MMMM YYYY');
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [selectedMonthDate]);

  const orderDaysSet = useMemo(() => {
    const days = new Set<number>();
    for (const item of ordersList) {
      const d = dayjs(item.order.dueDate);
      if (
        d.isValid() &&
        d.isSame(selectedMonthDate, 'month') &&
        d.isSame(selectedMonthDate, 'year')
      ) {
        days.add(d.date());
      }
    }
    return days;
  }, [ordersList, selectedMonthDate]);

  const calendarWeeks = useMemo(() => {
    const startOfMonth = selectedMonthDate.startOf('month');
    const daysInMonth = startOfMonth.daysInMonth();
    const mondayOffset = (startOfMonth.day() + 6) % 7;
    const totalSlots = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;

    const cells = Array.from({ length: totalSlots }, (_, index) => {
      const dayNumber = index - mondayOffset + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) {
        return { key: `empty-${index}`, dayNumber: null };
      }
      return { key: `day-${dayNumber}`, dayNumber };
    });

    const weeks: { key: string; dayNumber: number | null }[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }
    return weeks;
  }, [selectedMonthDate]);

  const handleCall = async (clientName: string, clientPhone: string | null) => {
    const res = await makePhoneCall(clientPhone);
    if (!res.success && !clientPhone) {
      Alert.alert('Телефон не указан', `У клиента «${clientName}» не сохранен номер телефона.`);
    }
  };

  const todayDate = dayjs().date();

  return (
    <KitchenScreen>
      <View className="flex-1">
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
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 96 }}
          >
            {/* Calendar Grid */}
            <View className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/80 p-4">
              {/* Навигация по месяцам календаря */}
              <View className="flex-row items-center justify-between mb-3 pb-2 border-b border-[rgba(88,80,72,0.08)]">
                <Pressable
                  onPress={handlePrevMonth}
                  accessibilityRole="button"
                  accessibilityLabel="Предыдущий месяц"
                  hitSlop={6}
                  className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                >
                  <ChevronLeft size={20} color="#34302B" />
                </Pressable>

                <View className="items-center">
                  <Text className="text-sm font-bold text-[#34302B] font-display">
                    {currentMonthTitle}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2">
                  <Pressable
                    onPress={handleTodayMonth}
                    accessibilityRole="button"
                    accessibilityLabel="Текущий месяц"
                    hitSlop={8}
                    className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-95"
                  >
                    <Text className="text-[11px] font-semibold text-[#C4552D]">Сегодня</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleNextMonth}
                    accessibilityRole="button"
                    accessibilityLabel="Следующий месяц"
                    hitSlop={6}
                    className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-90"
                  >
                    <ChevronRight size={20} color="#34302B" />
                  </Pressable>
                </View>
              </View>

              {/* Заголовки дней недели (строго 7 колонок) */}
              <View className="flex-row items-center justify-between pb-2 border-b border-[rgba(88,80,72,0.08)]">
                {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day) => (
                  <Text
                    key={day}
                    style={{ width: '14.28%', textAlign: 'center' }}
                    className="text-xs font-semibold text-[#7F776E]"
                  >
                    {day}
                  </Text>
                ))}
              </View>

              {/* Сетка недель (каждая неделя — отдельная строка из 7 дней) */}
              <View className="mt-2.5 gap-y-1.5">
                {calendarWeeks.map((week) => (
                  <View
                    key={week.map((c) => c.key).join('_')}
                    className="flex-row items-center justify-between"
                  >
                    {week.map((cell) => {
                      const isCurrentDeviceMonth =
                        dayjs().isSame(selectedMonthDate, 'month') &&
                        dayjs().isSame(selectedMonthDate, 'year');
                      const isToday = isCurrentDeviceMonth && cell.dayNumber === dayjs().date();
                      const hasOrder = cell.dayNumber !== null && orderDaysSet.has(cell.dayNumber);
                      const cellDay = cell.dayNumber;

                      return (
                        <View
                          key={cell.key}
                          style={{
                            width: '14.28%',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {cellDay !== null ? (
                            <Pressable
                              onPress={() => {
                                const targetDate = selectedMonthDate
                                  .date(cellDay)
                                  .format('YYYY-MM-DD');
                                void handleOpenCreateModal(targetDate);
                              }}
                              testID={`calendar-day-${cellDay}`}
                              hitSlop={4}
                              className={`w-9 h-9 rounded-lg items-center justify-center active:scale-95 ${
                                isToday
                                  ? 'bg-[#C4552D]'
                                  : hasOrder
                                    ? 'bg-[#CAE6CF]'
                                    : 'bg-[#FAF7F2]'
                              }`}
                              accessibilityRole="button"
                              accessibilityLabel={`${cellDay} ${selectedMonthDate.format('MMMM')}${isToday ? ', сегодня' : ''}${hasOrder ? ', есть заказы' : ''}`}
                            >
                              <Text
                                className={`text-xs font-bold ${
                                  isToday
                                    ? 'text-white'
                                    : hasOrder
                                      ? 'text-[#35633D]'
                                      : 'text-[#34302B]'
                                }`}
                              >
                                {cellDay}
                              </Text>
                            </Pressable>
                          ) : (
                            <View className="w-9 h-9" />
                          )}
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>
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
          /* Виртуализированный список заказов для плавной работы на слабых устройствах */
          <FlatList
            className="flex-1"
            data={ordersList}
            keyExtractor={(item) => item.order.id}
            showsVerticalScrollIndicator={false}
            initialNumToRender={6}
            maxToRenderPerBatch={6}
            windowSize={5}
            removeClippedSubviews={Platform.OS === 'android'}
            contentContainerStyle={{ paddingBottom: 96 }}
            renderItem={({ item }) => {
              const { order, dessertName, balanceDueRub, inflationImpact } = item;
              const statusLabel = ORDER_STATUS_LABELS[order.status] ?? 'В работе';
              const hasInflationShift = Math.abs(inflationImpact.inflationDeltaRub) >= 0.01;
              const isCostIncrease = inflationImpact.inflationDeltaRub > 0;

              return (
                <View
                  key={order.id}
                  testID={`order-card-${order.orderNumber}`}
                  className="mb-3 rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/80 p-4"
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

                  <View className="mt-3 gap-2 pt-2">
                    <View className="flex-row gap-2">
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

                    <View className="flex-row gap-2">
                      <Pressable
                        testID={`order-edit-button-${order.orderNumber}`}
                        onPress={() => void handleOpenEditModal(item)}
                        className="flex-1 min-h-[48px] rounded-xl border border-[rgba(88,80,72,0.15)] bg-[#FAF7F2] flex-row items-center justify-center gap-1.5 active:scale-95"
                        accessibilityRole="button"
                        accessibilityLabel={`Редактировать заказ ${order.orderNumber}`}
                      >
                        <FileEdit size={15} color="#34302B" />
                        <Text className="text-xs font-semibold text-[#34302B]">Редактировать</Text>
                      </Pressable>
                      <Pressable
                        testID={`order-calc-button-${order.orderNumber}`}
                        onPress={() =>
                          router.push(
                            `/(tabs)/calculator?orderId=${order.id}${order.dessertId ? `&dessertId=${order.dessertId}` : ''}`,
                          )
                        }
                        className="flex-1 min-h-[48px] rounded-xl border border-[#C4552D]/20 bg-[#FFF5EC] flex-row items-center justify-center gap-1.5 active:scale-95"
                        accessibilityRole="button"
                        accessibilityLabel={`Открыть калькулятор для заказа ${order.orderNumber}`}
                      >
                        <Calculator size={15} color="#C4552D" />
                        <Text className="text-xs font-bold text-[#C4552D]">В калькулятор</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            }}
          />
        )}
      </View>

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
                hitSlop={10}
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
                    Целевой вес: {selectedOrderForHandover.order.cakeWeightKg ?? 2.0} кг (буфер ±
                    {selectedOrderForHandover.dessertWeightBufferG ??
                      DEFAULT_WEIGHT_TOLERANCE_GRAMS}{' '}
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
                    isHandedOverSuccess ? <CheckCircle2 color="#FFFFFF" size={20} /> : undefined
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
                  {editingOrderId ? 'Редактировать заказ' : 'Новый заказ'}
                </Text>
              </View>
              <Pressable
                onPress={() => setIsCreateModalVisible(false)}
                hitSlop={6}
                className="w-10 h-10 rounded-full items-center justify-center bg-[rgba(88,80,72,0.08)] active:scale-90"
                accessibilityRole="button"
                accessibilityLabel="Закрыть окно заказа"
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
                <Text className="text-xs font-semibold text-[#34302B] mb-1">Имя клиента *</Text>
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
                <Text className="text-xs font-semibold text-[#34302B] mb-1">Телефон клиента</Text>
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

              {/* Выбор десерта из каталога (быстрые шаблоны) */}
              <View>
                <View className="flex-row items-center justify-between gap-2 mb-2">
                  <View className="flex-1">
                    <Text className="text-xs font-semibold text-[#34302B]">
                      Быстрые шаблоны десертов
                    </Text>
                    <Text className="text-[11px] text-[#7F776E] mt-0.5">
                      Выберите шаблон для автозаполнения или настройте список:
                    </Text>
                  </View>
                  <Pressable
                    testID="manage-templates-btn"
                    onPress={() => {
                      if (Platform.OS !== 'web') {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                      }
                      setIsTemplatePickerOpen((prev) => !prev);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Настроить быстрые шаблоны десертов"
                    className={`min-h-[48px] px-3 rounded-xl border flex-row items-center gap-1 active:scale-95 ${
                      isTemplatePickerOpen
                        ? 'bg-[#34302B] border-[#34302B]'
                        : 'bg-[#FAF7F2] border-[rgba(88,80,72,0.18)]'
                    }`}
                  >
                    <Plus size={14} color={isTemplatePickerOpen ? '#FCFBF9' : '#C4552D'} />
                    <Text
                      className={`text-xs font-semibold ${
                        isTemplatePickerOpen ? 'text-[#FCFBF9]' : 'text-[#C4552D]'
                      }`}
                    >
                      {isTemplatePickerOpen ? 'Готово' : 'Назначить'}
                    </Text>
                  </Pressable>
                </View>

                {isTemplatePickerOpen && (
                  <View
                    testID="template-picker-list"
                    className="mb-3 rounded-xl border border-[rgba(88,80,72,0.15)] bg-[#FAF7F2] p-2.5 gap-1.5"
                  >
                    <Text className="text-[11px] font-bold text-[#7F776E] uppercase px-1 mb-0.5">
                      Отметьте десерты из каталога для быстрого выбора:
                    </Text>
                    {catalogDesserts.length === 0 ? (
                      <Text className="text-xs text-[#7F776E] px-1 py-1">
                        Каталог десертов пуст
                      </Text>
                    ) : (
                      catalogDesserts.map((dessert) => {
                        const active = templateIds.includes(dessert.id);
                        return (
                          <Pressable
                            key={`picker-${dessert.id}`}
                            testID={`toggle-order-template-${dessert.id}`}
                            onPress={() => {
                              if (Platform.OS !== 'web') {
                                Haptics.selectionAsync().catch(() => {});
                              }
                              toggleTemplate(dessert.id);
                            }}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: active }}
                            className={`min-h-[48px] px-3 py-2 rounded-xl border flex-row items-center justify-between active:scale-98 ${
                              active
                                ? 'bg-[#EEF6F0] border-[#8AC095]'
                                : 'bg-white border-[rgba(88,80,72,0.12)]'
                            }`}
                          >
                            <View className="flex-1 mr-2">
                              <Text className="text-xs font-bold text-[#34302B]" numberOfLines={1}>
                                {dessert.name}
                              </Text>
                              <Text className="text-[11px] text-[#7F776E]">
                                {dessert.baseWeightKg} кг ·{' '}
                                {formatCurrency(dessert.recommendedSellingPriceRub, {
                                  decimals: 0,
                                })}
                              </Text>
                            </View>
                            <View
                              className={`w-6 h-6 rounded-md border items-center justify-center ${
                                active
                                  ? 'bg-[#4E8657] border-[#4E8657]'
                                  : 'bg-white border-[rgba(88,80,72,0.3)]'
                              }`}
                            >
                              {active && <Check size={14} color="#FCFBF9" />}
                            </View>
                          </Pressable>
                        );
                      })
                    )}
                  </View>
                )}

                {displayTemplates.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="mb-2.5"
                    contentContainerStyle={{ gap: 8, paddingVertical: 2, paddingRight: 8 }}
                  >
                    {displayTemplates.map((dessert) => {
                      const isSelected = selectedDessertId === dessert.id;
                      return (
                        <Pressable
                          key={dessert.id}
                          testID={`dessert-template-${dessert.id}`}
                          onPress={() => handleSelectDessert(dessert)}
                          className={`w-[190px] p-2.5 rounded-xl border active:scale-95 flex-col justify-between ${
                            isSelected
                              ? 'bg-[#C4552D] border-[#C4552D]'
                              : 'bg-white border-[rgba(88,80,72,0.2)]'
                          }`}
                        >
                          <View className="flex-row items-center justify-between">
                            <Text
                              className={`text-xs font-bold flex-1 mr-1 ${
                                isSelected ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                              }`}
                              numberOfLines={1}
                            >
                              {dessert.name}
                            </Text>
                            <Pressable
                              hitSlop={10}
                              testID={`remove-template-${dessert.id}`}
                              onPress={(e) => {
                                e.stopPropagation?.();
                                if (Platform.OS !== 'web') {
                                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                                    () => {},
                                  );
                                }
                                removeTemplate(dessert.id);
                                if (selectedDessertId === dessert.id) {
                                  setSelectedDessertId(null);
                                }
                              }}
                              accessibilityRole="button"
                              accessibilityLabel={`Убрать шаблон ${dessert.name}`}
                              className="w-7 h-7 items-center justify-center rounded-full"
                            >
                              <X size={14} color={isSelected ? '#FCFBF9' : '#7F776E'} />
                            </Pressable>
                          </View>
                          {dessert.flavorDescription ? (
                            <Text
                              className={`text-[10px] mt-0.5 ${
                                isSelected ? 'text-[#FCFBF9]/80' : 'text-[#7F776E]'
                              }`}
                              numberOfLines={1}
                            >
                              {dessert.flavorDescription}
                            </Text>
                          ) : null}
                          <View className="flex-row items-center justify-between mt-1 pt-1 border-t border-[rgba(88,80,72,0.1)]">
                            <Text
                              className={`text-[10px] font-medium ${
                                isSelected ? 'text-[#FCFBF9]/90' : 'text-[#7F776E]'
                              }`}
                            >
                              {dessert.baseWeightKg} кг
                            </Text>
                            <Text
                              className={`text-[11px] font-bold ${
                                isSelected ? 'text-[#FCFBF9]' : 'text-[#C4552D]'
                              }`}
                            >
                              {formatCurrency(dessert.recommendedSellingPriceRub, { decimals: 0 })}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : (
                  <View
                    testID="empty-templates-state"
                    className="mb-2.5 rounded-xl border border-dashed border-[rgba(88,80,72,0.25)] bg-[#FAF7F2] p-3 flex-row items-center justify-between gap-2"
                  >
                    <Text className="text-xs text-[#7F776E] flex-1">
                      Быстрые шаблоны не назначены. Введите название вручную или выберите новые.
                    </Text>
                    <Pressable
                      testID="open-template-picker-empty-btn"
                      onPress={() => setIsTemplatePickerOpen(true)}
                      className="min-h-[48px] px-3 rounded-xl bg-white border border-[rgba(88,80,72,0.15)] items-center justify-center active:scale-95"
                      accessibilityRole="button"
                      accessibilityLabel="Выбрать новые шаблоны"
                    >
                      <Text className="text-xs font-bold text-[#C4552D]">Выбрать</Text>
                    </Pressable>
                  </View>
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
                  <Text className="text-xs font-semibold text-[#34302B] mb-1">Вес (кг) *</Text>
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
                  <Text className="text-xs font-semibold text-[#34302B] mb-1">Стоимость (₽) *</Text>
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

              {/* Страховочный допуск веса (±буфер) */}
              <View>
                <Text className="text-xs font-semibold text-[#34302B] mb-1.5">
                  Допуск веса (±буфер) для сметы:
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {WEIGHT_TOLERANCE_PRESETS.map((grams) => {
                    const isActive = newWeightBufferG === grams;
                    return (
                      <Pressable
                        key={grams}
                        testID={`order-buffer-chip-${grams}`}
                        onPress={() => {
                          if (Platform.OS !== 'web') {
                            Haptics.selectionAsync().catch(() => {});
                          }
                          setNewWeightBufferG(grams);
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isActive }}
                        accessibilityLabel={`Допуск веса ${grams} грамм`}
                        className={`min-h-[48px] px-3 py-2 rounded-xl border items-center justify-center active:scale-95 ${
                          isActive
                            ? 'bg-[#C4552D] border-[#C4552D]'
                            : 'bg-white border-[rgba(88,80,72,0.15)]'
                        }`}
                      >
                        <Text
                          className={`text-xs font-bold ${
                            isActive ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                          }`}
                        >
                          ±{grams} г
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Задаток превью */}
              <View className="rounded-xl bg-[#EEF6F0] border border-[#CAE6CF] px-3 py-2 flex-row items-center justify-between">
                <Text className="text-xs font-semibold text-[#35633D]">
                  Рекомендуемый задаток (50%):
                </Text>
                <Text className="text-xs font-bold text-[#35633D]">
                  {formatCurrency(
                    Number.isNaN(Number.parseFloat(newAgreedPriceRub.replace(',', '.')))
                      ? 0
                      : Math.round(Number.parseFloat(newAgreedPriceRub.replace(',', '.')) * 0.5),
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

              {/* Статус заказа при редактировании */}
              {editingOrderId && (
                <View>
                  <Text className="text-xs font-semibold text-[#34302B] mb-1.5">Статус заказа</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {(
                      [
                        { id: 'confirmed', label: 'Подтвержден' },
                        { id: 'baking', label: 'В работе' },
                        { id: 'ready', label: 'Готов' },
                        { id: 'cancelled', label: 'Отменен' },
                      ] as const
                    ).map((st) => {
                      const isActive = editingOrderStatus === st.id;
                      return (
                        <Pressable
                          key={st.id}
                          testID={`edit-order-status-${st.id}`}
                          onPress={() => {
                            if (Platform.OS !== 'web') {
                              Haptics.selectionAsync().catch(() => {});
                            }
                            setEditingOrderStatus(st.id);
                          }}
                          accessibilityRole="button"
                          accessibilityState={{ selected: isActive }}
                          className={`min-h-[48px] px-3 rounded-xl border items-center justify-center active:scale-95 ${
                            isActive
                              ? 'bg-[#C4552D] border-[#C4552D]'
                              : 'bg-white border-[rgba(88,80,72,0.18)]'
                          }`}
                        >
                          <Text
                            className={`text-xs font-semibold ${
                              isActive ? 'text-[#FCFBF9]' : 'text-[#34302B]'
                            }`}
                          >
                            {st.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Кнопка создания / сохранения */}
              <KitchenButton
                testID="save-create-order-button"
                title={editingOrderId ? 'Сохранить изменения' : 'Сохранить и сформировать смету'}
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
