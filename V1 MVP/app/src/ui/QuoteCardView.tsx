import { NBSP, formatCurrency } from '@/utils/currency';
import { Image } from 'expo-image';
import React, { forwardRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

export interface QuoteCardProps {
  bakeryName: string;
  orderNumber: string;
  clientName: string;
  dessertTitle: string;
  photoUri?: string | null;
  baseWeightKg: number;
  weightBufferG: number;
  diameterCm?: number;
  flavorDescription?: string;
  dueDateFormatted: string;
  totalPriceRub: number;
  depositRub: number;
  sbpQrString: string;
  theme?: 'light' | 'dark';
  recipientPhone?: string;
  recipientBank?: string;
  recipientName?: string;
}

export const QuoteCardView = forwardRef<View, QuoteCardProps>((props, ref) => {
  const isDark = props.theme === 'dark';
  const remainingRub = Math.max(0, props.totalPriceRub - props.depositRub);
  const depositPct = Math.round((props.depositRub / (props.totalPriceRub || 1)) * 100);
  const cleanOrderNumber = props.orderNumber.replace(/^#+/, '');

  return (
    <View
      ref={ref}
      collapsable={false}
      testID="quote-card-view"
      style={[styles.container, { backgroundColor: isDark ? '#1C1917' : '#FFFFFF' }]}
    >
      {/* 1. Шапка кондитерской */}
      <View style={styles.header}>
        <Text
          numberOfLines={1}
          style={[styles.bakeryTitle, { color: isDark ? '#FCFBF9' : '#34302B' }]}
        >
          {props.bakeryName.toUpperCase()}
        </Text>
        <Text style={styles.orderSubtitle}>{`СПЕЦИФИКАЦИЯ ЗАКАЗА #${cleanOrderNumber}`}</Text>
      </View>

      {/* 2. Фотография десерта или компактный стилизованный баннер */}
      <View style={styles.imageContainer}>
        {props.photoUri ? (
          <Image
            source={{ uri: props.photoUri }}
            style={styles.dessertImage}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View
            style={[styles.imagePlaceholder, { backgroundColor: isDark ? '#292524' : '#FAF7F2' }]}
          >
            <Text style={styles.placeholderEmoji}>🎂</Text>
            <Text
              numberOfLines={1}
              style={[styles.placeholderText, { color: isDark ? '#FCFBF9' : '#34302B' }]}
            >
              {props.dessertTitle}
            </Text>
          </View>
        )}
      </View>

      {/* 4. Параметры изделия: Заказчик, Выдача, Вес с допуском, Форма */}
      <View style={styles.metaRow}>
        <Text
          numberOfLines={1}
          style={[styles.metaText, { color: isDark ? '#D6D3D1' : '#44403C' }]}
        >
          👤 Заказчик:{' '}
          <Text style={[styles.boldText, { color: isDark ? '#FCFBF9' : '#34302B' }]}>
            {props.clientName}
          </Text>
        </Text>
        <Text
          numberOfLines={1}
          style={[styles.metaText, { color: isDark ? '#D6D3D1' : '#44403C' }]}
        >
          📅 Выдача:{' '}
          <Text style={[styles.boldText, { color: isDark ? '#FCFBF9' : '#34302B' }]}>
            {props.dueDateFormatted}
          </Text>
        </Text>
      </View>

      <View style={styles.metaRow}>
        <Text
          numberOfLines={1}
          style={[styles.metaText, { color: isDark ? '#D6D3D1' : '#44403C' }]}
        >
          ⚖️ Вес:{' '}
          <Text style={[styles.boldText, { color: isDark ? '#FCFBF9' : '#34302B' }]}>
            {`${props.baseWeightKg}${NBSP}кг (±${props.weightBufferG}${NBSP}г без доплаты)`}
          </Text>
        </Text>
        {Boolean(props.diameterCm) && (
          <Text
            numberOfLines={1}
            style={[styles.metaText, { color: isDark ? '#D6D3D1' : '#44403C' }]}
          >
            📏 Форма:{' '}
            <Text style={[styles.boldText, { color: isDark ? '#FCFBF9' : '#34302B' }]}>
              {`Ø ${props.diameterCm}${NBSP}см`}
            </Text>
          </Text>
        )}
      </View>

      {/* 5. Начинка и состав десерта */}
      {Boolean(props.flavorDescription) && (
        <View style={[styles.flavorBox, { backgroundColor: isDark ? '#292524' : '#FAF7F2' }]}>
          <Text style={styles.flavorHeader}>НАЧИНКА И СОСТАВ:</Text>
          <Text
            numberOfLines={3}
            style={[styles.flavorBody, { color: isDark ? '#E7E5E4' : '#34302B' }]}
          >
            {props.flavorDescription}
          </Text>
        </View>
      )}

      {/* 6. Памятка по транспортировке и хранению */}
      <View
        style={[
          styles.careBox,
          {
            backgroundColor: isDark ? '#292524' : '#FAF7F2',
            borderColor: isDark ? 'rgba(217,119,6,0.35)' : 'rgba(217,119,6,0.2)',
          },
        ]}
      >
        <Text style={[styles.careText, { color: isDark ? '#FBBF24' : '#8F4E00' }]}>
          🚗 Перевозить строго на горизонтальном полу автомобиля (не на сиденье!){'\n'}
          ❄️ Хранить в холодильнике при температуре +2...+5°C
        </Text>
      </View>

      {/* 7. Финансовый блок с QR-кодом СБП на 50% задатка */}
      <View style={[styles.paymentFooter, { borderTopColor: isDark ? '#44403C' : '#E7E5E4' }]}>
        <View style={styles.qrWrapper}>
          <QRCode
            value={
              props.sbpQrString || `sbp://pay?phone=+79990000000&amount=${props.depositRub}.00`
            }
            size={190}
            color="#34302B"
            backgroundColor="#FFFFFF"
            quietZone={8}
          />
          <Text
            style={[styles.qrCaption, { color: isDark ? '#A8A29E' : '#7F776E' }]}
          >{`Оплата задатка ${depositPct}% по СБП`}</Text>
          {Boolean(props.recipientPhone) && (
            <Text style={[styles.qrPhoneText, { color: isDark ? '#FCFBF9' : '#34302B' }]}>
              {`${props.recipientPhone}${props.recipientBank ? ` · ${props.recipientBank}` : ''}`}
            </Text>
          )}
        </View>

        <View style={styles.priceSummary}>
          <Text style={[styles.totalLabel, { color: isDark ? '#A8A29E' : '#7F776E' }]}>
            ИТОГО К ОПЛАТЕ:
          </Text>
          <Text style={[styles.totalPrice, { color: isDark ? '#FCFBF9' : '#34302B' }]}>
            {formatCurrency(props.totalPriceRub, { decimals: 0 })}
          </Text>

          <View style={styles.depositBadge}>
            <Text style={styles.depositLabel}>{`ЗАДАТОК ${depositPct}%:`}</Text>
            <Text style={styles.depositAmount}>
              {formatCurrency(props.depositRub, { decimals: 0 })}
            </Text>
          </View>

          <Text style={[styles.remainingText, { color: isDark ? '#A8A29E' : '#7F776E' }]}>
            Остаток при получении: {formatCurrency(remainingRub, { decimals: 0 })}
          </Text>
        </View>
      </View>
    </View>
  );
});

QuoteCardView.displayName = 'QuoteCardView';

const styles = StyleSheet.create({
  container: {
    width: 1080,
    height: 1350,
    paddingHorizontal: 32,
    paddingVertical: 28,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginBottom: 2,
  },
  bakeryTitle: {
    fontSize: 54,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  orderSubtitle: {
    fontSize: 24,
    color: '#7F776E',
    marginTop: 2,
    letterSpacing: 1,
    fontWeight: '600',
  },
  imageContainer: {
    width: '100%',
    height: 150,
    borderRadius: 20,
    overflow: 'hidden',
  },
  dessertImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    flexDirection: 'row',
    gap: 14,
  },
  placeholderEmoji: {
    fontSize: 60,
  },
  placeholderText: {
    fontSize: 32,
    fontWeight: '700',
    textAlign: 'center',
    flexShrink: 1,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  metaText: {
    fontSize: 26,
    lineHeight: 34,
    fontFamily: 'System',
  },
  boldText: {
    fontWeight: '700',
    fontSize: 26,
  },
  flavorBox: {
    padding: 16,
    borderRadius: 16,
    marginTop: 6,
    borderWidth: 1,
    borderColor: 'rgba(88,80,72,0.1)',
  },
  flavorHeader: {
    fontSize: 22,
    fontWeight: '800',
    color: '#D97706',
    marginBottom: 3,
    letterSpacing: 0.5,
  },
  flavorBody: {
    fontSize: 25,
    lineHeight: 33,
    fontWeight: '500',
  },
  careBox: {
    marginTop: 6,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  careText: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '600',
  },
  paymentFooter: {
    flexDirection: 'row',
    borderTopWidth: 2,
    paddingTop: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrWrapper: {
    alignItems: 'center',
  },
  qrCaption: {
    fontSize: 20,
    marginTop: 5,
    fontWeight: '700',
  },
  qrPhoneText: {
    fontSize: 20,
    marginTop: 4,
    fontWeight: '700',
  },
  priceSummary: {
    alignItems: 'flex-end',
    flex: 1,
    paddingLeft: 20,
  },
  totalLabel: {
    fontSize: 24,
    fontWeight: '800',
  },
  totalPrice: {
    fontSize: 72,
    fontWeight: '900',
  },
  depositBadge: {
    backgroundColor: '#EAF5EC',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 14,
    marginVertical: 4,
    alignItems: 'flex-end',
    borderWidth: 1,
    borderColor: 'rgba(78,134,87,0.3)',
  },
  depositLabel: {
    fontSize: 22,
    color: '#2A5932',
    fontWeight: '800',
  },
  depositAmount: {
    fontSize: 48,
    fontWeight: '900',
    color: '#2A5932',
  },
  remainingText: {
    fontSize: 22,
    fontWeight: '700',
  },
});
