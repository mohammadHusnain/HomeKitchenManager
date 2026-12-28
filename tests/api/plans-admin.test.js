import { beforeEach, describe, expect, test } from 'vitest'
import { addDish, addIngredient, addToMenu, expectError, newAdmin, newBrowser, newOrder, newOwner, password, placeOrder, setTime } from './helpers.js'

let owner, item
const day = '2026-12-30'
beforeEach(async () => {
  setTime('2026-12-28T09:00')
  owner = await newOwner('Plan Kitchen')
  item = await addToMenu(owner, await addDish(owner, await addIngredient(owner)), day, 200)
})
const menu = () => newBrowser().get(`/api/public/kitchens/${owner.kitchen.slug}/menu`)

describe('plans and settings', () => {
  test('X11: the Free plan refuses the 51st order of a month, and the menu says so', async () => {
    for (let count = 1; count <= 49; count += 1) await placeOrder(owner.kitchen, [[item, 1]], day).expect(201)
    // A cancelled order still counts.
    const last = await newOrder(owner, [[item, 1]], day)
    await newBrowser().post(`/api/public/orders/${last.tracking_code}/cancel`).expect(200)
    expectError(await placeOrder(owner.kitchen, [[item, 1]], day), 409, 'MONTH_LIMIT_REACHED')
    expect((await menu()).body.ordering).toEqual({ is_open: false, reason: 'MONTH_LIMIT_REACHED' })
    expect((await owner.get('/api/kitchen')).body.usage).toEqual({ active_dishes: 1, dish_limit: 10, orders_this_month: 50, order_limit: 50 })

    await owner.post('/api/kitchen/demo-upgrade').send({ plan: 'pro' }).expect(200)
    await placeOrder(owner.kitchen, [[item, 1]], day).expect(201)
    await owner.post('/api/kitchen/demo-upgrade').send({ plan: 'free' }).expect(200)
    // A new month starts at midnight in Pakistan, which is 19:00 UTC.
    const later = await (setTime('2026-12-31T23:59'), addToMenu(owner, { id: item.dish_id }, '2027-01-02'))
    expectError(await placeOrder(owner.kitchen, [[later, 1]], '2027-01-02'), 409, 'MONTH_LIMIT_REACHED')
    setTime('2027-01-01T00:00')
    await placeOrder(owner.kitchen, [[later, 1]], '2027-01-02').expect(201)
  })

  test('settings are cleaned and saved, and only listed fields can change', async () => {
    const values = { name: 'New name', phone: '0300-123 4567', place: 'lahore/model-town', delivery_km: 15, delivery_fee_paisa: 15000, closing_time: '20:00', menu_theme: 'teal' }
    const { body } = await owner.put('/api/kitchen').send({ ...values, plan: 'pro', slug: 'stolen', is_active: false, owner_id: 1 })
    expect(body.kitchen).toEqual({ ...owner.kitchen, ...values, phone: '+923001234567', area: 'Model Town, Lahore' })
    for (const wrong of [{ menu_theme: 'pink' }, { menu_theme: 'red;}' }, { closing_time: '24:00' }, { phone: '123' }, { delivery_fee_paisa: -1 }]) {
      expectError(await owner.put('/api/kitchen').send({ ...values, ...wrong }), 400, 'VALIDATION_FAILED')
    }
    expectError(await owner.post('/api/kitchen/demo-upgrade').send({ plan: 'gold' }), 400, 'VALIDATION_FAILED')
  })
})

describe('admin', () => {
  test('X12: a switched-off kitchen is hidden from customers, but its owner can log in', async () => {
    const order = await newOrder(owner, [[item, 1]], day)
    const admin = await newAdmin()
    const power = (is_active) => admin.patch(`/api/admin/kitchens/${owner.kitchen.id}/active`).send({ is_active })
    expect((await power(false)).body.kitchen).toMatchObject({ id: owner.kitchen.id, is_active: false, orders_count: 1 })
    expectError(await menu(), 404, 'KITCHEN_NOT_FOUND')
    expectError(await placeOrder(owner.kitchen, [[item, 1]], day), 404, 'KITCHEN_NOT_FOUND')
    await newBrowser().get(`/api/public/orders/${order.tracking_code}`).expect(200)
    const login = await newBrowser().post('/api/auth/login').send({ email: owner.user.email, password })
    expect(login.body.kitchen.is_active).toBe(false)
    await owner.get('/api/orders').expect(200)
    await power(true)
    expect((await menu()).status).toBe(200)
    expectError(await power('no'), 400, 'VALIDATION_FAILED')
    expectError(await admin.patch('/api/admin/kitchens/9999/active').send({ is_active: true }), 404, 'NOT_FOUND')
  })

  test('finds kitchens by name, area, owner or email, and treats % as a normal letter', async () => {
    const admin = await newAdmin()
    const found = async (search) => (await admin.get(`/api/admin/kitchens?search=${encodeURIComponent(search)}`)).body.kitchens.map((kitchen) => kitchen.id)
    const unique = await newOwner('Zaiqa 100% House')
    expect(await found('zaiqa')).toEqual([unique.kitchen.id])
    expect(await found('0% h')).toEqual([unique.kitchen.id])
    expect(await found(unique.user.email)).toEqual([unique.kitchen.id])
    expect(await found('%%')).toEqual([])
    expect((await found('')).length).toBeGreaterThan(2)
    expectError(await admin.get(`/api/admin/kitchens?search=${'x'.repeat(81)}`), 400, 'VALIDATION_FAILED')
  })

  test('reads messages from the contact form, newest first, and the totals', async () => {
    const send = (values) => newBrowser().post('/api/public/contact').send({ name: 'Sana', email: 'sana@example.com', message: 'Can I use this for my bakery?', ...values })
    expect((await send()).body).toEqual({ result: 'sent' })
    await send({ message: '<script>alert(1)</script>' }).expect(201)
    expectError(await send({ email: 'x', message: 'short' }), 400, 'VALIDATION_FAILED')
    const admin = await newAdmin()
    const { messages } = (await admin.get('/api/admin/messages')).body
    expect(messages.map((row) => row.message)).toEqual(['<script>alert(1)</script>', 'Can I use this for my bakery?'])
    const { body } = await admin.get('/api/admin/overview')
    expect(body.kitchens.active + body.kitchens.switched_off).toBe(body.kitchens.total)
    expect(body.plans.free + body.plans.pro).toBe(body.kitchens.total)
    expect(body.orders.total).toBeGreaterThanOrEqual(body.orders.this_month)
  })
})
