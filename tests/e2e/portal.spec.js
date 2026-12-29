// The customer portal: account, cart, checkout, live orders and messages.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect } from '@playwright/test'
import { addDays, todayInPakistan } from '../../shared/dates.js'
import { expectGoodPage, firstLogin, logIn, newKitchen, pickPlace, test, watchErrors } from './helpers.js'

const password = 'a short sentence'
// Always open for orders, whatever the time is while the tests run.
const day = addDays(todayInPakistan(), 3)
let count = 0
const newEmail = () => { count += 1; return `customer-${test.info().project.name}-${test.info().workerIndex}-${count}-${Date.now()}@example.com` }

/** Without a mail server, the backend saves every email as a file. */
async function linkIn(email) {
  const outbox = join(process.env.E2E_DATA_DIR, test.info().project.name, 'outbox')
  let mails = []
  await expect.poll(() => {
    mails = readdirSync(outbox).sort().map((name) => readFileSync(join(outbox, name), 'utf8')).filter((text) => text.startsWith(`To: ${email}\n`))
    return mails.length
  }).toBeGreaterThan(0)
  const link = new URL(mails.at(-1).match(/https?:\S+/)[0])
  return link.pathname + link.hash
}

/** Makes a customer through the API and gives the page their login. */
async function newCustomer(page, name = 'Sana Malik') {
  const email = newEmail()
  const post = async (path, data) => {
    const answer = await page.request.post(`/api${path}`, { headers: { Origin: test.info().project.use.baseURL }, data })
    expect(answer.ok(), `${path}: ${await answer.text()}`).toBe(true)
    return answer.json()
  }
  await post('/auth/register', { name, email, password, password_again: password })
  await post('/auth/login', { email, password })
  return { email, post }
}

const goodBox = (page) => page.getByRole('log')
const write = async (page, text) => {
  await page.getByLabel('Your message').fill(text)
  await page.getByRole('button', { name: 'Send', exact: true }).click()
}

test('a new customer registers, comes to the login and gets in without an email', async ({ page }) => {
  test.setTimeout(45_000)
  const errors = watchErrors(page)
  const email = newEmail()
  await page.goto('/join')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByLabel('Your name')).toBeFocused()
  await page.getByLabel('Your name').fill('Maryam Javed')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Password again').fill('something else')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByLabel('Password again')).toHaveAttribute('aria-invalid', 'true')
  await page.getByLabel('Password again').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  // The login page opens by itself and says what comes next.
  await expect(page.getByText('Your account is made, Maryam')).toBeVisible()
  await expect(page.locator(':focus')).toContainText('Log in to order your first meal')
  await expect(page.getByLabel('Email')).toHaveValue(email)
  await expectGoodPage(page)
  await firstLogin(page, password)
  await expect(page.getByRole('heading', { name: 'Hello, Maryam' })).toBeVisible({ timeout: 20_000 })
  expect(errors).toEqual([])
})

