// Messages, notifications and the WebSocket, with real connections.
import { randomUUID } from 'node:crypto'
import { afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WebSocket } from 'ws'
import { all, one, run } from '../../backend/src/db/connection.js'
import { addDish, addIngredient, addToMenu, address, cookieOf, expectError, newAdmin, newBrowser, newCustomer, newOwner, password, placeOrder, setTime } from './helpers.js'

const day = '2026-12-30'
const open = new Set()
afterEach(() => { for (const socket of open) socket.terminate(); open.clear() })

/** Connects like a page and keeps every event. */
async function connect(browser, options = {}) {
  const socket = new WebSocket(`${address.replace('http', 'ws')}${options.path ?? '/api/live'}`, { headers: { Origin: options.origin ?? address, Cookie: options.cookie ?? cookieOf(browser) } })
  open.add(socket)
  const page = { socket, events: [], closed: null }
  page.send = (type, data) => socket.send(JSON.stringify({ type, ...data }))
  page.of = (type) => page.events.filter((event) => event.type === type)
  page.wait = async (type, count = 1) => { await expect.poll(() => page.of(type).length, { interval: 5 }).toBeGreaterThanOrEqual(count); return page.of(type).at(-1) }
  socket.on('message', (data) => page.events.push(JSON.parse(data)))
  socket.on('close', (code) => { page.closed = code })
  await new Promise((done, fail) => { socket.on('open', done); socket.on('error', fail) })
  await page.wait('ready')
  return page
}
/** Long enough for an event that should not come. */
const moment = () => new Promise((done) => { setTimeout(done, 80) })

let owner, otherOwner, admin, customer, other, item
beforeAll(async () => {
  setTime('2026-12-28T09:00');
  [owner, otherOwner, admin] = [await newOwner('Zaiqa Kitchen'), await newOwner(), await newAdmin()]
  item = await addToMenu(owner, await addDish(owner, await addIngredient(owner)), day, 1000)
})
beforeEach(async () => { [customer, other] = [await newCustomer('Hina Tariq'), await newCustomer('Sara Ahmed')] })

async function newOrder(who = customer) {
  const { cart } = (await who.post('/api/customer/cart').send({ menu_item_id: item.id, quantity: 1 }).expect(200)).body
  return (await who.post('/api/customer/orders').send({ customer_name: 'Hina', phone: '03011234567', place: 'shahkot/shahkot-city', address: 'House 12', seen_total_paisa: cart.total_paisa }).expect(201)).body.orders[0]
}
const start = async (who, body) => (await who.post('/api/conversations').send(body)).body.conversation
const say = (who, id, body, client_id = randomUUID()) => who.post(`/api/conversations/${id}/messages`).send({ body, client_id })
const read = async (who, id, query = {}) => (await who.get(`/api/conversations/${id}/messages`).query(query)).body

describe('who may connect', () => {
  test('nobody without a login, from another website or at another address', async () => {
    for (const [options, status] of [[{ cookie: '' }, 401], [{ cookie: 'session=invented' }, 401], [{ origin: 'https://evil.example' }, 403], [{ origin: 'null' }, 403], [{ path: '/api/other' }, 404]]) {
      await expect(connect(customer, options)).rejects.toThrow(`Unexpected server response: ${status}`)
    }
  })

  test('logging out closes the pages of that browser only, and a new password closes all', async () => {
    const phone = newBrowser()
    await phone.post('/api/auth/login').send({ email: customer.user.email, password }).expect(200)
    const [first, second] = [await connect(customer), await connect(phone)]
    await customer.post('/api/auth/logout').expect(200)
    await expect.poll(() => first.closed).toBe(4401)
    expect(second.closed).toBeNull()
    await phone.put('/api/customer/password').send({ old_password: password, password: 'a new sentence', password_again: 'a new sentence' }).expect(200)
    await expect.poll(() => second.closed).toBe(4401)
  })

  test('a login that ended cannot be used through an open connection', async () => {
    const page = await connect(customer)
    run('DELETE FROM sessions WHERE user_id = ?', customer.user.id)
    page.send('typing:start', { conversation_id: 1 })
    await expect.poll(() => page.closed).toBe(4401)
  })
})

