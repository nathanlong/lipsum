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
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        permissions: ['clipboard-read', 'clipboard-write'],
      },
    },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/lipsum/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
