// The portal's menu, cart, checkout and orders.
import { beforeEach, describe, expect, test } from 'vitest'
import { all, one, run } from '../../backend/src/db/connection.js'
import { addDish, addIngredient, addToMenu, dishOf, expectError, moveTo, newAdmin, newCustomer, newOwner, placeOrder, setTime } from './helpers.js'

const tomorrow = '2026-12-29'
const later = '2026-12-30'
let owner, dish, item, customer
beforeEach(async () => {
  setTime('2026-12-28T09:00')
  run('DELETE FROM cart_items')
  owner = await newOwner('Zaiqa Kitchen')
  dish = await addDish(owner, await addIngredient(owner), { name: 'Chicken karahi' })
  item = await addToMenu(owner, dish, tomorrow, 10)
  customer = await newCustomer()
})

const add = (menuItem, quantity = 1, who = customer) => who.post('/api/customer/cart').send({ menu_item_id: menuItem.id, quantity })
const cartOf = async (who = customer) => (await who.get('/api/customer/cart')).body.cart
const checkOut = async (changes = {}, who = customer) => who.post('/api/customer/orders').send({
  customer_name: 'Hina Tariq', phone: '03011234567', place: 'shahkot/shahkot-city', address: 'House 12, Street 4, Gulberg', instructions: 'Ring twice.', seen_total_paisa: (await cartOf(who)).total_paisa, ...changes,
})
const reprice = (price_paisa) => owner.put(`/api/dishes/${dish.id}`).send(dishOf({ id: dish.recipe[0].ingredient_id }, { name: dish.name, price_paisa })).expect(200)

describe('menu', () => {
  test('search, category, day, order and pages come from the kitchens', async () => {
    const other = await newOwner('Second Kitchen')
    await other.post('/api/kitchen/demo-upgrade').send({ plan: 'pro' }).expect(200)
    const ingredient = await addIngredient(other)
    for (let number = 1; number <= 13; number += 1) await addToMenu(other, await addDish(other, ingredient, { name: `Special roll ${number}`, category: 'bread', price_paisa: 1000 * number }), later)
    const browse = async (query) => (await customer.get('/api/customer/dishes').query(query)).body
    const first = await browse({ search: 'special ROLL', sort: 'dearest' })
    expect([first.total, first.pages, first.dishes.length, first.dishes[0].price_paisa]).toEqual([13, 2, 12, 13000])
    expect((await browse({ search: 'special roll', sort: 'dearest', page: 2 })).dishes.map((row) => row.price_paisa)).toEqual([1000])
    expect((await browse({ search: 'zaiqa karahi' })).dishes[0]).toMatchObject({ dish_name: 'Chicken karahi', date: tomorrow, portions_left: 10, kitchen: { name: 'Zaiqa Kitchen' } })
    expect((await browse({ search: 'special', date: tomorrow })).total).toBe(0)
    expect((await browse({ search: 'special', category: 'rice' })).total).toBe(0)
    for (const query of [{ page: 0 }, { page: 'x' }, { sort: 'price; DROP' }, { category: 'x' }, { date: '2026-02-30' }]) expectError(await customer.get('/api/customer/dishes').query(query), 400, 'VALIDATION_FAILED')
  })

  test('a changed price, a hidden dish and a sold out day show at once', async () => {
    const find = async () => (await customer.get('/api/customer/dishes').query({ search: owner.kitchen.name })).body.dishes.find((row) => row.dish_id === dish.id)
    await reprice(55500)
    expect((await find()).price_paisa).toBe(55500)
    const second = await addToMenu(owner, dish, later, 5)
    await owner.put(`/api/menu/${item.id}`).send({ portion_limit: 0 }).expect(200)
    expect(await find()).toMatchObject({ menu_item_id: second.id, date: later, portions_left: 5, days: [{ portions_left: 0 }, { portions_left: 5 }] })
    await placeOrder(owner.kitchen, [[second, 1]], later).expect(201)
    await owner.delete(`/api/dishes/${dish.id}`).expect(200)
    expect(await find()).toBeUndefined()
  })
})

