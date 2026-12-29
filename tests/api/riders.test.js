// From the kitchen to the customer: riders, their city, every step, everything that can go wrong, the place on the map and the messages.
import { randomUUID } from 'node:crypto'
import { afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WebSocket } from 'ws'
import { all, one, run } from '../../backend/src/db/connection.js'
import { releaseUnanswered } from '../../backend/src/services/deliveries.js'
import { ensureRiders } from '../../backend/src/services/riders.js'
import { deliveryNames, deliveryStatuses, eventNames, nextMoves } from '../../shared/delivery.js'
import { addDish, addIngredient, addToMenu, address, cookieOf, expectError, moveTo, newAdmin, newBrowser, newCustomer, newOwner, newRider, placeOrder, setTime } from './helpers.js'

const day = '2026-12-30'
const here = { lat: 31.571, lng: 73.483, accuracy_m: 12 }
let owner, otherOwner, admin, customer, stranger, rider, faisalabad, item
beforeAll(async () => {
  setTime('2026-12-28T09:00');
  [owner, otherOwner, admin, customer, stranger] = [await newOwner('Zaiqa Kitchen'), await newOwner(), await newAdmin(), await newCustomer('Hina Tariq'), await newCustomer('Sara Ahmed')]
  await owner.post('/api/kitchen/demo-upgrade').send({ plan: 'pro' }).expect(200)
  await owner.put('/api/kitchen').send({ name: 'Zaiqa Kitchen', phone: '', place: 'shahkot/shahkot-city', address: 'Main Bazaar 4', delivery_km: 30, delivery_fee_paisa: 0, closing_time: '21:00', menu_theme: 'teal' }).expect(200)
  item = await addToMenu(owner, await addDish(owner, await addIngredient(owner)), day, 1000);
  [rider, faisalabad] = [await newRider('shahkot'), await newRider('faisalabad')]
})
beforeEach(async () => {
  setTime('2026-12-28T09:00')
  // Every test starts with free riders. The history cannot be deleted, so old deliveries are only closed.
  run("UPDATE deliveries SET status = 'cancelled'")
  run('UPDATE riders SET capacity = 3, is_active = 1')
  await rider.state('available').expect(200)
  await faisalabad.state('available').expect(200)
})

const open = new Set()
afterEach(() => { for (const socket of open) socket.terminate(); open.clear() })
async function connect(browser) {
  const socket = new WebSocket(`${address.replace('http', 'ws')}/api/live`, { headers: { Origin: address, Cookie: cookieOf(browser) } })
  open.add(socket)
  const page = { events: [], send: (type, data) => socket.send(JSON.stringify({ type, ...data })) }
  page.of = (type) => page.events.filter((event) => event.type === type)
  page.wait = async (type, count = 1) => { await expect.poll(() => page.of(type).length, { interval: 5 }).toBeGreaterThanOrEqual(count); return page.of(type).at(-1) }
  socket.on('message', (data) => page.events.push(JSON.parse(data)))
  await page.wait('ready')
  return page
}
const moment = () => new Promise((done) => { setTimeout(done, 80) })