describe('support messages', () => {
  test('go live from the customer to the admin and back, are saved, and show who has read them', async () => {
    const { id } = await start(customer, { kind: 'support' })
    const [page, desk, stranger, kitchen] = [await connect(customer), await connect(admin), await connect(other), await connect(owner)]
    page.send('message:send', { conversation_id: id, body: ' Where is my order? ', client_id: 'client-0001' })
    const saved = await page.wait('message:saved')
    expect(saved).toMatchObject({ client_id: 'client-0001', message: { body: 'Where is my order?', side: 'customer', conversation_id: id } })
    // It was already in the database when the answer came.
    expect(one('SELECT body FROM chat_messages WHERE id = ?', saved.message.id).body).toBe('Where is my order?')
    expect((await desk.wait('message:new')).message).toEqual(saved.message)

    const [row] = (await admin.get('/api/conversations')).body.conversations.filter((conversation) => conversation.id === id)
    expect(row).toMatchObject({ contact: { name: 'Hina Tariq' }, unread: 1, my_side: 'staff', last_message: { body: 'Where is my order?' } })
    desk.send('message:read', { conversation_id: id, message_id: saved.message.id })
    expect(await page.wait('message:read')).toMatchObject({ conversation_id: id, side: 'staff', message_id: saved.message.id })

    desk.send('typing:start', { conversation_id: id })
    await page.wait('typing:start')
    expect(desk.of('typing:start')).toEqual([])
    desk.send('message:send', { conversation_id: id, body: 'It is on the way.', client_id: 'client-0002' })
    expect((await page.wait('message:new', 2)).message).toMatchObject({ body: 'It is on the way.', side: 'staff' })
    expect(await page.wait('notification:new')).toMatchObject({ notification: { text: 'The support team wrote to you.', conversation_id: id } })

    const [mine, theirs] = [await read(customer, id), await read(admin, id)]
    expect(mine.messages).toEqual(theirs.messages)
    expect(mine.messages.map((message) => message.body)).toEqual(['It is on the way.', 'Where is my order?'])
    expect((await customer.get('/api/notifications/counts')).body.messages).toBe(1)
    await customer.post(`/api/conversations/${id}/read`).send({ message_id: mine.messages[0].id }).expect(200)
    expect((await customer.get('/api/notifications/counts')).body.messages).toBe(0)
    expect((await customer.get('/api/notifications/counts')).body.notifications).toBe(0)
    await moment()
    expect([stranger.events, kitchen.events]).toEqual([[{ type: 'ready' }], [{ type: 'ready' }]])
  })

  test('there is one support conversation for each customer', async () => {
    const [first, second] = await Promise.all([start(customer, { kind: 'support' }), start(customer, { kind: 'support' })])
    expect(first.id).toBe(second.id)
    expectError(await owner.post('/api/conversations').send({ kind: 'support' }), 403, 'NOT_ALLOWED')
    expectError(await customer.post('/api/conversations').send({ kind: 'other' }), 400, 'VALIDATION_FAILED')
  })
})