describe('cart', () => {
  test('adds, changes and removes, and is the same after a new login', async () => {
    await add(item, 2).expect(200)
    const { body: { cart } } = await add(item, 1)
    expect(cart).toMatchObject({ portions: 3, total_paisa: 120000, can_order: true, groups: [{ date: tomorrow, items: [{ quantity: 3, line_total_paisa: 120000, problem: null }] }] })
    expect((await customer.put(`/api/customer/cart/${item.id}`).send({ quantity: 5 })).body.cart.portions).toBe(5)
    expect((await cartOf()).portions).toBe(5)
    expect((await customer.delete(`/api/customer/cart/${item.id}`)).body.cart).toEqual({ groups: [], portions: 0, total_paisa: 0, can_order: false })
    await add(item)
    expect((await customer.delete('/api/customer/cart')).body.cart.portions).toBe(0)
  })

  test('refuses too many portions, unknown dishes and closed days', async () => {
    expectError(await add(item, 11), 409, 'CANNOT_ADD', { message: 'Only 10 portions left.' })
    expectError(await add({ id: 999999 }), 404, 'NOT_FOUND')
    for (const quantity of [0, -1, 1.5, 101, '2']) expectError(await add(item, quantity), 400, 'VALIDATION_FAILED')
    expectError(await customer.put(`/api/customer/cart/${item.id}`).send({ quantity: 1 }), 404, 'NOT_FOUND')
    setTime('2026-12-28T21:00')
    expectError(await add(item), 409, 'CANNOT_ADD', { message: 'Orders for this day are closed.' })
  })

  test('says what went wrong since the dish was added', async () => {
    await add(item, 4)
    await placeOrder(owner.kitchen, [[item, 7]], tomorrow).expect(201)
    const cart = await cartOf()
    expect([cart.can_order, cart.groups[0].items[0].problem]).toEqual([false, 'Only 3 portions left.'])
    expectError(await checkOut(), 409, 'CART_CHANGED')
    await (await newAdmin()).patch(`/api/admin/kitchens/${owner.kitchen.id}/active`).send({ is_active: false }).expect(200)
    expect((await cartOf()).groups[0].items[0].problem).toBe('This dish is not available any more.')
  })

  test('belongs to one customer', async () => {
    await add(item, 2)
    const other = await newCustomer()
    expect((await cartOf(other)).groups).toEqual([])
    await other.delete(`/api/customer/cart/${item.id}`).expect(200)
    expect((await cartOf()).portions).toBe(2)
  })
})

