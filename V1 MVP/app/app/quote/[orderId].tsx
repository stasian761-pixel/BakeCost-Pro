import {
  type OrderWithInflationView,
  getOrdersWithInflation,
} from '@/core/repositories/orders-repository';
import {
  type DepositQrResult,
  getOrderDepositQrPayload,
} from '@/core/services/payment-settings-service';
import { exportQuoteImageAndShare } from '@/core/services/quote-renderer';
import { computeWeightToleranceSummary } from '@/core/services/weight-buffer';
import { selectBakeryName, useBakerySettingsStore } from '@/core/store/settings-store';
import { KitchenButton, KitchenCard, KitchenScreen, QuoteCardView } from '@/ui';
import { formatCurrency } from '@/utils/currency';
import dayjs from 'dayjs';
import * as Haptics from 'expo-haptics';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Maximize2,
  MessageCircle,
  Rocket,
  Scale,
  Send,
  Share2,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';

/**
 * Надежное синхронное копирование в буфер обмена для любых браузеров (включая HTTP-контекст на телефоне).
 */
export function copyTextSafely(text: string): boolean {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.top = '0';
      textArea.style.left = '-9999px';
      textArea.style.width = '2em';
      textArea.style.height = '2em';
      textArea.style.padding = '0';
      textArea.style.border = 'none';
      textArea.style.outline = 'none';
      textArea.style.boxShadow = 'none';
      textArea.style.background = 'transparent';
      textArea.setAttribute('readonly', '');
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      textArea.setSelectionRange(0, text.length);
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      if (successful) return true;
    } catch {}

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
      return true;
    }
  }
  return false;
}

const SUPPORTED_BANKS = [
  {
    name: 'Альфа-Банк',
    packages: ['ru.alfabank.oal', 'ru.alfabank.mobile.android'],
    schemes: [
      'bank100000000008://qr.nspk.ru',
      'bank100000000008://',
      'alfabank://',
    ],
    webUrl: 'https://web.alfabank.ru/',
    iconBg: '#EF3124',
    iconText: 'А',
    textColor: '#FFFFFF',
  },
  {
    name: 'Сбербанк',
    packages: ['ru.sberbankmobile', 'ru.sberbank.sbol'],
    schemes: [
      'bank100000000111://qr.nspk.ru',
      'sberbankonline://',
      'sberbank://',
      'sbol://',
      'bank100000000111://',
    ],
    webUrl: 'https://web.sberbank.ru/',
    iconBg: '#21A038',
    iconText: '✓',
    textColor: '#FFFFFF',
  },
  {
    name: 'Тинькофф (Т-Банк)',
    packages: ['com.idamob.tinkoff.android', 'ru.tbank.mobile'],
    schemes: [
      'bank100000000004://qr.nspk.ru',
      'tbank://',
      'tinkoffbank://',
      'bank100000000004://',
    ],
    webUrl: 'https://www.tbank.ru/mybank/',
    iconBg: '#FFDD2D',
    iconText: 'Т',
    textColor: '#34302B',
  },
  {
    name: 'Райффайзен',
    packages: ['ru.raiffeisennews'],
    schemes: [
      'bank100000000007://qr.nspk.ru',
      'rconnect://',
      'raiffeisen://',
      'bank100000000007://',
    ],
    webUrl: 'https://online.raiffeisen.ru/',
    iconBg: '#FFED00',
    iconText: '✕',
    textColor: '#34302B',
  },
  {
    name: 'ВТБ Онлайн',
    packages: ['ru.vtb24.mobilebanking.android', 'ru.vtb.mobile'],
    schemes: [
      'bank110000000005://qr.nspk.ru',
      'bank110000000005://',
      'bank100000000005://qr.nspk.ru',
      'bank100000000005://',
      'vtb://',
      'vtb24://',
      'vtb-online://',
    ],
    webUrl: 'https://online.vtb.ru/',
    iconBg: '#0A2896',
    iconText: 'В',
    textColor: '#FFFFFF',
  },
  {
    name: 'Приложение СБПэй',
    packages: ['ru.nspk.sbpay'],
    schemes: ['sbpay://', 'bank100000000000://qr.nspk.ru', 'bank100000000000://'],
    webUrl: 'https://sbp.nspk.ru/sbpay/',
    iconBg: '#6C38CC',
    iconText: '⚡',
    textColor: '#FFFFFF',
  },
];

