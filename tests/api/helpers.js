import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, expect } from 'vitest'
import { createApp } from '../../backend/src/app.js'
import { config } from '../../backend/src/config.js'
import { closeDatabase, run } from '../../backend/src/db/connection.js'
import { clock } from '../../backend/src/lib/clock.js'
import { outbox } from '../../backend/src/lib/mail.js'
import { attachLive } from '../../backend/src/live/server.js'
import { findRiderOfCity } from '../../backend/src/db/riders.js'
import { hashPassword } from '../../backend/src/services/accounts.js'
import { ensureRiders } from '../../backend/src/services/riders.js'

export const password = 'a long sentence'

/** Travels to a moment, written in Pakistan time, such as setTime('2026-12-28T09:00'). */
export const setTime = (moment) => { clock.now = () => new Date(`${moment}:00+05:00`) }

export function startApp(options = { hasLimits: false }) {
  const server = createApp(options).listen(0)
  const address = `http://127.0.0.1:${server.address().port}`
  // Keeps its login cookie, like one browser, and sends the Origin header that browsers send.
  const newBrowser = () => request.agent(server).set('Origin', address)
  const closeLive = attachLive(server)
  afterAll(() => { closeLive(); server.close() })
  return { address, newBrowser }
}
afterAll(closeDatabase)

export const { address, newBrowser } = startApp()

/** The login cookie of a browser, for a WebSocket. */
export const cookieOf = (browser) => browser.jar.getCookies({ path: '/', domain: '127.0.0.1', secure: false, script: false }).toValueString()

let count = 0
/** Signs up a new owner, logs in and returns their browser and kitchen. */
export async function newOwner(kitchen_name = 'Test Kitchen') {
  count += 1
  const browser = newBrowser()
  const email = `owner${count}@example.com`
  await browser.post('/api/auth/signup').send({ owner_name: 'Test Owner', kitchen_name, place: 'shahkot/shahkot-city', email, password }).expect(201)
  const { body } = await browser.post('/api/auth/login').send({ email, password }).expect(200)
  return Object.assign(browser, { user: body.user, kitchen: body.kitchen })
}

/** After travelling more than a week, the old login has ended. */
export const logInAgain = (browser) => browser.post('/api/auth/login').send({ email: browser.user.email, password }).expect(200)

