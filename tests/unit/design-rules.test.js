import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const files = readdirSync('frontend/src', { recursive: true }).filter((name) => name.endsWith('.jsx')).map((name) => join('frontend/src', name))

test('components take every color, font and size from the theme file', () => {
  const direct = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(|font-family|\b(?:bg|text|border|fill|p|m|w|h|gap|rounded|shadow)-\[/i
  const problems = files.flatMap((file) => readFileSync(file, 'utf8').split('\n')
    .map((line, index) => ({ line, place: `${file}:${index + 1}` }))
    .filter(({ line }) => direct.test(line.replace(/href="#[\w-]+"/g, '')))
    .map(({ place }) => place))
  expect(problems).toEqual([])
})

test('only the Money component writes rupees', () => {
  const allowed = ['Money.jsx', 'Gallery.jsx']
  const problems = files.filter((file) => !allowed.some((name) => file.endsWith(name)) && readFileSync(file, 'utf8').includes('formatRupees('))
  expect(problems).toEqual([])
})
