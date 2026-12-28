// Stage 7: tries to break the backend with strange values, SQL text and false logins.
import jwt from 'jsonwebtoken'
import { beforeEach, describe, expect, test } from 'vitest'
import { all, run } from '../../backend/src/db/connection.js'
import { loginSecret } from '../../backend/src/lib/secrets.js'
import { addDish, addIngredient, addToMenu, dishOf, expectError, newAdmin, newBrowser, newOrder, newOwner, orderOf, password, placeOrder, setTime } from './helpers.js'

const day = '2026-12-30'
let owner, ingredient
beforeEach(async () => {
  setTime('2026-12-28T09:00')
  owner = await newOwner()
  ingredient = await addIngredient(owner)
})

describe('strange numbers', () => {
  const amounts = [-1, 1.5, 100_000_001, 1e308, '400', null, true, [], {}]
  const cases = [
    ...[0, ...amounts].map((value) => ['price_paisa', value]),
    ...amounts.flatMap((value) => [['packaging_cost_paisa', value], ['other_cost_paisa', value]]),
    ...[0, -1, 2.5, 1001, '10', null].map((value) => ['portions_per_batch', value]),
  ]
  test('a dish with a wrong amount is refused beside its field', async () => {
    for (const [field, value] of cases) {
      const answer = await owner.post('/api/dishes').send(dishOf(ingredient, { [field]: value }))
      expect([field, value, answer.status, Object.keys(answer.body.error?.fields ?? {})]).toEqual([field, value, 400, [field]])
    }
    expect((await owner.get('/api/dishes')).body.dishes).toEqual([])
  })

  test('a recipe quantity is at least 0.001, so it can never cost nothing by mistake', async () => {
    for (const quantity of [0, -2, 0.0004, 1e-10, 1.0005, 100_001, '1', null]) {
      const answer = await owner.post('/api/dishes').send(dishOf(null, { recipe: [{ ingredient_id: ingredient.id, quantity }] }))
      expect([quantity, answer.status]).toEqual([quantity, 400])
    }
    await owner.post('/api/dishes').send(dishOf(null, { recipe: [{ ingredient_id: ingredient.id, quantity: 0.001 }] })).expect(201)
  })

  test('the largest allowed numbers still work, from the recipe to the report', async () => {
    const gold = await addIngredient(owner, 'Gold', 100_000_000)
    const dish = await addDish(owner, gold, { price_paisa: 100_000_000, portions_per_batch: 1, recipe: [{ ingredient_id: gold.id, quantity: 1000 }] })
    expect(dish.costing).toMatchObject({ cost_paisa: 100_000_000_000, is_loss: true })
    const item = await addToMenu(owner, dish, day, 1000)
    const order = await newOrder(owner, [[item, 100]], day)
    for (const status of ['accepted', 'cooking', 'ready', 'delivered']) await owner.patch(`/api/orders/${order.id}/status`).send({ status }).expect(200)
    const { totals } = (await owner.get(`/api/reports/weekly?week=${day}`)).body
    expect(totals).toMatchObject({ portions: 100, revenue_paisa: 10_000_000_000, profit_paisa: 10_000_000_000 - 10_000_000_000_000 })
  })
})

describe('strange texts', () => {
  test('Urdu, emoji and pasted spaces are kept or cleaned, and only spaces is not a name', async () => {
    const names = ['چکن بریانی', 'مرغ مصالحہ '.repeat(7).trim(), 'Karahi 🍲', "O'Brien & Sons <3"]
    for (const name of names) expect((await owner.post('/api/dishes').send(dishOf(ingredient, { name })).expect(201)).body.dish.name).toBe(name)
    expect((await owner.post('/api/dishes').send(dishOf(ingredient, { name: ' \t Daal\u00A0\n' }))).body.dish.name).toBe('Daal')
    for (const name of ['', '   ', '\u00A0\t\n', '\u200B\u200B', 'x'.repeat(81)]) {
      expect([name, (await owner.post('/api/dishes').send(dishOf(ingredient, { name }))).status]).toEqual([name, 400])
    }
  })

  test('SQL text is only text', async () => {
    const attack = "x'); DROP TABLE orders; --"
    const everything = "' OR '1'='1"
    const dish = await addDish(owner, ingredient, { name: attack })
    expect(dish.name).toBe(attack)
    const item = await addToMenu(owner, dish, day)
    await placeOrder(owner.kitchen, [[item, 1]], day, { customer_name: attack, address: everything }).expect(201)
    expect((await owner.get('/api/orders')).body.orders[0].customer_name).toBe(attack)

    const admin = await newAdmin()
    expect((await admin.get('/api/admin/kitchens').query({ search: everything })).body.kitchens).toEqual([])
    expectError(await newBrowser().post('/api/auth/login').send({ email: everything, password: everything }), 401, 'WRONG_LOGIN')
    expectError(await newBrowser().get(`/api/public/orders/${encodeURIComponent(everything)}`), 404, 'ORDER_NOT_FOUND')
    expectError(await newBrowser().get(`/api/public/kitchens/${encodeURIComponent(everything)}/menu`), 404, 'KITCHEN_NOT_FOUND')
    expectError(await owner.get('/api/orders').query({ date: everything }), 400, 'VALIDATION_FAILED')
    expectError(await owner.get('/api/orders').query({ status: everything }), 400, 'VALIDATION_FAILED')
    expect(all("SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")).toHaveLength(17)
  })
})

