// Starts the real server as its own program: T4 with two servers, a restart, and the log.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, expect, test } from 'vitest'

const running = new Set()
const kill = (server) => new Promise((done) => { running.delete(server); server.once('exit', done); server.kill() })
afterEach(() => Promise.all([...running].map(kill)))

async function start() {
  const server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'backend/src/server.js'], { env: { ...process.env, PORT: '0' } })
  running.add(server)
  const output = { text: '' }
  for (const stream of [server.stdout, server.stderr]) stream.on('data', (part) => { output.text += part })
  await expect.poll(() => output.text, { timeout: 10_000 }).toMatch(/ready on/)
  const address = output.text.match(/http:\/\/localhost:\d+/)[0]
  let cookie = ''
  const send = async (method, path, body) => {
    const response = await fetch(`${address}/api${path}`, { method, headers: { Origin: address, Cookie: cookie, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
    cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie
    return { status: response.status, body: await response.json() }
  }
  return { send, stop: () => kill(server), output }
}

test('two servers sell the last portion once, data survives a restart, and the log stays private', async () => {
  const [first, second] = await Promise.all([start(), start()])
  expect(existsSync(join(process.env.DATA_DIR, 'secrets.json'))).toBe(true)
  // Two servers started together, but only one admin was created.
  expect(readFileSync(join(process.env.DATA_DIR, 'demo-credentials.txt'), 'utf8').match(/admin@/g)).toHaveLength(1)

  const login = { email: 'restart@example.com', password: 'a long sentence' }
  const { body: { kitchen } } = await first.send('POST', '/auth/signup', { owner_name: 'Owner', kitchen_name: 'Restart Kitchen', place: 'shahkot/shahkot-city', ...login })
  await first.send('POST', '/auth/login', login)
  const { body: { ingredient } } = await first.send('POST', '/ingredients', { name: 'Chicken', unit: 'kg', unit_price_paisa: 65000 })
  const { body: { dish } } = await first.send('POST', '/dishes', { name: 'Karahi', category: 'curry', description: '', price_paisa: 40000, portions_per_batch: 10, packaging_cost_paisa: 0, other_cost_paisa: 0, recipe: [{ ingredient_id: ingredient.id, quantity: 1 }] })
  const day = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const { body: { menu_item } } = await first.send('POST', '/menu', { dish_id: dish.id, menu_date: day, portion_limit: 1 })

  const order = { customer_name: 'Secret Name', phone: '03015550123', place: 'shahkot/shahkot-city', address: 'Secret Street 5', delivery_date: day, items: [{ menu_item_id: menu_item.id, quantity: 1 }] }
  const answers = await Promise.all(Array.from({ length: 10 }, (_, index) => (index % 2 ? first : second).send('POST', `/public/kitchens/${kitchen.slug}/orders`, order)))
  expect(answers.map((answer) => answer.status).sort()).toEqual([201, ...Array(9).fill(409)])

  await Promise.all([first.stop(), second.stop()])
  const again = await start()
  expect((await again.send('POST', '/auth/login', login)).status).toBe(200)
  const { body } = await again.send('GET', '/orders')
  expect(body.orders).toHaveLength(1)
  expect(body.orders[0]).toMatchObject({ customer_name: 'Secret Name', phone: '+923015550123' })
  for (const { output } of [first, second, again]) expect(output.text).not.toMatch(/Secret|5550123|a long sentence|password_hash/)
}, 40_000)
