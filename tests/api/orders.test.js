import { beforeEach, describe, expect, test } from 'vitest'
import { addBiryani, addDish, addIngredient, addToMenu, expectError, moveTo, newBrowser, newOrder, newOwner, setTime } from './helpers.js'

let owner, biryani
beforeEach(async () => {
  setTime('2026-12-28T09:00')
  owner = await newOwner()
  biryani = await addBiryani(owner)
})
const moveOnce = (order, status) => owner.patch(`/api/orders/${order.id}/status`).send({ status })

describe('order management', () => {
  test('T8: an order moves one step at a time, and a final status never changes', async () => {
    const item = await addToMenu(owner, biryani, '2026-12-30')
    const order = await newOrder(owner, [[item, 2]], '2026-12-30')
    expectError(await moveOnce(order, 'delivered'), 409, 'STATUS_NOT_ALLOWED', { message: 'This order is New. It can only be accepted or rejected.' })
    await moveTo(owner, order, 'delivered')
    for (const status of ['accepted', 'ready', 'cancelled', 'rejected']) expectError(await moveOnce(order, status), 409, 'STATUS_NOT_ALLOWED')
    expectError(await moveOnce(order, 'new'), 400, 'VALIDATION_FAILED')
    expect((await owner.get(`/api/orders/${order.id}`)).body.order).toMatchObject({ status: 'delivered', next_statuses: [] })
  })

  test('T9: rejecting or cancelling gives the portions back', async () => {
    const item = await addToMenu(owner, biryani, '2026-12-30', 10)
    const left = async () => (await owner.get('/api/menu')).body.days[2].items[0].portions_left
    const [first, second] = [await newOrder(owner, [[item, 3]], '2026-12-30'), await newOrder(owner, [[item, 4]], '2026-12-30')]
    expect(await left()).toBe(3)
    await moveTo(owner, first, 'rejected')
    expect(await left()).toBe(6)
    await moveTo(owner, second, 'cancelled')
    expect(await left()).toBe(10)
  })

  test('payment can be marked and unmarked', async () => {
    const order = await newOrder(owner, [[await addToMenu(owner, biryani, '2026-12-30'), 1]], '2026-12-30')
    const pay = (payment_status) => owner.patch(`/api/orders/${order.id}/payment`).send({ payment_status })
    expect((await pay('paid')).body.order.payment_status).toBe('paid')
    expect((await pay('unpaid')).body.order.payment_status).toBe('unpaid')
    expectError(await pay('later'), 400, 'VALIDATION_FAILED')
    expectError(await owner.patch('/api/orders/9999/payment').send({ payment_status: 'paid' }), 404, 'NOT_FOUND')
  })

  test('X9: only accepted and cooking orders are portions to cook', async () => {
    const raita = await addDish(owner, await addIngredient(owner, 'Yogurt'), { name: 'Raita' })
    const [rice, side] = [await addToMenu(owner, biryani, '2026-12-30', 100), await addToMenu(owner, raita, '2026-12-30', 100)]
    for (const [index, status] of ['new', 'accepted', 'cooking', 'ready', 'delivered', 'rejected', 'cancelled'].entries()) {
      const order = await newOrder(owner, [[rice, index + 1], [side, 1]], '2026-12-30')
      if (status !== 'new') await moveTo(owner, order, status)
    }
    const { body } = await owner.get('/api/orders?date=2026-12-30')
    expect(body.days).toEqual([{ date: '2026-12-30', portions_to_cook: 7, dishes: [{ dish_name: 'Chicken biryani', portions: 5 }, { dish_name: 'Raita', portions: 2 }] }])
    expect(body.orders).toHaveLength(7)
    expect(body.orders[0].status).toBe('new')
    const filtered = (await owner.get('/api/orders?date=2026-12-30&status=ready')).body
    expect(filtered.orders.map((order) => order.status)).toEqual(['ready'])
    expect(filtered.days).toEqual(body.days)
    expectError(await owner.get('/api/orders?status=lost'), 400, 'VALIDATION_FAILED')
  })

  test('the list shows today and later, and a past day only when asked', async () => {
    await newOrder(owner, [[await addToMenu(owner, biryani, '2026-12-29'), 1]], '2026-12-29')
    setTime('2026-12-30T09:00')
    expect((await owner.get('/api/orders')).body.orders).toEqual([])
    expect((await owner.get('/api/orders?date=2026-12-29')).body.orders).toHaveLength(1)
  })
})

