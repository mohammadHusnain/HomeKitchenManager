import { beforeEach, expect, test } from 'vitest'
import { addDish, addIngredient, addToMenu, expectError, logInAgain, newOrder, newOwner, setTime } from './helpers.js'

let owner, chicken, karahi
beforeEach(async () => {
  setTime('2026-12-28T09:00')
  owner = await newOwner()
  chicken = await addIngredient(owner)
  karahi = await addDish(owner, chicken, { name: 'Karahi' })
})

test('a week runs from Monday to Sunday, for any day in it, also across the new year', async () => {
  await addToMenu(owner, karahi, '2026-12-29', 12)
  for (const week of ['2026-12-28', '2026-12-31', '2027-01-03']) {
    const { body } = await owner.get(`/api/menu?week=${week}`)
    expect([body.week_start, body.week_end, body.days.length]).toEqual(['2026-12-28', '2027-01-03', 7])
    expect(body.days[1]).toMatchObject({ date: '2026-12-29', is_past: false, is_closed: false, closes_at: '2026-12-28T21:00:00+05:00' })
    expect(body.days[1].items[0]).toMatchObject({ dish_name: 'Karahi', portion_limit: 12, portions_ordered: 0, portions_left: 12 })
  }
  expectError(await owner.get('/api/menu?week=2026-02-30'), 400, 'VALIDATION_FAILED')
})

test('a dish is added once for each day, and never to a past day', async () => {
  await addToMenu(owner, karahi, '2026-12-28')
  const add = (menu_date, dish_id = karahi.id) => owner.post('/api/menu').send({ dish_id, menu_date, portion_limit: 5 })
  expectError(await add('2026-12-28'), 409, 'ALREADY_ON_MENU')
  expectError(await add('2026-12-27'), 409, 'DAY_PASSED')
  expectError(await add('2026-12-29', 9999), 404, 'NOT_FOUND')
  expectError(await owner.post('/api/menu').send({ dish_id: karahi.id, menu_date: '2026-12-29', portion_limit: 0 }), 400, 'VALIDATION_FAILED')
})

test('a limit cannot go below the portions already ordered', async () => {
  const item = await addToMenu(owner, karahi, '2026-12-30', 10)
  await newOrder(owner, [[item, 3]], '2026-12-30')
  const change = (portion_limit) => owner.put(`/api/menu/${item.id}`).send({ portion_limit })
  const message = 'Customers already ordered 3 portions. The limit cannot be lower.'
  expectError(await change(2), 409, 'LIMIT_TOO_LOW', { message, fields: { portion_limit: message } })
  expect((await change(3)).body.menu_item).toMatchObject({ portion_limit: 3, portions_ordered: 3, portions_left: 0 })
  expectError(await owner.delete(`/api/menu/${item.id}`), 409, 'HAS_ORDERS')
})

test('an unordered dish can be removed, and a past day cannot change', async () => {
  const [first, second] = [await addToMenu(owner, karahi, '2026-12-28'), await addToMenu(owner, karahi, '2026-12-29')]
  expect((await owner.delete(`/api/menu/${second.id}`)).body).toEqual({ result: 'deleted' })
  setTime('2026-12-29T00:01')
  expectError(await owner.put(`/api/menu/${first.id}`).send({ portion_limit: 5 }), 409, 'DAY_PASSED')
  expectError(await owner.delete(`/api/menu/${first.id}`), 409, 'DAY_PASSED')
})

test('X5: copying last week skips hidden dishes, passed days and what is already there, and says so', async () => {
  const nihari = await addDish(owner, chicken, { name: 'Nihari' })
  await addToMenu(owner, karahi, '2026-12-28', 10)
  await addToMenu(owner, nihari, '2026-12-30', 10)
  await addToMenu(owner, karahi, '2026-12-31', 10)
  await addToMenu(owner, karahi, '2027-01-02', 15)
  await addToMenu(owner, karahi, '2027-01-07', 40)
  await owner.delete(`/api/dishes/${nihari.id}`).expect(200)
  setTime('2027-01-05T09:00')
  await logInAgain(owner)
  const { body } = await owner.post('/api/menu/copy-last-week').send({ week: '2027-01-05' })
  expect(body).toEqual({
    week_start: '2027-01-04', copied_count: 1,
    skipped: [
      { dish_name: 'Karahi', date: '2027-01-04', reason: 'day_passed' },
      { dish_name: 'Nihari', date: '2027-01-06', reason: 'hidden' },
      { dish_name: 'Karahi', date: '2027-01-07', reason: 'already_there' },
    ],
  })
  const { days } = (await owner.get('/api/menu')).body
  expect(days[3].items[0].portion_limit).toBe(40)
  const copied = days[5].items[0]
  expect(copied.portion_limit).toBe(15)
  await owner.put(`/api/menu/${copied.id}`).send({ portion_limit: 25 }).expect(200)
  expectError(await owner.post('/api/menu/copy-last-week').send({ week: '2027-03-01' }), 409, 'NOTHING_TO_COPY')
})