test('when the website asks for a confirmation, the pages explain it', async ({ page }) => {
  // The confirmation is off on this server, so these two answers are the ones of a server that has it on. The API tests check that side.
  const answer = (path, status, body) => page.route(`**/api/auth/${path}`, (route) => route.fulfill({ status, json: body }))
  await answer('register', 201, { result: 'check_email' })
  await answer('login', 403, { error: { code: 'EMAIL_NOT_VERIFIED', message: 'Please confirm your email first. Open the link that we sent you.', fields: {} } })
  await page.goto('/join')
  await page.getByLabel('Your name').fill('Maryam Javed')
  await page.getByLabel('Email').fill(newEmail())
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Password again').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.locator(':focus')).toContainText('data/outbox')
  await expectGoodPage(page)
  await firstLogin(page, password)
  await expect(page.getByText('Please confirm your email first')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send a new link' })).toBeVisible()
})

test('a customer confirms the email with the link and changes a forgotten password', async ({ page }) => {
  test.setTimeout(45_000)
  const errors = watchErrors(page)
  const { email, post } = await newCustomer(page, 'Maryam Javed')
  await post('/auth/resend-verification', { email })
  await post('/auth/logout')
  const link = await linkIn(email)
  await page.goto(link)
  await expectGoodPage(page)
  await page.getByRole('button', { name: 'Confirm my email' }).click()
  await expect(page.getByRole('heading', { name: 'Your email is confirmed' })).toBeVisible()
  // The link works once.
  await page.goto('/pricing')
  await page.goto(link)
  await page.getByRole('button', { name: 'Confirm my email' }).click()
  await expect(page.getByRole('main').getByText('This link is too old or was already used')).toBeVisible()

  await page.goto('/login')
  await page.getByRole('link', { name: 'Forgot your password?' }).click()
  await expect(page.getByRole('heading', { name: 'Forgot your password?' })).toBeVisible()
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send the link' }).click()
  await expect(page.getByText('Please check your inbox')).toBeVisible()
  let reset
  await expect.poll(async () => { reset = await linkIn(email); return reset }).toContain('/reset-password')
  await page.goto(reset)
  await page.getByLabel('New password', { exact: true }).fill('a much newer sentence')
  await page.getByLabel('New password again').fill('a much newer sentence')
  await page.getByRole('button', { name: 'Save the new password' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('a much newer sentence')
  await page.getByRole('main').getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('heading', { name: 'Hello, Maryam' })).toBeVisible({ timeout: 20_000 })
  expect(errors).toEqual([])
})

test('from the menu to a delivered order, live on both sides', async ({ page, browser, request }) => {
  test.setTimeout(45_000)
  const errors = watchErrors(page)
  const name = `Portal Daal ${test.info().project.name}`
  const kitchen = await newKitchen(request, { kitchen_name: 'Portal Kitchen', dish: name, description: 'With garlic.', price_paisa: 32500, day })
  await newCustomer(page)

  await page.goto('/portal/menu')
  await page.getByLabel('Search').fill(name)
  await expect(page.getByText('1 dish', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: `Add to cart: ${name}` }).click()
  await expect(page.getByRole('status').getByText(`${name} is in your cart.`)).toBeVisible()
  await expect(page.getByRole('link', { name: /^Cart/ })).toContainText('1')

  // The cart is in the account, so a reload keeps it.
  await page.getByRole('link', { name: /^Cart/ }).click()
  await page.reload()
  await page.getByRole('button', { name: `More portion of ${name}` }).click()
  await page.getByRole('button', { name: `More portion of ${name}` }).click()
  await expect(page.getByRole('region', { name: 'To pay' })).toContainText('Rs 975')
  await expectGoodPage(page)
  await page.getByRole('link', { name: 'Checkout' }).click()

  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByLabel('Mobile number')).toBeFocused()
  await page.getByLabel('Mobile number').fill('0301 1234567')
  await pickPlace(page)
  await page.getByLabel('Address', { exact: true }).fill('House 4, Street 2, Model Town')
  await page.getByLabel('Delivery instructions').fill('Please call first.')
  await expectGoodPage(page)
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page.getByText('Your order is placed')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Order HK-/)
  await expectGoodPage(page)
  const reference = page.url().split('/').at(-1)

  // The owner answers in another browser. Nobody loads a page again.
  const owner = await (await browser.newContext({ ...test.info().project.use })).newPage()
  await kitchen.logIn(owner)
  await owner.goto('/app/orders')
  await owner.getByRole('button', { name: /^Details of the order/ }).click()
  const drawer = owner.getByRole('dialog')
  await expect(drawer.getByText('Please call first.')).toBeVisible()
  const now = page.locator('[aria-current="step"]')
  for (const [step, status] of [['Accept', 'Confirmed'], ['Start cooking', 'Preparing'], ['Mark ready', 'Ready'], ['Deliver it myself', 'On the way']]) {
    await drawer.getByRole('button', { name: step }).click()
    await expect(now).toContainText(status)
  }
  await drawer.getByRole('button', { name: 'Mark delivered' }).click()
  await expect(page.getByText('Enjoy your meal', { exact: true })).toBeVisible()

  // Every step left a notification.
  await page.getByRole('button', { name: /^Notifications/ }).click()
  await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(6)
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.goto('/portal/orders?state=finished')
  await expect(page.getByRole('link', { name: new RegExp(reference) })).toBeVisible()
  await page.goto('/portal/profile')
  await expect(page.getByText('House 4, Street 2, Model Town')).toBeVisible()
  expect(errors).toEqual([])
})

