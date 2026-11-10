import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  ssr: {
    noExternal: ['expo-sqlite', 'drizzle-orm', 'lucide-react-native'],
  },
  test: {
    globals: true,
    clearMocks: true,
    environment: 'node',
    pool: 'forks',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/__tests__/**/*.{test,spec}.{ts,tsx}'],
    server: {
      deps: {
        inline: ['expo-sqlite'],
      },
    },
    alias: {
      '@': path.resolve(__dirname, './src'),
      'react-native': path.resolve(__dirname, './src/test/mocks/react-native.ts'),
      'expo-sqlite': path.resolve(__dirname, './__mocks__/expo-sqlite.ts'),
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'react-native': path.resolve(__dirname, './src/test/mocks/react-native.ts'),
      'expo-sqlite': path.resolve(__dirname, './__mocks__/expo-sqlite.ts'),
    },
  },
});
