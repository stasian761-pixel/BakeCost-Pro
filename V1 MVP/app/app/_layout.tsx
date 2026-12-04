import '../global.css';
import { bootstrapApplication } from '@/core/bootstrap/bootstrap-service';
import { getExpoSqlite } from '@/core/database/client';
import { useBetaAccessStore } from '@/core/store/beta-access-store';
import { useOrderTemplatesStore } from '@/core/store/order-templates-store';
import { BetaAccessGate, GlobalKitchenVoiceLauncher } from '@/ui';
import { useDrizzleStudio } from 'expo-drizzle-studio-plugin';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const pathname = usePathname();

  // Подключение Drizzle Studio DevTools для визуальной инспекции БД в браузере
  useDrizzleStudio(__DEV__ && Platform.OS !== 'web' ? getExpoSqlite() : null);

  useEffect(() => {
    Promise.all([
      bootstrapApplication().then(async (bootResult) => {
        await useOrderTemplatesStore
          .getState()
          .hydrateTemplates()
          .catch((err) => {
            console.warn('Не удалось загрузить быстрые шаблоны заказов:', err);
          });
        return bootResult;
      }),
      useBetaAccessStore
        .getState()
        .refreshStatus()
        .catch((err) => {
          console.warn('Не удалось загрузить статус бета-доступа:', err);
        }),
    ])
      .then(([bootResult]) => {
        if (bootResult) {
          console.log(
            `[BakeCost Boot] Ready in ${bootResult.durationMs}ms (firstLaunch: ${bootResult.isFirstLaunch})`,
          );
        }
        setIsReady(true);
      })
      .catch((error: unknown) => {
        console.error('[BakeCost Boot Error]', error);
        setIsReady(true); // Обеспечиваем отображение UI даже при непредвиденном сбое
      });
  }, []);

  if (!isReady) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#FAF7F2',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color="#C4552D" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#FAF7F2', width: '100%', minHeight: '100%' }}>
      <StatusBar style="dark" backgroundColor="#FAF7F2" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#FAF7F2',
          },
          headerTintColor: '#34302B',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          contentStyle: {
            backgroundColor: '#FAF7F2',
          },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="dessert/[id]"
          options={{
            title: 'Карточка десерта',
            headerBackTitle: 'Назад',
          }}
        />
        <Stack.Screen
          name="quote/[orderId]"
          options={{
            title: 'Смета заказа',
            headerBackTitle: 'Назад',
          }}
        />
        <Stack.Screen
          name="pan-scaler"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
      <GlobalKitchenVoiceLauncher
        isGlobalHost
        hideTriggerButton={pathname === '/' || pathname === '/index' || pathname === '/(tabs)'}
      />
      <BetaAccessGate />
    </View>
  );
}
