import { AxeBuilder } from '@axe-core/playwright'
import { expect } from '@playwright/test'
import { expectTextFits, test } from './helpers.js'

const pages = ['/', '/how-it-works', '/pricing', '/contact', '/no-such-page']

for (const path of pages) {
  test(`${path} has one h1, no accessibility problems and no sideways scroll`, async ({ page }) => {
    test.setTimeout(45_000)
    const errors = []
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    page.on('pageerror', (error) => errors.push(error.message))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(path, { waitUntil: 'networkidle' })

    await expect(page.locator('h1')).toHaveCount(1)
    const headings = await page.locator('h1, h2, h3').evaluateAll((list) => list.filter((item) => item.checkVisibility()).map((item) => Number(item.tagName[1])))
    headings.forEach((level, index) => expect(level - (headings[index - 1] ?? 0)).toBeLessThanOrEqual(1))
    expect((await new AxeBuilder({ page }).analyze()).violations.map((item) => item.id)).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(errors).toEqual([])
  })
}

test('the headline, sentence and main button are visible without scrolling', async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('main section').first()
  for (const part of [hero.locator('h1'), hero.locator('p').first(), hero.getByRole('link', { name: 'Start free' })]) {
    await expect(part).toBeInViewport({ ratio: 1 })
  }
})

test('the cost demo shows the biryani example, a change and a loss', async ({ page }) => {
  await page.goto('/')
  const demo = page.locator('section', { has: page.getByRole('heading', { name: /Change a price/ }) })
  await expect(demo.getByText('33.75%')).toBeVisible()
  await expect(demo.getByText('Rs 135').first()).toBeVisible()

  await demo.getByRole('button', { name: 'More selling price' }).click()
  await expect(demo.getByText('Rs 145').first()).toBeVisible()

  await demo.getByLabel('Selling price', { exact: true }).fill('200')
  await expect(demo.getByText('Loss on one portion')).toBeVisible()
  await expect(demo.getByText('−Rs 65')).toBeVisible()
  await expect(demo.getByText('−32.5%')).toBeVisible()

  await demo.getByLabel('Selling price', { exact: true }).fill('abc')
  await expect(demo.getByText('Enter a number, such as 250.')).toBeVisible()
})

test('long amounts in the cost demo do not run into each other', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('textbox', { name: 'Selling price' }).fill('99999.99')
  await page.getByRole('textbox', { name: 'Ingredients for one portion' }).fill('12345.67')
  await expect(page.getByText('Rs 3,504,772.80')).toBeVisible()
  await expectTextFits(page)
})

test('the film waits until it is close, then plays without sound', async ({ page }) => {
  const films = []
  page.on('request', (request) => { if (/\.(mp4|webm)/.test(request.url())) films.push(request.url()) })
  await page.goto('/', { waitUntil: 'networkidle' })
  expect(films).toEqual([])
  await page.getByRole('button', { name: 'Play the film' }).scrollIntoViewIfNeeded()
  const film = page.getByLabel('Product film without sound')
  await expect.poll(() => film.evaluate((video) => video.currentTime)).toBeGreaterThan(0.2)
  expect(await film.evaluate((video) => [video.controls, video.muted, Math.round(video.duration)])).toEqual([true, true, 12])
})

test('the four steps of the week share one picture', async ({ page }) => {
  await page.goto('/')
  const week = page.getByRole('region', { name: 'A calmer week in your kitchen' })
  const step = week.getByRole('button', { name: /^Know what you earned/ })
  await step.click()
  await expect(step).toHaveAttribute('aria-pressed', 'true')
  await expect(week.getByText('Profit this week')).toBeVisible()
  await expect(week.getByText('Portions to cook today')).toBeHidden()
  // Short means short: about one screen on a computer.
  if (page.viewportSize().width >= 1024) expect((await week.boundingBox()).height).toBeLessThan(page.viewportSize().height * 1.15)
})

