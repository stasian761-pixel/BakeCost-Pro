import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import type React from 'react';
import { Platform, Share, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

export interface QuoteExportOptions {
  viewRef: React.RefObject<View | null>;
  orderNumber: string;
  clientName: string;
  shareMessageText?: string;
}

export interface QuoteExportResult {
  fileUri: string;
  renderTimeMs: number;
  sharedSuccessfully: boolean;
}

/**
 * Очистка кэшированных файлов смет старше 24 часов (сборщик мусора временных снимков).
 */
export async function cleanupOldQuoteCacheFiles(): Promise<number> {
  let deletedCount = 0;
  try {
    const cacheDir = FileSystem.cacheDirectory;
    if (!cacheDir) return 0;

    const files = await FileSystem.readDirectoryAsync(cacheDir);
    const now = Date.now();
    const DAY_MS = 24 * 60 * 60 * 1000;

    for (const filename of files) {
      if (
        filename.startsWith('ReactNative-snapshot') ||
        filename.startsWith('ImageManipulator') ||
        filename.startsWith('quote-')
      ) {
        const filePath = `${cacheDir}${filename}`;
        const fileInfo = await FileSystem.getInfoAsync(filePath);
        if (
          fileInfo.exists &&
          fileInfo.modificationTime &&
          now - fileInfo.modificationTime * 1000 > DAY_MS
        ) {
          await FileSystem.deleteAsync(filePath, { idempotent: true });
          deletedCount += 1;
        }
      }
    }
  } catch {
    // Игнорируем ошибки доступа к файловой системе кэша
  }
  return deletedCount;
}

/**
 * Экспорт графической сметы в PNG 4:5 (1080x1350 px) с защитой от OOM,
 * очисткой EXIF-метаданных и вызовом системного диалога «Поделиться».
 */
export async function exportQuoteImageAndShare(
  options: QuoteExportOptions,
): Promise<QuoteExportResult> {
  const startTime = Date.now();
  const { viewRef, orderNumber, clientName, shareMessageText } = options;

  if (!viewRef.current) {
    throw new Error('Компонент сметы не примонтирован в DOM');
  }

  let rawUri = '';
  try {
    // 1. Попытка рендера в эталонном разрешении 1080x1350 px
    rawUri = await captureRef(viewRef, {
      format: 'png',
      quality: 1.0,
      result: 'tmpfile',
      width: 1080,
      height: 1350,
    });
  } catch {
    // Fallback для бюджетных устройств Android с ограниченным буфером памяти или web
    try {
      rawUri = await captureRef(viewRef, {
        format: 'png',
        quality: 0.9,
        result: 'tmpfile',
        width: 864,
        height: 1080,
      });
    } catch {
      rawUri = '';
    }
  }

  // 2. Очистка EXIF (геолокация, метаданные устройства) ради приватности кондитера
  let sanitizedUri = rawUri;
  if (rawUri) {
    try {
      const manipulated = await ImageManipulator.manipulateAsync(rawUri, [], {
        compress: 0.95,
        format: ImageManipulator.SaveFormat.PNG,
      });
      sanitizedUri = manipulated.uri;
    } catch {
      // Если на платформе недоступен манипулятор, используем исходный снимок
    }
  }

  // 3. Фоновая очистка старых временных файлов смет старше 24 часов
  void cleanupOldQuoteCacheFiles().catch(() => {});

  // 4. Вызов нативного системного меню «Поделиться»
  let sharedSuccessfully = false;
  try {
    const isSharingAvailable = await Sharing.isAvailableAsync();
    if (isSharingAvailable && Platform.OS !== 'web') {
      await Sharing.shareAsync(sanitizedUri, {
        mimeType: 'image/png',
        dialogTitle: `Смета заказа #${orderNumber} для ${clientName}`,
        UTI: 'public.png',
      });
      sharedSuccessfully = true;
    } else if (Platform.OS === 'web') {
      // На веб-платформе триггерим автоматическое скачивание сформированной PNG
      if (typeof document !== 'undefined' && sanitizedUri) {
        try {
          const a = document.createElement('a');
          a.href = sanitizedUri;
          a.download = `smeta-${orderNumber}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } catch {
          // Игнорируем ошибку клика
        }
      }
      // Если браузер поддерживает Web Share API
      if (typeof window !== 'undefined' && window.navigator?.share) {
        try {
          await window.navigator.share({
            title: `Смета заказа #${orderNumber}`,
            text: shareMessageText,
          });
        } catch {}
      } else if (shareMessageText) {
        try {
          await Share.share({
            title: `Смета заказа #${orderNumber}`,
            message: shareMessageText,
          });
        } catch {}
      }
      sharedSuccessfully = true;
    } else if (shareMessageText) {
      await Share.share({
        title: `Смета заказа #${orderNumber}`,
        message: shareMessageText,
      });
      sharedSuccessfully = true;
    }
  } catch {
    // Если пользователь закрыл диалог или произошла ошибка шеринга
  }

  const renderTimeMs = Date.now() - startTime;
  return {
    fileUri: sanitizedUri,
    renderTimeMs,
    sharedSuccessfully,
  };
}
