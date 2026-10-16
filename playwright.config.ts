import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  retries: 0,
  timeout: 60000,
  expect: { timeout: 15000 },
  reporter: [
    ['list'],
    ['json', { outputFile: '.workbuddy/verification/browser-' + (process.env.UI_LIB ?? 'naive') + '.json' }]
  ],
  webServer: process.env.NDS_TEST_URL
    ? undefined
    : {
        command: 'node node_modules/@quasar/app-vite/bin/quasar.js dev',
        url: 'http://127.0.0.1:9527',
        reuseExistingServer: false,
        timeout: 60000
      },
  use: {
    baseURL: process.env.NDS_TEST_URL ?? 'http://127.0.0.1:9527',
    browserName: 'chromium',
    channel: process.env.NDS_TEST_CHANNEL ?? 'chrome',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  }
});
