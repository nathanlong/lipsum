import { defineConfig, devices } from '@playwright/test';

/**
 * E2E runs against `vite preview` (the production build, real base path).
 * Only Chromium can read the clipboard in tests; Firefox and WebKit assert
 * the confirmation UI instead (spec/architecture.md → Scripts).
 */
const PORT = 4173;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/lipsum/`,
    trace: 'retain-on-failure',
    // A service worker would serve cached files and outlive page.route(); only
    // e2e/pwa.spec.ts turns it on.
    serviceWorkers: 'block',
  },
  projects: [
    // Desktop: mouse and keyboard.
    {
      name: 'chromium',
      testIgnore: /touch\.spec/,
      use: {
        ...devices['Desktop Chrome'],
        permissions: ['clipboard-read', 'clipboard-write'],
      },
    },
    { name: 'firefox', testIgnore: /touch\.spec/, use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testIgnore: /touch\.spec/, use: { ...devices['Desktop Safari'] } },
    // Touch: phones (hasTouch, coarse pointer). The smallest supported size is the iPhone SE.
    {
      name: 'touch-chromium',
      testMatch: /(touch|a11y)\.spec/,
      use: { ...devices['Pixel 7'], permissions: ['clipboard-read', 'clipboard-write'] },
    },
    {
      name: 'touch-webkit',
      testMatch: /(touch|a11y)\.spec/,
      use: { ...devices['iPhone SE'] },
    },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/lipsum/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