test('customer and cook write to each other live, and both see the same history', async ({ page, browser, request }) => {
  test.setTimeout(45_000)
  const kitchen = await newKitchen(request, { kitchen_name: 'Chat Kitchen', dish: 'Chat Daal', day })
  const customer = await newCustomer(page, 'Zainab Noor')
  await customer.post('/customer/cart', { menu_item_id: kitchen.menu_item.id, quantity: 1 })
  const { cart } = await (await page.request.get('/api/customer/cart')).json()
  const { orders: [order] } = await customer.post('/customer/orders', { customer_name: 'Zainab Noor', phone: '03011234567', place: 'shahkot/shahkot-city', address: 'House 4, Street 2, Model Town', seen_total_paisa: cart.total_paisa })

  await page.goto(`/portal/orders/${order.reference}`)
  await page.getByRole('button', { name: 'Write to the kitchen' }).click()
  await write(page, 'Is it <b>very</b> spicy?')
  await expect(goodBox(page).getByText('Is it <b>very</b> spicy?')).toBeVisible()
  await expect(goodBox(page).getByText('Sent', { exact: true })).toBeVisible()
  await expectGoodPage(page)

  const owner = await (await browser.newContext({ ...test.info().project.use })).newPage()
  await kitchen.logIn(owner)
  await owner.goto('/app/messages')
  await owner.getByRole('link', { name: /Zainab Noor/ }).click()
  await expect(goodBox(owner).getByText('Is it <b>very</b> spicy?')).toBeVisible()
  await expect(goodBox(page).getByText('Read', { exact: true })).toBeVisible()
  await expectGoodPage(owner)

  await owner.getByLabel('Your message').pressSequentially('No')
  await expect(page.getByText('is writing…')).toBeVisible()
  await write(owner, 'No, it is mild.')
  await expect(goodBox(page).getByText('No, it is mild.')).toHaveCount(1)
  await expect(page.getByText('is writing…')).toHaveCount(0)
  await expect(goodBox(owner).getByText('Read', { exact: true })).toBeVisible()

  // The same history after a reload, once and in order.
  for (const tab of [page, owner]) {
    await tab.reload()
    await expect(goodBox(tab).locator('p[dir="auto"]')).toHaveText([/Is it <b>very<\/b> spicy\?/, /No, it is mild\./])
  }
})

test('support: the admin answers, and the customer sees it as a notification', async ({ page, browser }) => {
  test.setTimeout(45_000)
  await newCustomer(page, 'Omar Farooq')
  await page.goto('/portal/profile')
  await page.getByRole('button', { name: 'Write to support' }).click()
  await write(page, 'How do I change my email?')
  await expect(goodBox(page).getByText('Sent', { exact: true })).toBeVisible()
  await page.goto('/portal')
  await expect(page.getByRole('heading', { name: 'Hello, Omar' })).toBeVisible()

  const admin = await (await browser.newContext({ ...test.info().project.use })).newPage()
  await logIn(admin, 'admin')
  await admin.goto('/admin/support')
  await admin.getByRole('link', { name: /Omar Farooq/ }).first().click()
  await write(admin, 'Tell me the new one and I will change it.')

  await expect(page.getByText('The support team wrote to you.')).toBeVisible()
  await page.getByRole('button', { name: /^Notifications/ }).click()
  await page.getByRole('dialog').getByRole('link', { name: /The support team wrote to you/ }).click()
  await expect(goodBox(page).getByText('Tell me the new one and I will change it.')).toBeVisible()
})

