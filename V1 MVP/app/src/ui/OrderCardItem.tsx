import { formatPhoneDisplay } from '@/core/services/client-contact-service';
import type { CalendarOrderCard } from '@/core/services/orders-calendar-service';
import { KitchenButton } from '@/ui/KitchenButton';
import { KitchenCard } from '@/ui/KitchenCard';
import { formatCurrency } from '@/utils/currency';
import * as Haptics from 'expo-haptics';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  Scale,
  ShieldAlert,
} from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export interface OrderCardItemProps {
  card: CalendarOrderCard;
  onPressCard?: () => void;
  onPressCall?: () => void;
  onPressWhatsApp?: () => void;
  onPressHandover?: () => void;
  testID?: string;
}

const STATUS_LABELS: Record<CalendarOrderCard['status'], string> = {
  inquiry: 'Запрос',
  confirmed: 'Подтвержден',
  baking: 'В работе',
  stabilization: 'Стабилизация',
  decorating: 'Декор',
  ready: 'Готов к выдаче',
  delivered: 'Выдан',
  cancelled: 'Отменен',
};

const STATUS_BG_COLORS: Record<CalendarOrderCard['status'], string> = {
  inquiry: 'bg-stone-100',
  confirmed: 'bg-amber-100',
  baking: 'bg-orange-100',
  stabilization: 'bg-indigo-100',
  decorating: 'bg-purple-100',
  ready: 'bg-emerald-100',
  delivered: 'bg-teal-100',
  cancelled: 'bg-rose-100',
};

const STATUS_TEXT_COLORS: Record<CalendarOrderCard['status'], string> = {
  inquiry: 'text-stone-700',
  confirmed: 'text-amber-800',
  baking: 'text-orange-800',
  stabilization: 'text-indigo-800',
  decorating: 'text-purple-800',
  ready: 'text-emerald-800',
  delivered: 'text-teal-800',
  cancelled: 'text-rose-800',
};

