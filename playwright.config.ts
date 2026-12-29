import { defineConfig } from '@playwright/test'

// Локальная генерация для тестов использует корень даже при заданном пути сборки Nuxt.
const basePath = process.env.PLAYWRIGHT_BASE_PATH || '/'
const baseURL = `http://127.0.0.1:4173${basePath}`

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  workers: 2,
  reporter: 'list',
  use: {
    baseURL,
    channel: 'chromium',
    viewport: { width: 1440, height: 950 },
    hasTouch: true,
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'bun e2e/serve.ts',
    env: { PLAYWRIGHT_BASE_PATH: basePath },
    url: baseURL,
    reuseExistingServer: false,
  },
})
