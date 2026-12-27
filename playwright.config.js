import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

// Every run gets new databases with demo data, so the real one is never touched.
process.env.E2E_DATA_DIR ??= mkdtempSync(join(tmpdir(), 'kitchen-e2e-'))
// Set CHROMIUM_PATH to use a Chromium that is already on the computer.
const chromium = process.env.CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } } : {}

export const computer = { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, ...chromium }
export const phone = { ...devices['Pixel 7'], viewport: { width: 360, height: 740 }, ...chromium }

/** Each screen has its own server and database, so they can run at the same time. */
export const configFor = (screens) => defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  timeout: 20_000,
  expect: { timeout: 5_000 },
  reporter: [['list']],
  use: { trace: 'retain-on-failure' },
  projects: screens.map(({ name, port, use }) => ({ name, use: { ...use, baseURL: `http://localhost:${port}` } })),
  webServer: screens.map(({ name, port }) => ({
    command: 'npm run demo-data && node --disable-warning=ExperimentalWarning tests/e2e/server.js',
    url: `http://localhost:${port}/api/health`,
    env: { PORT: String(port), DATA_DIR: join(process.env.E2E_DATA_DIR, name) },
  })),
})

export default configFor([
  { name: 'computer', port: 3101, use: computer },
  { name: 'phone', port: 3102, use: phone },
])
