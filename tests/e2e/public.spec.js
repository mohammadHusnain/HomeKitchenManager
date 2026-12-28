import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { expectTextFits } from './helpers.js'

const pages = ['/', '/how-it-works', '/pricing', '/contact', '/no-such-page']

for (const path of pages) {
  test(`${path} has one h1, no accessibility problems and no sideways scroll`, async ({ page }) => {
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

test('the product film loads only when someone plays it', async ({ page }) => {
  const films = []
  page.on('request', (request) => { if (/\.(mp4|webm)/.test(request.url())) films.push(request.url()) })
  await page.goto('/')
  await page.getByRole('button', { name: 'Play the film' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('heading', { name: 'From a new dish to its first order' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  expect(films).toEqual([])
  await page.getByRole('button', { name: 'Play the film' }).click()
  const film = page.getByLabel('Product film without sound')
  await expect(film).toBeFocused()
  await expect.poll(() => film.evaluate((video) => video.currentTime)).toBeGreaterThan(0.2)
  expect(films.length).toBeGreaterThan(0)
  expect(await film.evaluate((video) => [video.controls, video.muted, Math.round(video.duration) >= 20, Math.round(video.duration) <= 30])).toEqual([true, true, true, true])
})

test('the sample menu works and does not pretend to order', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'More portion of Chicken biryani' }).click()
  await expect(page.getByText('Total Rs 1,200')).toBeVisible()
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByText('This is a sample')).toBeVisible()
})

test('the cursor trail uses six pictures and respects reduced motion', async ({ page, viewport }) => {
  test.skip(viewport.width < 1024, 'The trail is off on small screens')
  const running = async () => {
    const row = page.getByRole('heading', { name: 'Whatever you cook, it has a cost' })
    await row.scrollIntoViewIfNeeded()
    const box = await row.boundingBox()
    for (let step = 0; step < 12; step += 1) await page.mouse.move(80 + step * 95, box.y + box.height + 20 + (step % 2) * 12)
    return page.evaluate(() => document.getAnimations().filter((item) => item.effect.getTiming().duration === 900).length)
  }
  await page.goto('/')
  const count = await running()
  expect(count).toBeGreaterThan(0)
  expect(count).toBeLessThanOrEqual(6)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  expect(await running()).toBe(0)
})

test('sections below the screen appear when they are reached', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const closing = page.getByRole('heading', { name: 'Start with the dish you sell most' })
  await expect(page.locator('[data-reveal="waiting"]')).not.toHaveCount(0)
  await closing.scrollIntoViewIfNeeded()
  await expect(page.locator('[data-reveal="shown"]', { has: closing })).toHaveCSS('opacity', '1')
})

test('public pages can be read without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  for (const [path, text] of [['/', 'Know what every dish earns you'], ['/how-it-works', 'See what you earned'], ['/pricing', 'What happens at a limit'], ['/contact', 'Does it cost anything?']]) {
    await page.goto(path)
    await expect(page.getByText(text).first()).toBeVisible()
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