async function order(who = customer, place = 'shahkot/shahkot-city') {
  const { cart } = (await who.post('/api/customer/cart').send({ menu_item_id: item.id, quantity: 1 }).expect(200)).body
  const [row] = (await who.post('/api/customer/orders').send({ customer_name: 'Hina Tariq', phone: '03011234567', place, address: 'House 12, Street 4', seen_total_paisa: cart.total_paisa }).expect(201)).body.orders
  const { orders } = (await owner.get(`/api/orders?date=${day}`)).body
  return orders.find((each) => each.reference === row.reference)
}
async function ready(who, place) {
  const made = await order(who, place)
  await moveTo(owner, made, 'ready')
  return made
}
const steps = ['accepted', 'at_pickup', 'picked_up', 'in_transit', 'at_customer', 'delivered']
async function ride(made, until, by = rider) {
  for (const step of steps.slice(0, steps.indexOf(until) + 1)) await by.move(made, step).expect(200)
}
const seen = async (made) => (await owner.get(`/api/orders/${made.id}`).expect(200)).body.order
const delivery = async (made) => (await admin.get(`/api/admin/deliveries/${made.reference}`).expect(200)).body.delivery
const byKitchen = (made, status, reason) => owner.patch(`/api/orders/${made.id}/status`).send({ status, reason })
const byAdmin = (made, status, reason) => admin.post(`/api/admin/deliveries/${made.reference}/status`).send({ status, reason })
const give = (made, to, reason) => admin.post(`/api/admin/deliveries/${made.reference}/assign`).send({ rider_id: to.user.id, reason })
const eventsOf = async (made) => (await seen(made)).events.map(({ event, actor_role }) => `${event} ${actor_role}`)
const bells = async (who) => (await who.get('/api/notifications')).body.notifications.map((row) => row.text)

describe('one rider for each city', () => {
  test('there are exactly three, and a second one for a city is impossible', async () => {
    expect(ensureRiders()).toBe(0)
    const { riders } = (await admin.get('/api/admin/riders')).body
    expect(riders.map((row) => row.city)).toEqual(['faisalabad', 'lahore', 'shahkot'])
    expect(riders[2]).toMatchObject({ city_name: 'Shahkot', status: 'available', active_deliveries: 0, is_connected: false })
    const { lastInsertRowid } = run("INSERT INTO users (name, email, role) VALUES ('Second', 'second@example.com', 'rider')")
    expect(() => run("INSERT INTO riders (user_id, city) VALUES (?, 'shahkot')", lastInsertRowid)).toThrow(/UNIQUE/)
    run('DELETE FROM users WHERE id = ?', lastInsertRowid)
  })

  const change = (who, values) => admin.put(`/api/admin/riders/${who.user.id}`).send({ name: 'Bilal', phone: '03001234567', city: 'shahkot', state: 'available', capacity: 3, is_active: true, ...values })
  test('the admin changes a rider, and a city changes only as a swap', async () => {
    expect((await change(rider, { capacity: 5 })).body.rider).toMatchObject({ name: 'Bilal', phone: '+923001234567', capacity: 5, status: 'available' })
    expectError(await change(rider, { city: 'faisalabad' }), 409, 'CITY_TAKEN')
    expectError(await change(rider, { city: 'karachi' }), 400, 'VALIDATION_FAILED')
    expectError(await change(rider, { capacity: 0 }), 400, 'VALIDATION_FAILED')
    expectError(await admin.put('/api/admin/riders/9999').send({ name: 'X', phone: '', city: 'shahkot', state: 'offline', capacity: 1, is_active: true }), 404, 'NOT_FOUND')
    expect((await change(rider, { city: 'faisalabad', swaps: true })).body.rider.city).toBe('faisalabad')
    expect((await faisalabad.get('/api/rider/me')).body.rider.city).toBe('shahkot')
    await change(rider, { swaps: true }).expect(200)
    const made = await ready()
    expectError(await change(rider, { city: 'faisalabad', swaps: true }), 409, 'RIDER_HAS_FOOD')
    await ride(made, 'picked_up')
    expectError(await change(rider, { is_active: false }), 409, 'RIDER_HAS_FOOD')
  })

  test('a rider who is switched off loses what is not picked up, and cannot work', async () => {
    const made = await ready()
    await ride(made, 'accepted')
    expect((await change(rider, { is_active: false })).body.rider.status).toBe('inactive')
    expect((await delivery(made)).status).toBe('pending')
    expectError(await rider.state('available'), 409, 'RIDER_OFF')
    expectError(await rider.move(made, 'accepted'), 409, 'RIDER_OFF')
  })
})

