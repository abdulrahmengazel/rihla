import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './design-preview',
  testMatch: '**/*.spec.ts',
  timeout: 30000,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4181', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4181 --strictPort',
    url: 'http://127.0.0.1:4181/design-preview/',
    reuseExistingServer: !process.env.CI,
  },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/d1' }]],
});
