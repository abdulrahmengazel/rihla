import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['unit/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.d.ts'],
      reporter: ['text', 'json-summary', 'html'],
      reportsDirectory: 'coverage',
      // Vitest-only baseline; raise as coverage grows, never hide uncovered files.
      thresholds: {
        lines: 5.06,
        statements: 1.89,
        branches: 1.25,
        functions: 0.86,
      },
    },
  },
});