describe('checkout', () => {
  test('makes one order for each kitchen and day, with its own reference and saved prices', async () => {
    const other = await newOwner('Second Kitchen')
    await other.put('/api/kitchen').send({ name: 'Second Kitchen', phone: '', place: 'shahkot/shahkot-city', delivery_km: 10, delivery_fee_paisa: 15000, closing_time: '21:00', menu_theme: 'teal' }).expect(200)
    const naan = await addToMenu(other, await addDish(other, await addIngredient(other), { name: 'Naan', price_paisa: 5000 }), tomorrow)
    await add(item, 2); await add(await addToMenu(owner, dish, later), 1); await add(naan, 4)
    const cart = await cartOf()
    expect([cart.groups.length, cart.total_paisa]).toEqual([3, 80000 + 40000 + 20000 + 15000])

    const { status, body: { orders } } = await checkOut({ save_address: true })
    expect(status).toBe(201)
    expect(orders.map((order) => order.total_paisa).sort()).toEqual([35000, 40000, 80000])
    expect(new Set(orders.map((order) => order.reference)).size).toBe(3)
    for (const { reference } of orders) expect(reference).toMatch(/^HK-[0-9A-F]{8}$/)
    expect((await cartOf()).groups).toEqual([])

    await reprice(99900)
    const saved = (await customer.get(`/api/customer/orders/${orders[0].reference}`)).body.order
    expect(saved).toMatchObject({ status: 'new', payment_status: 'unpaid', total_paisa: 80000, instructions: 'Ring twice.', area: 'Shahkot city', address: 'House 12, Street 4, Gulberg', items: [{ dish_name: 'Chicken karahi', quantity: 2, price_paisa: 40000 }], history: [{ status: 'new' }], can_cancel: true })
    const { profile, addresses } = (await customer.get('/api/customer/profile')).body
    expect([profile.phone, addresses[0].address, addresses[0].is_default]).toEqual(['+923011234567', 'House 12, Street 4, Gulberg', true])
    // The kitchen sees its own order with everything it needs.
    const seen = (await other.get('/api/orders')).body.orders
    expect(seen).toHaveLength(1)
    expect((await other.get(`/api/orders/${seen[0].id}`)).body.order).toMatchObject({ reference: seen[0].reference, has_account: true, instructions: 'Ring twice.' })
  })

  test('a price or total from the browser never counts', async () => {
    await add(item, 2)
    for (const seen_total_paisa of [1, 0, 79999]) expectError(await checkOut({ seen_total_paisa }), 409, 'CART_CHANGED')
    const { body: { orders } } = await checkOut({ total_paisa: 1, delivery_fee_paisa: 0, items: [{ menu_item_id: item.id, quantity: 2, price_paisa: 1 }], customer_id: 1, status: 'delivered', payment_status: 'paid' })
    expect(orders[0]).toMatchObject({ total_paisa: 80000, status: 'new', payment_status: 'unpaid' })
  })

  test('a new price is shown before anything is ordered', async () => {
    await add(item, 1)
    const seen_total_paisa = (await cartOf()).total_paisa
    await reprice(45000)
    expectError(await checkOut({ seen_total_paisa }), 409, 'CART_CHANGED', { message: 'A price in your cart has changed. Please check the new total.' })
    expect((await cartOf()).total_paisa).toBe(45000)
    await checkOut().then((answer) => expect(answer.status).toBe(201))
  })

  test('if one order cannot be made, none is made', async () => {
    const full = await newOwner('Almost Full')
    const naan = await addDish(full, await addIngredient(full), { name: 'Naan' })
    const [first, second] = [await addToMenu(full, naan, tomorrow), await addToMenu(full, naan, later)]
    for (let count = 0; count < 49; count += 1) run(`INSERT INTO orders (kitchen_id, tracking_code, reference, customer_name, phone, address, delivery_date, delivery_fee_paisa, total_paisa, created_at)
      VALUES (?1, ?2, ?2, 'A', '', '', '2026-12-30', 0, 0, '2026-12-28T03:00:00.000Z')`, full.kitchen.id, `almost-${count}`)
    await add(first); await add(second)
    const before = one('SELECT COUNT(*) AS count FROM orders').count
    expectError(await checkOut(), 409, 'MONTH_LIMIT_REACHED')
    expect(one('SELECT COUNT(*) AS count FROM orders').count).toBe(before)
    expect((await cartOf()).portions).toBe(2)
    expect((await customer.get('/api/notifications')).body.notifications).toEqual([])
  })

  test('pressing the button twice orders once, and an empty cart orders nothing', async () => {
    await add(item, 1)
    const { total_paisa } = await cartOf()
    const answers = await Promise.all([1, 2, 3].map(() => checkOut({ seen_total_paisa: total_paisa })))
    expect(answers.map((answer) => answer.status).sort()).toEqual([201, 409, 409])
    expectError(await checkOut(), 409, 'CART_EMPTY')
  })

  test('two customers cannot both get the last portion', async () => {
    await owner.put(`/api/menu/${item.id}`).send({ portion_limit: 1 }).expect(200)
    const other = await newCustomer()
    await add(item); await add(item, 1, other)
    const answers = await Promise.all([checkOut({ seen_total_paisa: 40000 }), checkOut({ seen_total_paisa: 40000 }, other)])
    expect(answers.map((answer) => answer.status).sort()).toEqual([201, 409])
  })

  test('missing contact details are named', async () => {
    await add(item)
    const { body } = await checkOut({ customer_name: '', phone: '1', place: 'shahkot/shahkot-city', address: '', instructions: 'x'.repeat(301) })
    expect(Object.keys(body.error.fields).sort()).toEqual(['address', 'customer_name', 'instructions', 'phone'])
  })
})

