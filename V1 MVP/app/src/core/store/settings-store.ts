import type { bakerySettings } from '@/core/database/schema';
import type { InferSelectModel } from 'drizzle-orm';
import { create } from 'zustand';

export type BakerySettingsRecord = InferSelectModel<typeof bakerySettings>;

export interface BakerySettingsState {
  settings: BakerySettingsRecord | null;
  isLoading: boolean;
  setSettings: (settings: BakerySettingsRecord) => void;
  updateSettings: (partial: Partial<BakerySettingsRecord>) => void;
  resetSettings: () => void;
}

export const useBakerySettingsStore = create<BakerySettingsState>((set) => ({
  settings: null,
  isLoading: true,
  setSettings: (settings) => set({ settings, isLoading: false }),
  updateSettings: (partial) =>
    set((state) => ({
      settings: state.settings ? { ...state.settings, ...partial } : null,
    })),
  resetSettings: () => set({ settings: null, isLoading: true }),
}));

// Точечные селекторы для быстрого доступа из компонентов без лишних ре-рендеров
export const selectBakerySettings = (state: BakerySettingsState): BakerySettingsRecord | null =>
  state.settings;
export const selectIsSettingsLoading = (state: BakerySettingsState): boolean => state.isLoading;
export const selectHourlyRate = (state: BakerySettingsState): number =>
  state.settings?.laborHourlyRateRub ?? 400.0;
export const selectKitchenOverheadPercent = (state: BakerySettingsState): number =>
  state.settings?.kitchenOverheadPercent ?? 5.0;
export const selectDefaultTaxRatePercent = (state: BakerySettingsState): number =>
  state.settings?.defaultTaxRatePercent ?? 4.0;
export const selectDefaultMarginPercent = (state: BakerySettingsState): number =>
  state.settings?.defaultMarginPercent ?? 50.0;
export const selectDefaultPackagingCost = (state: BakerySettingsState): number =>
  state.settings?.defaultPackagingCostRub ?? 280.0;
export const selectChefName = (state: BakerySettingsState): string =>
  state.settings?.chefName ?? 'Анна Воронцова';
export const selectBakeryName = (state: BakerySettingsState): string =>
  state.settings?.bakeryName ?? 'Моя Кондитерская';
export const selectEnableKeepAwake = (state: BakerySettingsState): boolean =>
  state.settings?.enableKeepAwake ?? true;
export const selectSbpPhone = (state: BakerySettingsState): string =>
  state.settings?.sbpPhone ?? '';
export const selectSbpBankName = (state: BakerySettingsState): string =>
  state.settings?.sbpBankName ?? '';
export const selectSbpRecipientName = (state: BakerySettingsState): string =>
  state.settings?.sbpRecipientName ?? '';
export const selectSbpPaymentUrl = (state: BakerySettingsState): string =>
  state.settings?.sbpPaymentUrl ?? '';
export const selectBankAccount = (state: BakerySettingsState): string =>
  state.settings?.bankAccount ?? '';
export const selectBankBic = (state: BakerySettingsState): string => state.settings?.bankBic ?? '';
