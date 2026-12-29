import { afterEach, describe, expect, test, vi } from 'vitest'
import { config } from '../../backend/src/config.js'
import { run } from '../../backend/src/db/connection.js'
import { findMailServers, mailServers } from '../../backend/src/lib/real-email.js'
import { cities, deliversTo, distanceKm, isArea, placeName } from '../../shared/places.js'
import { addBiryani, addToMenu, mailsTo, newBrowser, newCustomer, newOwner, password, setTime } from './helpers.js'

const day = '2026-12-31'
const settings = { name: 'K', phone: '', delivery_fee_paisa: 0, closing_time: '21:00', menu_theme: 'teal' }
/** A kitchen with one dish on one day. */
async function cookIn(place, delivery_km, name) {
  const owner = await newOwner(name)
  await owner.put('/api/kitchen').send({ ...settings, name, place, delivery_km }).expect(200)
  const dish = await addBiryani(owner)
  return Object.assign(owner, { item: await addToMenu(owner, dish, day) })
}

describe('The list of places', () => {
  test('has all 33 villages of Shahkot, no id twice, and every name can be read', () => {
    const areas = cities.flatMap((city) => city.areas)
    expect(new Set(areas.map((area) => area.id)).size).toBe(areas.length)
    expect(cities[0].areas.filter((area) => area.group === 'Villages')).toHaveLength(33)
    expect(areas.every((area) => isArea(area.id) && area.lat > 31 && area.lat < 32 && area.lng > 73 && area.lng < 75)).toBe(true)
    expect([placeName('shahkot/shahkot-city'), placeName('shahkot/chak-82-rb'), placeName('faisalabad'), placeName('nowhere')]).toEqual(['Shahkot city', 'Chak 82 RB, Shahkot', 'Faisalabad', ''])
  })
  test('distances are right within a few percent, and decide who gets a delivery', () => {
    // On the map, Shahkot and Lahore's Gulberg are 82 to 83 km apart.
    expect(distanceKm('shahkot/shahkot-city', 'lahore/gulberg')).toBeGreaterThan(80)
    expect(distanceKm('shahkot/shahkot-city', 'lahore/gulberg')).toBeLessThan(85)
    const kitchen = { place: 'shahkot/shahkot-city', delivery_km: 5 }
    expect([deliversTo(kitchen, 'shahkot/chak-82-rb'), deliversTo(kitchen, 'shahkot/chak-26-rb'), deliversTo({ place: '', delivery_km: 5 }, 'lahore/gulberg')]).toEqual([true, false, true])
  })
})

test('one place leads through every module: the front page, the portal, the cart, the order and the owner', async () => {
  setTime('2026-12-29T09:00')
  const near = await cookIn('shahkot/chak-82-rb', 5, 'Near Kitchen')
  const wide = await cookIn('shahkot/chak-26-rb', 30, 'Wide Kitchen')
  await cookIn('faisalabad/madina-town', 5, 'Faisalabad Kitchen')
  const customer = await newCustomer()
  const names = (rows) => rows.map((row) => row.kitchen?.name ?? row.name)
  const get = async (path) => (await customer.get(`/api${path}`).expect(200)).body

  // The front page. The map always knows every kitchen.
  const open = await get('/public/dishes?place=shahkot/shahkot-city')
  expect(names(open.dishes).sort()).toEqual(['Near Kitchen', 'Wide Kitchen'])
  expect(names(open.kitchens).sort()).toEqual(['Faisalabad Kitchen', 'Near Kitchen', 'Wide Kitchen'])
  // The portal. The nearest kitchen comes first.
  expect((await get('/customer/kitchens?place=shahkot/shahkot-city')).kitchens.map((row) => [row.name, row.distance_km])).toEqual([['Near Kitchen', 3], ['Wide Kitchen', 17]])
  expect(names((await get('/customer/dishes?place=faisalabad')).dishes)).toEqual(['Faisalabad Kitchen'])
  expect(names((await get('/customer/home?place=lahore')).next)).toEqual([])
  expect((await customer.get('/api/customer/dishes?place=mars').expect(400)).body.error.fields).toHaveProperty('place')

  // The backend refuses an order from too far away, whatever the page shows, and keeps the cart.
  await customer.post('/api/customer/cart').send({ menu_item_id: near.item.id, quantity: 1 }).expect(200)
  const { cart } = await get('/customer/cart')
  const order = { customer_name: 'Hina', phone: '03011234567', address: 'House 12, Street 4', seen_total_paisa: cart.total_paisa, save_address: true }
  const far = await customer.post('/api/customer/orders').send({ ...order, place: 'shahkot/chak-26-rb' }).expect(409)
  expect(far.body.error).toMatchObject({ code: 'TOO_FAR', fields: { place: 'Near Kitchen does not deliver to Chak 26 RB, Shahkot.' } })
  await customer.post('/api/customer/orders').send(order).expect(400)
  expect((await get('/customer/cart')).cart.portions).toBe(1)
  const placed = await customer.post('/api/customer/orders').send({ ...order, place: 'shahkot/chak-83-rb' }).expect(201)
  const { reference } = placed.body.orders[0]

  expect((await get(`/customer/orders/${reference}`)).order.area).toBe('Chak 83 RB, Shahkot')
  expect((await get('/customer/profile')).addresses[0]).toMatchObject({ place: 'shahkot/chak-83-rb', address: 'House 12, Street 4' })
  expect((await near.get('/api/orders')).body.orders[0].area).toBe('Chak 83 RB, Shahkot')
  // A guest gets the same answer as a customer.
  const guest = { customer_name: 'Guest', phone: '03011234567', address: 'House 1, Street 1', delivery_date: day }
  await newBrowser().post(`/api/public/kitchens/${near.kitchen.slug}/orders`).send({ ...guest, place: 'lahore/gulberg', items: [{ menu_item_id: near.item.id, quantity: 1 }] }).expect(409)
  await newBrowser().post(`/api/public/kitchens/${wide.kitchen.slug}/orders`).send({ ...guest, place: 'shahkot/shahkot-city', items: [{ menu_item_id: wide.item.id, quantity: 1 }] }).expect(201)
})

