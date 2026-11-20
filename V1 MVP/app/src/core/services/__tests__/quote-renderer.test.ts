import {
  cleanupOldQuoteCacheFiles,
  exportQuoteImageAndShare,
} from '@/core/services/quote-renderer';
import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import type React from 'react';
import { Share, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('quote-renderer service (VF-009)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('exportQuoteImageAndShare', () => {
    it('выбрасывает ошибку, если viewRef не примонтирован', async () => {
      const emptyRef = { current: null } as React.RefObject<View | null>;

      await expect(
        exportQuoteImageAndShare({
          viewRef: emptyRef,
          orderNumber: 'ORD-042',
          clientName: 'Анна',
        }),
      ).rejects.toThrow('Компонент сметы не примонтирован в DOM');
    });

    it('успешно рендерит 1080x1350 PNG, очищает EXIF и вызывает системный Sharing', async () => {
      const mockView = {} as View;
      const validRef = { current: mockView } as React.RefObject<View | null>;

      vi.mocked(captureRef).mockResolvedValueOnce('file:///tmp/quote-1080.png');
      vi.mocked(ImageManipulator.manipulateAsync).mockResolvedValueOnce({
        uri: 'file:///tmp/quote-sanitized.png',
        width: 1080,
        height: 1350,
      });
      vi.mocked(Sharing.isAvailableAsync).mockResolvedValueOnce(true);

      const result = await exportQuoteImageAndShare({
        viewRef: validRef,
        orderNumber: 'ORD-042',
        clientName: 'Екатерина',
        shareMessageText: 'Спецификация заказа',
      });

      expect(captureRef).toHaveBeenCalledWith(
        validRef,
        expect.objectContaining({
          format: 'png',
          quality: 1.0,
          width: 1080,
          height: 1350,
        }),
      );

      expect(ImageManipulator.manipulateAsync).toHaveBeenCalledWith(
        'file:///tmp/quote-1080.png',
        [],
        expect.objectContaining({
          compress: 0.95,
          format: 'png',
        }),
      );

      expect(Sharing.shareAsync).toHaveBeenCalledWith(
        'file:///tmp/quote-sanitized.png',
        expect.objectContaining({
          mimeType: 'image/png',
          dialogTitle: 'Смета заказа #ORD-042 для Екатерина',
        }),
      );

      expect(result.fileUri).toBe('file:///tmp/quote-sanitized.png');
      expect(result.sharedSuccessfully).toBe(true);
      expect(result.renderTimeMs).toBeLessThan(300);
    });

    it('срабатывает OOM-fallback (864x1080 px) при ошибке рендера в максимальном разрешении', async () => {
      const mockView = {} as View;
      const validRef = { current: mockView } as React.RefObject<View | null>;

      // Первый вызов падает с OOM
      vi.mocked(captureRef)
        .mockRejectedValueOnce(new Error('Out of memory'))
        .mockResolvedValueOnce('file:///tmp/quote-864.png');

      vi.mocked(ImageManipulator.manipulateAsync).mockResolvedValueOnce({
        uri: 'file:///tmp/quote-864-sanitized.png',
        width: 864,
        height: 1080,
      });
      vi.mocked(Sharing.isAvailableAsync).mockResolvedValueOnce(true);

      const result = await exportQuoteImageAndShare({
        viewRef: validRef,
        orderNumber: 'ORD-099',
        clientName: 'Михаил',
      });

      expect(captureRef).toHaveBeenCalledTimes(2);
      expect(captureRef).toHaveBeenLastCalledWith(
        validRef,
        expect.objectContaining({
          format: 'png',
          quality: 0.9,
          width: 864,
          height: 1080,
        }),
      );
      expect(result.fileUri).toBe('file:///tmp/quote-864-sanitized.png');
      expect(result.sharedSuccessfully).toBe(true);
    });

    it('использует Share.share в качестве фоллбэка, если Sharing недоступен', async () => {
      const mockView = {} as View;
      const validRef = { current: mockView } as React.RefObject<View | null>;

      vi.mocked(captureRef).mockResolvedValueOnce('file:///tmp/quote-capture.png');
      vi.mocked(Sharing.isAvailableAsync).mockResolvedValueOnce(false);
      const shareSpy = vi.spyOn(Share, 'share').mockResolvedValueOnce({ action: 'sharedAction' });

      const result = await exportQuoteImageAndShare({
        viewRef: validRef,
        orderNumber: 'ORD-100',
        clientName: 'Ольга',
        shareMessageText: 'Текст сметы для мессенджера',
      });

      expect(shareSpy).toHaveBeenCalledWith({
        title: 'Смета заказа #ORD-100',
        message: 'Текст сметы для мессенджера',
      });
      expect(result.sharedSuccessfully).toBe(true);
    });
  });

  describe('cleanupOldQuoteCacheFiles', () => {
    it('удаляет файлы снимков старше 24 часов и сохраняет свежие', async () => {
      const now = Date.now();
      const twoDaysAgoSec = (now - 48 * 60 * 60 * 1000) / 1000;
      const oneHourAgoSec = (now - 1 * 60 * 60 * 1000) / 1000;

      vi.mocked(FileSystem.readDirectoryAsync).mockResolvedValueOnce([
        'ReactNative-snapshot-old.png',
        'ImageManipulator-fresh.png',
        'quote-old.png',
        'unrelated-file.txt',
      ]);

      vi.mocked(FileSystem.getInfoAsync).mockImplementation(async (filePath) => {
        if (filePath.includes('old')) {
          return {
            exists: true,
            isDirectory: false,
            uri: filePath,
            size: 1024,
            modificationTime: twoDaysAgoSec,
          };
        }
        return {
          exists: true,
          isDirectory: false,
          uri: filePath,
          size: 1024,
          modificationTime: oneHourAgoSec,
        };
      });

      const deletedCount = await cleanupOldQuoteCacheFiles();

      expect(deletedCount).toBe(2);
      expect(FileSystem.deleteAsync).toHaveBeenCalledTimes(2);
      expect(FileSystem.deleteAsync).toHaveBeenCalledWith(
        'file:///tmp/cache/ReactNative-snapshot-old.png',
        { idempotent: true },
      );
      expect(FileSystem.deleteAsync).toHaveBeenCalledWith('file:///tmp/cache/quote-old.png', {
        idempotent: true,
      });
    });

    it('возвращает 0, если кэш-директория пуста или недоступна', async () => {
      vi.mocked(FileSystem.readDirectoryAsync).mockRejectedValueOnce(
        new Error('Directory not found'),
      );

      const deletedCount = await cleanupOldQuoteCacheFiles();
      expect(deletedCount).toBe(0);
    });
  });
});
