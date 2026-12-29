// Every API: who may use it, and what someone else gets.
import { beforeAll, describe, expect, test } from 'vitest'
import { addDish, addIngredient, addToMenu, address, dishOf, expectError, newAdmin, newBrowser, newCustomer, newOrder, newOwner, newRider, setTime } from './helpers.js'

const ownerApis = [
  ['get', '/ingredients'], ['post', '/ingredients'], ['put', '/ingredients/1'], ['delete', '/ingredients/1'],
  ['get', '/dishes'], ['post', '/dishes'], ['post', '/dishes/photo'], ['get', '/dishes/1'], ['put', '/dishes/1'], ['delete', '/dishes/1'], ['get', '/dishes/1/suggested-price?margin=40'],
  ['get', '/menu'], ['post', '/menu'], ['put', '/menu/1'], ['delete', '/menu/1'], ['post', '/menu/copy-last-week'],
  ['get', '/orders'], ['get', '/orders/1'], ['patch', '/orders/1/status'], ['patch', '/orders/1/payment'],
  ['get', '/reports/dashboard'], ['get', '/reports/weekly'], ['get', '/reports/weekly.csv'],
  ['get', '/kitchen'], ['put', '/kitchen'], ['post', '/kitchen/demo-upgrade'],
]
const adminApis = [['get', '/admin/overview'], ['get', '/admin/messages'], ['get', '/admin/kitchens'], ['patch', '/admin/kitchens/1/active'],
  ['get', '/admin/riders'], ['put', '/admin/riders/1'], ['get', '/admin/deliveries'], ['get', '/admin/deliveries/HK-1'], ['post', '/admin/deliveries/HK-1/assign'], ['post', '/admin/deliveries/HK-1/status']]
const riderApis = [['get', '/rider/me'], ['put', '/rider/state'], ['post', '/rider/location'], ['get', '/rider/deliveries'], ['get', '/rider/deliveries/HK-1'], ['post', '/rider/deliveries/HK-1/status'], ['put', '/rider/password']]
const customerApis = [
  ['get', '/customer/home'], ['get', '/customer/dishes'], ['get', '/customer/kitchens'], ['get', '/customer/cart'], ['post', '/customer/cart'], ['delete', '/customer/cart'], ['put', '/customer/cart/1'], ['delete', '/customer/cart/1'],
  ['get', '/customer/orders'], ['post', '/customer/orders'], ['get', '/customer/orders/HK-1'], ['post', '/customer/orders/HK-1/cancel'],
  ['get', '/customer/profile'], ['put', '/customer/profile'], ['post', '/customer/addresses'], ['put', '/customer/addresses/1'], ['delete', '/customer/addresses/1'], ['put', '/customer/password'],
]
const messageApis = [['get', '/conversations'], ['post', '/conversations'], ['get', '/conversations/1/messages'], ['post', '/conversations/1/messages'], ['post', '/conversations/1/read']]
const loggedInApis = [['post', '/auth/logout'], ['get', '/auth/me'], ['get', '/notifications'], ['get', '/notifications/counts'], ['post', '/notifications/read'], ...messageApis]
const publicApis = [
  ['post', '/auth/signup'], ['post', '/auth/login'], ['post', '/auth/register'], ['post', '/auth/resend-verification'], ['post', '/auth/verify-email'], ['post', '/auth/forgot-password'], ['post', '/auth/reset-password'],
  ['get', '/auth/options'], ['get', '/auth/google'], ['get', '/auth/google/callback'],
  ['get', '/public/dishes'], ['get', '/public/kitchens/x/menu'], ['post', '/public/kitchens/x/orders'], ['get', '/public/orders/x'], ['post', '/public/orders/x/cancel'], ['post', '/public/contact'],
]
const all = [...ownerApis, ...adminApis, ...customerApis, ...riderApis, ...loggedInApis, ...publicApis]

let owner, other, admin, customer, rider
beforeAll(async () => {
  setTime('2026-12-28T09:00');
  [owner, other, admin, customer, rider] = [await newOwner(), await newOwner(), await newAdmin(), await newCustomer(), await newRider()]
})

