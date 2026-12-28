import { readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { run } from '../../backend/src/db/connection.js'
import { dishPhotos } from '../../shared/photos.js'
import { addDish, addIngredient, addToMenu, dishOf, newAdmin, newBrowser, newOrder, newOwner, setTime } from './helpers.js'

const forSale = async (kitchen) => (await newBrowser().get('/api/public/dishes').expect(200)).body.dishes.filter((dish) => dish.kitchen.slug === kitchen.slug)

test('a dish appears once, with today\'s price, its photo and its first open day', async () => {
  setTime('2026-12-28T10:00')
  const owner = await newOwner('Catalog Kitchen')
  const ingredient = await addIngredient(owner)
  const dish = await addDish(owner, ingredient, { name: 'Nihari', photo: 'beef-nihari' })
  await addDish(owner, ingredient, { name: 'Never on a menu' })
  // Today is closed already: orders end the evening before.
  await addToMenu(owner, dish, '2026-12-28')
  const wednesday = await addToMenu(owner, dish, '2026-12-30')
  await addToMenu(owner, dish, '2026-12-31')

  const [found, ...others] = await forSale(owner.kitchen)
  expect(others).toEqual([])
  expect(found).toMatchObject({ dish_name: 'Nihari', photo: 'beef-nihari', price_paisa: 40000, date: '2026-12-30', menu_item_id: wednesday.id, popularity: null, kitchen: { is_demo: false } })
  expect(JSON.stringify(found)).not.toMatch(/cost|profit|ordered|limit/)

  // The owner changes the price, and the landing page follows.
  await owner.put(`/api/dishes/${dish.id}`).send(dishOf(ingredient, { name: 'Nihari', photo: 'beef-nihari', price_paisa: 45000 })).expect(200)
  expect((await forSale(owner.kitchen))[0].price_paisa).toBe(45000)
})

test('a sold out day gives way to the next one, and then the dish is marked as sold out', async () => {
  setTime('2026-12-28T10:00')
  const owner = await newOwner('Sold Out Kitchen')
  const dish = await addDish(owner, await addIngredient(owner))
  const first = await addToMenu(owner, dish, '2026-12-30', 2)
  const second = await addToMenu(owner, dish, '2026-12-31', 1)
  await newOrder(owner, [[first, 2]], '2026-12-30')
  expect((await forSale(owner.kitchen))[0]).toMatchObject({ date: '2026-12-31', portions_left: 1, popularity: expect.any(Number) })
  await newOrder(owner, [[second, 1]], '2026-12-31')
  expect((await forSale(owner.kitchen))[0]).toMatchObject({ portions_left: 0 })
})

test('a kitchen that is switched off or full for the month is left out', async () => {
  setTime('2026-12-28T10:00')
  const owner = await newOwner('Closed Kitchen')
  const dish = await addDish(owner, await addIngredient(owner))
  const item = await addToMenu(owner, dish, '2026-12-30', 100)
  const admin = await newAdmin()
  await admin.patch(`/api/admin/kitchens/${owner.kitchen.id}/active`).send({ is_active: false }).expect(200)
  expect(await forSale(owner.kitchen)).toEqual([])
  await admin.patch(`/api/admin/kitchens/${owner.kitchen.id}/active`).send({ is_active: true }).expect(200)
  expect(await forSale(owner.kitchen)).toHaveLength(1)

  await newOrder(owner, [[item, 1]], '2026-12-30')
  for (let count = 1; count < 50; count += 1) run(`INSERT INTO orders (kitchen_id, tracking_code, reference, customer_name, phone, address, delivery_date, delivery_fee_paisa, total_paisa, created_at)
    VALUES (?1, ?2, ?2, 'A', '', '', '2026-12-30', 0, 0, '2026-12-28T05:00:00.000Z')`, owner.kitchen.id, `full-${count}`)
  expect(await forSale(owner.kitchen)).toEqual([])
})

test('only photos of the library are accepted, and every one of them has its files', async () => {
  const owner = await newOwner()
  const ingredient = await addIngredient(owner)
  const { body } = await owner.post('/api/dishes').send(dishOf(ingredient, { photo: '../secret' })).expect(400)
  expect(body.error.fields.photo).toBe('Choose a photo from the list.')
  const files = readdirSync('frontend/src/photos/dishes')
  for (const { name } of dishPhotos) expect(files).toEqual(expect.arrayContaining([`${name}-480.avif`, `${name}-960.avif`, `${name}-1600.avif`, `${name}-960.webp`]))
})
