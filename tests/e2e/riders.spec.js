// Riders: from the finished food to the customer's door, with four people on four screens. The place comes from the browser's own GPS answer.
import { randomUUID } from 'node:crypto'
import { expect } from '@playwright/test'
import { addDays, todayInPakistan } from '../../shared/dates.js'
import { accounts, expectGoodPage, logIn, newKitchen, passwordOf, test, watchErrors } from './helpers.js'

// One rider for each city: the tests of this file share them, so they run one after the other.
test.describe.configure({ mode: 'serial' })

const cities = { faisalabad: 'faisalabad/madina-town', lahore: 'lahore/gulberg' }
const road = [{ latitude: 31.4312, longitude: 73.1205, accuracy: 12 }, { latitude: 31.4255, longitude: 73.1101, accuracy: 9 }]
const originOf = () => test.info().project.use.baseURL

const open = []
test.afterEach(() => Promise.all(open.splice(0).map((context) => context.close())))

/** A browser of its own for one person. With `place`, its GPS gives that answer. */
async function openTab(browser, place) {
  const { userAgent, viewport, isMobile, hasTouch } = test.info().project.use
  const context = await browser.newContext({ baseURL: originOf(), userAgent, viewport, isMobile, hasTouch, ...(place && { geolocation: place, permissions: ['geolocation'] }) })
  open.push(context)
  await context.route('https://tile.openstreetmap.org/**', (route) => route.abort())
  return context.newPage()
}
async function send(page, method, path, data) {
  const answer = await page.request[method](`/api${path}`, { headers: { Origin: originOf() }, data })
  expect(answer.ok(), `${path}: ${await answer.text()}`).toBe(true)
  return answer.json()
}
/** Logs in without the form. Checking the form is the work of accounts.spec.js. */
const enter = (page, who) => send(page, 'post', '/auth/login', { email: accounts[who].email, password: passwordOf(accounts[who].email) })

/** A kitchen with one order that is already cooking, by a customer with an account. */
async function cookingOrder(browser, city) {
  const [cook, customer] = [await openTab(browser), await openTab(browser)]
  const day = addDays(todayInPakistan(), 1)
  const kitchen = await newKitchen(cook.request, { kitchen_name: `Rider test ${randomUUID().slice(0, 6)}`, dish: 'Daal chawal', day, place: cities[city] })
  const email = `eater-${randomUUID().slice(0, 8)}@example.com`
  await send(customer, 'post', '/auth/register', { name: 'Zara Eater', email, password: 'a short sentence', password_again: 'a short sentence' })
  await send(customer, 'post', '/auth/login', { email, password: 'a short sentence' })
  await send(customer, 'post', '/customer/cart', { menu_item_id: kitchen.menu_item.id, quantity: 2 })
  const { cart } = await send(customer, 'get', '/customer/cart')
  const { orders: [order] } = await send(customer, 'post', '/customer/orders', { customer_name: 'Zara Eater', phone: '03015551234', place: cities[city], address: 'House 5, Street 8', instructions: 'Blue gate', seen_total_paisa: cart.total_paisa })
  for (const status of ['accepted', 'cooking']) await send(cook, 'patch', `/orders/${order.id}/status`, { status })
  return { cook, customer, order, ready: () => send(cook, 'patch', `/orders/${order.id}/status`, { status: 'ready' }) }
}
const step = (page, name) => page.getByRole('main').getByRole('button', { name, exact: true })
const write = async (page, text) => {
  await page.getByLabel('Your message').fill(text)
  await page.getByRole('button', { name: 'Send', exact: true }).click()
}

test('a rider finds the login in the footer, and it opens the deliveries', async ({ browser }) => {
  const page = await openTab(browser)
  const errors = watchErrors(page)
  await page.goto('/')
  await page.getByRole('contentinfo').getByRole('link', { name: 'Log in as a rider' }).click()
  await expect(page.getByRole('navigation', { name: 'Log in as' }).getByRole('link', { name: 'Rider' })).toHaveAttribute('aria-current', 'true')
  await expect(page.getByText('Riders get their login from the admin.')).toBeVisible()
  await expectGoodPage(page)
  await page.getByLabel('Email').fill(accounts.lahoreRider.email)
  await page.getByLabel('Password', { exact: true }).fill(passwordOf(accounts.lahoreRider.email))
  await page.getByRole('main').getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/rider/)
  await expect(page.getByRole('button', { name: 'Available' })).toBeVisible()
  expect(errors.filter((error) => !error.includes('401'))).toEqual([])
})

