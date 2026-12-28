// Compares the real answers with the examples in docs/API_CONTRACT.md: the same fields, with the same kinds of values.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, expect, test } from 'vitest'
import { addBiryani, addToMenu, dishOf, moveTo, newAdmin, newBrowser, newOrder, newOwner, orderOf, password, setTime } from './helpers.js'

const contract = readFileSync('docs/API_CONTRACT.md', 'utf8')
const sections = contract.split(/^### (?=\d+\. )/m).slice(1).map((text) => {
  const [, number, method, path] = text.match(/^(\d+)\. (\w+) (\S+)/)
  const example = text.match(/```json\n([\s\S]+?)```/)?.[1]
  return { number: Number(number), name: `${method} ${path}`, status: Number(text.match(/\*\*Success: (\d+)/)[1]), example: example && JSON.parse(example) }
})

/** { id: 4, items: [{ name: 'x' }] } becomes { id: 'number', items: [{ name: 'string' }] }. */
function shape(value) {
  if (Array.isArray(value)) return value.length ? [shape(value.at(-1))] : []
  if (value === null) return 'null'
  if (typeof value !== 'object') return typeof value
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, shape(value[key])]))
}

const answers = {}
beforeAll(async () => {
  setTime('2026-12-29T09:00')
  const owner = await newOwner("Ayesha's Kitchen")
  const admin = await newAdmin()
  const visitor = newBrowser()
  const day = '2026-12-31'
  const save = async (number, call) => { answers[number] = await call; return answers[number].body }

  await save(1, visitor.post('/api/auth/signup').send({ owner_name: 'A', kitchen_name: 'B', email: 'contract@example.com', password }))
  await save(2, visitor.post('/api/auth/login').send({ email: 'admin@homekitchen.test', password }))
  await save(4, owner.get('/api/auth/me'))
  await save(3, visitor.post('/api/auth/logout'))
  await save(9, visitor.post('/api/public/contact').send({ name: 'Sana', email: 'sana@example.com', message: 'A question about plans.' }))

  const { ingredient } = await save(11, owner.post('/api/ingredients').send({ name: 'Salt', unit: 'kg', unit_price_paisa: 5000 }))
  await save(12, owner.put(`/api/ingredients/${ingredient.id}`).send({ name: 'Salt', unit: 'kg', unit_price_paisa: 6000 }))
  await save(10, owner.get('/api/ingredients'))
  const { dish } = await save(15, owner.post('/api/dishes').send(dishOf(ingredient)))
  await save(17, owner.put(`/api/dishes/${dish.id}`).send(dishOf(ingredient)))
  await save(16, owner.get(`/api/dishes/${dish.id}`))
  await save(14, owner.get('/api/dishes'))
  await save(19, owner.get(`/api/dishes/${dish.id}/suggested-price?margin=40`))
  await save(18, owner.delete(`/api/dishes/${dish.id}`))
  await save(13, owner.delete(`/api/ingredients/${ingredient.id}`))

  const biryani = await addBiryani(owner)
  const { menu_item } = await save(21, owner.post('/api/menu').send({ dish_id: biryani.id, menu_date: day, portion_limit: 50 }))
  await save(22, owner.put(`/api/menu/${menu_item.id}`).send({ portion_limit: 60 }))
  await save(20, owner.get(`/api/menu?week=${day}`))
  answers[20].body.days = answers[20].body.days.filter((row) => row.items.length)
  const spare = await addToMenu(owner, biryani, '2027-01-01')
  await save(23, owner.delete(`/api/menu/${spare.id}`))
  // Next week already has this dish on Thursday, so that one is skipped.
  await addToMenu(owner, biryani, '2027-01-07')
  await save(24, owner.post('/api/menu/copy-last-week').send({ week: '2027-01-04' }))

  await save(5, visitor.get(`/api/public/kitchens/${owner.kitchen.slug}/menu`))
  answers[5].body.days = answers[5].body.days.filter((row) => row.items.length)
  const { order } = await save(6, visitor.post(`/api/public/kitchens/${owner.kitchen.slug}/orders`).send(orderOf([[menu_item, 3]], day)))
  await save(7, visitor.get(`/api/public/orders/${order.tracking_code}`))
  await save(8, visitor.post(`/api/public/orders/${order.tracking_code}/cancel`))

  const delivered = await newOrder(owner, [[menu_item, 1]], day)
  await moveTo(owner, delivered, 'delivered')
  const cooking = await newOrder(owner, [[menu_item, 2]], day)
  await save(27, owner.patch(`/api/orders/${cooking.id}/status`).send({ status: 'accepted' }))
  await save(28, owner.patch(`/api/orders/${delivered.id}/payment`).send({ payment_status: 'paid' }))
  await save(26, owner.get(`/api/orders/${cooking.id}`))
  await newOrder(owner, [[menu_item, 2]], day)
  await save(25, owner.get('/api/orders'))
  await save(39, visitor.get('/api/public/dishes'))
  setTime('2026-12-31T09:00')
  await save(29, owner.get('/api/reports/dashboard'))
  await save(30, owner.get('/api/reports/weekly'))
  await save(32, owner.get('/api/kitchen'))
  await save(33, owner.put('/api/kitchen').send({ name: 'A', phone: '', area: '', delivery_fee_paisa: 0, closing_time: '20:00', menu_theme: 'teal' }))
  await save(34, owner.post('/api/kitchen/demo-upgrade').send({ plan: 'pro' }))
  await save(31, owner.get('/api/reports/weekly.csv'))
  await save(35, admin.get('/api/admin/overview'))
  await save(36, admin.get('/api/admin/messages'))
  await save(37, admin.get('/api/admin/kitchens'))
  await save(38, admin.patch(`/api/admin/kitchens/${owner.kitchen.id}/active`).send({ is_active: false }))
})

test('the contract holds 39 operations', () => expect(sections.map((section) => section.number)).toEqual(Array.from({ length: 39 }, (_, index) => index + 1)))

test.each(sections)('$name answers as the contract says', ({ number, status, example }) => {
  expect(answers[number].status).toBe(status)
  if (example) expect(shape(answers[number].body)).toEqual(shape(example))
})

test('the contract and the backend know the same error codes', () => {
  const inContract = new Set([...contract.matchAll(/^\|.*\| \d{3} \| `([A-Z_]+)`|^\| \d{3} \| `([A-Z_]+)`/gm)].map((match) => match[1] ?? match[2]))
  inContract.add('VALIDATION_FAILED')
  const code = readdirSync('backend/src', { recursive: true }).filter((name) => name.endsWith('.js')).map((name) => readFileSync(join('backend/src', name), 'utf8')).join('\n')
  const inBackend = new Set([...code.matchAll(/(?:AppError\(\d{3}, |conflict\()'([A-Z_]+)'/g)].map((match) => match[1]))
  expect([...inBackend].sort()).toEqual([...inContract].sort())
})
