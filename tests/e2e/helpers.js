import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test as base } from '@playwright/test'

/** The tests never ask the map service. They get one empty picture for every part of the map. */
const emptyPicture = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route('https://tile.openstreetmap.org/**', (route) => route.fulfill({ contentType: 'image/png', body: emptyPicture }))
    await use(context)
  },
})

export const accounts = {
  owner: { email: 'ayesha@example.com', home: '/app' },
  proOwner: { email: 'bilal@example.com', home: '/app' },
  customer: { email: 'hina@example.com', home: '/portal' },
  admin: { email: 'admin@homekitchen.test', home: '/admin' },
  // Most tests cook in Shahkot, so the tests about riders use the other two cities.
  faisalabadRider: { email: 'rider.faisalabad@homekitchen.test', home: '/rider' },
  lahoreRider: { email: 'rider.lahore@homekitchen.test', home: '/rider' },
}

/** The demo data command generates the passwords, so they are read from its file. */
export function passwordOf(email) {
  const saved = readFileSync(join(process.env.E2E_DATA_DIR, test.info().project.name, 'demo-credentials.txt'), 'utf8')
  return saved.split('Email:').find((part) => part.trim().startsWith(email)).match(/Password: (\S+)/)[1]
}

export async function logIn(page, who) {
  const { email, home } = accounts[who]
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(passwordOf(email))
  await page.getByRole('main').getByRole('button', { name: 'Log in' }).click()
  // Checking a password is slow on purpose. Many tests log in at the same moment, so this may take a while.
  await expect(page).toHaveURL(new RegExp(`${home}$`), { timeout: 20_000 })
}

/** After registering, the login page opens by itself with the new email. Only the password is missing. */
export async function firstLogin(page, password) {
  await expect(page).toHaveURL(/\/login\?as=(customer|kitchen)$/)
  await expect(page.getByLabel('Email')).toHaveValue(/@/)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('main').getByRole('button', { name: 'Log in' }).click()
}

/** The two lists for the place, on a page or in a dialog. */
export async function pickPlace(where, city = 'Shahkot', area = 'Shahkot city') {
  await where.getByLabel('City').selectOption(city)
  if (area) await where.getByLabel('Area or village').selectOption(area)
}

let kitchenCount = 0
/** Makes a kitchen with one dish on one day, through the API. Tests that change much use their own kitchen. */
export async function newKitchen(request, { kitchen_name, dish: dishName, description = '', price_paisa = 30000, ingredient: ingredientName = 'Lentils', day, place = 'shahkot/shahkot-city' }) {
  const { name: screen, use: { baseURL } } = test.info().project
  const post = async (path, data = {}) => {
    const answer = await request.post(`/api${path}`, { headers: { Origin: baseURL }, data })
    expect(answer.ok(), `${path}: ${await answer.text()}`).toBe(true)
    return answer.json()
  }
  kitchenCount += 1
  const email = `owner-${screen}-${test.info().workerIndex}-${kitchenCount}@example.com`
  const password = 'a short sentence'
  const { kitchen } = await post('/auth/signup', { owner_name: 'Test Owner', kitchen_name, place, email, password })
  await post('/auth/login', { email, password })
  const { ingredient } = await post('/ingredients', { name: ingredientName, unit: 'kg', unit_price_paisa: 38000 })
  const { dish } = await post('/dishes', { name: dishName, category: 'curry', description, price_paisa, portions_per_batch: 10, packaging_cost_paisa: 2000, other_cost_paisa: 1000, recipe: [{ ingredient_id: ingredient.id, quantity: 2 }] })
  const { menu_item } = await post('/menu', { dish_id: dish.id, menu_date: day, portion_limit: 20 })
  // The page takes over the login of these requests, so no password has to be typed.
  const takeOver = async (page) => page.context().addCookies((await request.storageState()).cookies)
  return { slug: kitchen.slug, email, password, dish, menu_item, post, logIn: takeOver }
}

/** On a phone, Log out is behind the More button. */
export async function logOut(page) {
  const more = page.getByRole('button', { name: 'More', exact: true })
  const leave = page.getByRole('button', { name: 'Log out' })
  await expect(more.or(leave).first()).toBeVisible()
  if (await more.isVisible()) await more.click()
  await leave.click()
  await expect(page).toHaveURL(/\/login$/)
}

/** No words may run out of any box around them, where they would touch their neighbor. */
export async function expectTextFits(page) {
  const tooWide = await page.getByRole('main').locator('*:not(thead *, .sr-only, .sr-only *)').evaluateAll((elements) => elements.filter((element) => {
    const texts = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim())
    if (texts.length === 0 || element.getClientRects().length === 0) return false
    const boxes = texts.map((text) => {
      const words = document.createRange()
      words.selectNodeContents(text)
      return words.getBoundingClientRect()
    })
    for (let place = element; place.tagName !== 'MAIN'; place = place.parentElement) {
      const { display, overflowX, position } = getComputedStyle(place)
      if (display === 'inline' || display === 'contents') continue
      // A list that scrolls sideways may hold more than fits.
      if (overflowX !== 'visible') return false
      const edge = place.getBoundingClientRect()
      if (boxes.some((box) => box.right > edge.right + 1 || box.left < edge.left - 1)) return true
      if (position === 'absolute' || position === 'fixed') return false
    }
    return false
  }).map((element) => element.textContent.slice(0, 60)))
  expect(tooWide, 'words run out of their place').toEqual([])
}

/** The checks that every page must pass. */
export async function expectGoodPage(page) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.getByText('Loading…')).toHaveCount(0)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(0)
  await expectTextFits(page)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((item) => `${item.id}: ${item.nodes[0].target}`)).toEqual([])
}

/** Collects console errors. An answer such as 401 also counts as one in the browser, so those are left out. */
export function watchErrors(page) {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text()) })
  return errors
}

const isData = (url) => url.pathname.startsWith('/api/') && url.pathname !== '/api/auth/me'
const serverError = { status: 500, json: { error: { code: 'SERVER_ERROR', message: 'Something went wrong on our side. Please try again.', fields: {} } } }

/** Makes every request for data fail or wait, but not the login check. */
export const breakApi = (page, how) => page.route(isData, (route) => (how === 'error' ? route.fulfill(serverError) : undefined))
export const repairApi = (page) => page.unroute(isData)
