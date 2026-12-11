import tseslint from 'typescript-eslint';

// Adopt strict rules incrementally. Existing feature code is inventoried, not
// silently fixed or exempted from TypeScript/build/regression checks.
export default [
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: ['src/shared/**/*.ts', 'unit/**/*.ts'],
  })),
];
