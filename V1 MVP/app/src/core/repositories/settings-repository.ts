import { db } from '@/core/database/client';
import { bakerySettings } from '@/core/database/schema';
import { type BakerySettingsRecord, useBakerySettingsStore } from '@/core/store/settings-store';
import dayjs from 'dayjs';
import { eq } from 'drizzle-orm';
import { Platform } from 'react-native';

/**
 * Получить текущие настройки кондитерской из SQLite.
 */
export async function getBakerySettings(): Promise<BakerySettingsRecord> {
  if (Platform.OS === 'web') {
    const current = useBakerySettingsStore.getState().settings;
    if (current) return current;
  }

  const existing = db.select().from(bakerySettings).where(eq(bakerySettings.id, 'default')).get();

  if (existing) {
    useBakerySettingsStore.getState().setSettings(existing);
    return existing;
  }

  const now = dayjs().toISOString();
  const defaultRecord: BakerySettingsRecord = {
    id: 'default',
    userId: 'local_user',
    chefName: 'Анна Воронцова',
    bakeryName: 'Моя Кондитерская',
    laborHourlyRateRub: 400.0,
    kitchenOverheadPercent: 5.0,
    defaultTaxRatePercent: 4.0,
    defaultMarginPercent: 50.0,
    defaultPackagingCostRub: 280.0,
    sbpPhone: null,
    sbpBankName: null,
    sbpRecipientName: null,
    bankAccount: null,
    bankBic: null,
    sbpPaymentUrl: null,
    currency: 'RUB',
    enableKeepAwake: true,
    createdAt: now,
    updatedAt: now,
  };

  if (Platform.OS !== 'web') {
    db.insert(bakerySettings).values(defaultRecord).run();
  }

  useBakerySettingsStore.getState().setSettings(defaultRecord);
  return defaultRecord;
}

/**
 * Обновить настройки кондитерской в локальной SQLite и синхронизировать Zustand-стор (VF-001 & VF-006).
 */
export async function updateBakerySettings(
  partial: Partial<Omit<BakerySettingsRecord, 'id' | 'userId' | 'createdAt'>>,
): Promise<BakerySettingsRecord> {
  const now = dayjs().toISOString();

  if (Platform.OS !== 'web') {
    db.update(bakerySettings)
      .set({
        ...partial,
        updatedAt: now,
      })
      .where(eq(bakerySettings.id, 'default'))
      .run();
  }

  useBakerySettingsStore.getState().updateSettings({
    ...partial,
    updatedAt: now,
  });

  const updated = useBakerySettingsStore.getState().settings;
  if (!updated) {
    throw new Error('Не удалось получить обновленные настройки кондитерской');
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem('bakecost_bakery_settings', JSON.stringify(updated));
    } catch (err) {
      console.warn('Не удалось сохранить настройки в localStorage:', err);
    }
  }

  return updated;
}
