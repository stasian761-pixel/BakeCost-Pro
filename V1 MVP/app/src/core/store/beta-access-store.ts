import {
  type BetaAccessStatus,
  type BetaAccessStatusType,
  activateChefKey,
  getBetaAccessStatus,
  syncBetaPulse,
} from '@/core/services/beta-access-service';
import { create } from 'zustand';

export interface BetaAccessState {
  status: BetaAccessStatusType;
  isActivated: boolean;
  daysRemaining: number;
  activatedKey: string | null;
  expiresAt: string | null;
  warningMessage: string | null;
  isLoading: boolean;
  errorMessage: string | null;
  isWarningDismissed: boolean;
  refreshStatus: () => Promise<BetaAccessStatus>;
  syncPulse: () => Promise<BetaAccessStatus>;
  activate: (key: string) => Promise<{ success: boolean; error?: string }>;
  dismissWarning: () => void;
}

export const useBetaAccessStore = create<BetaAccessState>((set, get) => ({
  status: 'unactivated',
  isActivated: false,
  daysRemaining: 0,
  activatedKey: null,
  expiresAt: null,
  warningMessage: null,
  isLoading: true,
  errorMessage: null,
  isWarningDismissed: false,

  refreshStatus: async () => {
    try {
      const status = await getBetaAccessStatus();
      set({
        status: status.status,
        isActivated: status.isActivated,
        daysRemaining: status.daysRemaining,
        activatedKey: status.activatedKey,
        expiresAt: status.expiresAt,
        warningMessage: status.warningMessage,
        isLoading: false,
        errorMessage: null,
      });

      // Фоновый неблокирующий пульс активности (при наличии сети и URL)
      if (status.isActivated && status.status !== 'revoked') {
        void get()
          .syncPulse()
          .catch(() => undefined);
      }

      return status;
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  syncPulse: async () => {
    const updated = await syncBetaPulse();
    set({
      status: updated.status,
      isActivated: updated.isActivated,
      daysRemaining: updated.daysRemaining,
      activatedKey: updated.activatedKey,
      expiresAt: updated.expiresAt,
      warningMessage: updated.warningMessage,
    });
    return updated;
  },

  activate: async (rawKey: string) => {
    set({ isLoading: true, errorMessage: null });
    try {
      await activateChefKey(rawKey);
      const status = await getBetaAccessStatus();
      set({
        status: status.status,
        isActivated: status.isActivated,
        daysRemaining: status.daysRemaining,
        activatedKey: status.activatedKey,
        expiresAt: status.expiresAt,
        warningMessage: status.warningMessage,
        isLoading: false,
        errorMessage: null,
      });
      return { success: true };
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Неверный ключ доступа. Обратитесь к организатору тестирования.';
      set({ isLoading: false, errorMessage: msg });
      return { success: false, error: msg };
    }
  },

  dismissWarning: () => set({ isWarningDismissed: true }),
}));
