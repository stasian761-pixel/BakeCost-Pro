import * as kitchenVoiceService from '@/core/services/kitchen-voice-service';
import * as voiceSearch from '@/core/services/voice-semantic-search';
import * as Haptics from 'expo-haptics';
import { useSpeechRecognitionEvent } from 'expo-speech-recognition';
import React from 'react';
import { View } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type UseKitchenVoiceReturn,
  selectBestRecognizedTranscript,
  useKitchenVoice,
} from '../useKitchenVoice';

const mockPush = vi.fn();

vi.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
    setParams: vi.fn(),
  }),
}));

function renderKitchenVoiceHook(): {
  getHook: () => UseKitchenVoiceReturn;
  unmount: () => void;
} {
  let latest!: UseKitchenVoiceReturn;

  function Harness() {
    latest = useKitchenVoice();
    return <View testID="voice-hook-harness" />;
  }

  let renderer!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    renderer = ReactTestRenderer.create(<Harness />);
  });

  return {
    getHook: () => latest,
    unmount: () => {
      act(() => {
        renderer.unmount();
      });
    },
  };
}

describe('useKitchenVoice (VF-013: Хук голосового оверлея и смысловых подсказок)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(voiceSearch, 'getVoiceSearchSnapshot').mockResolvedValue({
      epoch: 1,
      pantry: [],
      desserts: [],
      subRecipes: [],
      orders: [],
      clientNames: ['Марина Кравцова', 'Анна Соколова'],
      vectorIndex: {} as Awaited<
        ReturnType<typeof voiceSearch.getVoiceSearchSnapshot>
      >['vectorIndex'],
      ftsSynced: false,
    });
    vi.spyOn(voiceSearch, 'getCachedVoiceClientNames').mockReturnValue([
      'Марина Кравцова',
      'Анна Соколова',
    ]);
  });

  it('открывает оверлей и запускает прослушивание на русском', async () => {
    const startSpy = vi.spyOn(kitchenVoiceService, 'startVoiceListening').mockResolvedValue();

    const { getHook, unmount } = renderKitchenVoiceHook();

    await act(async () => {
      await getHook().openAndListen();
    });

    expect(getHook().isOpen).toBe(true);
    expect(getHook().status).toBe('listening');
    expect(startSpy).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('переводит живую фразу без точных ключей в режим Топ-подсказок вместо ошибочного перехода', async () => {
    const { getHook, unmount } = renderKitchenVoiceHook();

    await act(async () => {
      await getHook().openAndListen();
    });

    await act(async () => {
      await getHook().submitManualTranscript(
        'Слушай, у меня форма слишком маленькая, нужно этот торт сделать побольше под гостей',
      );
    });

    expect(getHook().status).toBe('suggesting');
    expect(mockPush).not.toHaveBeenCalled();
    expect(getHook().suggestions.length).toBeGreaterThanOrEqual(2);
    expect(getHook().suggestions[0].intent).toBe('NAVIGATE_PAN_RESCALE');

    // Пользователь нажимает первую крупную кнопку -> при правке рецепта спрашивает о сохранении
    await act(async () => {
      await getHook().selectSuggestion(getHook().suggestions[0]);
    });

    if (getHook().dialogStage === 'confirm_save_or_preview') {
      expect(getHook().spokenResponse).toContain(
        'Перезаполнить поля с сохранением в основной рецепт или просто заполнить поля для проверки?',
      );
      await act(async () => {
        await getHook().selectSuggestion(getHook().suggestions[0]);
      });
      expect(mockPush).toHaveBeenCalledWith('/pan-scaler?voiceSaveMode=preview');
    } else {
      expect(mockPush).toHaveBeenCalledWith('/pan-scaler');
    }

    expect(getHook().status).toBe('executed');
    unmount();
  });

  it('проводит многошаговый диалог при сбое: повторить -> варианты -> Десерты -> Редактирование -> preview', async () => {
    const { getHook, unmount } = renderKitchenVoiceHook();

    await act(async () => {
      await getHook().openAndListen();
    });

    // 1-й сбой (пусто)
    await act(async () => {
      await getHook().submitManualTranscript('');
    });
    expect(getHook().dialogStage).toBe('retry_after_miss');
    expect(getHook().spokenResponse).toContain('можете повторить');

    // 2-й сбой (шум) -> «предложить варианты?»
    await act(async () => {
      await getHook().submitManualTranscript('');
    });
    expect(getHook().dialogStage).toBe('offer_variants');
    expect(getHook().spokenResponse).toContain('Предложить вам варианты?');

    // «да» -> вкладки
    await act(async () => {
      await getHook().submitManualTranscript('давай');
    });
    expect(getHook().dialogStage).toBe('choose_section');

    // «Десерты» -> Создание или Редактирование
    await act(async () => {
      await getHook().submitManualTranscript('Десерты');
    });
    expect(getHook().dialogStage).toBe('choose_crud');

    // «Редактирование» -> Какой параметр?
    await act(async () => {
      await getHook().submitManualTranscript('редактирование');
    });
    expect(getHook().dialogStage).toBe('choose_param');

    unmount();
  });

  it('предлагает сохранить живую заметку с именем клиента и сохраняет её по тапу', async () => {
    const appendSpy = vi.spyOn(voiceSearch, 'appendVoiceNoteToOrder').mockResolvedValueOnce({
      updatedOrder: {
        id: 'ord_marina',
        clientName: 'Марина Кравцова',
        decorNotes: '[Голос] Марина просила больше вишни и без орехов',
      } as Awaited<ReturnType<typeof voiceSearch.appendVoiceNoteToOrder>>['updatedOrder'],
      previousNotes: null,
    });

    const { getHook, unmount } = renderKitchenVoiceHook();

    await act(async () => {
      await getHook().openAndListen();
    });

    await act(async () => {
      await getHook().submitManualTranscript(
        'Марина просила добавить побольше вишни и не класть грецкий орех',
      );
    });

    expect(getHook().status).toBe('suggesting');
    expect(getHook().suggestions[0].intent).toBe('DICTATE_ORDER_NOTE');

    await act(async () => {
      await getHook().selectSuggestion(getHook().suggestions[0]);
    });

    expect(appendSpy).toHaveBeenCalledWith(
      'Марина Кравцова',
      'Марина просила добавить побольше вишни и не класть грецкий орех',
    );
    expect(mockPush).toHaveBeenCalledWith('/(tabs)/orders?orderId=ord_marina');
    unmount();
  });

  it('безопасно закрывает оверлей и прерывает STT/TTS', async () => {
    const abortSpy = vi.spyOn(kitchenVoiceService, 'abortVoiceListening');
    const stopSpeakSpy = vi.spyOn(kitchenVoiceService, 'stopKitchenReply');

    const { getHook, unmount } = renderKitchenVoiceHook();

    await act(async () => {
      await getHook().openAndListen();
    });

    act(() => {
      getHook().closeOverlay();
    });

    expect(getHook().isOpen).toBe(false);
    expect(getHook().status).toBe('idle');
    expect(abortSpy).toHaveBeenCalled();
    expect(stopSpeakSpy).toHaveBeenCalled();
    unmount();
  });

  it('выбирает лучшую по смыслу альтернативу среди нескольких вариантов распознавания речи', () => {
    const picked = selectBestRecognizedTranscript(
      ['перечитай на двадцать два', 'пересчитай форму на 22'],
      ['Анна Соколова'],
    );
    expect(picked).toBe('пересчитай форму на 22');
  });

  it('проводит диалог «Добавь позитивчик» -> выбор раздела Десерты -> Создание с живым стартовым откликом', async () => {
    const { getHook, unmount } = renderKitchenVoiceHook();

    await act(async () => {
      await getHook().openAndListen();
    });

    await act(async () => {
      await getHook().submitManualTranscript('Добавь позитивчик');
    });

    expect(getHook().dialogStage).toBe('clarify_add_category');
    expect(getHook().suggestions.length).toBe(4);

    // Тапаем по кнопке раздела «Десерт / торт»
    const dessertCatBtn = getHook().suggestions.find(
      (s) => s.params.dialogAddCategory === 'dessert',
    );
    expect(dessertCatBtn).toBeDefined();

    await act(async () => {
      if (dessertCatBtn) {
        await getHook().selectSuggestion(dessertCatBtn);
      }
    });

    expect(getHook().dialogStage).toBe('confirm_create_or_edit');

    // Отвечаем голосом «создаём новый» -> переход с откликом
    await act(async () => {
      await getHook().submitManualTranscript('создаём новый');
    });

    expect(getHook().status).toBe('executed');
    expect(getHook().spokenResponse).toBe('Перехожу в создание десерта');
    expect(mockPush).toHaveBeenCalledWith(
      '/(tabs)/calculator?mode=new&prefillName=%D0%BF%D0%BE%D0%B7%D0%B8%D1%82%D0%B8%D0%B2%D1%87%D0%B8%D0%BA',
    );
    unmount();
  });

  it('показывает результат устного расчёта «375 грамм» сразу на экране и не закрывает окно автоматически', async () => {
    vi.useFakeTimers();
    try {
      const { getHook, unmount } = renderKitchenVoiceHook();

      await act(async () => {
        await getHook().openAndListen();
      });

      await act(async () => {
        await getHook().submitManualTranscript(
          'Сколько будет двести пятьдесят грамм умножить на полтора?',
        );
      });

      expect(getHook().status).toBe('executed');
      expect(getHook().executedIntent).toBe('ORAL_KITCHEN_MATH');
      expect(getHook().spokenResponse).toBe('250 умножить на 1.5, будет 375 грамм');

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2500);
      });
      expect(getHook().isOpen).toBe(true);
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('отслеживает готовность микрофона (isMicReady), живой уровень громкости и ошибку сети без зацикливания', async () => {
    const handlers: Record<string, (payload?: unknown) => void> = {};
    vi.mocked(useSpeechRecognitionEvent).mockImplementation(((
      eventName: string,
      cb: (payload?: unknown) => void,
    ) => {
      handlers[eventName] = cb;
    }) as never);

    const { getHook, unmount } = renderKitchenVoiceHook();

    await act(async () => {
      await getHook().openAndListen();
    });

    expect(getHook().status).toBe('listening');
    expect(getHook().isMicReady).toBe(false);

    vi.mocked(Haptics.impactAsync).mockClear();
    act(() => {
      handlers.start?.();
      handlers.volumechange?.({ value: 5 });
    });

    expect(getHook().isMicReady).toBe(true);
    expect(getHook().volumeLevel).toBeGreaterThan(0.5);
    // Вибромотор не должен срабатывать при открытом микрофоне
    expect(Haptics.impactAsync).not.toHaveBeenCalled();

    act(() => {
      handlers.error?.({ error: 'network', message: 'Network failed' });
    });

    expect(getHook().status).toBe('error');
    expect(getHook().errorMessage).toContain('интернет или голосовой пакет');
    unmount();
  });

  it('не застревает в confirm_save_or_preview при явной новой команде «новый заказ»', async () => {
    const { getHook, unmount } = renderKitchenVoiceHook();

    await act(async () => {
      await getHook().openAndListen();
    });

    await act(async () => {
      await getHook().submitManualTranscript('Слушай, нужно поменять слои и увеличить торт');
    });

    expect(getHook().dialogStage).toBe('confirm_save_or_preview');

    await act(async () => {
      await getHook().submitManualTranscript('новый заказ');
    });

    expect(getHook().dialogStage).toBe('root');
    expect(getHook().executedIntent).toBe('CREATE_ORDER');
    expect(getHook().status).toBe('executed');
    expect(mockPush).toHaveBeenCalledWith('/(tabs)/orders?openCreate=true');
    unmount();
  });
});