describe('orders', () => {
  const newOrder = async () => { await add(item); return (await checkOut()).body.orders[0] }

  test('history follows every step with its time, and so do the notifications', async () => {
    const order = await newOrder()
    setTime('2026-12-28T10:00')
    await moveTo(owner, order, 'on_the_way')
    await owner.patch(`/api/orders/${order.id}/status`).send({ status: 'delivered' }).expect(200)
    const { body } = await customer.get(`/api/customer/orders/${order.reference}`)
    expect(body.order.history.map((step) => step.status)).toEqual(['new', 'accepted', 'cooking', 'ready', 'on_the_way', 'delivered'])
    expect([body.order.history[0].created_at, body.order.history[5].created_at]).toEqual(['2026-12-28T04:00:00.000Z', '2026-12-28T05:00:00.000Z'])
    const { notifications } = (await customer.get('/api/notifications')).body
    const unread_count = (await customer.get('/api/notifications/counts')).body.notifications
    expect([notifications.length, unread_count, notifications[0].order_reference]).toEqual([6, 6, order.reference])
    expect(notifications[0].text).toBe(`Your order ${order.reference} was delivered. Enjoy your meal.`)
    await customer.post('/api/notifications/read').expect(200)
    expect((await customer.get('/api/notifications/counts')).body.notifications).toBe(0)
  })

  test('can be cancelled until the kitchen answers', async () => {
    const [first, second] = [await newOrder(), await newOrder()]
    expect((await customer.post(`/api/customer/orders/${first.reference}/cancel`)).body.order).toMatchObject({ status: 'cancelled', can_cancel: false })
    await moveTo(owner, second, 'accepted')
    expectError(await customer.post(`/api/customer/orders/${second.reference}/cancel`), 409, 'CANNOT_CANCEL')
    const refs = async (state) => (await customer.get('/api/customer/orders').query({ state })).body.orders.map((order) => order.reference)
    expect([await refs('open'), await refs('finished')]).toEqual([[second.reference], [first.reference]])
  })

  test('come in pages, the newest first', async () => {
    await owner.put(`/api/menu/${item.id}`).send({ portion_limit: 50 }).expect(200)
    for (let count = 0; count < 12; count += 1) await newOrder()
    const first = (await customer.get('/api/customer/orders')).body
    const second = (await customer.get('/api/customer/orders').query({ before: first.next_before })).body
    const ids = [...first.orders, ...second.orders].map((order) => order.id)
    expect([first.orders.length, second.orders.length, second.next_before]).toEqual([10, 2, null])
    expect(ids).toEqual(ids.toSorted((a, b) => b - a))
  })

  test('belong to one customer', async () => {
    const order = await newOrder()
    const other = await newCustomer()
    expectError(await other.get(`/api/customer/orders/${order.reference}`), 404, 'NOT_FOUND')
    expectError(await other.post(`/api/customer/orders/${order.reference}/cancel`), 404, 'NOT_FOUND')
    expect((await other.get('/api/customer/orders')).body.orders).toEqual([])
    expect((await other.get('/api/customer/home')).body).toMatchObject({ open_orders: [], last_orders: [] })
    expect((await customer.get('/api/customer/home')).body.open_orders).toMatchObject([{ reference: order.reference }])
  })

  test('from the public link are in the portal when the customer was logged in', async () => {
    const body = { customer_name: 'Hina', phone: '03011234567', place: 'shahkot/shahkot-city', address: 'House 12, Street 4', delivery_date: tomorrow, items: [{ menu_item_id: item.id, quantity: 1 }] }
    const { reference } = (await customer.post(`/api/public/kitchens/${owner.kitchen.slug}/orders`).send(body)).body.order
    await customer.get(`/api/customer/orders/${reference}`).expect(200)
    await owner.post(`/api/public/kitchens/${owner.kitchen.slug}/orders`).send(body).expect(201)
    expect(all('SELECT customer_id FROM orders WHERE kitchen_id = ? ORDER BY id', owner.kitchen.id).map((row) => row.customer_id)).toEqual([customer.user.id, null])
  })
})