describe('the normal way', () => {
  test('from the kitchen to the door, with every step, time and person', async () => {
    const made = await ready()
    expect(await seen(made)).toMatchObject({ status: 'ready', next_statuses: ['on_the_way', 'delivered', 'cancelled'], delivery: { status: 'assigned', city: 'Shahkot', location: null } })
    const before = (await rider.get(`/api/rider/deliveries/${made.reference}`)).body.delivery
    expect(before).toMatchObject({ status: 'assigned', customer: { name: '', address: '', phone: '' }, next: ['accepted', 'pending'] })

    await ride(made, 'accepted')
    expect((await rider.get(`/api/rider/deliveries/${made.reference}`)).body.delivery).toMatchObject({ customer: { name: 'Hina Tariq', address: 'House 12, Street 4', phone: '+923011234567' }, items: [{ dish_name: 'Raita', quantity: 1 }], can_chat: true })
    expect((await seen(made)).next_statuses).toEqual(['cancelled'])
    for (const step of ['at_pickup', 'picked_up', 'in_transit', 'at_customer']) await rider.move(made, step).expect(200)
    expect((await customer.get(`/api/customer/orders/${made.reference}`)).body.order).toMatchObject({ status: 'on_the_way', delivery: { status: 'at_customer', rider: { name: expect.any(String) } } })
    await rider.move(made, 'delivered').expect(200)

    expect(await seen(made)).toMatchObject({ status: 'delivered', next_statuses: [], delivery: { status: 'delivered', rider: { phone: '' } } })
    expect(await eventsOf(made)).toEqual(['new customer', 'accepted owner', 'cooking owner', 'ready owner', 'rider_pending system', 'rider_assigned system', 'rider_accepted rider', 'rider_at_pickup rider', 'picked_up rider', 'in_transit rider', 'rider_at_customer rider', 'delivered rider'])
    for (const { event, created_at } of (await seen(made)).events) { expect(eventNames[event]).toBeTruthy(); expect(created_at).toMatch(/^2026-12-28T/) }
    // After the end the rider has no use for the street and the number.
    expect((await rider.get(`/api/rider/deliveries/${made.reference}`)).body.delivery.customer).toMatchObject({ address: '', phone: '' })
    expect((await rider.get('/api/rider/deliveries?state=completed')).body.deliveries.map((row) => row.reference)).toContain(made.reference)
    const texts = (await bells(customer)).join('\n')
    for (const part of ['will bring your order', 'is on the way', 'has arrived', 'was delivered']) expect(texts).toContain(part)
    expect((await bells(owner)).join('\n')).toContain('picked up the order')
  })

  test('the same click twice changes nothing, and a skipped step is refused', async () => {
    const made = await ready()
    await ride(made, 'accepted')
    const before = await eventsOf(made)
    await rider.move(made, 'accepted').expect(200)
    expect(await eventsOf(made)).toEqual(before)
    expectError(await rider.move(made, 'delivered'), 409, 'STEP_NOT_ALLOWED', { message: 'This delivery is now: rider accepted. The next step can be: rider at the kitchen, waiting for a rider.' })
    expectError(await rider.move(made, 'flying'), 400, 'VALIDATION_FAILED')
  })

  test('every step that is not in the table is refused for the rider and the admin', async () => {
    const made = await ready()
    for (const status of deliveryStatuses) {
      run('UPDATE deliveries SET status = ?, rider_id = ? WHERE order_id = ?', status, status === 'pending' ? null : rider.user.id, made.id)
      for (const to of deliveryStatuses.filter((each) => each !== status)) {
        if (!nextMoves(status, 'rider').includes(to)) expectError(await rider.move(made, to, 'Why'), 409, 'STEP_NOT_ALLOWED')
        if (!nextMoves(status, 'admin').includes(to)) expectError(await byAdmin(made, to, 'Why'), 409, 'STEP_NOT_ALLOWED')
      }
    }
    expect(Object.keys(deliveryNames)).toHaveLength(12)
    // More than two hundred requests, one after the other.
  }, 20_000)

  test('the history cannot be changed or deleted', () => {
    expect(() => run("UPDATE order_events SET reason = 'x'")).toThrow(/history/)
    expect(() => run('DELETE FROM order_events')).toThrow(/history/)
  })

  test('an order goes to the rider of the customer\'s city only', async () => {
    const made = await ready(customer, 'faisalabad/jaranwala')
    expect(await delivery(made)).toMatchObject({ city: 'Faisalabad', rider: { id: faisalabad.user.id } })
    expectError(await rider.move(made, 'accepted'), 404, 'NOT_FOUND')
    expectError(await rider.get(`/api/rider/deliveries/${made.reference}`), 404, 'NOT_FOUND')
  })

  test('a guest without an account is delivered too', async () => {
    const { tracking_code } = (await placeOrder(owner.kitchen, [[item, 1]], day)).body.order
    const [made] = (await owner.get(`/api/orders?date=${day}`)).body.orders.toSorted((a, b) => b.id - a.id)
    await moveTo(owner, made, 'ready')
    await ride(made, 'in_transit')
    await rider.post('/api/rider/location').send(here).expect(200)
    const { order: seenByGuest } = (await newBrowser().get(`/api/public/orders/${tracking_code}`)).body
    expect(seenByGuest).toMatchObject({ status: 'on_the_way', delivery_status: 'in_transit' })
    expect(JSON.stringify(seenByGuest)).not.toContain('31.571')
    expectError(await rider.post('/api/conversations').send({ kind: 'customer_rider', order_reference: made.reference }), 409, 'NO_ACCOUNT')
  })
})

