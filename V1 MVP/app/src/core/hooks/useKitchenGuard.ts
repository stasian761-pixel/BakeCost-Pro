import { selectEnableKeepAwake, useBakerySettingsStore } from '@/core/store/settings-store';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus, Platform } from 'react-native';

export const KITCHEN_GUARD_TAG = 'KITCHEN_ACTIVE_SCREEN';

/**
 * Хук удержания экрана включенным (Wake Lock) на кухонных экранах:
 * - Активируется только при isProductionScreen=true и включенной настройке enableKeepAwake
 * - Автоматически снимает блокировку при уходе приложения в фон (background/inactive) для сбережения аккумулятора
 * - Возобновляет удержание экрана при возврате в активный режим (foreground)
 * - Безопасен для Web-окружения
 */
export function useKitchenGuard(isProductionScreen = true): {
  isKeepAwakeActive: boolean;
  tag: string;
} {
  const isEnabledInSettings = useBakerySettingsStore(selectEnableKeepAwake);
  const appStateRef = useRef<AppStateStatus>(AppState?.currentState ?? 'active');
  const shouldKeepAwake = isProductionScreen && isEnabledInSettings && Platform.OS !== 'web';

  useEffect(() => {
    if (!shouldKeepAwake) {
      if (Platform.OS !== 'web') {
        try {
          deactivateKeepAwake(KITCHEN_GUARD_TAG);
        } catch {}
      }
      return;
    }

    // Активация удержания экрана
    activateKeepAwakeAsync(KITCHEN_GUARD_TAG).catch((err) => {
      console.warn('[useKitchenGuard] Не удалось включить Keep-Awake:', err);
    });

    const subscription = AppState?.addEventListener
      ? AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
          const wasBackground = Boolean(appStateRef.current?.match(/inactive|background/));
          const isForeground = nextAppState === 'active';

          if (wasBackground && isForeground && shouldKeepAwake) {
            activateKeepAwakeAsync(KITCHEN_GUARD_TAG).catch(() => {});
          } else if (nextAppState.match(/inactive|background/)) {
            try {
              deactivateKeepAwake(KITCHEN_GUARD_TAG);
            } catch {}
          }
          appStateRef.current = nextAppState;
        })
      : { remove: () => {} };

    return () => {
      subscription.remove();
      if (Platform.OS !== 'web') {
        try {
          deactivateKeepAwake(KITCHEN_GUARD_TAG);
        } catch {}
      }
    };
  }, [shouldKeepAwake]);

  return {
    isKeepAwakeActive: shouldKeepAwake,
    tag: KITCHEN_GUARD_TAG,
  };
}
