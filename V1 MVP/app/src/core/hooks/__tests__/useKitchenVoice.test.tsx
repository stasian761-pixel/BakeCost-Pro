import * as kitchenVoiceService from '@/core/services/kitchen-voice-service';
import * as voiceSearch from '@/core/services/voice-semantic-search';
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
    vi.spyOn(voiceSearch, 'getClientNamesForVoiceContext').mockResolvedValue([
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

    // Пользователь нажимает первую предложенную крупную кнопку
    await act(async () => {
      await getHook().selectSuggestion(getHook().suggestions[0]);
    });

    expect(getHook().status).toBe('executed');
    expect(mockPush).toHaveBeenCalledWith('/pan-scaler');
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
});
