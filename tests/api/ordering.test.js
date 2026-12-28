import { beforeEach, describe, expect, test } from 'vitest'
import { all } from '../../backend/src/db/connection.js'
import { addBiryani, addDish, addIngredient, addToMenu, expectError, moveTo, newBrowser, newOrder, newOwner, orderOf, placeOrder, setTime } from './helpers.js'

const day = '2026-12-29'
let owner, item
const ordersIn = (kitchen) => all('SELECT id FROM orders WHERE kitchen_id = ?', kitchen.id).length
const settings = { name: 'Test Kitchen', phone: '03001234567', place: 'shahkot/shahkot-city', delivery_km: 10, delivery_fee_paisa: 10000, closing_time: '21:00', menu_theme: 'coriander' }

beforeEach(async () => {
  setTime('2026-12-28T09:00')
  owner = await newOwner()
  await owner.put('/api/kitchen').send(settings).expect(200)
  item = await addToMenu(owner, await addBiryani(owner), day, 5)
})

const publicMenu = async () => (await newBrowser().get(`/api/public/kitchens/${owner.kitchen.slug}/menu`)).body

describe('the public menu', () => {
  test('shows seven days from today, without any cost or profit', async () => {
    const menu = await publicMenu()
    expect(menu.days.map((row) => row.date)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
    expect(menu.days.map((row) => row.is_closed)).toEqual([true, false, false, false, false, false, false])
    expect(menu.days[1].items).toEqual([{ menu_item_id: item.id, dish_name: 'Chicken biryani', category: 'rice', description: 'Served with raita.', photo: '', price_paisa: 40000, portions_left: 5 }])
    expect(JSON.stringify(menu)).not.toMatch(/cost|profit|margin|owner|email/)
  })

  test('leaves out a hidden dish, and an unknown address gets a clear message', async () => {
    await owner.delete(`/api/dishes/${item.dish_id}`).expect(200)
    expect((await publicMenu()).days[1].items).toEqual([])
    expectError(await newBrowser().get('/api/public/kitchens/nobody/menu'), 404, 'KITCHEN_NOT_FOUND')
  })
})

describe('placing an order', () => {
  test('saves the order with the price and cost of this moment', async () => {
    const { status, body } = await placeOrder(owner.kitchen, [[item, 3]], day)
    expect(status).toBe(201)
    expect(body.order).toMatchObject({ status: 'new', payment_status: 'unpaid', subtotal_paisa: 120000, delivery_fee_paisa: 10000, total_paisa: 130000, can_cancel: true })
    expect(body.order.tracking_code).toMatch(/^[0-9a-f]{24}$/)
    const saved = (await owner.get('/api/orders')).body.orders[0]
    expect(saved).toMatchObject({ customer_name: 'Hina Tariq', phone: '+923011234567', portions: 3 })
    expect((await owner.get(`/api/orders/${saved.id}`)).body.order.items[0]).toMatchObject({ saved_price_paisa: 40000, saved_cost_paisa: 26500, profit_paisa: 40500 })
  })

  test('X6: a price or total sent by the browser is ignored', async () => {
    const values = orderOf([[item, 2]], day, { total_paisa: 1, delivery_fee_paisa: 0, status: 'delivered', payment_status: 'paid' })
    Object.assign(values.items[0], { price_paisa: 1, saved_price_paisa: 1 })
    const { order } = (await newBrowser().post(`/api/public/kitchens/${owner.kitchen.slug}/orders`).send(values)).body
    expect(order).toMatchObject({ total_paisa: 90000, status: 'new', payment_status: 'unpaid' })
  })

  test('T3: 6 portions when 5 are left are refused, with the number left', async () => {
    const message = 'Only 5 portions left.'
    expectError(await placeOrder(owner.kitchen, [[item, 6]], day), 409, 'SOLD_OUT', { message, fields: { 'items.0.quantity': message } })
    expect(ordersIn(owner.kitchen)).toBe(0)
    await placeOrder(owner.kitchen, [[item, 5]], day).expect(201)
    expectError(await placeOrder(owner.kitchen, [[item, 1]], day), 409, 'SOLD_OUT', { message: 'This dish is sold out.' })
  })

  test('T4: many customers want the last portion together, and only one gets it', async () => {
    await owner.put(`/api/menu/${item.id}`).send({ portion_limit: 1 }).expect(200)
    const answers = await Promise.all(Array.from({ length: 8 }, () => placeOrder(owner.kitchen, [[item, 1]], day)))
    expect(answers.map((answer) => answer.status).sort()).toEqual([201, ...Array(7).fill(409)])
    expect(ordersIn(owner.kitchen)).toBe(1)
  })

  test('T5: closes exactly at the closing time of the evening before', async () => {
    setTime('2026-12-28T20:59')
    await placeOrder(owner.kitchen, [[item, 1]], day).expect(201)
    setTime('2026-12-28T21:00')
    expectError(await placeOrder(owner.kitchen, [[item, 1]], day), 409, 'DAY_CLOSED')
    expect((await publicMenu()).days[1].is_closed).toBe(true)
  })

  test('an order for Monday can be placed on Sunday, although Monday is in the next week', async () => {
    const monday = await addToMenu(owner, { id: item.dish_id }, '2027-01-04')
    setTime('2027-01-03T20:59')
    expect((await publicMenu()).days[1]).toMatchObject({ date: '2027-01-04', is_closed: false })
    await placeOrder(owner.kitchen, [[monday, 1]], '2027-01-04').expect(201)
    setTime('2027-01-03T21:01')
    expectError(await placeOrder(owner.kitchen, [[monday, 1]], '2027-01-04'), 409, 'DAY_CLOSED')
  })

  test('X7: dishes from two days or another kitchen cannot be in one order, and nothing is saved', async () => {
    const later = await addToMenu(owner, { id: item.dish_id }, '2026-12-30')
    expectError(await placeOrder(owner.kitchen, [[item, 1], [later, 1]], day), 409, 'ITEM_NOT_AVAILABLE')
    const other = await newOwner()
    const foreign = await addToMenu(other, await addDish(other, await addIngredient(other)), day)
    expectError(await placeOrder(owner.kitchen, [[item, 1], [foreign, 1]], day), 409, 'ITEM_NOT_AVAILABLE')
    expect(ordersIn(owner.kitchen) + ordersIn(other.kitchen)).toBe(0)
  })

  test('bad input gets a message for every field', async () => {
    const response = await placeOrder(owner.kitchen, [], day, { customer_name: '', phone: '12345', address: 'x', delivery_date: 'soon' })
    expectError(response, 400, 'VALIDATION_FAILED')
    expect(Object.keys(response.body.error.fields).sort()).toEqual(['address', 'customer_name', 'delivery_date', 'items', 'phone'])
    for (const quantity of [0, -1, 1.5, 101, '2']) expectError(await placeOrder(owner.kitchen, [[item, quantity]], day), 400, 'VALIDATION_FAILED')
    expectError(await placeOrder(owner.kitchen, [[item, 1], [item, 1]], day), 400, 'VALIDATION_FAILED')
    expectError(await placeOrder({ slug: 'nobody' }, [[item, 1]], day), 404, 'KITCHEN_NOT_FOUND')
  })
})

describe('tracking', () => {
  const track = (code) => newBrowser().get(`/api/public/orders/${code}`)
  const cancel = (code) => newBrowser().post(`/api/public/orders/${code}/cancel`)

  test('shows the order without the name, phone or address of the customer', async () => {
    const { tracking_code } = await newOrder(owner, [[item, 1]], day)
    const { body } = await track(tracking_code)
    expect(body.order).toMatchObject({ status: 'new', total_paisa: 50000, kitchen: { phone: '+923001234567' } })
    expect(JSON.stringify(body)).not.toMatch(/Hina|3011234567|Street|cost|profit/)
  })

  test('T9: cancelling gives the portions back', async () => {
    const { tracking_code } = await newOrder(owner, [[item, 3]], day)
    expect((await publicMenu()).days[1].items[0].portions_left).toBe(2)
    expect((await cancel(tracking_code)).body.order).toMatchObject({ status: 'cancelled', can_cancel: false })
    expect((await publicMenu()).days[1].items[0].portions_left).toBe(5)
  })

  test('X8: an unknown code gets a clear message, and an answered order cannot be cancelled', async () => {
    expectError(await track('0'.repeat(24)), 404, 'ORDER_NOT_FOUND', { message: 'We could not find an order with this code. Please check the link.' })
    expectError(await cancel('0'.repeat(24)), 404, 'ORDER_NOT_FOUND')
    const order = await newOrder(owner, [[item, 1]], day)
    await moveTo(owner, order, 'accepted')
    expectError(await cancel(order.tracking_code), 409, 'CANNOT_CANCEL')
    expect((await track(order.tracking_code)).body.order).toMatchObject({ status: 'accepted', can_cancel: false })
  })
})