test('with reduced motion nothing moves, and the film waits for a click', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/', { waitUntil: 'networkidle' })
  const play = page.getByRole('button', { name: 'Play the film' })
  await play.scrollIntoViewIfNeeded()
  await expect(page.locator('[data-reveal]')).toHaveCount(0)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await play.click()
  await expect(page.getByLabel('Product film without sound')).toBeFocused()
})

test('the dishes, prices and photos are the ones of the backend', async ({ page }) => {
  // Other tests open kitchens at the same time, so the page is compared with exactly the answer that it received.
  let dishes
  await page.route('**/api/public/dishes', async (route) => {
    const response = await route.fetch()
    dishes = (await response.json()).dishes
    await route.fulfill({ response })
  })
  await page.goto('/')
  const cards = page.locator('#dishes li')
  await expect(cards.first()).toBeVisible()
  expect(dishes.length).toBeGreaterThanOrEqual(20)
  // Ten dishes come first, so the page stays short. The button brings the others and hands them the focus.
  await expect(cards).toHaveCount(10)
  await page.getByRole('button', { name: `Show all ${dishes.length} dishes` }).click()
  await expect(cards).toHaveCount(dishes.length)
  await expect(cards.nth(10).getByRole('button')).toBeFocused()
  const shown = await cards.evaluateAll((list) => list.map((card) => [card.querySelector('h3').textContent, card.textContent.match(/Rs [\d,.]*\d/)[0], card.querySelector('img')?.src.match(/assets\/.+?(?=-960)|uploads\/.+/)[0].replace(/^\w+\//, '') ?? '']))
  const saved = dishes.map((dish) => [dish.dish_name, `Rs ${(dish.price_paisa / 100).toLocaleString('en-US')}`, dish.photo])
  expect(shown.map(String).sort()).toEqual(saved.map(String).sort())
  // The prices of demo kitchens are never shown as real ones.
  await expect(page.getByText('These are demo kitchens, so the prices are examples.')).toBeVisible()
})

test('a category shows only its dishes, and the details lead to the order', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /^Bread/ }).click()
  await expect(page.locator('#dishes li')).toHaveCount(4)
  await page.getByRole('button', { name: 'About Roghni naan' }).click()
  const details = page.getByRole('dialog', { name: 'Roghni naan' })
  await expect(details.getByText('Rs 60')).toBeVisible()
  await expect(details.getByText('This is a demo kitchen.')).toBeVisible()
  await details.getByRole('link', { name: 'Order this dish' }).click()
  await expect(page.getByRole('heading', { name: "Bilal's Grill" })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Portions of Roghni naan' })).toHaveValue('1')
})

test('the landing page explains when dishes do not load or none are on sale', async ({ page }) => {
  let answer = { status: 500, json: { error: { code: 'SERVER_ERROR', message: 'Something went wrong on our side.' } } }
  await page.route('**/api/public/dishes', (route) => (answer ? route.fulfill(answer) : route.continue()))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'The dishes did not load' })).toBeVisible()
  answer = { json: { dishes: [], kitchens: [] } }
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'No kitchen has an open menu right now' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ordered most in the last four weeks' })).toHaveCount(0)
  answer = null
  await page.reload()
  await expect(page.locator('#dishes li').first()).toBeVisible()
})

test('cards lean toward the mouse and come back', async ({ page, viewport }) => {
  test.skip(viewport.width < 1024, 'Fingers do not hover')
  await page.goto('/')
  const card = page.locator('#dishes article').nth(1)
  await card.scrollIntoViewIfNeeded()
  await card.hover({ position: { x: 20, y: 20 } })
  await expect(card).toHaveAttribute('data-leaning', '')
  await expect.poll(() => card.evaluate((element) => getComputedStyle(element).transform)).toContain('matrix3d')
  await page.mouse.move(2, 2)
  await expect(card).not.toHaveAttribute('data-leaning')
})