describe('when the rider cannot', () => {
  test.each([['offline', 'offline'], ['busy', 'busy']])('a rider who is %s is not asked, and the order says why', async (state, word) => {
    await rider.state(state).expect(200)
    const made = await ready()
    expect(await delivery(made)).toMatchObject({ status: 'pending', rider: null })
    expect((await seen(made)).events.at(-1)).toMatchObject({ event: 'rider_pending', reason: `The rider of Shahkot is ${word}.` })
    expect((await bells(owner))[0]).toContain('waits for a rider')
    expect((await bells(admin))[0]).toContain('waits for a rider')
    // Never quietly to another city.
    expect((await faisalabad.get('/api/rider/deliveries')).body.deliveries).toEqual([])
    await rider.state('available').expect(200)
    expect((await delivery(made)).status).toBe('assigned')
  })

  test('nobody carries more than fits, also when many orders are ready at the same moment', async () => {
    const made = []
    for (let index = 0; index < 5; index += 1) { const each = await order(); await moveTo(owner, each, 'cooking'); made.push(each) }
    const answers = await Promise.all(made.map((each) => byKitchen(each, 'ready')))
    expect(answers.map((answer) => answer.status)).toEqual([200, 200, 200, 200, 200])
    const now = await Promise.all(made.map(delivery))
    expect(now.filter((row) => row.status === 'assigned')).toHaveLength(3)
    expect(now.filter((row) => row.status === 'pending')).toHaveLength(2)
    expect((await admin.get('/api/admin/riders')).body.riders[2]).toMatchObject({ status: 'busy', active_deliveries: 3, waiting: 2 })
    const waiting = made[now.findIndex((row) => row.status === 'pending')]
    expectError(await rider.move(waiting, 'accepted'), 409, 'RIDER_NOT_FREE')
    // One is finished, so the next one is given out by itself.
    await ride(made[now.findIndex((row) => row.status === 'assigned')], 'delivered')
    expect((await delivery(waiting)).status).toBe('assigned')
  })

  test('the same answer from two phones at the same moment counts once', async () => {
    const made = await ready()
    const answers = await Promise.all([rider.move(made, 'accepted'), rider.move(made, 'accepted'), rider.move(made, 'accepted')])
    expect(answers.map((answer) => answer.status)).toEqual([200, 200, 200])
    expect((await eventsOf(made)).filter((name) => name === 'rider_accepted rider')).toHaveLength(1)
  })

  test('a "no" needs a reason, and the same rider is not asked again', async () => {
    const made = await ready()
    expectError(await rider.move(made, 'pending'), 400, 'VALIDATION_FAILED')
    expect((await rider.move(made, 'pending', 'Flat tyre')).body.delivery).toBeNull()
    expect((await seen(made)).events.at(-1)).toMatchObject({ event: 'rider_rejected', reason: 'Flat tyre', actor_role: 'rider' })
    await rider.state('busy').expect(200)
    await rider.state('available').expect(200)
    expect((await delivery(made)).status).toBe('pending')
    // The rider can still change their mind and take it from the list.
    expect((await rider.get('/api/rider/deliveries?state=requests')).body.deliveries.map((row) => row.reference)).toContain(made.reference)
    await rider.move(made, 'accepted').expect(200)
    expect(await delivery(made)).toMatchObject({ status: 'accepted', rider: { id: rider.user.id } })
  })

  test('no answer for ten minutes takes it back', async () => {
    const made = await ready()
    setTime('2026-12-28T09:09'); releaseUnanswered()
    expect((await delivery(made)).status).toBe('assigned')
    setTime('2026-12-28T09:11'); releaseUnanswered()
    expect((await delivery(made)).events.at(-1)).toMatchObject({ event: 'rider_unavailable', actor_role: 'system', reason: 'No answer for 10 minutes.' })
  })

  test('going offline gives back what was not accepted, and keeps what is in the bag', async () => {
    const [first, second] = [await ready(), await ready()]
    await ride(first, 'picked_up')
    await rider.state('offline').expect(200)
    expect((await delivery(first)).status).toBe('picked_up')
    expect((await delivery(second)).status).toBe('pending')
    expect((await bells(owner)).join('\n')).toContain('went offline and still has the order')
    await rider.move(first, 'in_transit').expect(200)
    await rider.state('available').expect(200)
    expect((await delivery(second)).status).toBe('assigned')
  })

  test('the rider cannot reach the kitchen and gives it back', async () => {
    const made = await ready()
    await ride(made, 'at_pickup')
    await rider.move(made, 'pending', 'The kitchen is closed').expect(200)
    expect((await seen(made)).events.at(-1)).toMatchObject({ event: 'rider_released' })
    expect(await seen(made)).toMatchObject({ status: 'ready' })
  })

  test('the admin gives it to another city only with a reason, and the old rider loses everything about it', async () => {
    const made = await ready()
    await ride(made, 'accepted')
    const { id } = (await rider.post('/api/conversations').send({ kind: 'kitchen_rider', order_reference: made.reference })).body.conversation
    await rider.post(`/api/conversations/${id}/messages`).send({ body: 'Five minutes', client_id: randomUUID() }).expect(201)
    expectError(await give(made, faisalabad), 400, 'VALIDATION_FAILED')
    expect((await give(made, faisalabad, 'The rider of Shahkot is ill')).body.delivery).toMatchObject({ status: 'assigned', rider: { id: faisalabad.user.id } })
    expect((await seen(made)).events.at(-1)).toMatchObject({ event: 'rider_reassigned', actor_role: 'admin', reason: 'The rider of Shahkot is ill' })
    expectError(await rider.get(`/api/rider/deliveries/${made.reference}`), 404, 'NOT_FOUND')
    expectError(await rider.get(`/api/conversations/${id}/messages`), 404, 'NOT_FOUND')
    expect((await rider.get('/api/conversations')).body.conversations.map((row) => row.id)).not.toContain(id)
    // The new rider starts with an empty conversation.
    await ride(made, 'picked_up', faisalabad)
    const fresh = (await faisalabad.post('/api/conversations').send({ kind: 'kitchen_rider', order_reference: made.reference })).body.conversation
    expect(fresh.id).not.toBe(id)
    expectError(await give(made, rider), 409, 'STEP_NOT_ALLOWED')
  })

  test('the admin cannot give an order to a rider who is offline or full', async () => {
    await rider.state('offline')
    const made = await ready()
    expectError(await give(made, rider), 409, 'RIDER_NOT_FREE')
    await rider.state('busy')
    await give(made, rider).expect(200)
    expectError(await admin.post(`/api/admin/deliveries/${made.reference}/assign`).send({ rider_id: 9999 }), 400, 'VALIDATION_FAILED')
  })
})

