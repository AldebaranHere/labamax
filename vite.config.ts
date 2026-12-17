import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cloudflare } from '@cloudflare/vite-plugin';

const isVitest = Boolean(globalThis.process?.env?.VITEST);

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    ...(!isVitest ? [cloudflare()] : []),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          recharts: ['recharts'],
          'lucide-react': ['lucide-react'],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/__tests__/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx',
        'src/vite-env.d.ts',
        'src/lib/core/types.ts',
        'src/**/__tests__/**',
      ],
      thresholds: {
        lines: 92,
        statements: 92,
        branches: 80,
        functions: 70,
      },
    },
  },
});