export function OrderCardItem({
  card,
  onPressCard,
  onPressCall,
  onPressWhatsApp,
  onPressHandover,
  testID = `order-card-${card.id}`,
}: OrderCardItemProps) {
  const isDelivered = card.status === 'delivered';
  const isCancelled = card.status === 'cancelled';
  const hasPhone = Boolean(card.clientPhone && card.clientPhone.trim().length > 3);

  // Определение акцентной рамки по уровню срочности
  let urgencyBorderClass = 'border-stone-200';
  if (!isDelivered && !isCancelled) {
    if (card.urgencyLevel === 'overdue') {
      urgencyBorderClass = 'border-l-4 border-l-rose-500 border-rose-300 bg-rose-50/20';
    } else if (card.urgencyLevel === 'urgent') {
      urgencyBorderClass = 'border-l-4 border-l-rose-500 border-stone-200';
    } else if (card.urgencyLevel === 'warning') {
      urgencyBorderClass = 'border-l-4 border-l-amber-500 border-stone-200';
    }
  }

  const handleCardPress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPressCard?.();
  };

  const handleCallPress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPressCall?.();
  };

  const handleWhatsAppPress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPressWhatsApp?.();
  };

  const handleHandoverPress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onPressHandover?.();
  };

  return (
    <KitchenCard
      onPress={handleCardPress}
      className={`mb-3 p-4 ${urgencyBorderClass}`}
      testID={testID}
    >
      {/* Шапка: Номер, Время выдачи и Статус */}
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center gap-2">
          <Text className="text-xs font-bold text-kitchen-accentCaramel uppercase tracking-wider">
            {card.orderNumber}
          </Text>
          <View className="flex-row items-center gap-1 bg-stone-100 px-2 py-0.5 rounded-md">
            <Clock size={13} color="#57534E" />
            <Text className="text-sm font-extrabold text-stone-800">{card.dueTimeFormatted}</Text>
          </View>
        </View>

        <View
          className={`px-2.5 py-1 rounded-full ${STATUS_BG_COLORS[card.status] || 'bg-stone-100'}`}
        >
          <Text
            className={`text-xs font-bold ${STATUS_TEXT_COLORS[card.status] || 'text-stone-700'}`}
          >
            {STATUS_LABELS[card.status] || card.status}
          </Text>
        </View>
      </View>

      {/* Бейдж срочности (<2 часов, <6 часов, просрочено) */}
      {!isDelivered && !isCancelled && card.urgencyLevel !== 'normal' && (
        <View className="mb-2">
          {card.urgencyLevel === 'overdue' && (
            <View
              className="flex-row items-center gap-1.5 bg-rose-100 border border-rose-300 px-2.5 py-1 rounded-lg"
              testID="order-urgency-badge-overdue"
            >
              <ShieldAlert size={14} color="#BE123C" />
              <Text className="text-xs font-black text-rose-800 tracking-wide uppercase">
                ⚠️ Просрочено · дедлайн прошёл
              </Text>
            </View>
          )}

          {card.urgencyLevel === 'urgent' && (
            <View
              className="flex-row items-center gap-1.5 bg-rose-50 border border-rose-400 px-2.5 py-1 rounded-lg"
              testID="order-urgency-badge-urgent"
            >
              <AlertTriangle size={14} color="#E11D48" />
              <Text className="text-xs font-extrabold text-rose-700 uppercase tracking-wide">
                🔥 Срочно: &lt; {Math.max(1, card.hoursUntilDue)} ч до выдачи
              </Text>
            </View>
          )}

          {card.urgencyLevel === 'warning' && (
            <View
              className="flex-row items-center gap-1.5 bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-lg"
              testID="order-urgency-badge-warning"
            >
              <Clock size={14} color="#B45309" />
              <Text className="text-xs font-bold text-amber-800">
                ⏳ Менее {card.hoursUntilDue} часов до выдачи
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Основная информация: Десерт и Клиент */}
      <View className="mb-3">
        <Text className="text-base font-bold text-kitchen-textPrimary leading-tight mb-1">
          {card.dessertTitle}
        </Text>
        <Text className="text-sm font-medium text-kitchen-textSecondary">
          Заказчик: <Text className="font-bold text-stone-800">{card.clientName}</Text>
          {hasPhone && (
            <Text className="text-stone-500 font-normal">
              {' · '}
              {formatPhoneDisplay(card.clientPhone)}
            </Text>
          )}
        </Text>
      </View>

      {/* Финансовый блок: Задаток, Остаток и Итог */}
      <View className="bg-stone-50/80 rounded-xl p-2.5 mb-3 border border-stone-200/80">
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-xs font-medium text-kitchen-textSecondary">Стоимость заказа:</Text>
          <Text className="text-sm font-extrabold text-stone-900">
            {formatCurrency(card.agreedPriceRub)}
          </Text>
        </View>

        <View className="flex-row justify-between items-center pt-1 border-t border-stone-200/60">
          {/* Статус задатка */}
          <View className="flex-row items-center gap-1">
            {card.isDepositPaid ? (
              <CheckCircle2 size={13} color="#059669" />
            ) : (
              <Clock size={13} color="#D97706" />
            )}
            <Text
              className={`text-xs font-semibold ${
                card.isDepositPaid ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {card.isDepositPaid
                ? `Задаток: ${formatCurrency(card.depositPaidRub)}`
                : 'Задаток не внесен'}
            </Text>
          </View>

          {/* Статус остатка к доплате */}
          {card.isFullyPaid ? (
            <View className="flex-row items-center gap-1">
              <Check size={13} color="#059669" />
              <Text className="text-xs font-bold text-emerald-800">Оплачен 100%</Text>
            </View>
          ) : (
            <View className="flex-row items-center gap-1">
              <Text className="text-xs font-black text-rose-700">
                К доплате: {formatCurrency(card.remainingBalanceRub)}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Кнопки действий кухни (высота >= 48 dp, CTA >= 56 dp) */}
      <View className="flex-row items-center gap-2 pt-1 border-t border-stone-100">
        {hasPhone && (
          <>
            <KitchenButton
              title="Позвонить"
              variant="secondary"
              size="base"
              icon={<Phone size={15} color="#44403C" />}
              onPress={handleCallPress}
              className="flex-1 min-h-[48px]"
              testID={`btn-call-${card.id}`}
            />

            {onPressWhatsApp && (
              <KitchenButton
                title="WhatsApp"
                variant="secondary"
                size="base"
                icon={<MessageCircle size={15} color="#059669" />}
                onPress={handleWhatsAppPress}
                className="flex-1 min-h-[48px]"
                testID={`btn-whatsapp-${card.id}`}
              />
            )}
          </>
        )}

        {!isDelivered && !isCancelled && (
          <KitchenButton
            title="Выдать"
            variant="primary"
            size="base"
            icon={<Scale size={15} color="#FFFFFF" />}
            onPress={handleHandoverPress}
            className={`min-h-[48px] ${hasPhone ? 'flex-1' : 'w-full'}`}
            testID={`btn-handover-${card.id}`}
          />
        )}

        {isDelivered && (
          <View className="flex-1 flex-row items-center justify-center py-2.5 bg-emerald-50 rounded-2xl border border-emerald-200 min-h-[48px]">
            <CheckCircle2 size={16} color="#059669" />
            <Text className="text-xs font-bold text-emerald-800 ml-1.5">Заказ передан клиенту</Text>
          </View>
        )}
      </View>
    </KitchenCard>
  );
}
