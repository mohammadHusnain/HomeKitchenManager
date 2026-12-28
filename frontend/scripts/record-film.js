/* global window, document, addEventListener */
// Records the product film of the landing page from the real website with demo data.
// 1. Start the website with a fresh demo database.
// 2. FFMPEG=path/to/ffmpeg OWNER_PASSWORD=... node frontend/scripts/record-film.js http://localhost:3000
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, devices } from '@playwright/test'
import sharp from 'sharp'

const [site = 'http://localhost:3000'] = process.argv.slice(2)
const { FFMPEG = 'ffmpeg', OWNER_PASSWORD } = process.env
const target = fileURLToPath(new URL('../src/film/', import.meta.url))
const work = mkdtempSync(join(tmpdir(), 'kitchen-film-'))
mkdirSync(target, { recursive: true })

const pause = (time) => new Promise((done) => { setTimeout(done, time) })
const shots = []
let onAir = null

/** Shows where a finger touches the screen. It exists only in the film. */
const showTouches = () => addEventListener('pointerdown', ({ clientX, clientY }) => {
  const dot = document.createElement('div')
  Object.assign(dot.style, { position: 'fixed', left: `${clientX - 18}px`, top: `${clientY - 18}px`, width: '36px', height: '36px', borderRadius: '50%', background: '#5A1E46', opacity: 0, zIndex: 999, pointerEvents: 'none' })
  const layer = document.querySelector('dialog[open]') ?? document.body
  layer.append(dot)
  dot.animate([{ opacity: 0.45, transform: 'scale(0.7)' }, { opacity: 0, transform: 'scale(1.3)' }], 500).finished.then(() => dot.remove())
}, true)

const browser = await chromium.launch()
async function newPhone() {
  const context = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 400, height: 720 }, deviceScaleFactor: 2 })
  await context.addInitScript(showTouches)
  const page = await context.newPage()
  const session = await context.newCDPSession(page)
  session.on('Page.screencastFrame', ({ data, sessionId }) => {
    if (onAir === page) shots.push({ time: performance.now(), data: Buffer.from(data, 'base64') })
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  return Object.assign(page, { roll: () => { onAir = page; return session.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 800, maxHeight: 1440 }) }, cut: () => { shots.push({ time: performance.now(), cut: true }); onAir = null; return session.send('Page.stopScreencast') } })
}
const type = (field, text) => field.pressSequentially(text, { delay: 45 })
const slide = (page, top) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'smooth' }), top)

const owner = await newPhone()
await owner.goto(`${site}/login`)
await owner.getByLabel('Email').fill('ayesha@example.com')
await owner.getByLabel('Password', { exact: true }).fill(OWNER_PASSWORD)
await owner.getByRole('main').getByRole('button', { name: 'Log in' }).click()
await owner.waitForURL('**/app')

// 1. Add a dish.
await owner.goto(`${site}/app/dishes/new`)
await owner.getByLabel('Selling price').waitFor()
await owner.roll()
await pause(600)
await owner.getByLabel('Name').tap()
await type(owner.getByLabel('Name'), 'Haleem')
await slide(owner, 390)
await pause(500)
for (const [index, [name, quantity]] of [['Beef', '1'], ['Lentils', '0.5'], ['Spice mix', '1']].entries()) {
  if (index > 0) { await owner.getByRole('button', { name: 'Add ingredient' }).tap(); await pause(250) }
  await owner.getByLabel('Ingredient', { exact: true }).nth(index).selectOption({ label: name })
  await type(owner.getByLabel('Quantity').nth(index), quantity)
  await pause(350)
}
await owner.getByLabel('Packaging').tap()
await type(owner.getByLabel('Packaging'), '20')
await owner.getByLabel('Other cost').tap()
await type(owner.getByLabel('Other cost'), '10')

