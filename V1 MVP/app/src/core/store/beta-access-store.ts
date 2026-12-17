import {
  type BetaAccessStatus,
  type BetaAccessStatusType,
  type BetaRewardTier,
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
  rewardTier: BetaRewardTier | null;
  graceUnlocked: boolean;
  warningMessage: string | null;
  isLoading: boolean;
  errorMessage: string | null;
  isWarningDismissed: boolean;
  refreshStatus: () => Promise<BetaAccessStatus>;
  syncPulse: () => Promise<BetaAccessStatus>;
  activate: (key: string) => Promise<{ success: boolean; error?: string }>;
  dismissWarning: () => void;
}

function mapStatusToFields(status: BetaAccessStatus) {
  return {
    status: status.status,
    isActivated: status.isActivated,
    daysRemaining: status.daysRemaining,
    activatedKey: status.activatedKey,
    expiresAt: status.expiresAt,
    rewardTier: status.rewardTier ?? null,
    graceUnlocked: status.graceUnlocked === true,
    warningMessage: status.warningMessage,
  };
}

export const useBetaAccessStore = create<BetaAccessState>((set, get) => ({
  status: 'unactivated',
  isActivated: false,
  daysRemaining: 0,
  activatedKey: null,
  expiresAt: null,
  rewardTier: null,
  graceUnlocked: false,
  warningMessage: null,
  isLoading: true,
  errorMessage: null,
  isWarningDismissed: false,

  refreshStatus: async () => {
    try {
      const status = await getBetaAccessStatus();
      set({
        ...mapStatusToFields(status),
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
    set(mapStatusToFields(updated));
    return updated;
  },

  activate: async (rawKey: string) => {
    set({ isLoading: true, errorMessage: null });
    try {
      await activateChefKey(rawKey);
      const status = await getBetaAccessStatus();
      set({
        ...mapStatusToFields(status),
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
