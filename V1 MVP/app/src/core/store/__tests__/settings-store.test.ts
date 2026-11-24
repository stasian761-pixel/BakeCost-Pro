import { beforeEach, describe, expect, it } from 'vitest';
import {
  type BakerySettingsRecord,
  selectBakeryName,
  selectBakerySettings,
  selectDefaultMarginPercent,
  selectDefaultPackagingCost,
  selectDefaultTaxRatePercent,
  selectEnableKeepAwake,
  selectHourlyRate,
  selectIsSettingsLoading,
  selectKitchenOverheadPercent,
  useBakerySettingsStore,
} from '../settings-store';

const mockSettings: BakerySettingsRecord = {
  id: 'default',
  userId: 'local_user',
  chefName: 'Мария И.',
  bakeryName: 'Кондитерская Марии',
  laborHourlyRateRub: 550.0,
  kitchenOverheadPercent: 7.5,
  defaultTaxRatePercent: 6.0,
  defaultMarginPercent: 60.0,
  defaultPackagingCostRub: 350.0,
  sbpPhone: '+79991234567',
  sbpBankName: 'Т-Банк',
  sbpRecipientName: 'Мария И.',
  bankAccount: null,
  bankBic: null,
  sbpPaymentUrl: null,
  currency: 'RUB',
  enableKeepAwake: true,
  createdAt: '2026-10-01T10:00:00.000Z',
  updatedAt: '2026-10-01T10:00:00.000Z',
};

describe('BakerySettingsStore (Zustand)', () => {
  beforeEach(() => {
    useBakerySettingsStore.getState().resetSettings();
  });

  it('инициализируется с дефолтным пустым состоянием и флагом isLoading = true', () => {
    const state = useBakerySettingsStore.getState();
    expect(state.settings).toBeNull();
    expect(state.isLoading).toBe(true);
  });

  it('setSettings сохраняет запись настроек и снимает флаг isLoading', () => {
    useBakerySettingsStore.getState().setSettings(mockSettings);

    const state = useBakerySettingsStore.getState();
    expect(state.settings).toEqual(mockSettings);
    expect(state.isLoading).toBe(false);
  });

  it('updateSettings частично обновляет поля существующей записи', () => {
    useBakerySettingsStore.getState().setSettings(mockSettings);

    useBakerySettingsStore.getState().updateSettings({
      laborHourlyRateRub: 700.0,
      bakeryName: 'Любимая Кондитерская',
    });

    const state = useBakerySettingsStore.getState();
    expect(state.settings?.laborHourlyRateRub).toBe(700.0);
    expect(state.settings?.bakeryName).toBe('Любимая Кондитерская');
    expect(state.settings?.defaultMarginPercent).toBe(60.0); // остальные поля не затронуты
  });

  it('updateSettings ничего не делает, если settings еще null', () => {
    useBakerySettingsStore.getState().updateSettings({ laborHourlyRateRub: 700.0 });
    expect(useBakerySettingsStore.getState().settings).toBeNull();
  });

  it('resetSettings сбрасывает настройки в начальное состояние', () => {
    useBakerySettingsStore.getState().setSettings(mockSettings);
    expect(useBakerySettingsStore.getState().settings).not.toBeNull();

    useBakerySettingsStore.getState().resetSettings();
    expect(useBakerySettingsStore.getState().settings).toBeNull();
    expect(useBakerySettingsStore.getState().isLoading).toBe(true);
  });

  describe('Точечные селекторы (Fine-grained Selectors)', () => {
    it('корректно возвращают значения из заполненного стора', () => {
      useBakerySettingsStore.getState().setSettings(mockSettings);
      const state = useBakerySettingsStore.getState();

      expect(selectBakerySettings(state)).toEqual(mockSettings);
      expect(selectIsSettingsLoading(state)).toBe(false);
      expect(selectHourlyRate(state)).toBe(550.0);
      expect(selectKitchenOverheadPercent(state)).toBe(7.5);
      expect(selectDefaultTaxRatePercent(state)).toBe(6.0);
      expect(selectDefaultMarginPercent(state)).toBe(60.0);
      expect(selectDefaultPackagingCost(state)).toBe(350.0);
      expect(selectBakeryName(state)).toBe('Кондитерская Марии');
      expect(selectEnableKeepAwake(state)).toBe(true);
    });

    it('возвращают безопасные дефолтные значения при пустом сторе', () => {
      const state = useBakerySettingsStore.getState();

      expect(selectBakerySettings(state)).toBeNull();
      expect(selectIsSettingsLoading(state)).toBe(true);
      expect(selectHourlyRate(state)).toBe(400.0);
      expect(selectKitchenOverheadPercent(state)).toBe(5.0);
      expect(selectDefaultTaxRatePercent(state)).toBe(4.0);
      expect(selectDefaultMarginPercent(state)).toBe(50.0);
      expect(selectDefaultPackagingCost(state)).toBe(280.0);
      expect(selectBakeryName(state)).toBe('Моя Кондитерская');
      expect(selectEnableKeepAwake(state)).toBe(true);
    });
  });
});