test('no address fails on a body of the wrong kind', async () => {
  const admin = await newAdmin()
  const dish = await addDish(owner, ingredient)
  const item = await addToMenu(owner, dish, day)
  const order = await newOrder(owner, [[item, 1]], day)
  const calls = [
    [newBrowser(), 'post', '/auth/signup'], [newBrowser(), 'post', '/auth/login'], [newBrowser(), 'post', '/public/contact'], [newBrowser(), 'post', `/public/kitchens/${owner.kitchen.slug}/orders`],
    [owner, 'post', '/ingredients'], [owner, 'put', `/ingredients/${ingredient.id}`], [owner, 'post', '/dishes'], [owner, 'put', `/dishes/${dish.id}`],
    [owner, 'post', '/menu'], [owner, 'put', `/menu/${item.id}`], [owner, 'patch', `/orders/${order.id}/status`], [owner, 'patch', `/orders/${order.id}/payment`],
    [owner, 'put', '/kitchen'], [owner, 'post', '/kitchen/demo-upgrade'], [admin, 'patch', `/admin/kitchens/${owner.kitchen.id}/active`],
  ]
  for (const [browser, method, path] of calls) {
    for (const body of ['null', '[]', '"text"', '5', '{}', '{"items":5,"recipe":"x","name":{}}', '{"__proto__":{"role":"admin"}}']) {
      const answer = await browser[method](`/api${path}`).set('Content-Type', 'application/json').send(body)
      expect([path, body, answer.status]).toEqual([path, body, 400])
    }
    expect([path, (await browser[method](`/api${path}`).set('Content-Type', 'text/plain').send('name=x')).status]).toEqual([path, 400])
  }
})

test('a dish that was deleted in another tab cannot be changed', async () => {
  const dish = await addDish(owner, ingredient)
  await addToMenu(owner, dish, day)
  expect((await owner.delete(`/api/dishes/${dish.id}`)).body.result).toBe('hidden')
  expectError(await owner.put(`/api/dishes/${dish.id}`).send(dishOf(ingredient, { price_paisa: 1 })), 404, 'NOT_FOUND')
  expect((await owner.get(`/api/dishes/${dish.id}`)).body.dish.price_paisa).toBe(40000)
})

test('a record always belongs to the kitchen of the login, whatever the request says', async () => {
  const other = await newOwner()
  const more = { kitchen_id: other.kitchen.id, owner_id: other.user.id, id: 999, is_hidden: true, plan: 'pro' }
  await owner.post('/api/ingredients').send({ name: 'Salt', unit: 'kg', unit_price_paisa: 100, ...more }).expect(201)
  const dish = await addDish(owner, ingredient, more)
  await owner.post('/api/menu').send({ dish_id: dish.id, menu_date: day, portion_limit: 5, ...more }).expect(201)
  for (const [path, list] of [['ingredients', 'ingredients'], ['dishes', 'dishes']]) expect((await other.get(`/api/${path}`)).body[list]).toEqual([])
  expect((await owner.get('/api/dishes')).body.dishes).toHaveLength(1)
  expect((await owner.get('/api/kitchen')).body.kitchen.plan).toBe('free')
})

test('an expired, foreign or orphaned login is refused, and so is a request without Origin', async () => {
  const withToken = (token) => newBrowser().get('/api/auth/me').set('Cookie', `session=${token}`)
  const token = (await newBrowser().post('/api/auth/login').send({ email: owner.user.email, password })).headers['set-cookie'][0].match(/session=([^;]+)/)[1]
  await withToken(token).expect(200)
  const saved = all('SELECT token_hash FROM sessions').map((row) => row.token_hash)
  // The database never holds the token itself. Its hash is no key either, and neither is a token of the older version.
  expect(saved).not.toContain(token)
  for (const wrong of [...saved, `${token}x`, token.toLowerCase(), "' OR 1=1 --", jwt.sign({}, loginSecret, { subject: String(owner.user.id), expiresIn: 60 })]) {
    expectError(await withToken(encodeURIComponent(wrong)), 401, 'NOT_LOGGED_IN')
  }
  setTime('2027-01-05T08:00')
  expectError(await withToken(token), 401, 'NOT_LOGGED_IN')

  expectError(await newBrowser().post('/api/auth/login').unset('Origin').send({ email: 'x@example.com', password }), 403, 'BAD_ORIGIN')
})

test('no answer shows a password hash, and a customer never sees another customer', async () => {
  const dish = await addDish(owner, ingredient)
  const item = await addToMenu(owner, dish, day)
  const { tracking_code } = await newOrder(owner, [[item, 1]], day)
  run('UPDATE orders SET customer_name = ? WHERE tracking_code = ?', 'Private Person', tracking_code)
  const second = await newBrowser().post(`/api/public/kitchens/${owner.kitchen.slug}/orders`).send(orderOf([[item, 1]], day))
  const admin = await newAdmin()
  const open = [await newBrowser().get(`/api/public/kitchens/${owner.kitchen.slug}/menu`), await newBrowser().get(`/api/public/orders/${tracking_code}`), second]
  const closed = [await owner.get('/api/auth/me'), await owner.get('/api/kitchen'), await owner.get('/api/orders'), await admin.get('/api/admin/kitchens'), await admin.get('/api/admin/overview'), await admin.get('/api/auth/me')]
  for (const { body } of [...open, ...closed]) expect(JSON.stringify(body)).not.toMatch(/password|\$2[aby]\$/)
  for (const { body } of open) expect(JSON.stringify(body)).not.toMatch(/Private Person|cost|@example/)
})