test('a kitchen from before there were places still takes orders, and only a filter leaves it out', async () => {
  setTime('2026-12-29T09:00')
  const old = await cookIn('shahkot/shahkot-city', 5, 'Old Kitchen')
  run("UPDATE kitchens SET place = '' WHERE id = ?", old.kitchen.id)
  const has = async (query) => (await newBrowser().get(`/api/public/dishes${query}`)).body.dishes.some((dish) => dish.kitchen.name === 'Old Kitchen')
  expect([await has(''), await has('?place=shahkot')]).toEqual([true, false])
  await newBrowser().post(`/api/public/kitchens/${old.kitchen.slug}/orders`).send({ customer_name: 'A', phone: '03011234567', place: 'lahore/gulberg', address: 'House 1', delivery_date: day, items: [{ menu_item_id: old.item.id, quantity: 1 }] }).expect(201)
})

describe('Only real email addresses', () => {
  const realFind = mailServers.find
  afterEach(() => { mailServers.find = realFind; config.checksEmailDomain = false; config.confirmsEmail = false })
  const join = (email) => newBrowser().post('/api/auth/register').send({ name: 'Hina', email, password, password_again: password })
  const start = (email) => newBrowser().post('/api/auth/signup').send({ owner_name: 'A', kitchen_name: 'K', place: 'shahkot/shahkot-city', email, password })
  const answer = (result) => { config.checksEmailDomain = true; config.confirmsEmail = true; mailServers.find = vi.fn(async () => { if (result instanceof Error) throw result; return result }) }
  const failure = (code) => Object.assign(new Error(code), { code })

  test.each([
    ['hina@gmial.com', 'Did you mean hina@gmail.com?'], ['hina@mailinator.com', 'not a temporary one'], ['abc@gmail.com', 'This Gmail address does not exist'], ['as_df-gh@gmail.com', 'This Gmail address does not exist'],
  ])('%s is refused for customers and for kitchen managers', async (email, message) => {
    for (const call of [join, start]) expect((await call(email).expect(400)).body.error.fields.email).toContain(message)
    expect(mailsTo(email)).toEqual([])
  })
  test('a made-up domain is refused, before an account is made or an email is sent', async () => {
    for (const result of [failure('ENOTFOUND'), failure('ENODATA'), [], [{ exchange: '', priority: 0 }]]) {
      answer(result)
      expect((await join('someone@qwxzk.pk').expect(400)).body.error.fields.email).toBe('"qwxzk.pk" cannot receive email. Please check your address.')
      await start('someone@qwxzk.pk').expect(400)
    }
    expect(mailsTo('someone@qwxzk.pk')).toEqual([])
  })
  test('a domain with a mail server passes, and only the domain is looked up', async () => {
    answer([{ exchange: 'mail.riphah.example', priority: 10 }])
    await join('real.person@riphah.example').expect(201)
    expect(mailServers.find.mock.calls).toEqual([['riphah.example']])
    // With the confirmation on, the right password does not open the account before the link was opened.
    expect((await newBrowser().post('/api/auth/login').send({ email: 'real.person@riphah.example', password }).expect(403)).body.error.code).toBe('EMAIL_NOT_VERIFIED')
  })
  test('a public DNS server is asked only when the own one does not work', async () => {
    const says = (result) => ({ resolveMx: vi.fn(async () => { if (result instanceof Error) throw result; return result }) })
    const other = says(['public'])
    expect(await findMailServers('a.pk', says(['own']), other)).toEqual(['own'])
    await expect(findMailServers('a.pk', says(failure('ENOTFOUND')), other)).rejects.toThrow('ENOTFOUND')
    expect(other.resolveMx).not.toHaveBeenCalled()
    expect(await findMailServers('a.pk', says(failure('ECONNREFUSED')), other)).toEqual(['public'])
  })
  test('without internet nobody is locked out: the link still decides', async () => {
    answer(failure('ECONNREFUSED'))
    await join('offline@riphah.example').expect(201)
    expect(mailsTo('offline@riphah.example')).toHaveLength(1)
  })
})
