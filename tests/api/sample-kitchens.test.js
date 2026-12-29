import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { cities } from '../../shared/places.js'
import { all, one } from '../../backend/src/db/connection.js'
import { credentialsFile } from '../../backend/src/lib/secrets.js'
import { addSampleKitchens } from '../../backend/src/sample-kitchens.js'
import { remove, renewDemoMenus } from '../../backend/src/services/menu.js'
import { newBrowser, newCustomer, newOwner, setTime } from './helpers.js'

const areas = cities.flatMap((city) => city.areas)
const count = (table) => one(`SELECT COUNT(*) AS count FROM ${table}`).count
const menuOf = async (who, query) => (await who.get('/api/customer/dishes').query(query).expect(200)).body

test('every area gets a kitchen with dishes that a customer can order, and nothing that was there changes', async () => {
  setTime('2026-12-30T22:30')
  const [owner, customer] = [await newOwner('Real Kitchen'), await newCustomer()]
  const before = one('SELECT * FROM kitchens WHERE id = ?', owner.kitchen.id)
  expect(await addSampleKitchens()).toBe(areas.length)
  expect(one('SELECT * FROM kitchens WHERE id = ?', owner.kitchen.id)).toEqual(before)
  expect(count('kitchens')).toBe(areas.length + 1)

  for (const city of cities) expect((await menuOf(customer, { place: city.id })).total).toBe(city.areas.length * 3)
  for (const area of areas) {
    const { dishes } = await menuOf(customer, { place: area.id })
    // The kitchen of the area itself comes first.
    const own = dishes.filter((dish) => dish.kitchen.place === area.id)
    expect([area.id, own.length, dishes.indexOf(own[0])]).toEqual([area.id, 3, 0])
    expect(own.every((dish) => dish.price_paisa > 0 && dish.photo && dish.portions_left === 20 && dish.kitchen.is_demo)).toBe(true)
    // Ordering is what counts: with an address in this very area, for the first day that is open.
    const { cart } = (await customer.post('/api/customer/cart').send({ menu_item_id: own[0].menu_item_id, quantity: 1 }).expect(200)).body
    const { orders } = (await customer.post('/api/customer/orders').send({ customer_name: 'Hina', phone: '03011234567', place: area.id, address: 'House 12', seen_total_paisa: cart.total_paisa }).expect(201)).body
    expect(orders).toHaveLength(1)
  }

  // No dish is sold at a loss.
  expect(one('SELECT COUNT(*) AS count FROM order_items WHERE saved_cost_paisa >= saved_price_paisa').count).toBe(0)
  const costs = all(`SELECT d.name, d.price_paisa, (d.packaging_cost_paisa + d.other_cost_paisa) + (SELECT SUM(r.quantity * i.unit_price_paisa) FROM recipe_items r JOIN ingredients i ON i.id = r.ingredient_id WHERE r.dish_id = d.id) / d.portions_per_batch AS cost FROM dishes d`)
  expect(costs.filter((dish) => dish.cost >= dish.price_paisa)).toEqual([])

  // The login of an area is easy to find, and its kitchen has the order and can answer.
  const [, , password] = readFileSync(credentialsFile, 'utf8').match(/Chak 44 RB, Shahkot \(sample\)\n +Email: +(chak-44-rb\.shahkot@example\.com)\n +Password: (\S+)/)
  const cook = newBrowser()
  await cook.post('/api/auth/login').send({ email: 'chak-44-rb.shahkot@example.com', password }).expect(200)
  expect((await cook.get('/api/orders?status=new')).body.orders).toHaveLength(1)
  expect((await cook.get('/api/notifications/counts')).body.notifications).toBe(1)

  expect(await addSampleKitchens()).toBe(0)
  expect(count('kitchens')).toBe(areas.length + 1)
}, 60_000)

test('the menus of demo kitchens never run out, and a day that somebody changed stays as it is', () => {
  const lastDates = () => all('SELECT MAX(menu_date) AS last, COUNT(*) AS rows FROM menu_items GROUP BY kitchen_id')
  const { id, kitchen_id } = one("SELECT id, kitchen_id FROM menu_items WHERE menu_date = '2027-01-03'")
  remove({ id: kitchen_id }, id)
  renewDemoMenus()
  expect(new Set(lastDates().map((row) => row.last))).toEqual(new Set(['2027-01-06']))
  expect(count(`menu_items WHERE kitchen_id = ${kitchen_id} AND menu_date = '2027-01-03'`)).toBe(2)
  // Again changes nothing.
  const rows = count('menu_items')
  renewDemoMenus()
  expect(count('menu_items')).toBe(rows)
  // The computer was off for a month.
  setTime('2027-02-10T09:00')
  renewDemoMenus()
  expect(all("SELECT menu_date, COUNT(*) AS dishes FROM menu_items WHERE menu_date >= '2027-01-08' AND kitchen_id <> ? GROUP BY menu_date", kitchen_id)).toEqual(['10', '11', '12', '13', '14', '15', '16', '17'].map((day) => ({ menu_date: `2027-02-${day}`, dishes: (areas.length - 1) * 3 })))
  // The real kitchen plans for itself.
  expect(count("menu_items m JOIN kitchens k ON k.id = m.kitchen_id WHERE k.is_demo = 0")).toBe(0)
})