test('the list above holds all 87 operations of the contract', () => expect(all).toHaveLength(87))

test.each([...ownerApis, ...adminApis, ...customerApis, ...riderApis, ...loggedInApis])('T12: %s %s needs a login', async (method, path) => {
  expectError(await newBrowser()[method](`/api${path}`), 401, 'NOT_LOGGED_IN')
})

const refuses = (who) => async (method, path) => expectError(await who()[method](`/api${path}`), 403, 'NOT_ALLOWED')
test.each([...ownerApis, ...customerApis, ...riderApis])('the admin cannot use %s %s', refuses(() => admin))
test.each([...adminApis, ...customerApis, ...riderApis])('an owner cannot use %s %s', refuses(() => owner))
test.each([...ownerApis, ...adminApis, ...riderApis])('a customer cannot use %s %s', refuses(() => customer))
test.each([...ownerApis, ...adminApis, ...customerApis])('a rider cannot use %s %s', refuses(() => rider))

test.each(all.filter(([method]) => method !== 'get'))('%s %s refuses another website', async (method, path) => {
  expectError(await owner[method](`/api${path}`).set('Origin', 'https://evil.example').send({}), 403, 'BAD_ORIGIN')
})

describe("T7: another kitchen's records look as if they do not exist", () => {
  let calls
  beforeAll(async () => {
    const ingredient = await addIngredient(owner)
    const dish = await addDish(owner, ingredient)
    const item = await addToMenu(owner, dish, '2026-12-30')
    const order = await newOrder(owner, [[item, 1]], '2026-12-30')
    const own = await addIngredient(other)
    calls = {
      'change an ingredient': other.put(`/api/ingredients/${ingredient.id}`).send({ name: 'X', unit: 'kg', unit_price_paisa: 1 }),
      'delete an ingredient': other.delete(`/api/ingredients/${ingredient.id}`),
      'read a dish': other.get(`/api/dishes/${dish.id}`),
      'change a dish': other.put(`/api/dishes/${dish.id}`).send(dishOf(own)),
      'delete a dish': other.delete(`/api/dishes/${dish.id}`),
      'suggest a price': other.get(`/api/dishes/${dish.id}/suggested-price?margin=40`),
      'put a dish on the menu': other.post('/api/menu').send({ dish_id: dish.id, menu_date: '2026-12-30', portion_limit: 5 }),
      'change a limit': other.put(`/api/menu/${item.id}`).send({ portion_limit: 5 }),
      'remove a menu dish': other.delete(`/api/menu/${item.id}`),
      'read an order': other.get(`/api/orders/${order.id}`),
      'move an order': other.patch(`/api/orders/${order.id}/status`).send({ status: 'accepted' }),
      'mark an order paid': other.patch(`/api/orders/${order.id}/payment`).send({ payment_status: 'paid' }),
    }
    calls.recipe = other.post('/api/dishes').send(dishOf(ingredient))
  })

  test('every one answers 404, and nothing changes', async () => {
    const { recipe, ...others } = calls
    for (const [name, call] of Object.entries(others)) expect([name, (await call).status]).toEqual([name, 404])
    expectError(await recipe, 400, 'VALIDATION_FAILED', { fields: { 'recipe.0.ingredient_id': 'Pick one of your ingredients.' } })
    expect((await owner.get('/api/orders')).body.orders[0]).toMatchObject({ status: 'new', payment_status: 'unpaid' })
    expect((await owner.get('/api/dishes')).body.dishes).toHaveLength(1)
    expect((await other.get('/api/orders')).body.orders).toEqual([])
  })

  test('an id that is not a number is simply not found', async () => {
    for (const id of ['abc', '1.5', '-1', '0', '1e999', "1' OR '1'='1"]) expectError(await owner.get(`/api/orders/${encodeURIComponent(id)}`), 404, 'NOT_FOUND')
  })
})

test('the health check answers without a login', async () => {
  expect((await fetch(`${address}/api/health`)).status).toBe(200)
})