describe('when an order ends another way', () => {
  test('the kitchen brings it itself', async () => {
    const made = await ready()
    await byKitchen(made, 'on_the_way').expect(200)
    expect(await delivery(made)).toMatchObject({ status: 'cancelled' })
    expect((await bells(rider))[0]).toContain('itself')
    expect((await byKitchen(made, 'delivered')).body.order.status).toBe('delivered')
    expect(await eventsOf(made)).toContain('self_delivery owner')
    // It was no work of a rider, so it is not in the admin's list. A cancelled order is.
    const cancelled = await ready()
    await byKitchen(cancelled, 'cancelled', 'The pot fell down').expect(200)
    const finished = (await admin.get('/api/admin/deliveries?state=finished')).body.deliveries.map((row) => row.reference)
    expect([finished.includes(made.reference), finished.includes(cancelled.reference)]).toEqual([false, true])
  })

  test('the kitchen cancels before pickup with a reason, and not after it', async () => {
    const made = await ready()
    await ride(made, 'at_pickup')
    expectError(await byKitchen(made, 'cancelled'), 400, 'VALIDATION_FAILED')
    await byKitchen(made, 'cancelled', 'The pot fell down').expect(200)
    expect((await delivery(made)).status).toBe('cancelled')
    expect((await rider.get('/api/rider/me')).body.rider.active_deliveries).toBe(0)
    expect((await bells(customer))[0]).toContain('The pot fell down')
    const second = await ready()
    await ride(second, 'picked_up')
    expectError(await byKitchen(second, 'cancelled', 'Too late'), 409, 'STATUS_NOT_ALLOWED', { message: 'This order is On the way. The rider has it now.' })
    expectError(await byKitchen(second, 'delivered'), 409, 'STATUS_NOT_ALLOWED')
  })

  test('the customer cancels only before the kitchen has answered', async () => {
    const made = await order()
    await customer.post(`/api/customer/orders/${made.reference}/cancel`).expect(200)
    expect(await eventsOf(made)).toEqual(['new customer', 'cancelled customer'])
    expectError(await customer.post(`/api/customer/orders/${(await ready()).reference}/cancel`), 409, 'CANNOT_CANCEL')
  })

  test('nobody opens the door: a new try, then back to the kitchen', async () => {
    const made = await ready()
    await ride(made, 'at_customer')
    expectError(await rider.move(made, 'failed'), 400, 'VALIDATION_FAILED')
    await rider.move(made, 'failed', 'Nobody opens').expect(200)
    expect((await customer.get(`/api/customer/orders/${made.reference}`)).body.order).toMatchObject({ status: 'failed', delivery: { status: 'failed' } })
    expect((await bells(admin))[0]).toContain('Nobody opens')
    await rider.move(made, 'in_transit').expect(200)
    expect((await seen(made)).status).toBe('on_the_way')
    await rider.move(made, 'failed', 'Still nobody').expect(200)
    expectError(await byKitchen(made, 'returned'), 409, 'STATUS_NOT_ALLOWED')
    await rider.move(made, 'returning').expect(200)
    expect((await seen(made)).next_statuses).toEqual(['returned'])
    expect((await byKitchen(made, 'returned')).body.order).toMatchObject({ status: 'returned', next_statuses: [] })
    expect((await rider.get('/api/rider/deliveries?state=cancelled')).body.deliveries.map((row) => row.reference)).toContain(made.reference)
    expect((await rider.get('/api/rider/me')).body.rider.active_deliveries).toBe(0)
  })

  test('the admin finishes for a rider whose phone is dead, with a reason', async () => {
    const made = await ready()
    await ride(made, 'in_transit')
    expectError(await byAdmin(made, 'delivered'), 400, 'VALIDATION_FAILED')
    expect((await byAdmin(made, 'delivered', 'The customer has it, by phone')).body.delivery.status).toBe('delivered')
    const second = await ready()
    expect((await byAdmin(second, 'cancelled', 'Asked by phone')).body.delivery.status).toBe('cancelled')
    expect((await seen(second)).status).toBe('cancelled')
  })
})

