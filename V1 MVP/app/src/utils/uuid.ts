/**
 * Универсальный генератор UUID v4, совместимый со всеми средами исполнения:
 * React Native (Hermes на Android/iOS), Node.js (Vitest) и Web (браузеры).
 * Не падает с ошибкой в среде Hermes, где глобальный crypto.randomUUID() отсутствует.
 */
export function generateUUID(): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    try {
      return globalThis.crypto.randomUUID();
    } catch {
      // Fallback к RFC4122 v4
    }
  }

  // RFC4122 v4 генератор
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
