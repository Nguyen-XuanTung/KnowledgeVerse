import { defineConfig, devices } from '@playwright/test';

const externalPreview = process.env.E2E_BASE_URL;
if (externalPreview) {
  const url = new URL(externalPreview);
  if (url.protocol !== 'http:' || !['127.0.0.1', '[::1]'].includes(url.hostname) || url.username || url.password) {
    throw new Error('E2E_BASE_URL must be an HTTP loopback address for an isolated test server.');
  }
}

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  workers: 4,
  expect: { timeout: 10000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: externalPreview || 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  webServer: externalPreview
    ? undefined
    : {
        command: 'npm run preview -- --port 4173 --host 127.0.0.1',
        url: 'http://127.0.0.1:4173',
        reuseExistingServer: false,
        timeout: 120000,
      },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox-desktop', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit-mobile', use: { ...devices['iPhone 13'] } },
  ],
});
