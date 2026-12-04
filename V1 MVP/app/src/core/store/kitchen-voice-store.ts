import { create } from 'zustand';

export interface KitchenVoiceTriggerState {
  openRequestCount: number;
  globalHostMounted: boolean;
  requestVoiceOpen: () => void;
  setGlobalHostMounted: (mounted: boolean) => void;
  resetForTests: () => void;
}

/**
 * Лёгкий глобальный координатор голосового помощника (без привязки к рендерам Главного экрана).
 * Позволяет любому экрану открыть помощника 1 тапом без перерисовки карточек дашборда.
 */
export const useKitchenVoiceStore = create<KitchenVoiceTriggerState>((set) => ({
  openRequestCount: 0,
  globalHostMounted: false,
  requestVoiceOpen: () =>
    set((state) => ({
      openRequestCount: state.openRequestCount + 1,
    })),
  setGlobalHostMounted: (mounted) => set({ globalHostMounted: mounted }),
  resetForTests: () => set({ openRequestCount: 0, globalHostMounted: false }),
}));
