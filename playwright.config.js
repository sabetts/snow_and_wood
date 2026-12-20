import { defineConfig } from '@playwright/test';

// Headless Chromium doesn't need X11; drop DISPLAY so a stale/unreachable X
// server can't break ANGLE/SwiftShader initialization. Headed runs keep it.
const headed = process.argv.includes('--headed') || process.argv.includes('--ui');
const launchEnv = { ...process.env };
if (!headed) delete launchEnv.DISPLAY;

export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    screenshot: 'only-on-failure',
    trace: 'off',
    launchOptions: {
      args: ['--enable-unsafe-swiftshader'],
      env: launchEnv
    }
  },
  webServer: {
    command: 'node test/serve.mjs 4173',
    url: 'http://127.0.0.1:4173/index.html',
    reuseExistingServer: !process.env.CI,
    timeout: 15_000
  }
});
