import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { all, one } from '../../backend/src/db/connection.js'
import { createDemoData } from '../../backend/src/demo-data.js'
import { credentialsFile } from '../../backend/src/lib/secrets.js'
import { newBrowser, setTime } from './helpers.js'

test('demo data: four demo kitchens, twenty-eight dishes with a photo, four weeks of orders, and never twice', async () => {
  // A Wednesday in the middle of a month, the worst case for the 50 orders of the Free plan.
  setTime('2026-12-30T10:00')
  expect(await createDemoData()).toBe(true)
  const count = (table) => one(`SELECT COUNT(*) AS count FROM ${table}`).count
  expect([count('kitchens'), count('dishes')]).toEqual([4, 28])
  expect(one('SELECT COUNT(*) AS count FROM kitchens WHERE is_demo = 1').count).toBe(4)
  expect(one("SELECT COUNT(DISTINCT photo) AS count FROM dishes WHERE photo <> ''").count).toBe(20)
  const dates = all('SELECT DISTINCT delivery_date FROM orders ORDER BY delivery_date').map((row) => row.delivery_date)
  expect([dates[0], dates.at(-1)]).toEqual(['2026-12-03', '2027-01-01'])
  expect(all('SELECT DISTINCT status FROM orders').map((row) => row.status).sort()).toEqual(['accepted', 'cancelled', 'cooking', 'delivered', 'new', 'ready', 'rejected'])

  // Every dish can be ordered on one of the next seven days, so the landing page shows all of them.
  const { dishes } = (await newBrowser().get('/api/public/dishes')).body
  expect([dishes.length, dishes.every((dish) => dish.kitchen.is_demo), dishes.some((dish) => dish.popularity === 1)]).toEqual([28, true, true])

  const saved = readFileSync(credentialsFile, 'utf8')
  const passwords = Object.fromEntries([...saved.matchAll(/Email: +(\S+)\n +Password: (\S+)/g)].map(([, email, secret]) => [email, secret]))
  expect(Object.keys(passwords).sort()).toEqual(['admin@homekitchen.test', 'ayesha@example.com', 'bilal@example.com', 'hina@example.com', 'rabia@example.com', 'rider.faisalabad@homekitchen.test', 'rider.lahore@homekitchen.test', 'rider.shahkot@homekitchen.test', 'sadia@example.com'])
  for (const [email, secret] of Object.entries(passwords)) await newBrowser().post('/api/auth/login').send({ email, password: secret }).expect(200)

  const ayesha = newBrowser()
  await ayesha.post('/api/auth/login').send({ email: 'ayesha@example.com', password: passwords['ayesha@example.com'] })
  const { usage } = (await ayesha.get('/api/kitchen')).body
  expect(usage.orders_this_month).toBeLessThan(45)
  expect((await ayesha.get('/api/reports/weekly?week=2026-12-23')).body.totals.profit_paisa).toBeGreaterThan(0)

  // The customer with an account has open and finished orders, and one answer that is not read yet.
  const hina = newBrowser()
  await hina.post('/api/auth/login').send({ email: 'hina@example.com', password: passwords['hina@example.com'] })
  const home = (await hina.get('/api/customer/home')).body
  expect([home.open_orders.length > 0, home.last_orders.length]).toEqual([true, 3])
  expect((await hina.get('/api/conversations')).body).toMatchObject({ conversations: [{ kind: 'support' }, { kind: 'order' }] })
  expect((await hina.get('/api/notifications/counts')).body.messages).toBe(1)
  // The kitchen has one new order and one new message.
  expect((await ayesha.get('/api/notifications/counts')).body).toMatchObject({ notifications: 2, messages: 0 })

  const before = count('orders')
  expect(await createDemoData()).toBe(false)
  expect(count('orders')).toBe(before)
  // Four weeks of orders are a lot of work for a busy computer.
}, 20_000)
