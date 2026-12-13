import { defineConfig, devices } from '@playwright/test';

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/kata_test?schema=public';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 45_000,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npm run start --workspace=backend',
      cwd: '..',
      url: 'http://127.0.0.1:4000/api/health',
      reuseExistingServer: false,
      timeout: 60_000,
      stdout: 'pipe',
      stderr: 'pipe',
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: '4000',
        LOG_LEVEL: 'warn',
        DATABASE_URL: TEST_DATABASE_URL,
        JWT_SECRET: 'e2e-jwt-secret-key-with-at-least-32-characters',
        JWT_EXPIRES_IN: '1d',
        CORS_ORIGIN: 'http://127.0.0.1:5173',
      },
    },
    {
      command: 'npx --workspace=frontend vite --host 127.0.0.1 --port 5173',
      cwd: '..',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: false,
      timeout: 60_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
});
