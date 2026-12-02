import { getOrdersWithInflation, updateOrder } from '@/core/repositories/orders-repository';
import { makePhoneCall, openWhatsAppChat } from '@/core/services/client-contact-service';
import { KitchenHaptics } from '@/core/services/kitchen-haptics';
import {
  prepareNaturalRussianSpeech,
  selectBestRussianVoice,
} from '@/core/services/russian-tts-formatter';
import type {
  ParsedVoiceCommand,
  VoiceIntentType,
  VoiceSuggestionCandidate,
} from '@/core/services/voice-command-parser';
import {
  appendVoiceNoteToOrder,
  findIngredientPriceForVoice,
  findOrderByClientVoiceQuery,
  getInflationSummaryForVoice,
  getTodayOrdersSummaryForVoice,
} from '@/core/services/voice-semantic-search';
import { usePanScalerStore } from '@/core/store/pan-scaler-store';
import type { Href, Router } from 'expo-router';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { Platform } from 'react-native';

export type VoiceRouterLike = Pick<Router, 'push'>;

export interface VoiceExecutionResult {
  executed: boolean;
  intent: VoiceIntentType;
  spokenMessage: string;
  navigatedTo?: string;
}

/**
 * Останавливает текущую голосовую озвучку TTS.
 */
export async function stopKitchenReply(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Безопасный фоллбэк на платформах без системного синтезатора
  }
}

let cachedVoiceIdentifier: string | null | undefined;

/**
 * Сбрасывает кеш выбранного системного голоса (для тестов).
 */
export function resetVoiceSelectionCache(): void {
  cachedVoiceIdentifier = undefined;
}

async function getPreferredRussianVoiceId(): Promise<string | undefined> {
  if (cachedVoiceIdentifier !== undefined) {
    return cachedVoiceIdentifier ?? undefined;
  }

  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const best = selectBestRussianVoice(voices);
    cachedVoiceIdentifier = best?.identifier ?? null;
  } catch {
    cachedVoiceIdentifier = null;
  }
  return cachedVoiceIdentifier ?? undefined;
}

/**
 * Озвучивает текстовый ответ кондитеру через лучший доступный нейроголос/улучшенный
 * русский синтезатор ОС с естественной интонацией и ударениями (0 ₽ / Offline-First).
 */
export async function speakKitchenReply(text: string): Promise<void> {
  const prepared = prepareNaturalRussianSpeech(text);
  if (!prepared) return;

  try {
    await stopKitchenReply();
    const voiceId = await getPreferredRussianVoiceId();
    Speech.speak(prepared, {
      language: 'ru-RU',
      pitch: 1.02,
      rate: 0.92,
      ...(voiceId ? { voice: voiceId } : {}),
    });
  } catch {
    // Игнорируем в средах без аудио-движка
  }
}

const PREFERRED_ANDROID_STT_PACKAGES = [
  'com.google.android.googlequicksearchbox',
  'com.google.android.as',
  'com.google.android.tts',
  'com.samsung.android.bixby.agent',
] as const;

function resolveAndroidSpeechPackage(): string | undefined {
  if (Platform.OS !== 'android') return undefined;
  try {
    const defaultPkg = ExpoSpeechRecognitionModule.getDefaultRecognitionService?.()?.packageName;
    if (defaultPkg && defaultPkg.trim().length > 0) {
      return defaultPkg.trim();
    }
    const installed = ExpoSpeechRecognitionModule.getSpeechRecognitionServices?.() ?? [];
    for (const preferred of PREFERRED_ANDROID_STT_PACKAGES) {
      if (installed.includes(preferred)) {
        return preferred;
      }
    }
    return installed[0];
  } catch {
    return undefined;
  }
}

/**
 * Проверяет доступность нативного/браузерного движка распознавания речи.
 * Использует синхронный нативный метод `isRecognitionAvailable()` в expo-speech-recognition v1.1+.
 */