describe('order messages', () => {
  test('are between the customer and the kitchen of that order', async () => {
    const order = await newOrder()
    const { id, contact } = await start(customer, { kind: 'order', order_reference: order.reference })
    expect(contact.name).toBe('Zaiqa Kitchen')
    expect((await start(owner, { kind: 'order', order_reference: order.reference })).id).toBe(id)
    const kitchen = await connect(owner)
    await say(customer, id, 'Less spicy, please.').expect(201)
    await kitchen.wait('message:new')
    await say(owner, id, 'Of course.').expect(201)
    expect((await customer.get('/api/notifications')).body.notifications[0].text).toBe(`Zaiqa Kitchen wrote to you about order ${order.reference}.`)
    expect((await owner.get('/api/conversations')).body.conversations[0]).toMatchObject({ id, order: { reference: order.reference }, contact: { name: 'Hina Tariq' } })

    for (const stranger of [other, otherOwner, admin]) {
      expectError(await stranger.get(`/api/conversations/${id}/messages`), 404, 'NOT_FOUND')
      expectError(await say(stranger, id, 'Hello'), 404, 'NOT_FOUND')
      expectError(await stranger.post(`/api/conversations/${id}/read`).send({ message_id: 1 }), 404, 'NOT_FOUND')
      expectError(await stranger.post('/api/conversations').send({ kind: 'order', order_reference: order.reference }), 404, 'NOT_FOUND')
      expect((await stranger.get('/api/conversations')).body.conversations.some((row) => row.id === id)).toBe(false)
      const page = await connect(stranger)
      for (const type of ['message:send', 'message:read', 'typing:start', 'typing:stop']) page.send(type, { conversation_id: id, body: 'x', client_id: 'client-0009', message_id: 1 })
      await page.wait('error', 4)
      expect(page.of('error').map((event) => event.code)).toEqual(Array(4).fill('NOT_FOUND'))
    }
    expect((await read(customer, id)).messages).toHaveLength(2)
  })

  test('a guest order has no conversation', async () => {
    const { reference } = (await placeOrder(owner.kitchen, [[item, 1]], day)).body.order
    expectError(await owner.post('/api/conversations').send({ kind: 'order', order_reference: reference }), 409, 'NO_ACCOUNT')
    expectError(await customer.post('/api/conversations').send({ kind: 'order', order_reference: reference }), 404, 'NOT_FOUND')
  })
})

describe('sending', () => {
  let id
  beforeEach(async () => { ({ id } = await start(customer, { kind: 'support' })) })

  test('the same message twice is saved once, also when it comes on both ways', async () => {
    const page = await connect(customer)
    page.send('message:send', { conversation_id: id, body: 'Once', client_id: 'client-1000' })
    page.send('message:send', { conversation_id: id, body: 'Once', client_id: 'client-1000' })
    await page.wait('message:saved', 2)
    await say(customer, id, 'Once', 'client-1000').expect(201)
    expect((await read(customer, id)).messages).toHaveLength(1)
    expect(page.of('message:new')).toHaveLength(1)
  })

  test('an id cannot be used in a second conversation', async () => {
    await say(customer, id, 'Hello', 'client-2000').expect(201)
    const second = await start(customer, { kind: 'order', order_reference: (await newOrder()).reference })
    expectError(await say(customer, second.id, 'Hello', 'client-2000'), 409, 'ID_USED')
  })

  test('messages keep their order, come in pages, and a page that was away finds what it missed', async () => {
    const page = await connect(customer)
    for (let number = 1; number <= 18; number += 1) page.send('message:send', { conversation_id: id, body: `Number ${number}`, client_id: `client-30${number}` })
    await page.wait('message:saved', 18)
    page.socket.terminate()
    for (let number = 19; number <= 35; number += 1) await say(admin, id, `Number ${number}`).expect(201)
    const first = await read(customer, id)
    const second = await read(customer, id, { before: first.next_before })
    expect([first.messages.length, second.messages.length, second.next_before]).toEqual([30, 5, null])
    expect([...first.messages, ...second.messages].map((message) => message.body)).toEqual(Array.from({ length: 35 }, (_, index) => `Number ${35 - index}`))
    // Many messages in one conversation are one line in the bell.
    expect((await customer.get('/api/notifications/counts')).body.notifications).toBe(1)
  })

  test('more than 20 messages in 10 seconds are refused', async () => {
    const answers = []
    for (let number = 0; number < 22; number += 1) answers.push((await say(customer, id, `Fast ${number}`)).status)
    expect(answers).toEqual([...Array(20).fill(201), 429, 429])
    const page = await connect(other)
    for (let number = 0; number < 70; number += 1) page.send('typing:start', { conversation_id: 1 })
    await expect.poll(() => page.closed).toBe(1008)
  })

  test('wrong events get an answer and change nothing', async () => {
    const page = await connect(customer)
    page.socket.send('not json')
    page.socket.send('null')
    page.send('__proto__', {})
    page.send('constructor', {})
    page.send('order:status', { order_id: 1, status: 'delivered' })
    await page.wait('error', 5)
    expect(page.of('error').map((event) => event.code)).toEqual(Array(5).fill('UNKNOWN_EVENT'))
    page.send('message:send', { conversation_id: id, body: '   ', client_id: 'client-4000' })
    page.send('message:send', { conversation_id: id, body: 'x'.repeat(2001), client_id: 'client-4001' })
    page.send('message:send', { conversation_id: String(id), body: 'x', client_id: 'client-4002' })
    page.send('message:send', { conversation_id: id, body: 'x', client_id: { $ne: 1 } })
    await page.wait('error', 9)
    expect(page.of('error').slice(5).map((event) => event.code)).toEqual(Array(4).fill('VALIDATION_FAILED'))
    expect((await read(customer, id)).messages).toEqual([])
    page.send('message:send', { conversation_id: id, body: 'x'.repeat(20_000), client_id: 'client-4003' })
    await expect.poll(() => page.closed).toBe(1009)
  })

  test('HTML in a message is only text, and reading never goes backwards or into the future', async () => {
    const html = '<img src=x onerror=alert(1)>'
    const first = (await say(admin, id, html)).body.message ?? (await say(customer, id, html)).body.message
    expect(first.body).toBe(html)
    await customer.post(`/api/conversations/${id}/read`).send({ message_id: 999_999_999 }).expect(200)
    expect(one('SELECT customer_read_id FROM conversations WHERE id = ?', id).customer_read_id).toBe(first.id)
    await customer.post(`/api/conversations/${id}/read`).send({ message_id: 1 }).expect(200)
    expect(one('SELECT customer_read_id FROM conversations WHERE id = ?', id).customer_read_id).toBe(first.id)
  })
})

