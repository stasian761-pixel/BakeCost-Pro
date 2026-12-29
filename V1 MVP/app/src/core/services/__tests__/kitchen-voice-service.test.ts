import type * as ordersRepo from '@/core/repositories/orders-repository';
import * as contactService from '@/core/services/client-contact-service';
import { parseKitchenVoiceCommand } from '@/core/services/voice-command-parser';
import * as voiceSearch from '@/core/services/voice-semantic-search';
import { resetVoiceGenderCache, saveVoiceGender } from '@/core/services/voice-settings-storage';
import { usePanScalerStore } from '@/core/store/pan-scaler-store';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  executeParsedVoiceAction,
  isKitchenVoiceSpeaking,
  isSpeechRecognitionSupported,
  requestVoicePermissions,
  resetVoiceSelectionCache,
  speakKitchenReply,
  startVoiceListening,
} from '../kitchen-voice-service';

describe('KitchenVoiceService (VF-013: STT, TTS и диспетчер действий)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetVoiceSelectionCache();
    resetVoiceGenderCache();
    usePanScalerStore.getState().resetToDefault();
  });

  it('переключается на мужской голос (Дмитрий) при сохранении настройки в приложении', async () => {
    vi.mocked(Speech.getAvailableVoicesAsync).mockResolvedValueOnce([
      {
        identifier: 'ru-ru-x-dfc-network',
        name: 'ru-ru-x-dfc-network',
        language: 'ru-RU',
        quality: Speech.VoiceQuality.Enhanced,
      },
      {
        identifier: 'ru-ru-x-ruf-network',
        name: 'ru-ru-x-ruf-network',
        language: 'ru-RU',
        quality: Speech.VoiceQuality.Enhanced,
      },
    ]);

    await saveVoiceGender('male');
    await speakKitchenReply('Готов к расчёту торта');

    expect(Speech.speak).toHaveBeenCalledWith(
      'Готов к расчёту торта',
      expect.objectContaining({
        language: 'ru-RU',
        voice: 'ru-ru-x-ruf-network',
        pitch: 0.91,
      }),
    );
  });

  it('выбирает лучший русский Enhanced-голос ОС и нормализует ударения/интонацию при озвучке', async () => {
    vi.mocked(Speech.getAvailableVoicesAsync).mockResolvedValueOnce([
      {
        identifier: 'ru-ru-x-ruf-local',
        name: 'ru-ru-x-ruf-local',
        language: 'ru-RU',
        quality: Speech.VoiceQuality.Default,
      },
      {
        identifier: 'ru-ru-x-dfc-network',
        name: 'ru-ru-x-dfc-network',
        language: 'ru-RU',
        quality: Speech.VoiceQuality.Enhanced,
      },
    ]);

    await speakKitchenReply('Упек и расчет на 250 г, цена 180 ₽');
    expect(Speech.speak).toHaveBeenCalledWith(
      'Упёк и расчёт на 250 граммов, цена 180 рублей',
      expect.objectContaining({
        language: 'ru-RU',
        voice: 'ru-ru-x-dfc-network',
        rate: 0.92,
        pitch: 0.97,
      }),
    );
  });

  it('запрашивает разрешения, запускает нативное распознавание на ru-RU и озвучивает ответы через expo-speech', async () => {
    const granted = await requestVoicePermissions();
    expect(granted).toBe(true);
    expect(ExpoSpeechRecognitionModule.requestPermissionsAsync).toHaveBeenCalledTimes(1);

    await startVoiceListening();
    expect(Speech.stop).toHaveBeenCalled();
    expect(ExpoSpeechRecognitionModule.start).toHaveBeenCalledWith(
      expect.objectContaining({
        lang: 'ru-RU',
        interimResults: true,
        maxAlternatives: 5,
        contextualStrings: expect.arrayContaining(['Пересчитай форму на 22']),
        volumeChangeEventOptions: { enabled: true, intervalMillis: 150 },
      }),
    );

    await speakKitchenReply('Перевожу форму на 22 сантиметра');
    expect(Speech.speak).toHaveBeenCalledWith(
      'Перевожу форму на 22 сантиметра',
      expect.objectContaining({ language: 'ru-RU' }),
    );
  });

  it('выполняет навигационные и параметрические команды (включая Pan Scaler без жаргона)', async () => {
    const router = { push: vi.fn() };

    const navRes = await executeParsedVoiceAction(
      parseKitchenVoiceCommand('Открой кладовую'),
      router,
    );
    expect(navRes.executed).toBe(true);
    expect(router.push).toHaveBeenCalledWith('/(tabs)/pantry');

    const scaleRes = await executeParsedVoiceAction(
      parseKitchenVoiceCommand('Переведи с 16 на 22'),
      router,
    );
    expect(scaleRes.executed).toBe(true);
    expect(scaleRes.spokenMessage).toContain('22 сантиметров');
    expect(usePanScalerStore.getState().sourceD).toBe(16);
    expect(usePanScalerStore.getState().targetD).toBe(22);
    expect(router.push).toHaveBeenCalledWith('/pan-scaler');
  });

  it('озвучивает цену ингредиента при QUERY_PRICE без смены экрана', async () => {
    const router = { push: vi.fn() };
    vi.spyOn(voiceSearch, 'findIngredientPriceForVoice').mockResolvedValueOnce({
      ingredient: {
        id: 'ing_butter_825',
        name: 'Масло сливочное 82.5%',
      } as voiceSearch.VoiceIngredientMatch['ingredient'],
      score: 92,
      ttsAnswer: 'Масло сливочное 82.5%: 245 рублей за 180 грамм',
    });

    const res = await executeParsedVoiceAction(
      parseKitchenVoiceCommand('Сколько стоит сливочное масло?'),
      router,
    );

    expect(res.executed).toBe(true);
    expect(res.spokenMessage).toContain('245 рублей');
    expect(router.push).not.toHaveBeenCalled();
    expect(Speech.speak).toHaveBeenCalledWith(
      expect.stringContaining('245 рублей'),
      expect.any(Object),
    );
  });

  it('выполняет звонок клиенту и сохраняет голосовую заметку в заказ SQLite', async () => {
    const router = { push: vi.fn() };
    vi.spyOn(voiceSearch, 'findOrderByClientVoiceQuery').mockResolvedValueOnce({
      order: {
        id: 'ord_1',
        orderNumber: '#1041',
        clientName: 'Анна Соколова',
        clientPhone: '+79991112233',
      } as ordersRepo.OrderRecord,
      dessertName: 'Медовик',
      dessertWeightBufferG: 150,
      balanceDueRub: 1500,
      inflationImpact: {
        orderId: 'ord_1',
        orderNumber: '#1041',
        clientName: 'Анна Соколова',
        dessertId: null,
        agreedPriceRub: 3000,
        costPriceSnapshotRub: 1000,
        currentCalculatedCostRub: 1000,
        inflationDeltaRub: 0,
        originalNetProfitRub: 2000,
        adjustedNetProfitRub: 2000,
      },
    });
    vi.spyOn(contactService, 'makePhoneCall').mockResolvedValueOnce({
      success: true,
      action: 'call',
      targetUrl: 'tel:+79991112233',
    });

    const callRes = await executeParsedVoiceAction(
      parseKitchenVoiceCommand('Позвони Анне', { knownClientNames: ['Анна Соколова'] }),
      router,
    );
    expect(callRes.executed).toBe(true);
    expect(contactService.makePhoneCall).toHaveBeenCalledWith('+79991112233');

    vi.spyOn(voiceSearch, 'appendVoiceNoteToOrder').mockResolvedValueOnce({
      updatedOrder: {
        id: 'ord_2',
        clientName: 'Мария Кравцова',
        decorNotes: '[Голос] без орехов',
      } as ordersRepo.OrderRecord,
      previousNotes: null,
    });

    const noteRes = await executeParsedVoiceAction(
      parseKitchenVoiceCommand('Запиши к заказу Марии: без орехов', {
        knownClientNames: ['Мария Кравцова'],
      }),
      router,
    );
    expect(noteRes.executed).toBe(true);
    expect(noteRes.spokenMessage).toContain('Мария Кравцова');
    expect(router.push).toHaveBeenCalledWith('/(tabs)/orders?orderId=ord_2');
  });

  it('проговаривает устный кухонный расчёт вслух без лишней навигации', async () => {
    const router = { push: vi.fn() };
    const mathRes = await executeParsedVoiceAction(
      parseKitchenVoiceCommand('Сколько будет 250 грамм умножить на полтора?'),
      router,
    );
    expect(mathRes.executed).toBe(true);
    expect(mathRes.spokenMessage).toContain('375');
    expect(router.push).not.toHaveBeenCalled();
  });

  it('проверяет доступность распознавания через реальный метод isRecognitionAvailable()', async () => {
    vi.mocked(ExpoSpeechRecognitionModule.isRecognitionAvailable).mockReturnValueOnce(true);
    expect(await isSpeechRecognitionSupported()).toBe(true);
    expect(ExpoSpeechRecognitionModule.isRecognitionAvailable).toHaveBeenCalled();

    vi.mocked(ExpoSpeechRecognitionModule.isRecognitionAvailable).mockReturnValueOnce(false);
    vi.mocked(ExpoSpeechRecognitionModule.getSpeechRecognitionServices).mockReturnValueOnce([]);
    expect(await isSpeechRecognitionSupported()).toBe(false);
  });

  it('поддерживает голосовые действия по всем разделам (создание, сметы, голос и Kitchen Guard)', async () => {
    const router = { push: vi.fn() };

    const createDessertRes = await executeParsedVoiceAction(
      parseKitchenVoiceCommand('Создай новый торт'),
      router,
    );
    expect(createDessertRes.executed).toBe(true);
    expect(router.push).toHaveBeenCalledWith('/(tabs)/calculator?mode=new');

    const createSubRes = await executeParsedVoiceAction(
      {
        intent: 'CREATE_SUBRECIPE',
        confidence: 90,
        label: 'Создать заготовку',
        icon: 'note',
        params: { subRecipeCategory: 'confit', voiceBakeLoss: 0 },
      },
      router,
    );
    expect(createSubRes.executed).toBe(true);
    expect(router.push).toHaveBeenCalledWith(
      expect.stringContaining('/(tabs)/desserts?segment=prep&openCreateSubRecipe=true'),
    );

    const createPantryRes = await executeParsedVoiceAction(
      {
        intent: 'CREATE_PANTRY_ITEM',
        confidence: 90,
        label: 'Добавить сырьё',
        icon: 'shopping-bag',
        params: { prefillName: 'Малина' },
      },
      router,
    );
    expect(createPantryRes.executed).toBe(true);
    expect(router.push).toHaveBeenCalledWith(
      '/(tabs)/pantry?openCreate=true&prefillName=%D0%9C%D0%B0%D0%BB%D0%B8%D0%BD%D0%B0',
    );

    const genderRes = await executeParsedVoiceAction(
      parseKitchenVoiceCommand('Включи мужской голос'),
      router,
    );
    expect(genderRes.executed).toBe(true);
    expect(genderRes.spokenMessage).toContain('мужской голос Дмитрия');
  });

  it('не кеширует пустой список голосов при холодном старте Android TTS и дожидается полного проговаривания после onStart', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(Speech.getAvailableVoicesAsync)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([
          {
            identifier: 'ru-ru-x-rud-network',
            name: 'ru-ru-x-rud-network',
            language: 'ru-RU',
            quality: Speech.VoiceQuality.Enhanced,
          },
        ]);

      await saveVoiceGender('male');
      await speakKitchenReply('Прогрев движка');
      await speakKitchenReply('Перехожу в создание десерта');

      expect(Speech.speak).toHaveBeenLastCalledWith(
        'Перехожу в создание десерта',
        expect.objectContaining({
          voice: 'ru-ru-x-rud-network',
          pitch: 0.91,
          rate: 0.92,
        }),
      );

      let completed = false;
      vi.mocked(Speech.speak).mockImplementationOnce((_text, options) => {
        setTimeout(() => options?.onStart?.(), 2200);
        setTimeout(() => options?.onDone?.(), 5200);
      });

      const speechPromise = speakKitchenReply('Перехожу в создание десерта', 'male', {
        awaitSpeechInTests: true,
      }).then(() => {
        completed = true;
      });

      await vi.advanceTimersByTimeAsync(2800);
      expect(completed).toBe(false);

      await vi.advanceTimersByTimeAsync(2500);
      await speechPromise;
      expect(completed).toBe(true);

      vi.mocked(Speech.isSpeakingAsync).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
      expect(await isKitchenVoiceSpeaking()).toBe(true);
      expect(await isKitchenVoiceSpeaking()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('произносит осмысленный стартовый отклик даже при запуске через кнопку-подсказку без ttsResponse', async () => {
    const router = { push: vi.fn() };
    const result = await executeParsedVoiceAction(
      {
        intent: 'CREATE_DESSERT',
        confidence: 95,
        label: 'Создать новый десерт',
        icon: 'calculator',
        params: { mode: 'new', prefillName: 'Наполеон' },
      },
      router,
    );

    expect(result.executed).toBe(true);
    expect(result.spokenMessage).toBe('Перехожу в создание десерта');
    expect(result.navigatedTo).toBe(
      '/(tabs)/calculator?mode=new&prefillName=%D0%9D%D0%B0%D0%BF%D0%BE%D0%BB%D0%B5%D0%BE%D0%BD',
    );
    expect(Speech.speak).toHaveBeenCalledWith('Перехожу в создание десерта', expect.any(Object));
  });

  it('сохраняет устный расчёт (375 грамм) при запуске через executeCandidate и не откатывается к «Команда выполнена»', async () => {
    const router = { push: vi.fn() };
    const parsed = parseKitchenVoiceCommand(
      'Сколько будет двести пятьдесят грамм умножить на полтора?',
    );
    const previewCalls: string[] = [];

    const result = await executeParsedVoiceAction(
      {
        intent: parsed.primaryIntent,
        confidence: parsed.confidence,
        label: parsed.suggestions[0].label,
        icon: 'calculator',
        params: { ...parsed.params, voiceTtsReply: parsed.ttsResponse },
      },
      router,
      {
        onBeforeSpeak: (preview) => {
          previewCalls.push(preview.spokenMessage);
        },
      },
    );

    expect(result.executed).toBe(true);
    expect(result.spokenMessage).toBe('250 умножить на 1.5, будет 375 грамм');
    expect(previewCalls[0]).toBe('250 умножить на 1.5, будет 375 грамм');
    expect(router.push).not.toHaveBeenCalled();
  });

  it('на Android выставляет безопасные таймауты речи (>= 3500 мс) без преждевременного обрыва', async () => {
    const { Platform } = await import('react-native');
    const originalOs = Platform.OS;
    Platform.OS = 'android';
    try {
      await startVoiceListening();
      expect(ExpoSpeechRecognitionModule.start).toHaveBeenCalledWith(
        expect.objectContaining({
          androidIntentOptions: expect.objectContaining({
            EXTRA_PREFER_OFFLINE: false,
            EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS: 4500,
            EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 3500,
            EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 2500,
          }),
        }),
      );
    } finally {
      Platform.OS = originalOs;
    }
  });
});