// 2. See the profit.
await owner.getByLabel('Selling price').tap()
await owner.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }))
await pause(500)
await type(owner.getByLabel('Selling price'), '300')
await pause(2200)
const posterPicture = await owner.screenshot()
await owner.getByRole('button', { name: 'Save dish' }).tap()
await owner.getByText('Haleem was saved.').waitFor()
await pause(1300)
await owner.cut()

// Between two scenes: put the dish on the menu of the first open day.
const api = async (method, path, body) => (await owner.request.fetch(`${site}/api${path}`, { method, data: body, headers: { Origin: site } })).json()
const { dishes } = await api('GET', '/dishes')
const { days } = await api('GET', '/public/kitchens/ayeshas-kitchen/menu')
const day = days.find((row) => !row.is_closed && row.items.length > 0)
await api('POST', '/menu', { dish_id: dishes.find((dish) => dish.name === 'Haleem').id, menu_date: day.date, portion_limit: 12 })

// 3. A customer orders.
const customer = await newPhone()
await customer.goto(`${site}/k/ayeshas-kitchen`)
const more = customer.getByRole('button', { name: 'More portion of Haleem' })
await more.waitFor()
await customer.roll()
await pause(700)
await more.evaluate((button) => button.scrollIntoView({ block: 'center', behavior: 'smooth' }))
await pause(700)
await more.tap()
await pause(350)
await more.tap()
await pause(600)
await customer.getByRole('button', { name: 'Order', exact: true }).tap()
const form = customer.getByRole('dialog')
await pause(500)
await type(form.getByLabel('Your name'), 'Nadia Karim')
await type(form.getByLabel('Mobile number'), '03001234567')
await type(form.getByLabel('Address'), 'House 5, Gulberg')
await pause(300)
await owner.goto(`${site}/app/orders?status=new`)
await owner.getByRole('table', { name: 'Orders' }).waitFor()
await form.getByRole('button', { name: 'Place order' }).tap()
await customer.getByText('Waiting for the kitchen to answer').waitFor()
await pause(1600)
await customer.cut()

// 4. The order arrives by itself. The wait before it is cut to one second.
const row = owner.getByRole('row').filter({ hasText: 'Nadia Karim' }).last()
const before = await owner.getByRole('row').count()
await owner.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
const start = shots.length
await owner.roll()
while (await owner.getByRole('row').count() === before) await pause(50)
const arrived = performance.now()
await row.scrollIntoViewIfNeeded()
await pause(1500)
await row.getByRole('button', { name: /^Accept/ }).tap()
await pause(2000)
await owner.cut()
await browser.close()
const early = shots.slice(start).filter((shot) => shot.time < arrived - 1000)
if (early.length > 0) {
  early.at(-1).time = arrived - 1000
  shots.splice(start, early.length - 1)
}

// Every picture stays on the screen until the next one comes.
const list = []
shots.forEach((shot, index) => {
  if (shot.cut) return
  const file = join(work, `${String(index).padStart(5, '0')}.jpg`).replaceAll('\\', '/')
  writeFileSync(file, shot.data)
  list.push(`file '${file}'`, `duration ${((shots[index + 1].time - shot.time) / 1000).toFixed(4)}`)
})
list.push(list.at(-2))
writeFileSync(join(work, 'list.txt'), list.join('\n'))
const encode = (...options) => {
  const { status, stderr } = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(work, 'list.txt'), '-an', '-vf', 'fps=25,scale=800:1440,format=yuv420p', ...options], { encoding: 'utf8' })
  if (status !== 0) throw new Error(stderr)
}
encode('-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', join(target, 'film.mp4'))
encode('-c:v', 'libvpx-vp9', '-crf', '38', '-b:v', '0', '-row-mt', '1', '-cpu-used', '3', join(target, 'film.webm'))
await sharp(posterPicture).resize(800).webp({ quality: 78 }).toFile(join(target, 'poster.webp'))
rmSync(work, { recursive: true })
console.log(`The film was made from ${list.filter((line) => line.startsWith('duration')).length} pictures.`)