test('a page for riders leads to the login for riders, and nobody can register as one', async ({ browser }) => {
  const page = await openTab(browser)
  await page.goto('/rider')
  await expect(page.getByRole('navigation', { name: 'Log in as' }).getByRole('link', { name: 'Rider' })).toHaveAttribute('aria-current', 'true')
  await page.goto('/join')
  await expect(page.getByRole('navigation', { name: 'Register as' }).getByRole('link')).toHaveText(['Customer', 'Kitchen manager'])
})

test('an order goes from the kitchen to the door, and everybody sees every step at once', async ({ browser }) => {
  test.setTimeout(60_000)
  const rider = await openTab(browser, road[0])
  const errors = watchErrors(rider)
  await logIn(rider, 'faisalabadRider')
  await rider.getByRole('button', { name: 'Available' }).click()
  await expect(rider.getByRole('button', { name: 'Available' })).toHaveAttribute('aria-pressed', 'true')

  const { cook, customer, order } = await cookingOrder(browser, 'faisalabad')
  await customer.goto(`/portal/orders/${order.reference}`)
  await cook.goto(`/app/orders?order=${order.id}`)
  const kitchen = cook.getByRole('dialog', { name: 'Zara Eater' })
  await kitchen.getByRole('button', { name: 'Mark ready' }).click()
  await expect(kitchen.getByText('Rider asked').first()).toBeVisible()

  // The rider hears about it without loading the page again. The street is still a secret.
  await rider.getByRole('link', { name: new RegExp(order.reference) }).click()
  await expect(rider.getByText('Can you take this order?')).toBeVisible()
  await expect(rider.getByText('House 5, Street 8')).toHaveCount(0)
  await step(rider, 'Accept delivery').click()
  await expect(rider.getByText('House 5, Street 8')).toBeVisible()
  await expect(rider.getByText('Blue gate')).toBeVisible()
  await expect(rider.getByText('Your place is shared for this delivery.')).toBeVisible()
  await expectGoodPage(rider)

  // Customer and kitchen see the rider and the real place.
  await expect(customer.getByRole('main').getByText('Rider accepted').first()).toBeVisible()
  await expect(customer.getByText(/Rider seen just now\.|Rider seen \d+ seconds ago\./)).toBeVisible()
  await expect(customer.getByText('Exact to about 12 m.')).toBeVisible()
  await expect(customer.getByRole('region', { name: 'Map of this delivery' }).getByText('Rider', { exact: true })).toBeVisible()
  await expect(kitchen.getByText('Exact to about 12 m.')).toBeVisible()
  await expectGoodPage(customer)

  await step(rider, 'I am at the kitchen').click()
  await step(rider, 'I have the food').click()
  await expect(kitchen.getByText('Picked up').first()).toBeVisible()
  await step(rider, 'Start driving').click()
  await expect(customer.getByText(/Roughly \d+ to \d+ minutes/)).toBeVisible()
  // The rider moves, and the page of the customer follows.
  await rider.waitForTimeout(5_200)
  await rider.context().setGeolocation(road[1])
  await expect(customer.getByText('Exact to about 9 m.')).toBeVisible({ timeout: 25_000 })

  await step(rider, 'I am at the customer').click()
  await expect(customer.getByText('The rider is at your place. Please open the door.')).toBeVisible()
  await step(rider, 'Delivered').click()
  await rider.getByRole('dialog').getByRole('button', { name: 'Yes, delivered' }).click()
  await expect(rider.getByText('This delivery is done. Thank you.')).toBeVisible()
  // Nothing is shared any more.
  await expect(rider.getByText('Your place is shared for this delivery.')).toHaveCount(0)
  await expect(customer.getByText('Enjoy your meal').first()).toBeVisible()
  await expect(customer.getByRole('region', { name: 'Map of this delivery' })).toHaveCount(0)
  await expect(kitchen.getByText('Delivery completed')).toBeVisible()
  await rider.goto('/rider/history')
  await expect(rider.getByRole('link', { name: new RegExp(order.reference) })).toBeVisible()
  await expectGoodPage(rider)
  expect(errors).toEqual([])
})

