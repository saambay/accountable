import { defineConfig } from '@playwright/test'
import { useTemporaryDatabase } from './e2e/temporary-database'

useTemporaryDatabase()

// Not the app's own ports, so the tests can run while the app is open.
const API_PORT = '8100'
const WEB_PORT = '5273'

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  // GitHub Actions sets CI, and uploads the HTML report if a run fails.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: 'chrome',
    viewport: { width: 1280, height: 800 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node scripts/dev.mjs',
    url: `http://localhost:${WEB_PORT}`,
    env: { ACCOUNTABLE_API_PORT: API_PORT, ACCOUNTABLE_WEB_PORT: WEB_PORT },
    reuseExistingServer: false,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
  },
})