export default function QuoteScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const router = useRouter();
  const [matchedOrder, setMatchedOrder] = useState<OrderWithInflationView | null>(null);
  const [depositQrData, setDepositQrData] = useState<DepositQrResult | null>(null);
  const [cardTheme, setCardTheme] = useState<'light' | 'dark'>('light');
  const [isExporting, setIsExporting] = useState(false);
  const [isZoomModalVisible, setIsZoomModalVisible] = useState(false);
  const [isBankPickerVisible, setIsBankPickerVisible] = useState(false);
  const [copiedPhoneToast, setCopiedPhoneToast] = useState(false);
  const [copiedAmountToast, setCopiedAmountToast] = useState(false);
  const [isTextShared, setIsTextShared] = useState(false);
  const [isPngShared, setIsPngShared] = useState(false);
  const [isBankOpened, setIsBankOpened] = useState(false);
  const [openingBankName, setOpeningBankName] = useState<string | null>(null);
  const [bankOpenNotice, setBankOpenNotice] = useState<string | null>(null);
  const [isShareModalVisible, setIsShareModalVisible] = useState(false);
  const [shareModalType, setShareModalType] = useState<'text' | 'image'>('text');
  const [copiedQuoteToast, setCopiedQuoteToast] = useState(false);

  const cardCaptureRef = useRef<View>(null);
  const bakeryName = useBakerySettingsStore(selectBakeryName);

  const handleGoBack = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } catch {}
    }
    if (typeof router.canGoBack === 'function') {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)/orders');
      }
    } else {
      router.back();
    }
  };

  useEffect(() => {
    let isMounted = true;
    void getOrdersWithInflation().then(async (orders) => {
      if (!isMounted) return;
      const found = orders.find((o) => o.order.id === orderId || o.order.orderNumber === orderId);
      if (found) {
        setMatchedOrder(found);
        const qr = await getOrderDepositQrPayload({
          totalOrderPriceRub: found.order.agreedPriceRub,
          orderNumber: found.order.orderNumber,
        });
        if (isMounted) setDepositQrData(qr);
      } else {
        const qr = await getOrderDepositQrPayload({
          totalOrderPriceRub: 3950,
          orderNumber: orderId || 'ORD-042',
        });
        if (isMounted) setDepositQrData(qr);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [orderId]);

  const orderNum = matchedOrder?.order.orderNumber || orderId || 'ORD-042';
  const clientName = matchedOrder?.order.clientName || 'Екатерина';
  const dessertTitle = matchedOrder?.dessertName ?? 'Торт Сникерс (2.0 кг)';
  const agreedPrice = matchedOrder?.order.agreedPriceRub ?? 3950;
  const depositRequired = matchedOrder?.order.depositRequiredRub ?? 1975;
  const balanceDue = matchedOrder?.balanceDueRub ?? 1975;
  const targetWeightKg = matchedOrder?.order.cakeWeightKg ?? 2.0;

  const depositPct = Math.round((depositRequired / (agreedPrice || 1)) * 100);

  const toleranceSummary = useMemo(
    () => computeWeightToleranceSummary(targetWeightKg, 150),
    [targetWeightKg],
  );

  const dueDateFormatted = useMemo(() => {
    if (matchedOrder?.order.dueDate) {
      return dayjs(matchedOrder.order.dueDate).format('D MMMM YYYY, HH:mm');
    }
    return '28 сентября 2026, 15:00';
  }, [matchedOrder?.order.dueDate]);

  const quoteText = useMemo(() => {
    const lines = [
      `Смета к заказу #${orderNum}`,
      `${dessertTitle} (${toleranceSummary.displayToleranceText})`,
      `Согласованная цена: ${formatCurrency(agreedPrice, { decimals: 0 })}`,
      `Задаток (${depositPct}%): ${formatCurrency(depositRequired, { decimals: 0 })} (СБП без комиссии)`,
      `Остаток при получении: ${formatCurrency(balanceDue, { decimals: 0 })}`,
      `⚖️ ${toleranceSummary.legalDisclaimerText}`,
      '💡 Перевозить строго на ровном полу авто с кондиционером!',
    ];

    if (depositQrData?.shareText) {
      lines.push('');
      lines.push(depositQrData.shareText);
    }
    return lines.join('\n');
  }, [
    orderNum,
    dessertTitle,
    toleranceSummary,
    agreedPrice,
    depositPct,
    depositRequired,
    balanceDue,
    depositQrData?.shareText,
  ]);

  // 1. Отправка текстовой сметы в мессенджер с гарантированным визуальным откликом
  const handleShareQuote = async () => {
    // Немедленно копируем текст сметы в буфер обмена (работает на HTTP и HTTPS)
    copyTextSafely(quoteText);

    // Немедленно включаем визуальное состояние успешного действия на кнопке
    setIsTextShared(true);
    setTimeout(() => setIsTextShared(false), 3500);

    if (Platform.OS !== 'web') {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        await Share.share(
          {
            title: `Смета к заказу #${orderNum}`,
            message: quoteText,
          },
          {
            dialogTitle: 'Отправить смету заказа клиенту',
          },
        );
      } catch {
        Alert.alert('Ошибка отправки', 'Не удалось открыть системное меню отправки');
      }
      return;
    }

    // Web logic: если браузер поддерживает Web Share API (HTTPS)
    if (typeof window !== 'undefined' && window.navigator?.share) {
      try {
        await window.navigator.share({
          title: `Смета к заказу #${orderNum}`,
          text: quoteText,
        });
        return;
      } catch {
        // Пользователь отменил или API недоступен
      }
    }

    // В мобильном браузере на HTTP открываем интерактивную шторку с выбором мессенджера
    setShareModalType('text');
    setIsShareModalVisible(true);
  };

  // 2. Генерация PNG 4:5 и шеринг графической карточки (VF-009)
  const handleShareImageQuote = async () => {
    setIsExporting(true);
    copyTextSafely(quoteText);

    try {
      if (Platform.OS !== 'web') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }

      if (!cardCaptureRef.current) {
        await handleShareQuote();
        return;
      }

      await exportQuoteImageAndShare({
        viewRef: cardCaptureRef,
        orderNumber: orderNum,
        clientName,
        shareMessageText: quoteText,
      });

      setIsPngShared(true);
      setTimeout(() => setIsPngShared(false), 3500);

      if (Platform.OS === 'web') {
        setShareModalType('image');
        setIsShareModalVisible(true);
      }
    } catch {
      setIsPngShared(true);
      setTimeout(() => setIsPngShared(false), 3500);
      if (Platform.OS === 'web') {
        setShareModalType('image');
        setIsShareModalVisible(true);
      } else {
        Alert.alert('Экспорт сметы', 'Текст сметы скопирован в буфер');
      }
    } finally {
      setIsExporting(false);
    }
  };

  // 3. Быстрый переход в установленное мобильное банковское приложение (СБП)
  const handleOpenBankApp = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      } catch {}
    }
    // Автоматически копируем номер телефона мастера в буфер для мгновенной вставки в банке
    handleCopyPhone();
    setIsBankOpened(true);
    setTimeout(() => setIsBankOpened(false), 3000);
    // Открываем модальное окно выбора банка со стилем экрана СБП НСПК
    setIsBankPickerVisible(true);
  };

  // 4. Копирование номера телефона мастера в 1 клик (синхронно, с поддержкой HTTP)
  const handleCopyPhone = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } catch {}
    }
    const phone = depositQrData?.recipientInfo?.phone || '+7 (999) 000-00-00';
    copyTextSafely(phone);
    setCopiedPhoneToast(true);
    setTimeout(() => setCopiedPhoneToast(false), 2500);
  };

  // 5. Копирование суммы задатка в 1 клик (синхронно, с поддержкой HTTP)
  const handleCopyAmount = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } catch {}
    }
    copyTextSafely(String(depositRequired));
    setCopiedAmountToast(true);
    setTimeout(() => setCopiedAmountToast(false), 2500);
  };

  // 6. Переход в выбранный банк с синхронным запуском в текущем жесте пользователя
  const handleSelectBank = (bank: (typeof SUPPORTED_BANKS)[0]) => {
    const phone = depositQrData?.recipientInfo?.phone || '+7 (999) 000-00-00';
    // Синхронное копирование в буфер обмена
    copyTextSafely(phone);
    setOpeningBankName(bank.name);
    setBankOpenNotice(`✓ Номер ${phone} скопирован в буфер! Открываем ${bank.name}...`);

    if (Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } catch {}
      void (async () => {
        let opened = false;

        // 1. Проверяем и запускаем доступные схемы банка и СБП
        for (const s of bank.schemes) {
          try {
            const canOpen = await Linking.canOpenURL(s);
            if (canOpen) {
              await Linking.openURL(s);
              opened = true;
              break;
            }
          } catch {
            // пробуем следующую схему
          }
        }

        // 2. Если canOpenURL вернул false из-за ограничений видимости Android 11+, пробуем прямой запуск
        if (!opened) {
          for (const s of bank.schemes) {
            try {
              await Linking.openURL(s);
              opened = true;
              break;
            } catch {
              // не поддерживается
            }
          }
        }

        // 3. Если приложение не удалось запустить: НЕ открываем браузер принудительно (из-за проблем с сертификатами Минцифры в Chrome)!
        if (!opened) {
          Alert.alert(
            `Перевод через ${bank.name}`,
            `Приложение «${bank.name}» не удалось запустить автоматически.\n\nНомер телефона получателя ${phone} уже скопирован в ваш буфер обмена!\n\nОткройте приложение банка на телефоне и вставьте номер в перевод СБП.`,
            [
              { text: 'Понятно', style: 'default' },
              {
                text: 'Открыть в браузере',
                style: 'cancel',
                onPress: () => {
                  Linking.openURL(bank.webUrl).catch(() => {});
                },
              },
            ],
          );
        }

        setTimeout(() => {
          setOpeningBankName(null);
          setIsBankPickerVisible(false);
        }, 1200);
      })();
      return;
    }

    // Web logic: синхронный запуск в активном жесте пользователя без задержек и промисов
    const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);
    const isIOS = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);

    if (typeof window !== 'undefined') {
      if (isAndroid) {
        try {
          const pkg = bank.packages?.[0] || '';
          window.location.href = `intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${pkg};end`;
        } catch {
          try {
            window.location.href = bank.schemes[0];
          } catch {}
        }
      } else if (isIOS) {
        try {
          window.location.href = bank.schemes[0];
        } catch {
          window.open(bank.webUrl, '_blank');
        }
      } else {
        window.open(bank.webUrl, '_blank');
      }
    }
  };

  const screenWidth = Dimensions.get?.('window')?.width ?? 360;
  const availableWidth = screenWidth > 600 ? 540 : Math.min(screenWidth - 32, 540);
  const previewWidth = Math.max(280, availableWidth);
  const previewScale = previewWidth / 1080;
  const previewHeight = Math.round(previewWidth * (1350 / 1080));
  const previewOffsetX = -((1080 * (1 - previewScale)) / 2);
  const previewOffsetY = -((1350 * (1 - previewScale)) / 2);

  const zoomWidth = Math.min(screenWidth > 720 ? 680 : screenWidth - 16, 720);
  const zoomScale = zoomWidth / 1080;
  const zoomHeight = Math.round(zoomWidth * (1350 / 1080));
  const zoomOffsetX = -((1080 * (1 - zoomScale)) / 2);
  const zoomOffsetY = -((1350 * (1 - zoomScale)) / 2);

  return (
    <KitchenScreen>
      <Stack.Screen
        options={{
          title: 'Смета заказа',
          headerLeft: () => (
            <Pressable
              testID="header-back-button"
              onPress={handleGoBack}
              accessibilityRole="button"
              accessibilityLabel="Назад к заказам"
              className="flex-row items-center py-2 pr-4 pl-1 active:opacity-70"
            >
              <ArrowLeft color="#34302B" size={24} />
            </Pressable>
          ),
        }}
      />
      {/* Скрытый полноразмерный компонент для эталонного 1080x1350 PNG-захвата */}
      <View
        style={{
          position: 'absolute',
          left: -9999,
          top: -9999,
          opacity: 0,
        }}
        pointerEvents="none"
      >
        <QuoteCardView
          ref={cardCaptureRef}
          theme={cardTheme}
          bakeryName={bakeryName}
          orderNumber={orderNum}
          clientName={clientName}
          dessertTitle={dessertTitle}
          photoUri={null}
          baseWeightKg={targetWeightKg}
          weightBufferG={150}
          diameterCm={18}
          flavorDescription={
            matchedOrder?.order.decorNotes ||
            'Шоколадный бисквит, крем-чиз, соленая карамель и дробленый арахис'
          }
          dueDateFormatted={dueDateFormatted}
          totalPriceRub={agreedPrice}
          depositRub={depositRequired}
          sbpQrString={
            depositQrData?.qrString || `sbp://pay?phone=+79990000000&amount=${depositRequired}.00`
          }
          recipientPhone={depositQrData?.recipientInfo?.phone}
          recipientBank={depositQrData?.recipientInfo?.bankName}
          recipientName={depositQrData?.recipientInfo?.recipientName}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <KitchenCard className="mb-4">
          <Text className="text-xs uppercase font-semibold text-kitchen-textSecondary">
            {`Смета к заказу: ${orderNum}`}
          </Text>
          <Text className="text-2xl font-bold text-kitchen-textPrimary mt-1">{dessertTitle}</Text>
          <Text className="text-sm text-kitchen-textSecondary mt-1">
            {`Ручная работа · ${toleranceSummary.displayToleranceText}`}
          </Text>

          <View className="h-[1px] bg-kitchen-cardBorder my-3" />

          <View className="space-y-1">
            <View className="flex-row justify-between items-baseline py-1 gap-2">
              <Text className="text-sm text-kitchen-textSecondary flex-1 mr-2">
                Согласованная цена:
              </Text>
              <View className="shrink-0" style={{ flexShrink: 0 }}>
                <Text className="text-sm font-bold text-kitchen-textPrimary">
                  {formatCurrency(agreedPrice, { decimals: 0 })}
                </Text>
              </View>
            </View>
            <View className="flex-row justify-between items-baseline py-1 gap-2">
              <Text className="text-sm text-kitchen-textSecondary flex-1 mr-2">
                {`Задаток (${depositPct}%):`}
              </Text>
              <View className="shrink-0" style={{ flexShrink: 0 }}>
                <Text className="text-sm font-bold text-kitchen-accentCaramel">
                  {formatCurrency(depositRequired, { decimals: 0 })}
                </Text>
              </View>
            </View>
            <View className="flex-row justify-between items-baseline py-1 gap-2">
              <Text className="text-sm text-kitchen-textSecondary flex-1 mr-2">
                Остаток при получении:
              </Text>
              <View className="shrink-0" style={{ flexShrink: 0 }}>
                <Text className="text-sm font-bold text-kitchen-textPrimary">
                  {formatCurrency(balanceDue, { decimals: 0 })}
                </Text>
              </View>
            </View>
          </View>

          {/* Дисклеймер ручной работы и погрешности веса (VF-007) */}
          <View className="mt-3 p-2.5 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.08)] flex-row items-center gap-1.5">
            <Scale size={14} color="#D97706" />
            <Text className="text-[11px] text-[#7F776E] flex-1">
              {toleranceSummary.legalDisclaimerText}
            </Text>
          </View>
        </KitchenCard>

        {/* Переключатель тем оформления графической сметы */}
        <View className="flex-row flex-wrap items-center justify-between gap-y-2 mb-3 px-1">
          <Text className="text-xs uppercase font-semibold text-kitchen-textSecondary">
            Оформление сметы Max (4:5)
          </Text>
          <View className="flex-row items-center gap-2">
            <Pressable
              testID="zoom-card-button"
              onPress={() => setIsZoomModalVisible(true)}
              className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F5F2EB] border border-[rgba(88,80,72,0.1)] active:scale-95"
              accessibilityRole="button"
              accessibilityLabel="Увеличить карточку на весь экран"
            >
              <Maximize2 size={13} color="#7F776E" />
              <Text className="text-xs font-semibold text-[#7F776E]">Увеличить</Text>
            </Pressable>

            <View className="flex-row items-center gap-1 bg-[#F5F2EB] p-1 rounded-xl border border-[rgba(88,80,72,0.1)]">
              <Pressable
                testID="theme-toggle-light"
                onPress={() => setCardTheme('light')}
                accessibilityRole="button"
                accessibilityLabel="Светлая тема сметы"
                className={`px-3 py-1.5 rounded-lg ${cardTheme === 'light' ? 'bg-white shadow-xs' : ''}`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    cardTheme === 'light' ? 'text-[#34302B]' : 'text-[#7F776E]'
                  }`}
                >
                  ☀️ Светлая
                </Text>
              </Pressable>
              <Pressable
                testID="theme-toggle-dark"
                onPress={() => setCardTheme('dark')}
                accessibilityRole="button"
                accessibilityLabel="Темная тема сметы"
                className={`px-3 py-1.5 rounded-lg ${cardTheme === 'dark' ? 'bg-[#292524] shadow-xs' : ''}`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    cardTheme === 'dark' ? 'text-[#FCFBF9]' : 'text-[#7F776E]'
                  }`}
                >
                  🌙 Темная
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Масштабируемый интерактивный превью графической сметы 1080x1350 */}
        <KitchenCard className="items-center p-2 mb-4 bg-white/95 border border-[rgba(88,80,72,0.12)] shadow-sm">
          <Pressable
            testID="quote-preview-pressable"
            onPress={() => setIsZoomModalVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Открыть карточку сметы на весь экран"
            className="active:opacity-95"
          >
            <View
              testID="quote-preview-viewport"
              style={{
                width: previewWidth,
                height: previewHeight,
                overflow: 'hidden',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: 'rgba(88,80,72,0.12)',
                position: 'relative',
                backgroundColor: cardTheme === 'dark' ? '#1C1917' : '#FFFFFF',
              }}
            >
              <View
                style={{
                  width: 1080,
                  height: 1350,
                  position: 'absolute',
                  left: previewOffsetX,
                  top: previewOffsetY,
                  transform: [{ scale: previewScale }],
                }}
                pointerEvents="none"
              >
                <QuoteCardView
                  theme={cardTheme}
                  bakeryName={bakeryName}
                  orderNumber={orderNum}
                  clientName={clientName}
                  dessertTitle={dessertTitle}
                  photoUri={null}
                  baseWeightKg={targetWeightKg}
                  weightBufferG={150}
                  diameterCm={18}
                  flavorDescription={
                    matchedOrder?.order.decorNotes ||
                    'Шоколадный бисквит, крем-чиз, соленая карамель и дробленый арахис'
                  }
                  dueDateFormatted={dueDateFormatted}
                  totalPriceRub={agreedPrice}
                  depositRub={depositRequired}
                  sbpQrString={
                    depositQrData?.qrString ||
                    `sbp://pay?phone=+79990000000&amount=${depositRequired}.00`
                  }
                  recipientPhone={depositQrData?.recipientInfo?.phone}
                  recipientBank={depositQrData?.recipientInfo?.bankName}
                  recipientName={depositQrData?.recipientInfo?.recipientName}
                />
              </View>
            </View>
          </Pressable>
          <View className="flex-row items-center justify-center gap-1.5 mt-2">
            <Maximize2 size={12} color="#7F776E" />
            <Text className="text-[11px] text-[#7F776E] text-center font-sans">
              Нажмите на карточку, чтобы открыть в полном размере (4:5)
            </Text>
          </View>
        </KitchenCard>

        {/* Динамический векторный QR-код СБП (VF-010) */}
        <KitchenCard className="items-center py-6 mb-6 bg-white/95 border border-[rgba(88,80,72,0.12)] shadow-sm">
          <View
            testID="sbp-qrcode-container"
            className="p-3 bg-white rounded-2xl shadow-sm border border-[rgba(88,80,72,0.1)] items-center justify-center"
          >
            <QRCode
              value={
                depositQrData?.qrString ||
                `sbp://pay?phone=+79990000000&amount=${depositRequired}.00`
              }
              size={180}
              quietZone={8}
              backgroundColor="#FFFFFF"
              color="#34302B"
            />
          </View>

          <Text className="font-bold text-[#34302B] text-base mt-3 font-display">
            {`Оплата задатка ${depositPct}% через СБП (${formatCurrency(depositRequired, { decimals: 0 })})`}
          </Text>

          {depositQrData?.mode === 'https_url' && (
            <View className="mt-2 px-3 py-1 rounded-full bg-[#EAF5EC] border border-[#4E8657]/30 flex-row items-center gap-1.5">
              <Text className="text-[11px] font-semibold text-[#2A5932] font-sans">
                ✓ Прямая ссылка банка (открывается штатной камерой)
              </Text>
            </View>
          )}

          {depositQrData?.hasConfiguredPhone ? (
            <View className="items-center mt-1">
              <Text className="text-xs text-[#7F776E] text-center font-sans">
                {`${depositQrData.recipientInfo.phone} · ${depositQrData.recipientInfo.bankName}`}
              </Text>
              <Text className="text-xs font-semibold text-[#526D4E] font-sans mt-0.5">
                {`Получатель: ${depositQrData.recipientInfo.recipientName}`}
              </Text>
            </View>
          ) : (
            <View className="mt-2 px-3 py-1.5 rounded-lg bg-[#FFF5EC] border border-[#C4552D]/30 flex-row items-center gap-1.5">
              <AlertTriangle size={14} color="#C4552D" />
              <Text className="text-xs text-[#8F4E00] font-sans">
                Укажите ваш телефон СБП в Настройках для зачисления
              </Text>
            </View>
          )}

          {/* Кнопка быстрого перехода в приложение банка (автоматическое определение) */}
          <View className="w-full mt-4 px-2">
            <KitchenButton
              title={isBankOpened ? '✓ Выбор банка открыт' : 'Открыть в приложении банка'}
              variant={isBankOpened ? 'success' : 'primary'}
              size="large"
              icon={
                isBankOpened ? (
                  <Check color="#FFFFFF" size={20} />
                ) : (
                  <Wallet color="#FFFFFF" size={20} />
                )
              }
              onPress={handleOpenBankApp}
              testID="open-bank-app-button"
            />
          </View>

          <Text className="text-[11px] text-[#7F776E] text-center mt-2 font-sans px-4">
            Нажмите кнопку для открытия в установленном банке или отсканируйте QR через банковское приложение
          </Text>
        </KitchenCard>

        <View className="gap-3">
          {/* Главный CTA: Экспорт и отправка графической PNG-сметы (VF-009) */}
          <KitchenButton
            title={
              isExporting
                ? 'Формирование PNG...'
                : isPngShared
                  ? '✓ Смета сформирована!'
                  : 'Отправить смету (PNG 4:5)'
            }
            variant={isPngShared ? 'success' : 'primary'}
            size="large"
            disabled={isExporting}
            icon={
              isPngShared ? (
                <Check color="#FFFFFF" size={20} />
              ) : (
                <ImageIcon color="#FFFFFF" size={20} />
              )
            }
            onPress={handleShareImageQuote}
            testID="send-quote-png-button"
          />

          {/* Вторичный CTA: Отправка структурированного текста сметы в мессенджер */}
          <KitchenButton
            title={isTextShared ? '✓ Смета отправлена!' : 'Отправить смету'}
            variant={isTextShared ? 'success' : 'secondary'}
            size="large"
            icon={
              isTextShared ? (
                <Check color="#FFFFFF" size={20} />
              ) : (
                <Share2 color="#34302B" size={20} />
              )
            }
            onPress={handleShareQuote}
            testID="send-quote-button"
          />
          <Text className="text-xs text-kitchen-textSecondary text-center -mt-1">
            Открывает системную шторку выбора любого мессенджера или Email
          </Text>

          <KitchenButton
            title="Назад к заказам"
            variant="secondary"
            size="large"
            icon={<ArrowLeft color="#34302B" size={20} />}
            onPress={handleGoBack}
            testID="quote-back-button"
          />
        </View>
      </ScrollView>

      {/* Полноэкранный просмотр карточки сметы 4:5 */}
      <Modal
        visible={isZoomModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsZoomModalVisible(false)}
      >
        <View className="flex-1 bg-black/85 justify-center items-center p-3">
          <View className="w-full max-w-lg flex-row items-center justify-between mb-3 px-2">
            <View className="flex-row items-center gap-2">
              <Text className="text-white font-display font-bold text-base">
                Смета в масштабе 4:5
              </Text>
              <View className="px-2 py-0.5 rounded-md bg-white/20">
                <Text className="text-[10px] text-white/90 font-mono">1080×1350</Text>
              </View>
            </View>
            <Pressable
              testID="close-zoom-modal-button"
              onPress={() => setIsZoomModalVisible(false)}
              className="w-9 h-9 rounded-full bg-white/20 items-center justify-center active:scale-95"
              accessibilityRole="button"
              accessibilityLabel="Закрыть полноэкранный просмотр"
            >
              <X size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          <ScrollView
            maximumZoomScale={3}
            minimumZoomScale={1}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ alignItems: 'center', paddingBottom: 24 }}
          >
            <View
              style={{
                width: zoomWidth,
                height: zoomHeight,
                overflow: 'hidden',
                borderRadius: 18,
                position: 'relative',
                backgroundColor: cardTheme === 'dark' ? '#1C1917' : '#FFFFFF',
              }}
            >
              <View
                style={{
                  width: 1080,
                  height: 1350,
                  position: 'absolute',
                  left: zoomOffsetX,
                  top: zoomOffsetY,
                  transform: [{ scale: zoomScale }],
                }}
                pointerEvents="none"
              >
                <QuoteCardView
                  theme={cardTheme}
                  bakeryName={bakeryName}
                  orderNumber={orderNum}
                  clientName={clientName}
                  dessertTitle={dessertTitle}
                  photoUri={null}
                  baseWeightKg={targetWeightKg}
                  weightBufferG={150}
                  diameterCm={18}
                  flavorDescription={
                    matchedOrder?.order.decorNotes ||
                    'Шоколадный бисквит, крем-чиз, соленая карамель и дробленый арахис'
                  }
                  dueDateFormatted={dueDateFormatted}
                  totalPriceRub={agreedPrice}
                  depositRub={depositRequired}
                  sbpQrString={
                    depositQrData?.qrString ||
                    `sbp://pay?phone=+79990000000&amount=${depositRequired}.00`
                  }
                  recipientPhone={depositQrData?.recipientInfo?.phone}
                  recipientBank={depositQrData?.recipientInfo?.bankName}
                  recipientName={depositQrData?.recipientInfo?.recipientName}
                />
              </View>
            </View>
            <Text className="text-xs text-white/70 text-center mt-3 font-sans">
              💡 Точно так клиент увидит карточку в WhatsApp, Telegram или Max
            </Text>
          </ScrollView>
        </View>
      </Modal>

      {/* Модальное окно быстрого открытия банка (стиль экрана СБП НСПК) */}
      <Modal
        visible={isBankPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsBankPickerVisible(false)}
      >
        <Pressable
          className="flex-1 bg-black/60 justify-center items-center p-4"
          onPress={() => setIsBankPickerVisible(false)}
        >
          <Pressable
            className="w-full max-w-sm rounded-3xl bg-[#FAF7F2] p-5 shadow-2xl border border-[rgba(88,80,72,0.15)]"
            onPress={(e) => e.stopPropagation()}
          >
            <View className="items-center pb-3 border-b border-[rgba(88,80,72,0.1)] relative">
              <Pressable
                testID="close-bank-picker-button"
                onPress={() => setIsBankPickerVisible(false)}
                className="absolute right-0 top-0 w-8 h-8 rounded-full bg-black/5 items-center justify-center active:scale-95 z-10"
              >
                <X size={18} color="#7F776E" />
              </Pressable>

              <View className="flex-row items-center gap-1.5 mb-1">
                <Text className="text-xl font-black tracking-widest text-[#C4552D]">⚡ СБП</Text>
              </View>
              <Text className="font-display text-base font-bold text-[#34302B] text-center">
                Выберите банк для подтверждения оплаты
              </Text>
              <Text className="text-xs text-[#7F776E] mt-0.5 font-medium">
                Сумма задатка (50%): <Text className="font-bold text-[#C4552D]">{formatCurrency(depositRequired, { decimals: 0 })}</Text>
              </Text>
            </View>

            {/* Быстрое копирование номера и суммы */}
            <View className="my-3 p-3 rounded-2xl bg-white border border-[rgba(88,80,72,0.12)]">
              <Text className="text-[11px] font-semibold text-[#7F776E] uppercase mb-1">
                Номер для перевода СБП:
              </Text>
              <View className="flex-row items-center justify-between">
                <Text className="font-display text-base font-bold text-[#34302B]">
                  {depositQrData?.recipientInfo?.phone || '+7 (999) 000-00-00'}
                </Text>
                <Pressable
                  testID="copy-phone-button"
                  onPress={handleCopyPhone}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] flex-row items-center gap-1 active:scale-95"
                >
                  {copiedPhoneToast ? (
                    <>
                      <Check size={12} color="#2A5932" />
                      <Text className="text-xs font-bold text-[#2A5932]">Скопировано!</Text>
                    </>
                  ) : (
                    <>
                      <Copy size={12} color="#C4552D" />
                      <Text className="text-xs font-bold text-[#C4552D]">Скопировать</Text>
                    </>
                  )}
                </Pressable>
              </View>

              <View className="h-[1px] bg-[rgba(88,80,72,0.08)] my-2" />

              <View className="flex-row items-center justify-between">
                <View>
                  <Text className="text-[11px] font-semibold text-[#7F776E] uppercase">
                    Сумма задатка (50%):
                  </Text>
                  <Text className="font-display text-base font-bold text-[#C4552D]">
                    {formatCurrency(depositRequired, { decimals: 0 })}
                  </Text>
                </View>
                <Pressable
                  testID="copy-amount-button"
                  onPress={handleCopyAmount}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[rgba(88,80,72,0.15)] flex-row items-center gap-1 active:scale-95"
                >
                  {copiedAmountToast ? (
                    <>
                      <Check size={12} color="#2A5932" />
                      <Text className="text-xs font-bold text-[#2A5932]">Скопировано!</Text>
                    </>
                  ) : (
                    <>
                      <Copy size={12} color="#C4552D" />
                      <Text className="text-xs font-bold text-[#C4552D]">Скопировать</Text>
                    </>
                  )}
                </Pressable>
              </View>

              <Text className="text-xs text-[#7F776E] mt-2 font-sans">
                Банк получателя: <Text className="font-bold text-[#34302B]">{depositQrData?.recipientInfo?.bankName || 'Т-Банк'}</Text>
                {depositQrData?.recipientInfo?.recipientName ? ` · ${depositQrData.recipientInfo.recipientName}` : ''}
              </Text>
            </View>

            {bankOpenNotice && (
              <View
                testID="bank-open-notice"
                className="mb-3 p-3 rounded-2xl bg-[#EAF5EC] border border-[#4E8657]/40 flex-row items-center gap-2"
              >
                <Check size={16} color="#2A5932" />
                <Text className="text-xs font-bold text-[#2A5932] flex-1 font-sans">
                  {bankOpenNotice}
                </Text>
              </View>
            )}

            {/* Список банков для быстрого открытия — стиль скриншота 5 */}
            <Text className="text-xs font-semibold text-[#7F776E] mb-2 px-1">
              Установленные банковские приложения:
            </Text>
            <View className="gap-2 mb-3">
              {SUPPORTED_BANKS.map((bank) => {
                const isPreferred = depositQrData?.recipientInfo?.bankName
                  ?.toLowerCase()
                  .includes(bank.name.toLowerCase().slice(0, 4));
                const isOpening = openingBankName === bank.name;
                const phone = depositQrData?.recipientInfo?.phone || '+7 (999) 000-00-00';

                return (
                  <View
                    key={bank.name}
                    className={`rounded-2xl border p-3 ${
                      isOpening
                        ? 'border-[#4E8657] bg-[#EAF5EC]'
                        : isPreferred
                          ? 'border-[#4E8657] bg-[#F4F9F4]'
                          : 'border-[rgba(88,80,72,0.12)] bg-white'
                    }`}
                  >
                    <Pressable
                      onPress={() => handleSelectBank(bank)}
                      className="flex-row items-center active:opacity-80"
                      accessibilityRole="button"
                      accessibilityLabel={
                        isOpening ? `Открываем ${bank.name}` : `Открыть ${bank.name}`
                      }
                    >
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 10,
                          backgroundColor: isOpening ? '#4E8657' : bank.iconBg,
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 12,
                        }}
                      >
                        {isOpening ? (
                          <Check size={18} color="#FFFFFF" strokeWidth={2.5} />
                        ) : (
                          <Text
                            style={{
                              color: bank.textColor,
                              fontWeight: '900',
                              fontSize: 16,
                            }}
                          >
                            {bank.iconText}
                          </Text>
                        )}
                      </View>
                      <View className="flex-1 mr-2">
                        <Text className="text-sm font-bold text-[#34302B]">
                          {isOpening ? `✓ Открываем ${bank.name}...` : bank.name}
                        </Text>
                        {isPreferred && !isOpening && (
                          <Text className="text-[11px] font-semibold text-[#2A5932]">
                            ✓ Банк получателя
                          </Text>
                        )}
                        {isOpening && (
                          <Text className="text-[11px] font-semibold text-[#2A5932]">
                            Номер скопирован в буфер
                          </Text>
                        )}
                      </View>
                      {isOpening ? (
                        <Check size={16} color="#2A5932" />
                      ) : (
                        <ExternalLink size={14} color="#7F776E" />
                      )}
                    </Pressable>

                    {/* Дополнительные действия и подсказка шагов перевода при выборе банка */}
                    {isOpening && (
                      <View className="mt-2.5 pt-2.5 border-t border-[#4E8657]/20 w-full gap-2">
                        <View className="bg-[#FAF7F2] p-2.5 rounded-xl border border-[rgba(88,80,72,0.1)]">
                          <Text className="text-[11px] text-[#34302B] font-medium leading-4">
                            1. Номер <Text className="font-bold text-[#C4552D]">{phone}</Text> скопирован в буфер{'\n'}
                            2. В банке выберите «Переводы» ➔ «По номеру телефона / СБП»{'\n'}
                            3. Вставьте номер и укажите задаток <Text className="font-bold text-[#4E8657]">{formatCurrency(depositRequired, { decimals: 0 })}</Text>
                          </Text>
                        </View>
                        <View className="flex-row gap-2">
                          <Pressable
                            testID={`launch-${bank.name}-direct`}
                            onPress={() => {
                              if (typeof window !== 'undefined') {
                                const isAndroid =
                                  typeof navigator !== 'undefined' &&
                                  /android/i.test(navigator.userAgent);
                                window.location.href = isAndroid
                                  ? bank.androidIntent
                                  : bank.schemes[0];
                              }
                            }}
                            className="flex-1 py-2 px-2.5 rounded-xl bg-[#4E8657] items-center justify-center flex-row gap-1.5 active:scale-95"
                          >
                            <Rocket size={14} color="#FFFFFF" />
                            <Text className="text-xs font-bold text-white">
                              Запустить {bank.name}
                            </Text>
                          </Pressable>
                          <Pressable
                            testID={`open-${bank.name}-web`}
                            onPress={() => {
                              if (typeof window !== 'undefined') {
                                window.open(bank.webUrl, '_blank');
                              }
                            }}
                            className="py-2 px-2.5 rounded-xl bg-white border border-[rgba(88,80,72,0.15)] items-center justify-center flex-row gap-1 active:scale-95"
                          >
                            <Globe size={14} color="#7F776E" />
                            <Text className="text-xs font-semibold text-[#7F776E]">Веб-банк</Text>
                          </Pressable>
                        </View>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>

            <KitchenButton
              title="Закрыть"
              variant="secondary"
              size="base"
              onPress={() => setIsBankPickerVisible(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Модальная шторка шеринга сметы в мессенджеры и соцсети (для мобильных браузеров) */}
      <Modal
        visible={isShareModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsShareModalVisible(false)}
      >
        <Pressable
          testID="share-sheet-backdrop"
          className="flex-1 bg-black/60 justify-center items-center p-4"
          onPress={() => setIsShareModalVisible(false)}
        >
          <Pressable
            testID="share-sheet-content"
            className="w-full max-w-sm rounded-3xl bg-[#FAF7F2] p-5 shadow-2xl border border-[rgba(88,80,72,0.15)]"
            onPress={(e) => e.stopPropagation()}
          >
            <View className="items-center pb-3 border-b border-[rgba(88,80,72,0.1)] relative">
              <Pressable
                testID="close-share-sheet-button"
                onPress={() => setIsShareModalVisible(false)}
                className="absolute right-0 top-0 w-8 h-8 rounded-full bg-black/5 items-center justify-center active:scale-95 z-10"
                accessibilityRole="button"
                accessibilityLabel="Закрыть шторку отправки"
              >
                <X size={18} color="#7F776E" />
              </Pressable>

              <Text className="font-display text-base font-bold text-[#34302B] text-center">
                Отправить смету клиенту
              </Text>
              <Text className="text-xs text-[#7F776E] mt-0.5 font-medium">
                {`Заказ #${orderNum} · ${clientName}`}
              </Text>
            </View>

            {/* Баннер успешного копирования */}
            <View className="my-3 p-3 rounded-2xl bg-[#EAF5EC] border border-[#4E8657]/40 flex-row items-center gap-2">
              <Check size={16} color="#2A5932" />
              <Text className="text-xs font-bold text-[#2A5932] flex-1 font-sans">
                {copiedQuoteToast
                  ? '✓ Текст сметы снова скопирован!'
                  : '✓ Текст сметы скопирован в буфер!'}
              </Text>
            </View>

            {/* Опции шеринга */}
            <View className="gap-2 mb-3">
              {/* WhatsApp */}
              <Pressable
                testID="share-whatsapp-button"
                onPress={() => {
                  const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(quoteText)}`;
                  if (typeof window !== 'undefined') {
                    window.open(url, '_blank');
                  }
                }}
                className="flex-row items-center p-3 rounded-2xl border border-[rgba(88,80,72,0.12)] bg-white active:scale-[0.98] active:bg-black/5"
                accessibilityRole="button"
                accessibilityLabel="Отправить в WhatsApp"
              >
                <View className="w-9 h-9 rounded-xl bg-[#EAF7EE] items-center justify-center mr-3">
                  <MessageCircle size={20} color="#25D366" />
                </View>
                <View className="flex-1 mr-2">
                  <Text className="text-sm font-bold text-[#34302B]">WhatsApp</Text>
                  <Text className="text-[11px] text-[#7F776E]">
                    Открыть чат с клиентом и вставить смету
                  </Text>
                </View>
                <ExternalLink size={14} color="#7F776E" />
              </Pressable>

              {/* Telegram */}
              <Pressable
                testID="share-telegram-button"
                onPress={() => {
                  const url = `https://t.me/share/url?url=&text=${encodeURIComponent(quoteText)}`;
                  if (typeof window !== 'undefined') {
                    window.open(url, '_blank');
                  }
                }}
                className="flex-row items-center p-3 rounded-2xl border border-[rgba(88,80,72,0.12)] bg-white active:scale-[0.98] active:bg-black/5"
                accessibilityRole="button"
                accessibilityLabel="Отправить в Telegram"
              >
                <View className="w-9 h-9 rounded-xl bg-[#EBF5FB] items-center justify-center mr-3">
                  <Send size={18} color="#2AABEE" />
                </View>
                <View className="flex-1 mr-2">
                  <Text className="text-sm font-bold text-[#34302B]">Telegram</Text>
                  <Text className="text-[11px] text-[#7F776E]">
                    Переслать смету в диалог Telegram
                  </Text>
                </View>
                <ExternalLink size={14} color="#7F776E" />
              </Pressable>

              {/* MAX */}
              <Pressable
                testID="share-max-button"
                onPress={() => {
                  const url = `https://max.ru/:share?text=${encodeURIComponent(quoteText)}`;
                  if (typeof window !== 'undefined') {
                    window.open(url, '_blank');
                  }
                }}
                className="flex-row items-center p-3 rounded-2xl border border-[rgba(88,80,72,0.12)] bg-white active:scale-[0.98] active:bg-black/5"
                accessibilityRole="button"
                accessibilityLabel="Отправить в Max"
              >
                <View className="w-9 h-9 rounded-xl bg-[#5B4AE4] items-center justify-center mr-3">
                  <Text className="text-xs font-black text-white font-display">MAX</Text>
                </View>
                <View className="flex-1 mr-2">
                  <Text className="text-sm font-bold text-[#34302B]">MAX</Text>
                  <Text className="text-[11px] text-[#7F776E]">
                    Переслать смету в мессенджер MAX
                  </Text>
                </View>
                <ExternalLink size={14} color="#7F776E" />
              </Pressable>

              {/* SMS / Сообщения */}
              <Pressable
                testID="share-sms-button"
                onPress={() => {
                  const url = `sms:?body=${encodeURIComponent(quoteText)}`;
                  if (typeof window !== 'undefined') {
                    window.location.href = url;
                  }
                }}
                className="flex-row items-center p-3 rounded-2xl border border-[rgba(88,80,72,0.12)] bg-white active:scale-[0.98] active:bg-black/5"
                accessibilityRole="button"
                accessibilityLabel="Отправить через SMS"
              >
                <View className="w-9 h-9 rounded-xl bg-[#FFF5EC] items-center justify-center mr-3">
                  <Smartphone size={18} color="#C4552D" />
                </View>
                <View className="flex-1 mr-2">
                  <Text className="text-sm font-bold text-[#34302B]">SMS / Сообщения</Text>
                  <Text className="text-[11px] text-[#7F776E]">
                    Открыть штатное приложение SMS
                  </Text>
                </View>
                <ExternalLink size={14} color="#7F776E" />
              </Pressable>

              {/* Скачать PNG (если тип image) */}
              {shareModalType === 'image' && (
                <Pressable
                  testID="share-download-png-button"
                  onPress={() => {
                    void handleShareImageQuote();
                  }}
                  className="flex-row items-center p-3 rounded-2xl border border-[#4E8657]/30 bg-[#EAF5EC] active:scale-[0.98]"
                  accessibilityRole="button"
                  accessibilityLabel="Скачать PNG карточку"
                >
                  <View className="w-9 h-9 rounded-xl bg-[#4E8657] items-center justify-center mr-3">
                    <Download size={18} color="#FFFFFF" />
                  </View>
                  <View className="flex-1 mr-2">
                    <Text className="text-sm font-bold text-[#2A5932]">Скачать PNG (1080×1350)</Text>
                    <Text className="text-[11px] text-[#35633D]">
                      Файл сформирован для фото-галереи
                    </Text>
                  </View>
                  <Check size={16} color="#2A5932" />
                </Pressable>
              )}

              {/* Скопировать текст сметы */}
              <Pressable
                testID="share-copy-text-button"
                onPress={() => {
                  copyTextSafely(quoteText);
                  setCopiedQuoteToast(true);
                  setTimeout(() => setCopiedQuoteToast(false), 2500);
                }}
                className="flex-row items-center p-3 rounded-2xl border border-[rgba(88,80,72,0.12)] bg-white active:scale-[0.98] active:bg-black/5"
                accessibilityRole="button"
                accessibilityLabel="Скопировать текст сметы еще раз"
              >
                <View className="w-9 h-9 rounded-xl bg-[#FAF7F2] items-center justify-center mr-3">
                  <Copy size={18} color="#7F776E" />
                </View>
                <View className="flex-1 mr-2">
                  <Text className="text-sm font-bold text-[#34302B]">Скопировать текст сметы</Text>
                  <Text className="text-[11px] text-[#7F776E]">
                    Для вставки в любой чат или соцсеть
                  </Text>
                </View>
                {copiedQuoteToast ? (
                  <Check size={16} color="#2A5932" />
                ) : (
                  <Copy size={14} color="#7F776E" />
                )}
              </Pressable>
            </View>

            <KitchenButton
              title="Закрыть"
              variant="secondary"
              size="base"
              onPress={() => setIsShareModalVisible(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </KitchenScreen>
  );
}
