import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { all, one } from '../../backend/src/db/connection.js'
import { createDemoData } from '../../backend/src/demo-data.js'
import { credentialsFile } from '../../backend/src/lib/secrets.js'
import { newBrowser, setTime } from './helpers.js'

test('demo data: two kitchens, eight dishes, four weeks of orders, and never twice', async () => {
  // A Wednesday in the middle of a month, the worst case for the 50 orders of the Free plan.
  setTime('2026-12-30T10:00')
  expect(await createDemoData()).toBe(true)
  const count = (table) => one(`SELECT COUNT(*) AS count FROM ${table}`).count
  expect([count('kitchens'), count('dishes')]).toEqual([2, 8])
  const dates = all('SELECT DISTINCT delivery_date FROM orders ORDER BY delivery_date').map((row) => row.delivery_date)
  expect([dates[0], dates.at(-1)]).toEqual(['2026-12-03', '2027-01-01'])
  expect(all('SELECT DISTINCT status FROM orders').map((row) => row.status).sort()).toEqual(['accepted', 'cancelled', 'cooking', 'delivered', 'new', 'ready', 'rejected'])

  const saved = readFileSync(credentialsFile, 'utf8')
  const passwords = Object.fromEntries([...saved.matchAll(/Email: +(\S+)\n +Password: (\S+)/g)].map(([, email, secret]) => [email, secret]))
  expect(Object.keys(passwords).sort()).toEqual(['admin@homekitchen.test', 'ayesha@example.com', 'bilal@example.com'])
  for (const [email, secret] of Object.entries(passwords)) await newBrowser().post('/api/auth/login').send({ email, password: secret }).expect(200)

  const ayesha = newBrowser()
  await ayesha.post('/api/auth/login').send({ email: 'ayesha@example.com', password: passwords['ayesha@example.com'] })
  const { usage } = (await ayesha.get('/api/kitchen')).body
  expect(usage.orders_this_month).toBeLessThan(45)
  expect((await ayesha.get('/api/reports/weekly?week=2026-12-23')).body.totals.profit_paisa).toBeGreaterThan(0)

  const before = count('orders')
  expect(await createDemoData()).toBe(false)
  expect(count('orders')).toBe(before)
})