test('sections below the screen appear when they are reached', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const closing = page.getByRole('heading', { name: 'Start with the dish you sell most' })
  await expect(closing).toHaveAttribute('data-reveal', 'waiting')
  await closing.scrollIntoViewIfNeeded()
  await expect(closing).toHaveAttribute('data-reveal', 'shown')
  await expect(closing.locator('.word').last()).toHaveCSS('opacity', '1')
})

test('the page does not jump while it loads and while it is scrolled', async ({ page }) => {
  await page.addInitScript(() => {
    window.jumps = 0
    new PerformanceObserver((list) => list.getEntries().forEach((entry) => { if (!entry.hadRecentInput) window.jumps += entry.value })).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < height; y += 700) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
    await page.waitForTimeout(80)
  }
  expect(await page.evaluate(() => window.jumps)).toBeLessThan(0.1)
})

test('public pages can be read without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  for (const [path, text] of [['/', 'Sell what you cook'], ['/how-it-works', 'See what you earned'], ['/pricing', 'What happens at a limit'], ['/contact', 'Does it cost anything?']]) {
    await page.goto(path)
    await expect(page.getByRole('main').getByText(text).first()).toBeVisible()
  }
  await context.close()
})

test('the contact form explains what is missing and moves to the first problem', async ({ page }) => {
  await page.goto('/contact')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText('Write a message.').or(page.getByText('Write at least 10 characters.'))).toBeVisible()
  await expect(page.getByLabel('Your name')).toBeFocused()
})

test('the contact form waits for its script, so nothing typed is lost or put into the address', async ({ page }) => {
  let release
  const held = new Promise((done) => { release = done })
  await page.route('**/assets/*.js', async (route) => { await held; await route.continue() })
  await page.goto('/contact', { waitUntil: 'commit' })
  const name = page.getByLabel('Your name')
  await expect(name).toBeDisabled()
  await page.getByRole('button', { name: 'Send message' }).click({ force: true })
  release()
  // fill() waits until the field can be used.
  await name.fill('Sana Malik')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText('Enter your email.')).toBeVisible()
  await expect(name).toHaveValue('Sana Malik')
  await expect(page).toHaveURL(/\/contact$/)
})

test('the places, the calculator and the four steps wait for their script too, so no choice is lost', async ({ page }) => {
  let release
  const held = new Promise((done) => { release = done })
  await page.route('**/assets/*.js', async (route) => { await held; await route.continue() })
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.getByLabel('City')).toBeDisabled()
  await expect(page.getByRole('textbox', { name: 'Selling price' })).toBeDisabled()
  await expect(page.getByRole('button', { name: /^Know what you earned/ })).toBeDisabled()
  release()
  await page.getByLabel('City').selectOption('Lahore')
  await expect(page.getByLabel('Area or village')).toBeEnabled()
  await page.getByRole('textbox', { name: 'Selling price' }).fill('500')
  await expect(page.getByText('Rs 235').first()).toBeVisible()
  await expect(page.getByLabel('City')).toHaveValue('lahore')
})

test('people log in and register as a customer or as a kitchen manager, and the footer leads there', async ({ page }) => {
  await page.goto('/')
  const footer = page.getByRole('contentinfo')
  await footer.getByRole('link', { name: 'Log in as a kitchen manager' }).click()
  const login = page.getByRole('navigation', { name: 'Log in as' })
  await expect(login.getByRole('link', { name: 'Kitchen manager' })).toHaveAttribute('aria-current', 'true')
  await login.getByRole('link', { name: 'Customer' }).click()
  await expect(login.getByRole('link', { name: 'Customer' })).toHaveAttribute('aria-current', 'true')
  await page.getByRole('main').getByRole('link', { name: 'Register as a customer' }).click()
  await expect(page).toHaveURL(/\/join$/)
  await page.getByRole('navigation', { name: 'Register as' }).getByRole('link', { name: 'Kitchen manager' }).click()
  await expect(page).toHaveURL(/\/signup$/)
  await expect(page.getByLabel('Kitchen name')).toBeVisible()
})
