import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import type React from 'react';
import { useEffect } from 'react';
import { Platform, StatusBar, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export interface KitchenScreenProps {
  children: React.ReactNode;
  keepAwake?: boolean;
  className?: string;
  testID?: string;
  showOrbs?: boolean;
}

export const KitchenScreen: React.FC<KitchenScreenProps> = ({
  children,
  keepAwake = true,
  className = '',
  testID,
  showOrbs = true,
}) => {
  useEffect(() => {
    // В веб-браузерах navigator.wakeLock может конфликтовать или вызывать ошибки видимости вкладки.
    // Активируем Keep-Awake только на мобильных устройствах кухни.
    if (keepAwake && Platform.OS !== 'web') {
      activateKeepAwakeAsync('KITCHEN_ACTIVE_SCREEN').catch(() => {
        // Safe fallback in environments where keep-awake is unsupported or page not visible
      });
      return () => {
        deactivateKeepAwake('KITCHEN_ACTIVE_SCREEN').catch(() => {
          // Safe fallback
        });
      };
    }
  }, [keepAwake]);

  return (
    <View
      style={{
        flex: 1,
        width: '100%',
        minHeight: '100%',
        backgroundColor: '#FAF7F2',
      }}
    >
      <SafeAreaView
        testID={testID}
        className={`flex-1 bg-background bg-kitchen-bg ${className}`}
        edges={['top', 'left', 'right']}
        style={{ flex: 1, backgroundColor: '#FAF7F2', width: '100%' }}
      >
        <StatusBar barStyle="dark-content" backgroundColor="#FAF7F2" />

        {/* 2.2. Фоновые эмиттеры света (Ambient Glow Orbs) из Design/Readme.md */}
        {showOrbs && (
          <View
            testID="ambient-glow-orbs"
            className="absolute inset-0 overflow-hidden"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              overflow: 'hidden',
              pointerEvents: 'none',
            }}
          >
            {/* Сфера 1 (Вверху слева, теплый абрикос): w-72 h-72 rounded-full bg-secondary/50 blur-3xl -top-24 -left-24 */}
            <View
              className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-secondary/50 blur-3xl"
              style={{
                position: 'absolute',
                top: -96,
                left: -96,
                width: 288,
                height: 288,
                borderRadius: 9999,
                backgroundColor: 'rgba(232, 203, 181, 0.55)',
                filter: 'blur(60px)',
              }}
            />
            {/* Сфера 2 (Справа по центру, шалфей/мята): w-80 h-80 rounded-full bg-accent/55 blur-3xl top-52 -right-28 */}
            <View
              className="absolute top-52 -right-28 w-80 h-80 rounded-full bg-accent/55 blur-3xl"
              style={{
                position: 'absolute',
                top: 208,
                right: -112,
                width: 320,
                height: 320,
                borderRadius: 9999,
                backgroundColor: 'rgba(202, 230, 207, 0.55)',
                filter: 'blur(70px)',
              }}
            />
            {/* Сфера 3 (Внизу слева, теплая карамель): w-64 h-64 rounded-full bg-primary/10 blur-3xl bottom-20 left-20 */}
            <View
              className="absolute bottom-20 left-20 w-64 h-64 rounded-full bg-primary/10 blur-3xl"
              style={{
                position: 'absolute',
                bottom: 80,
                left: 80,
                width: 256,
                height: 256,
                borderRadius: 9999,
                backgroundColor: 'rgba(196, 85, 45, 0.12)',
                filter: 'blur(60px)',
              }}
            />
          </View>
        )}

        {/* Адаптивный контейнер: центрирование на широких мониторах без белых полос */}
        <View className="flex-1 w-full max-w-2xl mx-auto px-4 py-2" style={{ width: '100%' }}>
          {children}
        </View>
      </SafeAreaView>
    </View>
  );
};