/** The emails to one address, the newest last. Without a mail server they are files. */
export const mailsTo = (email) => (existsSync(outbox) ? readdirSync(outbox) : []).sort().map((name) => readFileSync(join(outbox, name), 'utf8')).filter((text) => text.startsWith(`To: ${email}\n`))
export const tokenIn = (mail) => mail.match(/#([\w-]+)/)[1]

/** Makes a customer the way a person does: register, open the link in the email if there is one, log in. */
export async function newCustomer(name = 'Hina Tariq') {
  count += 1
  const email = `customer${count}@example.com`
  const browser = newBrowser()
  await browser.post('/api/auth/register').send({ name, email, password, password_again: password }).expect(201)
  if (config.confirmsEmail) await browser.post('/api/auth/verify-email').send({ token: tokenIn(mailsTo(email).at(-1)) }).expect(200)
  const { body } = await browser.post('/api/auth/login').send({ email, password }).expect(200)
  return Object.assign(browser, { user: body.user })
}

export async function newAdmin() {
  run("INSERT OR IGNORE INTO users (name, email, password_hash, role) VALUES ('Admin', 'admin@homekitchen.test', ?, 'admin')", await hashPassword(password))
  const browser = newBrowser()
  await browser.post('/api/auth/login').send({ email: 'admin@homekitchen.test', password }).expect(200)
  return browser
}

/** The rider of a city, logged in and offline, as after the first start of the server. */
export async function newRider(city = 'shahkot') {
  ensureRiders()
  const { user_id, email } = findRiderOfCity(city)
  run('UPDATE users SET password_hash = ? WHERE id = ?', await hashPassword(password), user_id)
  const browser = newBrowser()
  const { body } = await browser.post('/api/auth/login').send({ email, password }).expect(200)
  return Object.assign(browser, { user: body.user, state: (state) => browser.put('/api/rider/state').send({ state }), move: (order, status, reason) => browser.post(`/api/rider/deliveries/${order.reference}/status`).send({ status, reason }) })
}

const ok = async (call) => {
  const response = await call
  expect(response.status, JSON.stringify(response.body)).toBeLessThan(300)
  return response.body
}

export const addIngredient = async (owner, name = 'Chicken', unit_price_paisa = 65000, unit = 'kg') => (await ok(owner.post('/api/ingredients').send({ name, unit, unit_price_paisa }))).ingredient

export const dishOf = (ingredient, changes = {}) => ({
  name: 'Raita', category: 'curry', description: '', price_paisa: 40000, portions_per_batch: 10, packaging_cost_paisa: 0, other_cost_paisa: 0,
  recipe: [{ ingredient_id: ingredient?.id, quantity: 1 }], ...changes,
})
export const addDish = async (owner, ingredient, changes) => (await ok(owner.post('/api/dishes').send(dishOf(ingredient, changes)))).dish

/** The biryani of the PRD: cost Rs 265, price Rs 400. */
export async function addBiryani(owner) {
  const recipe = []
  for (const [name, unit, price, quantity] of [['Chicken', 'kg', 65000, 2], ['Rice', 'kg', 35000, 1.5], ['Cooking oil', 'litre', 55000, 0.3], ['Vegetables and yogurt', 'kg', 20000, 1], ['Spice mix', 'pack', 11000, 1]]) {
    recipe.push({ ingredient_id: (await addIngredient(owner, name, price, unit)).id, quantity })
  }
  return addDish(owner, null, { name: 'Chicken biryani', category: 'rice', description: 'Served with raita.', packaging_cost_paisa: 2000, other_cost_paisa: 1500, recipe })
}

export const addToMenu = async (owner, dish, menu_date, portion_limit = 20) => (await ok(owner.post('/api/menu').send({ dish_id: dish.id, menu_date, portion_limit }))).menu_item

export const orderOf = (items, delivery_date, changes = {}) => ({
  customer_name: 'Hina Tariq', phone: '0301 1234567', place: 'shahkot/shahkot-city', address: 'House 12, Street 4, Gulberg', delivery_date,
  items: items.map(([item, quantity]) => ({ menu_item_id: item.id, quantity })), ...changes,
})
export const placeOrder = (kitchen, items, date, changes) => newBrowser().post(`/api/public/kitchens/${kitchen.slug}/orders`).send(orderOf(items, date, changes))

/** Places an order and returns it as the owner sees it. */
export async function newOrder(owner, items, date) {
  const { order } = await ok(placeOrder(owner.kitchen, items, date))
  const { orders } = await ok(owner.get(`/api/orders?date=${date}`))
  return { ...orders.toSorted((a, b) => b.id - a.id)[0], tracking_code: order.tracking_code }
}

const path = { accepted: ['accepted'], cooking: ['accepted', 'cooking'], ready: ['accepted', 'cooking', 'ready'], on_the_way: ['accepted', 'cooking', 'ready', 'on_the_way'], delivered: ['accepted', 'cooking', 'ready', 'delivered'], rejected: ['rejected'], cancelled: ['accepted', 'cancelled'] }
export async function moveTo(owner, order, status) {
  for (const step of path[status]) await ok(owner.patch(`/api/orders/${order.id}/status`).send({ status: step }))
}

/** Checks a refused request: its status, its code and, when given, its messages. */
export function expectError(response, status, code, { message, fields } = {}) {
  expect({ status: response.status, code: response.body.error?.code }).toEqual({ status, code })
  if (message) expect(response.body.error.message).toBe(message)
  if (fields) expect(response.body.error.fields).toEqual(fields)
}