describe('reports', () => {
  /** 40 delivered portions on two days of one week, one of them in January. */
  async function deliverForty() {
    await owner.put('/api/kitchen').send({ name: 'Test', phone: '', place: 'shahkot/shahkot-city', delivery_km: 10, delivery_fee_paisa: 10000, closing_time: '21:00', menu_theme: 'teal' }).expect(200)
    const [december, january] = [await addToMenu(owner, biryani, '2026-12-30', 100), await addToMenu(owner, biryani, '2027-01-02', 100)]
    await moveTo(owner, await newOrder(owner, [[december, 25]], '2026-12-30'), 'delivered')
    await moveTo(owner, await newOrder(owner, [[january, 15]], '2027-01-02'), 'delivered')
    return january
  }
  const week = { orders_count: 2, portions: 40, revenue_paisa: 1600000, cost_paisa: 1060000, profit_paisa: 540000, margin_percent: 33.75 }

  test('T10, X10: only delivered orders count, without the delivery fee, across the new year', async () => {
    const january = await deliverForty()
    for (const status of ['cancelled', 'rejected', 'ready']) await moveTo(owner, await newOrder(owner, [[january, 5]], '2027-01-02'), status)
    await newOrder(owner, [[january, 5]], '2027-01-02')
    const { body } = await owner.get('/api/reports/weekly?week=2027-01-01')
    expect(body).toMatchObject({ week_start: '2026-12-28', week_end: '2027-01-03', totals: week })
    expect(body.dishes).toEqual([{ dish_id: biryani.id, dish_name: 'Chicken biryani', portions: 40, revenue_paisa: 1600000, cost_paisa: 1060000, profit_paisa: 540000, margin_percent: 33.75, is_loss: false }])
    expect((await owner.get('/api/reports/weekly?week=2027-01-04')).body).toMatchObject({ dishes: [], totals: { orders_count: 0, revenue_paisa: 0, margin_percent: null } })
    expectError(await owner.get('/api/reports/weekly?week=yesterday'), 400, 'VALIDATION_FAILED')
  })

  test('T6: a new price, cost or name never changes an old order or report', async () => {
    await deliverForty()
    const order = await newOrder(owner, [[{ id: (await owner.get('/api/menu')).body.days[2].items[0].id }, 1]], '2026-12-30')
    const before = [(await owner.get(`/api/orders/${order.id}`)).body, (await owner.get('/api/reports/weekly')).body, (await newBrowser().get(`/api/public/orders/${order.tracking_code}`)).body]
    const { dish } = (await owner.get(`/api/dishes/${biryani.id}`)).body
    await owner.put(`/api/dishes/${biryani.id}`).send({ ...dish, price_paisa: 99900 }).expect(200)
    await owner.put(`/api/ingredients/${dish.recipe[0].ingredient_id}`).send({ name: 'Chicken', unit: 'kg', unit_price_paisa: 99900 }).expect(200)
    const after = [(await owner.get(`/api/orders/${order.id}`)).body, (await owner.get('/api/reports/weekly')).body, (await newBrowser().get(`/api/public/orders/${order.tracking_code}`)).body]
    expect(after).toEqual(before)
  })

  test('the dashboard sums up today and this week', async () => {
    const item = await addToMenu(owner, biryani, '2026-12-29', 50)
    const [first, second, third] = [await newOrder(owner, [[item, 2]], '2026-12-29'), await newOrder(owner, [[item, 3]], '2026-12-29'), await newOrder(owner, [[item, 4]], '2026-12-29')]
    await moveTo(owner, first, 'accepted')
    await moveTo(owner, second, 'delivered')
    await moveTo(owner, third, 'rejected')
    const waiting = await newOrder(owner, [[item, 1]], '2026-12-29')
    setTime('2026-12-29T07:00')
    const { body } = await owner.get('/api/reports/dashboard')
    expect(body).toMatchObject({ today: '2026-12-29', today_orders_count: 3, portions_to_cook: 2, dishes_to_cook: [{ dish_name: 'Chicken biryani', portions: 2 }], week: { orders_count: 1, portions: 3, profit_paisa: 40500 }, best_dish: { dish_name: 'Chicken biryani', profit_paisa: 40500 } })
    expect(body.new_orders).toEqual([{ id: waiting.id, customer_name: 'Hina Tariq', delivery_date: '2026-12-29', portions: 1, total_paisa: 40000 }])
  })

  test('X11: the spreadsheet is for Pro, holds the same numbers and cannot run a formula', async () => {
    await deliverForty()
    expectError(await owner.get('/api/reports/weekly.csv'), 403, 'PRO_ONLY')
    await owner.post('/api/kitchen/demo-upgrade').send({ plan: 'pro' }).expect(200)
    const response = await owner.get('/api/reports/weekly.csv?week=2026-12-28')
    expect(response.headers['content-type']).toBe('text/csv; charset=utf-8')
    expect(response.headers['content-disposition']).toBe('attachment; filename=profit-2026-12-28.csv')
    expect(response.text.replace('\uFEFF', '').trim().split('\r\n')).toEqual(['Dish,Portions,Revenue (Rs),Cost (Rs),Profit (Rs),Margin (%)', 'Chicken biryani,40,16000.00,10600.00,5400.00,33.75', 'Total,40,16000.00,10600.00,5400.00,33.75'])

    const tricky = await addDish(owner, { id: biryani.recipe[0].ingredient_id }, { name: '=HYPERLINK("x"), hot' })
    const item = await addToMenu(owner, tricky, '2026-12-31')
    await moveTo(owner, await newOrder(owner, [[item, 1]], '2026-12-31'), 'delivered')
    expect((await owner.get('/api/reports/weekly.csv')).text).toContain(`"'=HYPERLINK(""x""), hot",1,`)
  })
})