test('customer, kitchen and rider write to each other, each in a conversation of their own', async ({ browser }) => {
  test.setTimeout(60_000)
  const rider = await openTab(browser, road[0])
  await enter(rider, 'faisalabadRider')
  await send(rider, 'put', '/rider/state', { state: 'available' })
  const { cook, customer, order, ready } = await cookingOrder(browser, 'faisalabad')
  await ready()
  await send(rider, 'post', `/rider/deliveries/${order.reference}/status`, { status: 'accepted' })

  await customer.goto(`/portal/orders/${order.reference}`)
  await customer.getByRole('button', { name: 'Write to the rider' }).click()
  await write(customer, 'Please ring the bell')
  await expect(customer.getByText('Sent', { exact: true })).toBeVisible()
  // The rider opens the website: the message has arrived. The rider opens the conversation: it is read.
  await rider.goto('/rider')
  await expect(customer.getByText('Delivered', { exact: true })).toBeVisible()
  await rider.goto(`/rider/deliveries/${order.reference}`)
  await rider.getByRole('button', { name: 'Write to the customer' }).click()
  await expect(rider.getByRole('log').getByText('Please ring the bell')).toBeVisible()
  await expect(customer.getByText('Read', { exact: true })).toBeVisible()
  await write(rider, 'I am five minutes away')
  await expect(customer.getByRole('log').getByText('I am five minutes away')).toBeVisible()
  await expectGoodPage(rider)

  await cook.goto(`/app/orders?order=${order.id}`)
  await cook.getByRole('button', { name: 'Write to the rider' }).click()
  await expect(cook.getByText('Nobody has written yet. Say hello.')).toBeVisible()
  await write(cook, 'The bag is on the table')
  await rider.goto('/rider/messages')
  await expect(rider.getByRole('main').getByRole('listitem').filter({ hasText: 'The bag is on the table' }).first()).toBeVisible()
  await expect(cook.getByText('Please ring the bell')).toHaveCount(0)

  // The delivery ends, and so do the conversations. They can still be read.
  for (const status of ['at_pickup', 'picked_up', 'in_transit', 'at_customer', 'delivered']) await send(rider, 'post', `/rider/deliveries/${order.reference}/status`, { status })
  await expect(customer.getByText('This delivery is over, so nobody can write here any more.')).toBeVisible()
  await expect(customer.getByRole('log').getByText('I am five minutes away')).toBeVisible()
  await expect(customer.getByLabel('Your message')).toHaveCount(0)
})

test('the rider says no, the admin finds another way, and the kitchen can always deliver itself', async ({ browser }) => {
  test.setTimeout(60_000)
  const [rider, admin] = [await openTab(browser), await openTab(browser)]
  await enter(rider, 'lahoreRider')
  await send(rider, 'put', '/rider/state', { state: 'available' })
  const { cook, customer, order, ready } = await cookingOrder(browser, 'lahore')
  await ready()
  await rider.goto(`/rider/deliveries/${order.reference}`)
  await step(rider, 'Say no').click()
  const why = rider.getByRole('dialog', { name: 'Why can you not take it?' })
  await why.getByRole('button', { name: 'Say no' }).click()
  await expect(why.getByText('Say why, so that everybody understands it.')).toBeVisible()
  await why.getByRole('button', { name: 'My bike has a problem' }).click()
  await why.getByRole('button', { name: 'Say no' }).click()
  await expect(rider).toHaveURL(/\/rider$/)

  await enter(admin, 'admin')
  await admin.goto('/admin/deliveries?state=waiting&city=lahore')
  await admin.getByRole('link', { name: `Details of ${order.reference}` }).click()
  await expect(admin.getByText('My bike has a problem').first()).toBeVisible()
  await expectGoodPage(admin)

  // A rider of another city needs a reason, and the page says which city the order belongs to.
  await send(await otherRider(browser), 'put', '/rider/state', { state: 'available' })
  await admin.getByRole('button', { name: 'Choose a rider' }).click()
  const choose = admin.getByRole('dialog', { name: 'Choose a rider' })
  await choose.getByLabel('Rider', { exact: true }).selectOption({ label: 'Faisalabad rider, Faisalabad: available' })
  await expect(choose.getByText('This order belongs to Lahore')).toBeVisible()
  await choose.getByRole('button', { name: 'Give the order to this rider' }).click()
  await expect(choose.getByText(/Say why this order goes to another city/).first()).toBeVisible()
  await choose.getByLabel('Reason').fill('Agreed on the phone')
  await choose.getByRole('button', { name: 'Give the order to this rider' }).click()
  await expect(admin.getByText('Given to another rider')).toBeVisible()

  // Nobody has said yes, so the kitchen may still bring it itself.
  await cook.goto(`/app/orders?order=${order.id}`)
  await cook.getByRole('dialog').getByRole('button', { name: 'Deliver it myself' }).click()
  await expect(cook.getByRole('dialog').getByText('You deliver this order yourself.')).toBeVisible()
  await customer.goto(`/portal/orders/${order.reference}`)
  await expect(customer.getByRole('heading', { name: 'Your rider' })).toHaveCount(0)
  await expect(customer.locator('[aria-current="step"]')).toContainText('On the way')
})

async function otherRider(browser) {
  const page = await openTab(browser)
  await enter(page, 'faisalabadRider')
  return page
}