test('without a live connection, messages still go out and nothing is doubled', async ({ page }) => {
  // The WebSocket is closed as soon as it opens, as a bad network would do.
  await page.routeWebSocket(/\/api\/live/, (socket) => socket.close())
  await newCustomer(page, 'Hamza Sheikh')
  await page.goto('/portal/messages')
  await expect(page.getByText('Not live. New messages appear every 15 seconds.')).toBeVisible()
  await page.getByRole('main').getByRole('button', { name: 'Write to support' }).first().click()
  await write(page, 'Do you hear me?')
  await expect(goodBox(page).getByText('Sent', { exact: true })).toBeVisible()
  await page.reload()
  await expect(goodBox(page).getByText('Do you hear me?')).toHaveCount(1)
})

test('a message that could not be sent stays on the page and can be sent again', async ({ page }) => {
  await newCustomer(page, 'Usman Ali')
  await page.routeWebSocket(/\/api\/live/, (socket) => socket.close())
  await page.goto('/portal/profile')
  await page.getByRole('button', { name: 'Write to support' }).click()
  await expect(page.getByText('Nobody has written yet')).toBeVisible()
  await page.route('**/api/conversations/*/messages', (route) => (route.request().method() === 'POST' ? route.abort() : route.fallback()))
  await write(page, 'Hello from the train')
  await expect(page.getByText(/^Not sent/)).toBeVisible()
  await page.unroute('**/api/conversations/*/messages')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(goodBox(page).getByText('Sent', { exact: true })).toBeVisible()
  await expect(goodBox(page).getByText('Hello from the train')).toHaveCount(1)
})

test('profile: change the name, add and remove an address, change the password and log out', async ({ page }) => {
  const { email } = await newCustomer(page)
  await page.goto('/portal/profile')
  await expect(page.getByText(email)).toBeVisible()
  await page.getByLabel('Name', { exact: true }).fill('Sana Ahmed')
  await page.getByLabel('Mobile number').fill('123')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByLabel('Mobile number')).toHaveAttribute('aria-invalid', 'true')
  await page.getByLabel('Mobile number').fill('03011234567')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('Your profile is saved.')).toBeVisible()

  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByLabel('Name of this address').fill('Office')
  await pickPlace(page.getByRole('dialog'), 'Shahkot', 'Chak 82 RB')
  await page.getByRole('dialog').getByLabel('Address', { exact: true }).fill('Plaza 5, Main Boulevard, Lahore')
  await page.getByRole('button', { name: 'Save address' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Plaza 5' })).toContainText('Used first')
  await page.getByRole('button', { name: 'Remove Office' }).click()
  await page.getByRole('button', { name: 'Remove', exact: true }).click()
  await expect(page.getByText('No address saved yet')).toBeVisible()

  await page.getByLabel('Password now').fill('not my password')
  await page.getByLabel('New password', { exact: true }).fill('a brand new sentence')
  await page.getByLabel('New password again').fill('a brand new sentence')
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('This is not your password.').first()).toBeVisible({ timeout: 10_000 })
  await page.getByLabel('Password now').fill(password)
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('Your password is changed.')).toBeVisible({ timeout: 10_000 })

  await page.getByRole('main').getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/login$/)
})

for (const paths of [['', '/menu?category=curry&sort=cheapest', '/menu/kitchens', '/menu/kitchens/ayeshas-kitchen', '/orders'], ['/orders?state=finished', '/orders/cart', '/orders/checkout', '/messages', '/profile']]) {
  test(`the portal pages from "${paths[0]}" to "${paths.at(-1)}" are good pages`, async ({ page }) => {
    test.setTimeout(45_000)
    const errors = watchErrors(page)
    await logIn(page, 'customer')
    for (const path of paths) {
      await page.goto(`/portal${path}`)
      await expectGoodPage(page)
    }
    expect(errors).toEqual([])
  })
}