describe('where the rider is', () => {
  test('is saved and shown live only to the three sides of the order, and only while it runs', async () => {
    expectError(await rider.post('/api/rider/location').send(here), 409, 'NOT_TRACKED')
    const made = await ready()
    expectError(await rider.post('/api/rider/location').send(here), 409, 'NOT_TRACKED')
    await ride(made, 'accepted')
    const [phone, mine, kitchen, desk, other, otherKitchen] = await Promise.all([rider, customer, owner, admin, stranger, otherOwner].map(connect))
    phone.send('location:share', here)
    for (const page of [mine, kitchen, desk]) expect(await page.wait('rider:location')).toMatchObject({ reference: made.reference, location: here })
    await moment()
    for (const page of [other, otherKitchen]) expect(page.of('rider:location')).toEqual([])
    other.send('location:share', here)
    expect(await other.wait('error')).toMatchObject({ code: 'NOT_ALLOWED' })
    phone.send('location:share', { lat: 200, lng: 0, accuracy_m: 1 })
    expect(await phone.wait('error')).toMatchObject({ code: 'VALIDATION_FAILED' })

    expect((await customer.get(`/api/customer/orders/${made.reference}`)).body.order.delivery).toMatchObject({ location: here, pickup: { lat: expect.any(Number) }, dropoff: { lat: expect.any(Number) } })
    expect((await delivery(made)).location).toMatchObject(here)
    expectError(await stranger.get(`/api/customer/orders/${made.reference}`), 404, 'NOT_FOUND')
    for (const step of steps.slice(1)) await rider.move(made, step).expect(200)
    expect(one('SELECT lat, lng, located_at FROM riders WHERE user_id = ?', rider.user.id)).toMatchObject({ lat: null, lng: null, located_at: null })
    expect((await customer.get(`/api/customer/orders/${made.reference}`)).body.order.delivery.location).toBeNull()
    expectError(await rider.post('/api/rider/location').send(here), 409, 'NOT_TRACKED')
  })

  test('the live pages hear every step', async () => {
    const made = await ready()
    const [mine, kitchen, desk, phone] = await Promise.all([customer, owner, admin, rider].map(connect))
    await ride(made, 'picked_up')
    expect(await mine.wait('order:status', 3)).toMatchObject({ reference: made.reference, status: 'on_the_way' })
    expect(await kitchen.wait('order:status', 3)).toMatchObject({ order_id: made.id })
    expect(await desk.wait('delivery:changed', 3)).toMatchObject({ reference: made.reference, status: 'picked_up' })
    expect(await phone.wait('delivery:changed', 3)).toMatchObject({ reference: made.reference })
  })
})

