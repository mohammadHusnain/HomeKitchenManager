import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

// Stage 4 only: with E2E_SAMPLE the pages run on sample data, without the backend.
const isSample = Boolean(process.env.E2E_SAMPLE)
const port = isSample ? 5181 : 3100
// Every run gets its own empty database, so the real one is never touched.
process.env.E2E_DATA_DIR ??= mkdtempSync(join(tmpdir(), 'kitchen-e2e-'))
// Set CHROMIUM_PATH to use a Chromium that is already on the computer.
const chromium = process.env.CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } } : {}

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  timeout: 20_000,
  expect: { timeout: 5_000 },
  reporter: [['list']],
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, ...chromium } },
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 }, ...chromium } },
  ],
  webServer: isSample ? { command: 'npx vite --port 5181', cwd: 'frontend', env: { VITE_USE_FIXTURES: 'true' }, url: `http://localhost:${port}`, reuseExistingServer: true } : {
    command: 'npm start',
    url: `http://localhost:${port}/api/health`,
    env: { PORT: String(port), DATA_DIR: process.env.E2E_DATA_DIR },
  },
})
