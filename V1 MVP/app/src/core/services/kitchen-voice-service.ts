import { getCatalogDesserts } from '@/core/repositories/desserts-repository';
import { getOrdersWithInflation, updateOrder } from '@/core/repositories/orders-repository';
import { updateBakerySettings } from '@/core/repositories/settings-repository';
import { makePhoneCall, openWhatsAppChat } from '@/core/services/client-contact-service';
import { computeDashboardStats } from '@/core/services/dashboard-stats';
import { KitchenHaptics } from '@/core/services/kitchen-haptics';
import {
  prepareNaturalRussianSpeech,
  resolveNaturalVoiceTuning,
  selectBestRussianVoiceWithMeta,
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
import {
  type VoiceGender,
  loadVoiceGender,
  saveVoiceGender,
} from '@/core/services/voice-settings-storage';
import { usePanScalerStore } from '@/core/store/pan-scaler-store';
import { useBakerySettingsStore } from '@/core/store/settings-store';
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
 * Проверяет, воспроизводится ли в данный момент голосовой ответ TTS.
 */
export async function isKitchenVoiceSpeaking(): Promise<boolean> {
  try {
    return await Speech.isSpeakingAsync();
  } catch {
    return false;
  }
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

interface CachedVoiceChoice {
  voiceId: string | undefined;
  hasDedicatedGenderVoice: boolean;
}

const cachedVoicesByGender: Partial<Record<VoiceGender, CachedVoiceChoice>> = {};

/**
 * Сбрасывает кеш выбранного системного голоса (для тестов).
 */
export function resetVoiceSelectionCache(): void {
  cachedVoicesByGender.female = undefined;
  cachedVoicesByGender.male = undefined;
}

async function getPreferredRussianVoiceChoice(gender: VoiceGender): Promise<CachedVoiceChoice> {
  const existing = cachedVoicesByGender[gender];
  if (existing !== undefined) {
    return existing;
  }

  try {
    const voices = await Speech.getAvailableVoicesAsync();
    if (!voices || voices.length === 0) {
      // Android TextToSpeech инициализируется лениво до первого speak(): не кешируем пустой список
      return { voiceId: undefined, hasDedicatedGenderVoice: false };
    }
    const resolved = selectBestRussianVoiceWithMeta(voices, gender);
    const choice: CachedVoiceChoice = {
      voiceId: resolved.voice?.identifier,
      hasDedicatedGenderVoice: resolved.hasDedicatedGenderVoice,
    };
    if (choice.voiceId) {
      cachedVoicesByGender[gender] = choice;
    }
    return choice;
  } catch {
    return { voiceId: undefined, hasDedicatedGenderVoice: false };
  }
}

export interface SpeakKitchenReplyOptions {
  /** В тестовой среде дожидаться onStart/onDone вместо мгновенного возврата */
  awaitSpeechInTests?: boolean;
}

/**
 * Озвучивает текстовый ответ кондитеру через лучший доступный женский или мужской голос ОС
 * с естественной интонацией и ударениями (0 ₽ / Offline-First).
 */
export async function speakKitchenReply(
  text: string,
  overrideGender?: VoiceGender,
  runtimeOptions?: SpeakKitchenReplyOptions,
): Promise<void> {
  const prepared = prepareNaturalRussianSpeech(text);
  if (!prepared) return;

  try {
    await stopKitchenReply();
    const gender = overrideGender ?? (await loadVoiceGender());
    const { voiceId, hasDedicatedGenderVoice } = await getPreferredRussianVoiceChoice(gender);
    const { pitch, rate } = resolveNaturalVoiceTuning(gender, hasDedicatedGenderVoice);

    const isTestEnv = typeof process !== 'undefined' && Boolean(process.env?.VITEST);
    if (isTestEnv && !runtimeOptions?.awaitSpeechInTests) {
      Speech.speak(prepared, {
        language: 'ru-RU',
        pitch,
        rate,
        ...(voiceId ? { voice: voiceId } : {}),
      });
      return;
    }

    await new Promise<void>((resolve) => {
      let settled = false;
      let coldStartTimer: ReturnType<typeof setTimeout> | null = null;
      let speakingGuardTimer: ReturnType<typeof setTimeout> | null = null;

      const done = () => {
        if (settled) return;
        settled = true;
        if (coldStartTimer) {
          clearTimeout(coldStartTimer);
          coldStartTimer = null;
        }
        if (speakingGuardTimer) {
          clearTimeout(speakingGuardTimer);
          speakingGuardTimer = null;
        }
        resolve();
      };

      // На слабых Android-смартфонах холодный старт TTS занимает 1–2.5с:
      // отсчёт длины речи запускаем только после фактического события onStart.
      coldStartTimer = setTimeout(done, 10_000);

      Speech.speak(prepared, {
        language: 'ru-RU',
        pitch,
        rate,
        ...(voiceId ? { voice: voiceId } : {}),
        onStart: () => {
          if (settled) return;
          if (coldStartTimer) {
            clearTimeout(coldStartTimer);
            coldStartTimer = null;
          }
          if (!speakingGuardTimer) {
            const maxSpeechMs = Math.min(24_000, Math.max(4500, prepared.length * 145));
            speakingGuardTimer = setTimeout(done, maxSpeechMs);
          }
        },
        onDone: done,
        onStopped: done,
        onError: done,
      });
    });
  } catch {
    // Игнорируем в средах без аудио-движка
  }
}

const KITCHEN_CONTEXT_STRINGS: readonly string[] = [
  'Пересчитай форму на 22',
  'Другой диаметр',
  'Сколько стоит сливочное масло',
  'Сколько стоит сыр Креметте',
  'Запиши к заказу',
  'Открой кладовую',
  'Открой калькулятор',
  'Открой заказы',
  'Открой календарь',
  'Умножить на',
  'Сливки 33 процента',
  'Шоколад Callebaut',
];

const PREFERRED_ANDROID_STT_PACKAGES = [
  'com.google.android.googlequicksearchbox',
  'com.google.android.as',
  'com.google.android.tts',
  'com.samsung.android.bixby.agent',
] as const;

function resolveFallbackAndroidSpeechPackage(): string | undefined {
  if (Platform.OS !== 'android') return undefined;
  try {
    if (ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
      // Используем системный SpeechRecognizer по умолчанию — он надёжнее работает с сетью и микрофоном
      return undefined;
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
 * Запускает сеанс распознавания русской речи с увеличенным временем ожидания пауз
 * и подсказками кондитерской лексики для снижения числа срывов на кухне.
 */
export async function startVoiceListening(): Promise<void> {
  await stopKitchenReply();
  const fallbackAndroidPackage = resolveFallbackAndroidSpeechPackage();
  ExpoSpeechRecognitionModule.start({
    lang: 'ru-RU',
    interimResults: true,
    maxAlternatives: 5,
    continuous: false,
    requiresOnDeviceRecognition: false,
    contextualStrings: [...KITCHEN_CONTEXT_STRINGS],
    volumeChangeEventOptions: {
      enabled: true,
      intervalMillis: 150,
    },
    ...(Platform.OS === 'android'
      ? {
          androidIntentOptions: {
            EXTRA_LANGUAGE_MODEL: 'free_form',
            EXTRA_PREFER_OFFLINE: false,
            EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS: 4500,
            EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 3500,
            EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 2500,
          },
        }
      : {}),
    ...(fallbackAndroidPackage ? { androidRecognitionServicePackage: fallbackAndroidPackage } : {}),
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

function resolveDefaultActionAck(intent: VoiceIntentType): string {
  switch (intent) {
    case 'NAVIGATE_HOME':
      return 'Перехожу на главную';
    case 'NAVIGATE_PANTRY':
      return 'Перехожу в кладовую';
    case 'NAVIGATE_CALCULATOR':
      return 'Перехожу в калькулятор десерта';
    case 'NAVIGATE_PAN_RESCALE':
      return 'Открываю пересчёт формы';
    case 'NAVIGATE_ORDERS':
      return 'Перехожу в заказы';
    case 'NAVIGATE_CALENDAR':
      return 'Открываю календарь дедлайнов';
    case 'NAVIGATE_SETTINGS':
      return 'Открываю настройки';
    case 'CREATE_DESSERT':
      return 'Перехожу в создание десерта';
    case 'CREATE_SUBRECIPE':
      return 'Перехожу в создание новой заготовки';
    case 'EDIT_LAYERS':
      return 'Открываю редактирование слоёв и заготовок';
    case 'EDIT_FLAVOR':
      return 'Открываю редактирование вкуса и начинки';
    case 'CREATE_ORDER':
      return 'Перехожу в создание нового заказа';
    case 'CREATE_PANTRY_ITEM':
      return 'Перехожу к добавлению нового сырья в кладовую';
    case 'OPEN_ORDER_QUOTE':
      return 'Перехожу к смете заказа';
    case 'OPEN_ORDER_HANDOVER':
      return 'Открываю выдачу заказа';
    case 'SET_LOSS_PRESET':
    case 'SET_PACKAGING':
    case 'SET_MARGIN':
      return 'Применяю параметры расчёта';
    default:
      return 'Команда выполнена';
  }
}

/**
 * Выполняет выбранное голосовое действие (навигация, пересчет формы, поиск цены,
 * звонок клиенту, сохранение заметки в SQLite) и озвучивает итог.
 */
export async function executeParsedVoiceAction(
  command: ParsedVoiceCommand | VoiceSuggestionCandidate,
  router: VoiceRouterLike,
  options: {
    speak?: boolean;
    onBeforeSpeak?: (preview: {
      intent: VoiceIntentType;
      spokenMessage: string;
      navigatedTo?: string;
    }) => void;
  } = {},
): Promise<VoiceExecutionResult> {
  const shouldSpeak = options.speak !== false;
  const intent: VoiceIntentType =
    'primaryIntent' in command ? command.primaryIntent : command.intent;
  const params = command.params ?? {};

  const customAck = typeof params.voiceTtsReply === 'string' ? params.voiceTtsReply : '';
  let spokenMessage =
    customAck ||
    ('ttsResponse' in command && command.ttsResponse
      ? command.ttsResponse
      : resolveDefaultActionAck(intent));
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

    case 'NAVIGATE_PAN_RESCALE': {
      const saveMode =
        params.voiceSaveMode === 'save' || params.voiceSaveMode === 'preview'
          ? String(params.voiceSaveMode)
          : '';
      navigatedTo = saveMode ? `/pan-scaler?voiceSaveMode=${saveMode}` : '/pan-scaler';
      router.push(navigatedTo as Href);
      break;
    }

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

    case 'CREATE_DESSERT': {
      const prefill = typeof params.prefillName === 'string' ? params.prefillName : '';
      navigatedTo = prefill
        ? `/(tabs)/calculator?mode=new&prefillName=${encodeURIComponent(prefill)}`
        : '/(tabs)/calculator?mode=new';
      router.push(navigatedTo as Href);
      break;
    }

    case 'CREATE_SUBRECIPE': {
      const cat = typeof params.subRecipeCategory === 'string' ? params.subRecipeCategory : 'cream';
      const bake = typeof params.voiceBakeLoss === 'number' ? String(params.voiceBakeLoss) : '';
      const trim = typeof params.voiceTrimLoss === 'number' ? String(params.voiceTrimLoss) : '';
      const prefill = typeof params.prefillName === 'string' ? params.prefillName : '';
      const qs = new URLSearchParams({
        segment: 'prep',
        openCreateSubRecipe: 'true',
        voiceCategory: cat,
      });
      if (bake) qs.set('voiceBakeLoss', bake);
      if (trim) qs.set('voiceTrimLoss', trim);
      if (prefill) qs.set('prefillName', prefill);
      navigatedTo = `/(tabs)/desserts?${qs.toString()}`;
      router.push(navigatedTo as Href);
      break;
    }

    case 'EDIT_LAYERS':
    case 'EDIT_FLAVOR': {
      const saveMode = params.voiceSaveMode === 'save' ? 'save' : 'preview';
      const focus = intent === 'EDIT_LAYERS' ? 'layers' : 'flavor';
      navigatedTo = `/(tabs)/calculator?voiceFocus=${focus}&voiceSaveMode=${saveMode}`;
      router.push(navigatedTo as Href);
      break;
    }

    case 'CREATE_ORDER': {
      const prefill = typeof params.prefillName === 'string' ? params.prefillName : '';
      navigatedTo = prefill
        ? `/(tabs)/orders?openCreate=true&prefillName=${encodeURIComponent(prefill)}`
        : '/(tabs)/orders?openCreate=true';
      router.push(navigatedTo as Href);
      break;
    }

    case 'CREATE_PANTRY_ITEM': {
      const prefill = typeof params.prefillName === 'string' ? params.prefillName : '';
      navigatedTo = prefill
        ? `/(tabs)/pantry?openCreate=true&prefillName=${encodeURIComponent(prefill)}`
        : '/(tabs)/pantry?openCreate=true';
      router.push(navigatedTo as Href);
      break;
    }

    case 'OPEN_ORDER_HANDOVER': {
      const orders = await getOrdersWithInflation();
      const active = orders.find(
        (o) => o.order.status !== 'delivered' && o.order.status !== 'cancelled',
      );
      if (active) {
        navigatedTo = `/(tabs)/orders?openHandover=${active.order.id}`;
        router.push(navigatedTo as Href);
      } else {
        navigatedTo = '/(tabs)/orders';
        router.push('/(tabs)/orders');
      }
      break;
    }

    case 'OPEN_ORDER_QUOTE': {
      const clientName = typeof params.clientName === 'string' ? params.clientName : '';
      const matched = clientName
        ? await findOrderByClientVoiceQuery(clientName)
        : ((await getOrdersWithInflation())[0] ?? null);
      if (matched) {
        navigatedTo = `/quote/${matched.order.id}`;
        router.push(navigatedTo as Href);
      } else {
        navigatedTo = '/(tabs)/orders';
        router.push('/(tabs)/orders');
      }
      break;
    }

    case 'QUERY_DASHBOARD_SUMMARY': {
      const [ordersList, dessertsList] = await Promise.all([
        getOrdersWithInflation(),
        getCatalogDesserts(),
      ]);
      const defaultTax = useBakerySettingsStore.getState().settings?.defaultTaxRatePercent ?? 4.0;
      const stats = computeDashboardStats({
        orders: ordersList,
        period: 'month',
        desserts: dessertsList,
        defaultTaxRatePercent: defaultTax,
      });
      spokenMessage = `За месяц: чистая прибыль ${Math.round(stats.current.netProfitRub)} рублей при выручке ${Math.round(stats.current.revenueRub)} рублей.`;
      navigatedTo = '/(tabs)';
      router.push('/(tabs)');
      break;
    }

    case 'TOGGLE_KITCHEN_GUARD': {
      const enable = params.enable !== false;
      const updated = await updateBakerySettings({ enableKeepAwake: enable });
      useBakerySettingsStore.getState().setSettings(updated);
      spokenMessage = enable
        ? 'Экран не будет гаснуть во время готовки'
        : 'Подсветка кухни отключена';
      break;
    }

    case 'SET_VOICE_GENDER': {
      const targetGender: VoiceGender = params.gender === 'male' ? 'male' : 'female';
      await saveVoiceGender(targetGender);
      spokenMessage =
        targetGender === 'male' ? 'Включён мужской голос Дмитрия' : 'Включён женский голос Алёны';
      if (shouldSpeak) {
        await speakKitchenReply(spokenMessage, targetGender);
        void KitchenHaptics.success();
        return { executed: true, intent, spokenMessage };
      }
      break;
    }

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
      const saveModeParam =
        params.voiceSaveMode === 'save' || params.voiceSaveMode === 'preview'
          ? String(params.voiceSaveMode)
          : undefined;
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
          ...(saveModeParam ? { voiceSaveMode: saveModeParam } : {}),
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
      if (!customAck && !('ttsResponse' in command && command.ttsResponse)) {
        if ('label' in command && command.label) {
          spokenMessage = command.label;
        } else if (typeof params.result === 'number') {
          spokenMessage = `Результат: ${params.result}`;
        }
      }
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

  options.onBeforeSpeak?.({ intent, spokenMessage, navigatedTo });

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
