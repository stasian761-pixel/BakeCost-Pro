import { beforeEach, describe, expect, it } from 'vitest';
import { useKitchenVoiceStore } from '../kitchen-voice-store';

describe('useKitchenVoiceStore (Изолированный координатор микрофона)', () => {
  beforeEach(() => {
    useKitchenVoiceStore.getState().resetForTests();
  });

  it('увеличивает счётчик запросов открытия и отслеживает монтирование глобального хоста', () => {
    expect(useKitchenVoiceStore.getState().openRequestCount).toBe(0);
    expect(useKitchenVoiceStore.getState().globalHostMounted).toBe(false);

    useKitchenVoiceStore.getState().setGlobalHostMounted(true);
    useKitchenVoiceStore.getState().requestVoiceOpen();
    useKitchenVoiceStore.getState().requestVoiceOpen();

    expect(useKitchenVoiceStore.getState().globalHostMounted).toBe(true);
    expect(useKitchenVoiceStore.getState().openRequestCount).toBe(2);
  });
});
