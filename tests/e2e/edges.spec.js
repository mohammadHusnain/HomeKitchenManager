// Stage 7: impatient people, slow connections, long names and two open tabs.
import { expect, test } from '@playwright/test'
import { addDays, todayInPakistan } from '../../shared/dates.js'
import { expectGoodPage, logIn, newKitchen } from './helpers.js'

const day = addDays(todayInPakistan(), 3)

/** Counts the requests that change something at this address. */
function countPosts(page, path) {
  const sent = []
  page.on('request', (request) => { if (request.method() === 'POST' && request.url().endsWith(path)) sent.push(request) })
  return sent
}

async function fillOrder(page, slug, dish, name) {
  await page.goto(`/k/${slug}`)
  await page.getByRole('button', { name: `More portion of ${dish}` }).click()
  await page.getByRole('button', { name: 'Order', exact: true }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Your name').fill(name)
  await form.getByLabel('Mobile number').fill('03011234567')
  await form.getByLabel('Address').fill('House 9, Street 1, Johar Town')
  return form
}

test('a double click places one order, and the back button does not place another', async ({ page }) => {
  const sent = countPosts(page, '/orders')
  const form = await fillOrder(page, 'bilals-grill', 'Roghni naan', 'Double Click')
  await form.getByRole('button', { name: 'Place order' }).dblclick()
  await expect(page.getByText('Waiting for the kitchen to answer')).toBeVisible()
  expect(sent).toHaveLength(1)

  await page.goBack()
  await expect(page.getByRole('heading', { name: "Bilal's Grill" })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Order', exact: true })).toBeDisabled()
  await page.goForward()
  await expect(page.getByText('Waiting for the kitchen to answer')).toBeVisible()
  expect(sent).toHaveLength(1)
})

test('an order cannot be sent twice while the next page is still downloading', async ({ page }) => {
  const sent = countPosts(page, '/orders')
  const form = await fillOrder(page, 'bilals-grill', 'Roghni naan', 'Slow Phone')
  await page.route('**/assets/TrackOrder-*.js', async (route) => { await new Promise((done) => { setTimeout(done, 1500) }); await route.continue() })
  const answered = page.waitForResponse('**/orders')
  await form.getByRole('button', { name: 'Place order' }).click()
  await answered
  for (let press = 0; press < 5; press += 1) {
    await form.locator('button[type="submit"]').click({ force: true, timeout: 500 }).catch(() => {})
    await page.waitForTimeout(150)
  }
  await expect(page.getByText('Waiting for the kitchen to answer')).toBeVisible()
  expect(sent).toHaveLength(1)
})

test('a customer is told when the price changed while they were ordering', async ({ page, request, baseURL }) => {
  const kitchen = await newKitchen(request, { kitchen_name: 'Price Kitchen', dish: 'Dal', price_paisa: 30000, day })
  const form = await fillOrder(page, kitchen.slug, 'Dal', 'Price Watcher')
  await expect(form.getByText('Rs 300').first()).toBeVisible()
  const { id, name, category, description, portions_per_batch, packaging_cost_paisa, other_cost_paisa, recipe } = kitchen.dish
  const changed = await request.put(`/api/dishes/${id}`, { headers: { Origin: baseURL }, data: {
    name, category, description, price_paisa: 35000, portions_per_batch, packaging_cost_paisa, other_cost_paisa, recipe: recipe.map((row) => ({ ingredient_id: row.ingredient_id, quantity: row.quantity })),
  } })
  expect(changed.ok()).toBe(true)
  await form.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByText('The price changed while you were ordering')).toBeVisible()
  await expect(page.getByText('You saw Rs 300. The total is Rs 350 now. You can still cancel this order.')).toBeVisible()
  await expectGoodPage(page)
})

test('the tracking link is kept when its page cannot be downloaded after ordering', async ({ page }) => {
  const form = await fillOrder(page, 'bilals-grill', 'Roghni naan', 'Lost Signal')
  await page.route('**/assets/TrackOrder-*.js', (route) => route.abort())
  await form.getByRole('button', { name: 'Place order' }).click()
  await expect(page).toHaveURL(/\/track\/\w{24}$/)
  await expect(page.getByRole('heading', { name: 'This page stopped working' })).toBeVisible()
  await page.unroute('**/assets/TrackOrder-*.js')
  await page.getByRole('button', { name: 'Load again' }).click()
  await expect(page.getByText('Waiting for the kitchen to answer')).toBeVisible()
})

test('loading the page again while ordering places nothing', async ({ page }) => {
  const sent = countPosts(page, '/orders')
  await fillOrder(page, 'bilals-grill', 'Roghni naan', 'Refresh')
  await page.reload()
  await expect(page.getByRole('heading', { name: "Bilal's Grill" })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(sent).toHaveLength(0)
})

test('when the server stops while a form is sent, everything typed stays and can be sent again', async ({ page }) => {
  const form = await fillOrder(page, 'bilals-grill', 'Roghni naan', 'Patient Person')
  await page.route('**/orders', (route) => route.abort('connectionrefused'))
  await form.getByRole('button', { name: 'Place order' }).click()
  await expect(form.getByRole('alert')).toHaveText('No connection. Check your internet and try again.')
  await expect(form.getByLabel('Your name')).toHaveValue('Patient Person')
  await page.unroute('**/orders')
  await form.getByRole('button', { name: 'Place order' }).click()
  await expect(page).toHaveURL(/\/track\//)
})

test('two tabs: a dish deleted in one cannot be saved in the other, and logging out ends both', async ({ page, context, request }) => {
  const kitchen = await newKitchen(request, { kitchen_name: 'Two Tabs', dish: 'Haleem', day })
  await kitchen.logIn(page)
  const second = await context.newPage()
  await second.goto(`/app/dishes/${kitchen.dish.id}`)
  await expect(second.getByLabel('Selling price')).toHaveValue('300')
  await page.goto('/app/dishes')
  await page.getByRole('button', { name: 'Delete Haleem' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^Delete/ }).click()
  await expect(page.getByRole('heading', { name: 'Add your first dish' })).toBeVisible()

  await second.getByLabel('Selling price').fill('320')
  await second.getByRole('button', { name: 'Save dish' }).click()
  await expect(second.getByRole('alert')).toBeVisible()
  await expect(second.getByLabel('Selling price')).toHaveValue('320')

  await kitchen.post('/auth/logout')
  await context.clearCookies()
  await page.goto('/app/ingredients')
  await expect(page).toHaveURL(/\/login$/)
})

test('an ended login brings the owner back to the page they wanted', async ({ page, request }) => {
  const kitchen = await newKitchen(request, { kitchen_name: 'Come Back', dish: 'Haleem', day })
  await page.goto('/app/ingredients')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email').fill(kitchen.email)
  await page.getByLabel('Password', { exact: true }).fill(kitchen.password)
  await page.getByRole('main').getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/app\/ingredients$/)
})

for (const [kind, name] of [['very long', 'Supercalifragilistic'.repeat(4)], ['Urdu', 'مزیدار چکن بریانی اور رائتہ کے ساتھ خاص گھریلو کھانا ہر روز تازہ']]) {
  test(`${kind} names fit on every page`, async ({ page, request }) => {
    test.setTimeout(60_000)
    const kitchen = await newKitchen(request, { kitchen_name: name, dish: name, description: name, ingredient: name, day })
    const { order } = await kitchen.post(`/public/kitchens/${kitchen.slug}/orders`, {
      customer_name: name, phone: '03011234567', address: name, delivery_date: day, items: [{ menu_item_id: kitchen.menu_item.id, quantity: 2 }],
    })
    await kitchen.logIn(page)
    for (const address of [`/k/${kitchen.slug}`, `/track/${order.tracking_code}`, '/app', '/app/orders', '/app/menu', '/app/dishes', `/app/dishes/${kitchen.dish.id}`, '/app/ingredients', '/app/settings']) {
      await page.goto(address)
      await expect(page.getByText(name).or(page.locator(`input[value="${name}"]`)).first(), address).toBeAttached()
      await expectGoodPage(page)
    }
  })
}

test('large amounts do not run into anything', async ({ page, request }) => {
  test.setTimeout(60_000)
  const kitchen = await newKitchen(request, { kitchen_name: 'Large Amounts', dish: 'Wedding biryani', price_paisa: 99999999, day })
  await kitchen.post(`/public/kitchens/${kitchen.slug}/orders`, {
    customer_name: 'Hall', phone: '03011234567', address: 'Hall 1', delivery_date: day, items: [{ menu_item_id: kitchen.menu_item.id, quantity: 10 }],
  })
  await kitchen.logIn(page)
  const { width, height } = page.viewportSize()
  // 1024 is the smallest screen with the side menu, so it has the least room.
  for (const size of width < 1024 ? [width] : [1024, width]) {
    await page.setViewportSize({ width: size, height })
    for (const address of ['/app/dishes', `/app/dishes/${kitchen.dish.id}`, '/app/orders', `/k/${kitchen.slug}`]) {
      await page.goto(address)
      await expect(page.getByText(/999,\d{3}\.\d\d/).filter({ visible: true }).first()).toBeVisible()
      await expectGoodPage(page)
    }
  }
})

test('every page works at 200% zoom and keeps still with reduced motion', async ({ page }) => {
  test.setTimeout(90_000)
  // A 1280 px screen at 200% has room for 640 px.
  await page.setViewportSize({ width: 640, height: 400 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/k/ayeshas-kitchen')
  for (const address of ['/', '/how-it-works', '/pricing', '/contact', '/signup', '/k/ayeshas-kitchen', '/no-such-page']) {
    await page.goto(address)
    await expectGoodPage(page)
    expect(await page.evaluate(() => document.getAnimations().length), address).toBe(0)
  }
  await logIn(page, 'owner')
  for (const address of ['/app', '/app/orders', '/app/menu', '/app/dishes', '/app/dishes/1', '/app/ingredients', '/app/reports', '/app/settings']) {
    await page.goto(address)
    await expectGoodPage(page)
    expect(await page.evaluate(() => document.getAnimations().length), address).toBe(0)
  }
  await page.context().clearCookies()
  await page.goto('/pricing')
  await logIn(page, 'customer')
  for (const address of ['/portal', '/portal/menu', '/portal/orders', '/portal/orders/cart', '/portal/messages/1', '/portal/profile']) {
    await page.goto(address)
    await expectGoodPage(page)
    expect(await page.evaluate(() => document.getAnimations().length), address).toBe(0)
  }
})