test('nobody opens the door: failed, brought back and returned', async ({ browser }) => {
  test.setTimeout(60_000)
  const rider = await openTab(browser, road[0])
  await enter(rider, 'faisalabadRider')
  await send(rider, 'put', '/rider/state', { state: 'available' })
  const { cook, customer, order, ready } = await cookingOrder(browser, 'faisalabad')
  await ready()
  for (const status of ['accepted', 'at_pickup', 'picked_up', 'in_transit', 'at_customer']) await send(rider, 'post', `/rider/deliveries/${order.reference}/status`, { status })
  await customer.goto(`/portal/orders/${order.reference}`)
  await rider.goto(`/rider/deliveries/${order.reference}`)
  await step(rider, 'Could not deliver').click()
  await rider.getByRole('dialog').getByRole('button', { name: 'Nobody opens the door' }).click()
  await rider.getByRole('dialog').getByRole('button', { name: 'Could not deliver' }).click()
  await expect(customer.getByText('The rider could not deliver this order.')).toBeVisible()
  await expect(customer.getByText('Nobody opens the door').first()).toBeVisible()
  await expectGoodPage(customer)
  await step(rider, 'Bring it back').click()
  await cook.goto(`/app/orders?order=${order.id}`)
  await cook.getByRole('dialog').getByRole('button', { name: 'Mark returned' }).click()
  await expect(rider.getByText('The food is back in the kitchen.')).toBeVisible()
  await expect(customer.getByText('This order went back to the kitchen. Please call them.')).toBeVisible()
})

test('without the location the rider is told, and can still do the work', async ({ browser }) => {
  // No permission: the browser refuses.
  const rider = await openTab(browser)
  await enter(rider, 'faisalabadRider')
  await send(rider, 'put', '/rider/state', { state: 'available' })
  const { customer, order, ready } = await cookingOrder(browser, 'faisalabad')
  await ready()
  await rider.goto(`/rider/deliveries/${order.reference}`)
  await step(rider, 'Accept delivery').click()
  await expect(rider.getByText('Your location is blocked')).toBeVisible()
  await expectGoodPage(rider)
  await customer.goto(`/portal/orders/${order.reference}`)
  await expect(customer.getByText('The rider\'s phone has not sent its place yet.')).toBeVisible()
  for (const name of ['I am at the kitchen', 'I have the food', 'Start driving', 'I am at the customer']) await step(rider, name).click()
  await step(rider, 'Delivered').click()
  await rider.getByRole('dialog').getByRole('button', { name: 'Yes, delivered' }).click()
  await expect(rider.getByText('This delivery is done. Thank you.')).toBeVisible()
})

test('the admin sees exactly three riders and cannot put two into one city', async ({ browser }) => {
  const admin = await openTab(browser)
  await logIn(admin, 'admin')
  await admin.goto('/admin/riders')
  await expect(admin.getByRole('main').getByRole('listitem')).toHaveCount(3)
  for (const city of ['Shahkot', 'Faisalabad', 'Lahore']) await expect(admin.getByRole('heading', { name: `${city} rider` })).toBeVisible()
  await expectGoodPage(admin)
  await admin.getByRole('button', { name: 'Change Lahore rider' }).click()
  const form = admin.getByRole('dialog')
  await form.getByLabel('Mobile number').fill('0300-1112233')
  await form.getByLabel('City').selectOption('Shahkot')
  await form.getByRole('button', { name: 'Save rider' }).click()
  await expect(form.getByText(/Every city has one rider/).first()).toBeVisible()
  await form.getByLabel('City').selectOption('Lahore')
  await form.getByRole('button', { name: 'Save rider' }).click()
  await expect(form).toHaveCount(0)
  await expect(admin.getByRole('link', { name: '+923001112233' })).toBeVisible()
  await admin.goto('/admin/deliveries?state=finished')
  await expect(admin.getByRole('tab', { name: 'Finished' })).toHaveAttribute('aria-selected', 'true')
  await expectGoodPage(admin)
})

test('each role stays in its own part', async ({ browser }) => {
  const [rider, customer] = [await openTab(browser), await openTab(browser)]
  await enter(rider, 'lahoreRider')
  for (const path of ['/app/orders', '/admin/riders', '/portal/orders']) {
    await rider.goto(path)
    await expect(rider).toHaveURL(/\/rider$/)
  }
  for (const path of ['/rider', '/rider/profile', '/rider/messages']) {
    await rider.goto(path)
    await expectGoodPage(rider)
  }
  await enter(customer, 'customer')
  await customer.goto('/rider')
  await expect(customer).toHaveURL(/\/portal$/)
})