export async function isSpeechRecognitionSupported(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return (
      typeof window !== 'undefined' &&
      ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
    );
  }

  try {
    if (ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
      return true;
    }
    if (Platform.OS === 'android') {
      const services = ExpoSpeechRecognitionModule.getSpeechRecognitionServices?.() ?? [];
      return services.length > 0;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Запрашивает системное разрешение на микрофон и распознавание речи.
 */
export async function requestVoicePermissions(): Promise<boolean> {
  try {
    const res = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    return Boolean(res.granted);
  } catch {
    return false;
  }
}

/**
 * Запускает сеанс распознавания русской речи.
 */
export async function startVoiceListening(): Promise<void> {
  await stopKitchenReply();
  const androidPackage = resolveAndroidSpeechPackage();
  ExpoSpeechRecognitionModule.start({
    lang: 'ru-RU',
    interimResults: true,
    maxAlternatives: 3,
    continuous: false,
    requiresOnDeviceRecognition: false,
    ...(androidPackage ? { androidRecognitionServicePackage: androidPackage } : {}),
  });
}

/**
 * Плавно завершает распознавание речи для получения финального результата.
 */
export function stopVoiceListening(): void {
  try {
    ExpoSpeechRecognitionModule.stop();
  } catch {}
}

/**
 * Экстренно прерывает распознавание речи без обработки.
 */
export function abortVoiceListening(): void {
  try {
    ExpoSpeechRecognitionModule.abort();
  } catch {}
}

/**
 * Выполняет выбранное голосовое действие (навигация, пересчет формы, поиск цены,
 * звонок клиенту, сохранение заметки в SQLite) и озвучивает итог.
 */
export async function executeParsedVoiceAction(
  command: ParsedVoiceCommand | VoiceSuggestionCandidate,
  router: VoiceRouterLike,
  options: { speak?: boolean } = {},
): Promise<VoiceExecutionResult> {
  const shouldSpeak = options.speak !== false;
  const intent: VoiceIntentType =
    'primaryIntent' in command ? command.primaryIntent : command.intent;
  const params = command.params ?? {};

  let spokenMessage =
    'ttsResponse' in command && command.ttsResponse ? command.ttsResponse : 'Команда выполнена';
  let executed = true;
  let navigatedTo: string | undefined;

  switch (intent) {
    case 'NAVIGATE_HOME':
      navigatedTo = '/(tabs)';
      router.push('/(tabs)');
      break;

    case 'NAVIGATE_PANTRY':
      navigatedTo = '/(tabs)/pantry';
      router.push('/(tabs)/pantry');
      break;

    case 'NAVIGATE_CALCULATOR':
      navigatedTo = '/(tabs)/calculator?mode=new';
      router.push('/(tabs)/calculator?mode=new');
      break;

    case 'NAVIGATE_PAN_RESCALE':
      navigatedTo = '/pan-scaler';
      router.push('/pan-scaler');
      break;

    case 'NAVIGATE_ORDERS':
      navigatedTo = '/(tabs)/orders';
      router.push('/(tabs)/orders');
      break;

    case 'NAVIGATE_CALENDAR':
      navigatedTo = '/(tabs)/calendar';
      router.push('/(tabs)/calendar');
      break;

    case 'NAVIGATE_SETTINGS':
      navigatedTo = '/(tabs)/settings';
      router.push('/(tabs)/settings');
      break;

    case 'SCALE_DIAMETER': {
      const store = usePanScalerStore.getState();
      const sourceD = typeof params.sourceDiameter === 'number' ? params.sourceDiameter : undefined;
      const targetD = typeof params.targetDiameter === 'number' ? params.targetDiameter : 22;

      if (sourceD) {
        store.setSourceDimensions({ shape: 'round', d: sourceD });
      }
      store.setTargetDimensions({ shape: 'round', d: targetD });

      const updatedSummary = usePanScalerStore.getState().summary;
      spokenMessage = `Пересчёт формы на ${targetD} сантиметров готов. Коэффициент ${updatedSummary.ratio.toFixed(2)}`;
      navigatedTo = '/pan-scaler';
      router.push('/pan-scaler');
      break;
    }

    case 'SCALE_RECTANGLE': {
      const w = typeof params.widthCm === 'number' ? params.widthCm : 20;
      const h = typeof params.lengthCm === 'number' ? params.lengthCm : 30;
      const shape = w === h ? 'square' : 'rectangle';
      usePanScalerStore.getState().setTargetDimensions({ shape, w, h });
      spokenMessage = `Открываю пересчёт для формы ${w} на ${h} сантиметров`;
      navigatedTo = '/pan-scaler';
      router.push('/pan-scaler');
      break;
    }

    case 'SET_LOSS_PRESET':
    case 'SET_PACKAGING':
    case 'SET_MARGIN': {
      navigatedTo = '/(tabs)/calculator';
      router.push({
        pathname: '/(tabs)/calculator',
        params: {
          ...(params.bakeLossPct !== undefined
            ? { voiceBakeLoss: String(params.bakeLossPct) }
            : {}),
          ...(params.trimLossPct !== undefined
            ? { voiceTrimLoss: String(params.trimLossPct) }
            : {}),
          ...(params.presetCode !== undefined
            ? { voicePackagingPreset: String(params.presetCode) }
            : {}),
          ...(params.marginPercent !== undefined
            ? { voiceMargin: String(params.marginPercent) }
            : {}),
        },
      });
      break;
    }

    case 'QUERY_PRICE': {
      const query = String(params.query ?? '');
      const match = await findIngredientPriceForVoice(query);
      if (match) {
        spokenMessage = match.ttsAnswer;
      } else {
        spokenMessage = `Ингредиент ${query} не найден в кладовой. Открываю поиск.`;
        navigatedTo = '/(tabs)/pantry';
        router.push('/(tabs)/pantry');
      }
      break;
    }

    case 'QUERY_INFLATION': {
      const info = await getInflationSummaryForVoice();
      spokenMessage = info.summaryText;
      navigatedTo = '/(tabs)/pantry';
      router.push('/(tabs)/pantry');
      break;
    }

    case 'QUERY_TODAY_ORDERS': {
      const summary = await getTodayOrdersSummaryForVoice();
      spokenMessage = summary.summaryText;
      navigatedTo = '/(tabs)/calendar';
      router.push('/(tabs)/calendar');
      break;
    }

    case 'CALL_CLIENT': {
      const clientName = String(params.clientName ?? '');
      const orderView = await findOrderByClientVoiceQuery(clientName);
      if (!orderView?.order.clientPhone) {
        executed = false;
        spokenMessage = `Не найден номер телефона для клиента ${clientName}`;
        navigatedTo = '/(tabs)/orders';
        router.push('/(tabs)/orders');
      } else {
        const res = await makePhoneCall(orderView.order.clientPhone);
        spokenMessage = res.success
          ? `Набираю ${orderView.order.clientName}`
          : (res.errorMessage ?? 'Не удалось открыть звонилку');
      }
      break;
    }

    case 'WHATSAPP_CLIENT': {
      const clientName = String(params.clientName ?? '');
      const orderView = await findOrderByClientVoiceQuery(clientName);
      if (!orderView?.order.clientPhone) {
        executed = false;
        spokenMessage = `Не найден номер телефона WhatsApp для клиента ${clientName}`;
        navigatedTo = '/(tabs)/orders';
        router.push('/(tabs)/orders');
      } else {
        const res = await openWhatsAppChat(
          orderView.order.clientPhone,
          orderView.order.clientName,
          orderView.order.orderNumber,
        );
        spokenMessage = res.success
          ? `Открываю чат с клиентом ${orderView.order.clientName}`
          : (res.errorMessage ?? 'Не удалось открыть WhatsApp');
      }
      break;
    }

    case 'RECORD_WEIGHT': {
      const summary = await getTodayOrdersSummaryForVoice();
      const grams = typeof params.grams === 'number' ? params.grams : 2000;
      if (summary.todayCount > 0) {
        spokenMessage = `Вес ${grams} грамм зафиксирован. Проверьте допуск в журнале выдачи заказов.`;
      } else {
        spokenMessage = `Вес ${grams} грамм. Перехожу к журналу заказов для фиксации выдачи.`;
      }
      navigatedTo = '/(tabs)/orders';
      router.push('/(tabs)/orders');
      break;
    }

    case 'MARK_ORDER_READY': {
      const orders = await getOrdersWithInflation();
      const nextActive = orders.find(
        (o) =>
          o.order.status !== 'delivered' &&
          o.order.status !== 'cancelled' &&
          o.order.status !== 'ready',
      );
      if (!nextActive) {
        executed = false;
        spokenMessage = 'Активных заказов в работе не найдено. Открываю журнал заказов.';
      } else {
        await updateOrder(nextActive.order.id, { status: 'ready' });
        spokenMessage = `Заказ для ${nextActive.order.clientName} переведён в статус готов к выдаче.`;
      }
      navigatedTo = '/(tabs)/orders';
      router.push('/(tabs)/orders');
      break;
    }

    case 'DICTATE_ORDER_NOTE': {
      const clientName = String(params.clientName ?? '');
      const noteText = String(params.noteText ?? '');
      try {
        const { updatedOrder } = await appendVoiceNoteToOrder(clientName, noteText);
        spokenMessage = `Записала заметку к заказу для ${updatedOrder.clientName}`;
        navigatedTo = `/(tabs)/orders?orderId=${updatedOrder.id}`;
        router.push(navigatedTo as Href);
      } catch {
        executed = false;
        spokenMessage = `Заказ клиента ${clientName} не найден в базе. Открываю журнал заказов.`;
        navigatedTo = '/(tabs)/orders';
        router.push('/(tabs)/orders');
      }
      break;
    }

    case 'ORAL_KITCHEN_MATH':
      // Результат уже сформирован в ttsResponse и не требует навигации
      break;

    default:
      executed = false;
      break;
  }

  if (executed) {
    void KitchenHaptics.success();
  } else {
    void KitchenHaptics.warning();
  }

  if (shouldSpeak) {
    await speakKitchenReply(spokenMessage);
  }

  return {
    executed,
    intent,
    spokenMessage,
    navigatedTo,
  };
}