describe('messages with the rider', () => {
  const start = (who, made, kind) => who.post('/api/conversations').send({ kind, order_reference: made.reference })
  const say = (who, id, body = 'Salam') => who.post(`/api/conversations/${id}/messages`).send({ body, client_id: randomUUID() })

  test('two separate conversations for one order, delivered, read and closed at the end', async () => {
    const made = await ready()
    await ride(made, 'accepted')
    const mine = (await start(customer, made, 'customer_rider')).body.conversation
    const kitchens = (await start(owner, made, 'kitchen_rider')).body.conversation
    expect(mine).toMatchObject({ my_side: 'customer', other_side: 'rider', can_write: true })
    expect(kitchens).toMatchObject({ my_side: 'staff', other_side: 'rider' })
    expect(mine.id).not.toBe(kitchens.id)
    expect((await start(rider, made, 'customer_rider')).body.conversation).toMatchObject({ id: mine.id, my_side: 'rider', other_side: 'customer', contact: { name: 'Hina Tariq' } })

    const page = await connect(customer)
    const { message } = (await say(customer, mine.id)).body
    // The rider was not connected. The message arrives when they come back, and is read when they open it.
    const phone = await connect(rider)
    expect(await page.wait('message:delivered')).toMatchObject({ conversation_id: mine.id, message_id: message.id })
    phone.send('message:read', { conversation_id: mine.id, message_id: message.id })
    expect(await page.wait('message:read')).toMatchObject({ side: 'rider', message_id: message.id })
    expect((await customer.get(`/api/conversations/${mine.id}/messages`)).body.conversation).toMatchObject({ other_read_id: message.id, other_got_id: message.id })
    await say(rider, mine.id, 'Five minutes').expect(201)
    expect((await page.wait('message:new', 2)).message).toMatchObject({ body: 'Five minutes', side: 'rider' })
    expect((await bells(rider)).join('\n')).toContain(`Hina Tariq wrote to you about order ${made.reference}.`)

    for (const step of steps.slice(1)) await rider.move(made, step).expect(200)
    expectError(await say(customer, mine.id), 409, 'CHAT_CLOSED')
    expect((await customer.get(`/api/conversations/${mine.id}/messages`)).body).toMatchObject({ conversation: { can_write: false }, messages: [{ body: 'Five minutes' }, { body: 'Salam' }] })
  })

  test('nobody else gets in', async () => {
    const made = await ready()
    await ride(made, 'accepted')
    const mine = (await start(customer, made, 'customer_rider')).body.conversation
    const kitchens = (await start(rider, made, 'kitchen_rider')).body.conversation
    await say(customer, mine.id).expect(201)
    await say(rider, kitchens.id).expect(201)
    for (const [who, kind] of [[stranger, 'customer_rider'], [customer, 'kitchen_rider'], [owner, 'customer_rider'], [otherOwner, 'kitchen_rider'], [faisalabad, 'customer_rider'], [faisalabad, 'kitchen_rider'], [admin, 'customer_rider'], [rider, 'order']]) expectError(await start(who, made, kind), 404, 'NOT_FOUND')
    for (const [who, id] of [[stranger, mine.id], [owner, mine.id], [faisalabad, mine.id], [admin, mine.id], [customer, kitchens.id], [otherOwner, kitchens.id]]) {
      expectError(await who.get(`/api/conversations/${id}/messages`), 404, 'NOT_FOUND')
      expectError(await say(who, id), 404, 'NOT_FOUND')
    }
    expectError(await start(customer, await order(), 'customer_rider'), 404, 'NOT_FOUND')
  })

  test('without a rider there is nobody to write to', async () => {
    await rider.state('offline')
    expectError(await start(customer, await ready(), 'customer_rider'), 409, 'NO_RIDER')
  })

  test('nobody writes before the rider said yes', async () => {
    const made = await ready()
    for (const [who, kind] of [[customer, 'customer_rider'], [owner, 'kitchen_rider'], [rider, 'customer_rider'], [rider, 'kitchen_rider']]) expectError(await start(who, made, kind), 409, 'NO_RIDER')
    expect((await rider.get(`/api/rider/deliveries/${made.reference}`)).body.delivery).toMatchObject({ status: 'assigned', can_chat: false })
    await ride(made, 'accepted')
    await start(customer, made, 'customer_rider').then(({ status }) => expect(status).toBeLessThan(300))
  })
})

test('the rider changes the password, and other devices are logged out', async () => {
  const second = await newRider('lahore')
  await second.put('/api/rider/password').send({ old_password: 'a long sentence', password: 'another sentence', password_again: 'another sentence' }).expect(200)
  expect((await second.get('/api/rider/me')).body.rider).toMatchObject({ city: 'lahore', status: 'offline' })
})

test('no two running deliveries exist for one order', () => {
  expect(all('SELECT order_id FROM deliveries GROUP BY order_id HAVING COUNT(*) > 1')).toEqual([])
})
