// Customers find kitchens and talk to them. Kitchens show their own photos and hear about every order.
import { readdirSync, utimesSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, test } from 'vitest'
import { run } from '../../backend/src/db/connection.js'
import { uploads } from '../../backend/src/services/photos.js'
import { addBiryani, addDish, addIngredient, addToMenu, dishOf, expectError, newAdmin, newBrowser, newCustomer, newOwner, placeOrder, setTime } from './helpers.js'

const day = '2026-12-30'
const png = Buffer.from('89504e470d0a1a0a0000', 'hex')
let owner, other, customer, biryani, item
beforeAll(async () => {
  setTime('2026-12-28T09:00');
  [owner, other, customer] = [await newOwner('Ayesha Kitchen'), await newOwner('Zaiqa Kitchen'), await newCustomer('Hina Tariq')]
  biryani = await addBiryani(owner)
  item = await addToMenu(owner, biryani.dish ?? biryani, day)
})
const counts = async (who) => (await who.get('/api/notifications/counts')).body
const bell = async (who) => (await who.get('/api/notifications')).body.notifications

describe('own photos', () => {
  const upload = (who, file, type = 'image/png') => who.post('/api/dishes/photo').type(type).send(file)
  let ingredient
  beforeAll(async () => { ingredient = await addIngredient(owner, 'Sugar') })

  test('an uploaded photo is on the dish, and everybody can load it', async () => {
    const { photo } = (await upload(owner, png).expect(201)).body
    expect((await addDish(owner, ingredient, { name: 'Pulao', photo })).photo).toBe(photo)
    const answer = await newBrowser().get(`/uploads/${photo}`).expect(200)
    expect(answer.body).toEqual(png)
    expect(answer.headers).toMatchObject({ 'content-type': 'image/png', 'x-content-type-options': 'nosniff', 'cache-control': expect.stringContaining('immutable') })
  })

  test.each([['SVG with a script', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')], ['a web page', Buffer.from('<!doctype html>')], ['nothing', Buffer.alloc(0)]])('%s is not a photo, whatever it calls itself', async (_name, file) => {
    expectError(await upload(owner, file), 400, 'NOT_A_PHOTO')
  })

  test('a photo over 3 MB is too large', async () => expectError(await upload(owner, Buffer.concat([png, Buffer.alloc(3 * 1024 * 1024)])), 413, 'TOO_LARGE'))

  test('nobody can use the photo of another kitchen, or a file that is not a photo', async () => {
    const { photo } = (await upload(other, png)).body
    for (const name of [photo, 'upload-1-../../kitchen.db', `${photo.slice(0, -8)}xxxx.png`]) expectError(await owner.post('/api/dishes').send(dishOf(ingredient, { name: 'Stolen', photo: name })), 400, 'VALIDATION_FAILED')
    for (const path of ['/uploads/..%2fkitchen.db', '/uploads/%2e%2e/secrets.json']) expect((await newBrowser().get(path)).status).not.toBe(200)
    // There is no list of the files.
    expect((await newBrowser().get('/uploads/')).text).not.toContain('upload-')
  })

  test('a photo that no dish uses is deleted after a day', async () => {
    const used = (await upload(owner, png)).body.photo
    await addDish(owner, ingredient, { name: 'Zarda', photo: used })
    const unused = (await upload(owner, png)).body.photo
    for (const name of [used, unused]) utimesSync(join(uploads, name), new Date('2026-12-26'), new Date('2026-12-26'))
    const fresh = (await upload(owner, png)).body.photo
    const files = readdirSync(uploads)
    expect([used, unused, fresh].map((name) => files.includes(name))).toEqual([true, false, true])
  })
})

describe('kitchens', () => {
  test('customers see every open kitchen, those with dishes first', async () => {
    const { kitchens, total } = (await customer.get('/api/customer/kitchens')).body
    expect([total, kitchens.map((kitchen) => [kitchen.name, kitchen.dish_count])]).toEqual([2, [['Ayesha Kitchen', 1], ['Zaiqa Kitchen', 0]]])
    expect(kitchens[0].dishes).toHaveLength(1)
    expect((await customer.get('/api/customer/kitchens?search=zaiqa')).body.kitchens.map((kitchen) => kitchen.name)).toEqual(['Zaiqa Kitchen'])
  })

  test('the menu of one kitchen holds only its own dishes', async () => {
    const own = (await customer.get(`/api/customer/dishes?kitchen=${owner.kitchen.slug}`)).body
    expect([own.kitchen.name, own.dishes.length]).toEqual(['Ayesha Kitchen', 1])
    expect((await customer.get(`/api/customer/dishes?kitchen=${other.kitchen.slug}`)).body.dishes).toEqual([])
    for (const slug of ['nobody', '']) expectError(await customer.get(`/api/customer/dishes?kitchen=${slug}`), 404, 'NOT_FOUND')
  })
})

describe('the bell of a kitchen', () => {
  test('says who ordered what, for guests and for customers, and only to this kitchen', async () => {
    const menuItem = item.id ?? item
    await placeOrder(owner.kitchen, [[item, 2]], day, { customer_name: 'Bilal Ahmed' }).expect(201)
    await customer.post('/api/customer/cart').send({ menu_item_id: menuItem, quantity: 1 })
    const { cart } = (await customer.get('/api/customer/cart')).body
    expect(await counts(customer)).toEqual({ notifications: 0, messages: 0, cart: 1 })
    await customer.post('/api/customer/orders').send({ customer_name: 'Hina Tariq', phone: '03011234567', place: 'shahkot/shahkot-city', address: 'House 12, Street 4', seen_total_paisa: cart.total_paisa }).expect(201)
    expect((await bell(owner)).map((row) => row.text)).toEqual([expect.stringMatching(/^Hina Tariq ordered 1 × .*[Bb]iryani\.$/), expect.stringMatching(/^Bilal Ahmed ordered 2 × /)])
    expect([await counts(owner), await counts(other)]).toEqual([{ notifications: 2, messages: 0, cart: 0 }, { notifications: 0, messages: 0, cart: 0 }])
    await owner.post('/api/notifications/read').expect(200)
    expect((await counts(owner)).notifications).toBe(0)
  })
})

describe('asking a kitchen before an order', () => {
  const ask = (who, slug = owner.kitchen.slug) => who.post('/api/conversations').send({ kind: 'kitchen', kitchen_slug: slug })
  const say = (who, id, body, client_id) => who.post(`/api/conversations/${id}/messages`).send({ body, client_id }).expect(201)

  test('the customer and the cook talk, and each sees what is new', async () => {
    const { conversation } = (await ask(customer).expect(200)).body
    expect(conversation).toMatchObject({ kind: 'kitchen', order: null, kitchen_slug: owner.kitchen.slug, contact: { name: 'Ayesha Kitchen' } })
    expect((await ask(customer)).body.conversation.id).toBe(conversation.id)
    await say(customer, conversation.id, 'Can you make 20 portions for less?', 'ask-0001')
    expect(await counts(owner)).toMatchObject({ messages: 1, notifications: 1 })
    expect((await bell(owner))[0]).toMatchObject({ text: 'Hina Tariq wrote to you.', conversation_id: conversation.id })
    const [row] = (await owner.get('/api/conversations')).body.conversations
    expect(row).toMatchObject({ id: conversation.id, my_side: 'staff', unread: 1, contact: { name: 'Hina Tariq' } })
    await owner.post(`/api/conversations/${conversation.id}/read`).send({ message_id: row.last_message.id }).expect(200)
    expect(await counts(owner)).toMatchObject({ messages: 0, notifications: 0 })
    await say(owner, conversation.id, 'Yes, for Friday.', 'answer-0001')
    expect((await bell(customer))[0].text).toBe('Ayesha Kitchen wrote to you.')

    const admin = await newAdmin()
    for (const stranger of [other, admin, await newCustomer('Someone Else')]) expectError(await stranger.get(`/api/conversations/${conversation.id}/messages`), 404, 'NOT_FOUND')
  })

  test('only customers can start one, and only with an open kitchen', async () => {
    expectError(await ask(owner), 403, 'NOT_ALLOWED')
    expectError(await ask(customer, 'nobody'), 404, 'NOT_FOUND')
    expectError(await customer.post('/api/conversations').send({ kind: 'kitchen' }), 400, 'VALIDATION_FAILED')
    run('UPDATE kitchens SET is_active = 0 WHERE slug = ?', other.kitchen.slug)
    expectError(await ask(customer, other.kitchen.slug), 404, 'NOT_FOUND')
    expect((await customer.get('/api/customer/kitchens')).body.total).toBe(1)
  })
})
