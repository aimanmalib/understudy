// End-to-end checks against the local server (default) or the live site: BASE_URL=https://understudy.sasateguh.com npx playwright test
import { defineConfig, devices } from '@playwright/test';

const live = process.env.BASE_URL;
const port = Number(process.env.PORT || 4041);

export default defineConfig({
  testDir: 'test/e2e',
  timeout: 45_000,
  fullyParallel: false,
  workers: 2,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: live || `http://localhost:${port}`, trace: 'off' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 900 } } },
    { name: 'iphone-webkit', use: { ...devices['iPhone 13'] } },
  ],
  webServer: live ? undefined : { command: `node server.js`, env: { PORT: String(port), CALLBOARD_GAP_MS: '0' }, port, reuseExistingServer: false, timeout: 15_000 },
});