test('the login leads to the wanted page, and other people stay out of the portal', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/portal/orders?state=finished')
  await expect(page).toHaveURL(/\/login$/)
  // After the login, the page that was wanted opens. Starting somewhere else forgets it.
  await page.goto('/pricing')
  await logIn(page, 'customer')
  await page.getByRole('button', { name: /^Notifications/ }).click()
  await expectGoodPage(page)
  await page.goto('/portal/orders/HK-00000000')
  await expect(page.getByRole('heading', { name: 'Not found' })).toBeVisible()
  await page.goto('/app')
  await expect(page).toHaveURL(/\/portal$/)
  expect(errors).toEqual([])
})

test('a cook uploads a photo, a customer finds the kitchen, asks first, orders, and the bell of the cook rings', async ({ page, browser, request }, info) => {
  test.setTimeout(60_000)
  const name = `Photo Kitchen ${info.project.name}`
  const kitchen = await newKitchen(request, { kitchen_name: name, dish: 'Photo Pulao', day })
  const owner = await (await browser.newContext({ ...info.project.use })).newPage()
  await kitchen.logIn(owner)
  await owner.goto(`/app/dishes/${kitchen.dish.id}`)
  await owner.getByLabel('Upload a photo').setInputFiles('frontend/src/photos/dishes/beef-pulao-960.webp')
  await expect(owner.getByRole('radio', { name: 'Your photo' })).toBeChecked({ timeout: 10_000 })
  await expectGoodPage(owner)
  await owner.getByLabel('Upload a photo').setInputFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a photo') })
  await expect(owner.getByText('This file could not be opened.').first()).toBeVisible()
  await owner.getByRole('button', { name: 'Save dish' }).click()
  await expect(owner).toHaveURL(/\/app\/dishes$/)

  await newCustomer(page, 'Nadia Iqbal')
  await page.goto('/portal/menu')
  await page.getByRole('link', { name: 'Kitchens' }).click()
  await expect(page.getByRole('heading', { name: 'Kitchens', level: 1 })).toBeVisible()
  await page.getByLabel('Search').fill(name)
  await expect(page.getByText('1 kitchen', { exact: true })).toBeVisible()
  await expectGoodPage(page)
  await page.getByRole('link', { name: `See the menu: ${name}` }).click()
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
  const photo = page.getByRole('main').locator('img[src^="/uploads/upload-"]')
  await expect(photo).toHaveCount(1)
  expect(await photo.evaluate((image) => image.decode().then(() => image.naturalWidth))).toBeGreaterThan(300)
  await expectGoodPage(page)

  await page.getByRole('button', { name: 'Ask the cook' }).click()
  await write(page, 'What does it cost for 20 people?')
  await expect(owner.getByText('Nadia Iqbal wrote to you.')).toBeVisible()
  await owner.getByRole('button', { name: /^Notifications/ }).click()
  await expectGoodPage(owner)
  await owner.getByRole('dialog').getByRole('link', { name: /Nadia Iqbal wrote to you/ }).click()
  await write(owner, 'I can do that for Friday.')
  await expect(goodBox(page).getByText('I can do that for Friday.')).toBeVisible()

  await page.getByRole('link', { name: 'See the menu' }).click()
  await page.getByRole('button', { name: 'Add to cart: Photo Pulao' }).click()
  await expect(page.getByRole('link', { name: /Cart/ })).toContainText('1')
  await page.goto('/portal/orders/checkout')
  await page.getByLabel('Mobile number').fill('03011234567')
  await pickPlace(page)
  await page.getByLabel('Address', { exact: true }).fill('House 4, Street 2, Model Town')
  await page.getByRole('button', { name: 'Place order' }).click()
  await expect(page).toHaveURL(/\/portal\/orders/)
  await expect(owner.getByText('Nadia Iqbal ordered 1 × Photo Pulao.')).toBeVisible()
  await owner.getByRole('button', { name: /^Notifications/ }).click()
  await owner.getByRole('dialog').getByRole('link', { name: /Nadia Iqbal ordered/ }).click()
  await expect(owner.getByRole('dialog').getByText('Photo Pulao')).toBeVisible()
})
