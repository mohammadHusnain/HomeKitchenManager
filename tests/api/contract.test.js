// Compares the real answers with the examples in docs/API_CONTRACT.md: the same fields, with the same kinds of values.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, expect, test, vi } from 'vitest'
import { config } from '../../backend/src/config.js'
import { addBiryani, addToMenu, dishOf, mailsTo, moveTo, newAdmin, newBrowser, newCustomer, newOrder, newOwner, newRider, orderOf, password, setTime, tokenIn } from './helpers.js'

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

  await save(1, visitor.post('/api/auth/signup').send({ owner_name: 'A', kitchen_name: 'B', place: 'shahkot/shahkot-city', email: 'contract@example.com', password }))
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
  await save(33, owner.put('/api/kitchen').send({ name: 'Zest Kitchen', phone: '', place: 'shahkot/shahkot-city', delivery_km: 10, delivery_fee_paisa: 0, closing_time: '20:00', menu_theme: 'teal' }))
  await save(34, owner.post('/api/kitchen/demo-upgrade').send({ plan: 'pro' }))
  await save(31, owner.get('/api/reports/weekly.csv'))
  await save(35, admin.get('/api/admin/overview'))
  await save(36, admin.get('/api/admin/messages'))
  await save(37, admin.get('/api/admin/kitchens'))
  await saveCustomerAnswers(save, owner, admin, biryani)
  await saveRiderAnswers(save, owner, admin, biryani)
  await save(38, admin.patch(`/api/admin/kitchens/${owner.kitchen.id}/active`).send({ is_active: false }))
})

/** Everything about customer accounts, the portal and messages. */
async function saveCustomerAnswers(save, owner, admin, biryani) {
  const visitor = newBrowser()
  const email = 'new-customer@example.com'
  await save(40, visitor.post('/api/auth/register').send({ name: 'Hina Tariq', email, password, password_again: password }))
  await save(41, visitor.post('/api/auth/resend-verification').send({ email }))
  await vi.waitFor(() => expect(mailsTo(email)).toHaveLength(1))
  await save(42, visitor.post('/api/auth/verify-email').send({ token: tokenIn(mailsTo(email).at(-1)) }))
  await save(43, visitor.post('/api/auth/forgot-password').send({ email }))
  await vi.waitFor(() => expect(mailsTo(email)).toHaveLength(2))
  await save(44, visitor.post('/api/auth/reset-password').send({ token: tokenIn(mailsTo(email).at(-1)), password, password_again: password }))
  await save(45, visitor.get('/api/auth/options'))
  config.google = { clientId: 'our-client', clientSecret: 'our-secret' }
  await save(46, visitor.get('/api/auth/google'))
  await save(47, visitor.get('/api/auth/google/callback'))

  const customer = await newCustomer()
  const contact = { customer_name: 'Hina Tariq', phone: '03015550000', place: 'shahkot/shahkot-city', address: 'House 12, Street 4, Gulberg, Lahore', instructions: 'Please ring twice.', save_address: true }
  const [saturday, sunday] = [await addToMenu(owner, biryani, '2027-01-02'), await addToMenu(owner, biryani, '2027-01-03')]
  await save(51, customer.post('/api/customer/cart').send({ menu_item_id: sunday.id, quantity: 1 }))
  await save(53, customer.delete(`/api/customer/cart/${sunday.id}`))
  await customer.post('/api/customer/cart').send({ menu_item_id: saturday.id, quantity: 1 })
  const { cart } = await save(52, customer.put(`/api/customer/cart/${saturday.id}`).send({ quantity: 3 }))
  await save(50, customer.get('/api/customer/cart'))
  const { orders: [order] } = await save(55, customer.post('/api/customer/orders').send({ ...contact, seen_total_paisa: cart.total_paisa }))
  await save(54, customer.delete('/api/customer/cart'))
  await save(56, customer.get('/api/customer/orders?state=open'))
  await save(57, customer.get(`/api/customer/orders/${order.reference}`))

  const { conversation } = await save(68, customer.post('/api/conversations').send({ kind: 'order', order_reference: order.reference }))
  await save(70, customer.post(`/api/conversations/${conversation.id}/messages`).send({ body: 'Could you make it less spicy?', client_id: 'contract-1' }))
  const { message } = (await owner.post(`/api/conversations/${conversation.id}/messages`).send({ body: 'Of course.', client_id: 'contract-2' })).body
  await save(67, customer.get('/api/conversations'))
  await save(74, customer.get('/api/notifications/counts'))
  await save(65, customer.get('/api/notifications'))
  await save(69, customer.get(`/api/conversations/${conversation.id}/messages`))
  await save(71, customer.post(`/api/conversations/${conversation.id}/read`).send({ message_id: message.id }))
  await save(66, customer.post('/api/notifications/read'))

  await save(58, customer.post(`/api/customer/orders/${order.reference}/cancel`))
  await customer.post('/api/customer/cart').send({ menu_item_id: saturday.id, quantity: 1 })
  const again = (await customer.get('/api/customer/cart')).body.cart
  await customer.post('/api/customer/orders').send({ ...contact, seen_total_paisa: again.total_paisa }).expect(201)
  await save(48, customer.get('/api/customer/home'))
  await save(49, customer.get('/api/customer/dishes?search=biryani'))

  // The other kitchen has no dishes, so the search leaves only the one with an example.
  await save(73, customer.get(`/api/customer/kitchens?place=shahkot/chak-82-rb&search=${answers[49].body.dishes[0].kitchen.name}`))
  await save(72, owner.post('/api/dishes/photo').type('image/png').send(Buffer.from('89504e470d0a1a0a', 'hex')))

  await save(59, customer.get('/api/customer/profile'))
  await save(60, customer.put('/api/customer/profile').send({ name: 'Hina Tariq', phone: '03015550000' }))
  const { addresses } = await save(61, customer.post('/api/customer/addresses').send({ label: 'Office', place: 'shahkot/shahkot-city', address: 'Plaza 5, Main Boulevard, Lahore' }))
  await save(62, customer.put(`/api/customer/addresses/${addresses[0].id}`).send({ label: 'Home', place: 'shahkot/shahkot-city', address: 'House 12, Street 4, Gulberg, Lahore', is_default: true }))
  await save(63, customer.delete(`/api/customer/addresses/${addresses[1].id}`))
  await save(64, customer.put('/api/customer/password').send({ old_password: password, password: 'another sentence', password_again: 'another sentence' }))
}

