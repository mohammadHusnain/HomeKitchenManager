// Stage 4 used sample data inside the pages. This check fails if any of it returns.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const folders = ['frontend/src', 'frontend/scripts', 'backend/src', 'shared']
const files = [
  'frontend/vite.config.js', 'playwright.config.js', 'package.json', 'frontend/package.json',
  ...folders.flatMap((folder) => readdirSync(folder, { recursive: true }).filter((name) => /\.(jsx?|css|json)$/.test(name)).map((name) => join(folder, name))),
]

test('no page can use sample data instead of the backend', () => {
  expect(existsSync('frontend/src/fixtures')).toBe(false)
  const traces = /fixtures|VITE_USE_FIXTURES|sample-label|sampleApi|sample-mode|E2E_SAMPLE/i
  expect(files.filter((file) => traces.test(readFileSync(file, 'utf8')))).toEqual([])
})

test('only lib/api.js talks to the backend', () => {
  expect(files.filter((file) => file.startsWith(join('frontend', 'src')) && /\bfetch\(|XMLHttpRequest|axios/.test(readFileSync(file, 'utf8')))).toEqual([join('frontend', 'src', 'lib', 'api.js')])
})
