import { db, expoSqlite } from '@/core/database/client';
import { bootstrapDatabase } from '@/core/database/migrator';
import { bakerySettings } from '@/core/database/schema';
import { seedPantryAutumn2026 } from '@/core/database/seed-pantry';
import { useBakerySettingsStore } from '@/core/store/settings-store';
import { eq } from 'drizzle-orm';
import { Platform } from 'react-native';

export interface BootstrapResult {
  isFirstLaunch: boolean;
  durationMs: number;
}

/**
 * Сервис холодного старта приложения (Cold Boot Lifecycle, VF-001 & VF-002):
 * 1. Проверяет PRAGMA user_version в локальной SQLite.
 * 2. При первом старте (user_version === 0) инициализирует 8 таблиц V1 MVP и синглтон настроек.
 * 3. Сеет 30 базовых ингредиентов осени 2026 года (isCustom = false).
 * 4. Повышает PRAGMA user_version до 1.
 * 5. Загружает запись bakery_settings (с аварийным восстановлением при отсутствии).
 * 6. Гидратирует Zustand-стор настроек кондитерской.
 * 7. Измеряет время выполнения (целевой норматив <= 300 мс).
 */
export async function bootstrapApplication(): Promise<BootstrapResult> {
  const startTime = Date.now();

  // Для веб-браузера (где нативный C-SQLite недоступен) проверяем и гидратируем настройки из localStorage
  if (Platform.OS === 'web') {
    let savedSettings: typeof bakerySettings.$inferSelect | null = null;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem('bakecost_bakery_settings');
        if (raw) {
          savedSettings = JSON.parse(raw);
        }
      } catch (err) {
        console.warn('Не удалось загрузить настройки из localStorage:', err);
      }
    }

    const settingsToApply = savedSettings ?? {
      id: 'default',
      userId: 'local_user',
      chefName: 'Шеф-кондитер',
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
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    useBakerySettingsStore.getState().setSettings(settingsToApply);

    if (!savedSettings && typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem('bakecost_bakery_settings', JSON.stringify(settingsToApply));
      } catch {
        // ignore
      }
    }

    return { isFirstLaunch: !savedSettings, durationMs: Date.now() - startTime };
  }

  // 1. Проверяем системную версию схемы базы данных
  let userVersion = 0;
  try {
    const versionRow = await expoSqlite.getFirstAsync<{ user_version: number }>(
      'PRAGMA user_version;',
    );
    userVersion = versionRow?.user_version ?? 0;
  } catch {
    userVersion = 0;
  }

  const isFirstLaunch = userVersion === 0;

  if (isFirstLaunch) {
    // 2. Инициализация всех 8 таблиц и синглтона настроек
    await bootstrapDatabase(expoSqlite, db);

    // 3. Посев 30 базовых кондитерских позиций сырья осени 2026 (VF-002)
    await seedPantryAutumn2026(db);

    // 4. Установка версии схемы для предотвращения повторной инициализации
    expoSqlite.execSync('PRAGMA user_version = 1;');
  }

  // 5. Загрузка настроек кондитерской из базы данных
  let currentSettings = db
    .select()
    .from(bakerySettings)
    .where(eq(bakerySettings.id, 'default'))
    .get();

  // Аварийное восстановление, если запись отсутствует (например, случайное удаление)
  if (!currentSettings) {
    db.insert(bakerySettings)
      .values({
        id: 'default',
        userId: 'local_user',
        bakeryName: 'Моя Кондитерская',
        laborHourlyRateRub: 400.0,
        kitchenOverheadPercent: 5.0,
        defaultTaxRatePercent: 4.0,
        defaultMarginPercent: 50.0,
        defaultPackagingCostRub: 280.0,
        currency: 'RUB',
        enableKeepAwake: true,
      })
      .run();

    currentSettings = db
      .select()
      .from(bakerySettings)
      .where(eq(bakerySettings.id, 'default'))
      .get();
  }

  // 6. Синхронная гидратация Zustand-стора
  if (currentSettings) {
    useBakerySettingsStore.getState().setSettings(currentSettings);
  }

  const durationMs = Date.now() - startTime;
  return { isFirstLaunch, durationMs };
}