describe('orders', () => {
  test('the kitchen hears about a new order at once, and only this customer about each step', async () => {
    const [page, stranger, kitchen, otherKitchen] = [await connect(customer), await connect(other), await connect(owner), await connect(otherOwner)]
    const order = await newOrder()
    expect(await kitchen.wait('order:new')).toEqual({ type: 'order:new', order_id: order.id, reference: order.reference })
    expect((await kitchen.wait('notification:new')).notification).toMatchObject({ order_id: order.id, text: expect.stringMatching(/^Hina ordered \d+ × /) })
    await owner.patch(`/api/orders/${order.id}/status`).send({ status: 'accepted' }).expect(200)
    expect(await page.wait('order:status')).toMatchObject({ reference: order.reference, status: 'accepted', payment_status: 'unpaid' })
    expect((await page.wait('notification:new', 2)).notification.text).toBe(`Zaiqa Kitchen confirmed your order ${order.reference}.`)
    await owner.patch(`/api/orders/${order.id}/payment`).send({ payment_status: 'paid' }).expect(200)
    expect(await page.wait('order:status', 2)).toMatchObject({ payment_status: 'paid' })
    await moment()
    expect([stranger.events, otherKitchen.events]).toEqual([[{ type: 'ready' }], [{ type: 'ready' }]])
  })

  test('a cancelled order reaches the kitchen, and a refused step tells nobody', async () => {
    const order = await newOrder()
    const [page, kitchen] = [await connect(customer), await connect(owner)]
    expectError(await owner.patch(`/api/orders/${order.id}/status`).send({ status: 'delivered' }), 409, 'STATUS_NOT_ALLOWED')
    await moment()
    expect(page.events).toHaveLength(1)
    await customer.post(`/api/customer/orders/${order.reference}/cancel`).expect(200)
    expect(await kitchen.wait('order:status')).toMatchObject({ order_id: order.id, status: 'cancelled' })
    // The customer cancelled, so only the kitchen has to be told.
    expect(all('SELECT text FROM notifications WHERE order_id = ? ORDER BY id', order.id).map((row) => row.text)).toEqual([`Your order ${order.reference} was sent to Zaiqa Kitchen.`, expect.stringMatching(/^Hina ordered /), `Hina cancelled the order ${order.reference}.`])
  })
})
