import { defineConfig, devices } from '@playwright/test'

const CHAT = 'http://localhost:3011'
const HOST = 'http://localhost:3111'

/**
 * The built chat inside a page of another origin, the way the web apps load it. The API is answered
 * by the tests, so neither a backend nor a web app is needed. Build the chat first.
 */
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.e2e-spec.ts',
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { ...devices['Desktop Chrome'], baseURL: HOST, trace: 'on-first-retry' },
  webServer: [
    { command: 'pnpm start', url: `${CHAT}/mfecp/manifest.json` },
    { command: 'pnpm exec vite dev tests/e2e/host --port 3111 --strictPort', url: HOST },
  ],
})