/** One order from the kitchen to the door, with its rider. */
async function saveRiderAnswers(save, owner, admin, biryani) {
  const rider = await newRider()
  await save(76, rider.state('available'))
  const order = await newOrder(owner, [[await addToMenu(owner, biryani, '2027-01-04'), 1]], '2027-01-04')
  await moveTo(owner, order, 'ready')
  const at = `/api/admin/deliveries/${order.reference}`
  await save(86, admin.post(`${at}/assign`).send({ rider_id: rider.user.id }))
  await save(80, rider.move(order, 'accepted'))
  await save(77, rider.post('/api/rider/location').send({ lat: 31.571, lng: 73.483, accuracy_m: 12 }))
  await save(75, rider.get('/api/rider/me'))
  await save(78, rider.get('/api/rider/deliveries'))
  await save(79, rider.get(`/api/rider/deliveries/${order.reference}`))
  await save(82, admin.get('/api/admin/riders'))
  await save(84, admin.get('/api/admin/deliveries'))
  await save(85, admin.get(at))
  await save(87, admin.post(`${at}/status`).send({ status: 'pending', reason: 'The rider is ill.' }))
  await save(83, admin.put(`/api/admin/riders/${rider.user.id}`).send({ name: 'Bilal Ahmed', phone: '03001234567', city: 'shahkot', state: 'available', capacity: 3, is_active: true }))
  await save(81, rider.put('/api/rider/password').send({ old_password: password, password: 'another sentence', password_again: 'another sentence' }))
}

test('the contract holds 87 operations', () => expect(sections.map((section) => section.number).sort((a, b) => a - b)).toEqual(Array.from({ length: 87 }, (_, index) => index + 1)))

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
