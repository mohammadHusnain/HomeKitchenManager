// Runs before every test file. Each file gets its own empty data folder, so no test can touch real data.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll } from 'vitest'

const folder = mkdtempSync(join(tmpdir(), 'kitchen-test-'))
process.env.DATA_DIR = folder

afterAll(() => rmSync(folder, { recursive: true, force: true, maxRetries: 5 }))
