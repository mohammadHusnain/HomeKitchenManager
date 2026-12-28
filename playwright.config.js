import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

// Every run gets new databases with demo data, so the real one is never touched.
process.env.E2E_DATA_DIR ??= mkdtempSync(join(tmpdir(), 'kitchen-e2e-'))

export const computer = { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } }
export const phone = { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } }

/** Only the screens after --project need a server. Without --project it is all of them. */
function needed(screens) {
  const asked = process.argv.filter((word, index, all) => all[index - 1] === '--project')
  const chosen = screens.filter((screen) => asked.includes(screen.name))
  return chosen.length ? chosen : screens
}

/** Each screen has its own server and database, so they can run at the same time. */
export const configFor = (screens) => defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  timeout: 20_000,
  expect: { timeout: 5_000 },
  reporter: [['list']],
  use: { trace: 'retain-on-failure' },
  projects: screens.map(({ name, port, use }) => ({ name, use: { ...use, baseURL: `http://localhost:${port}` } })),
  webServer: needed(screens).map(({ name, port }) => ({
    command: 'npm run demo-data && node --disable-warning=ExperimentalWarning tests/e2e/server.js',
    url: `http://localhost:${port}/api/health`,
    env: { PORT: String(port), DATA_DIR: join(process.env.E2E_DATA_DIR, name) },
  })),
})

export default configFor([
  { name: 'computer', port: 3101, use: computer },
  { name: 'phone', port: 3102, use: phone },
])
