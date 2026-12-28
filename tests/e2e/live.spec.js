// Things that only a real backend can show.
import { expect, test } from '@playwright/test'
import { logIn, pickPlace } from './helpers.js'

test('a new order reaches the owner, and her answer reaches the customer, without loading a page again', async ({ browser }) => {
  const [ownerTab, customerTab] = await Promise.all([1, 2].map(async () => (await browser.newContext()).newPage()))
  await ownerTab.clock.install()
  await customerTab.clock.install()
  await logIn(ownerTab, 'proOwner')
  await ownerTab.goto('/app/orders?status=new')
  await expect(ownerTab.getByRole('table', { name: 'Orders' })).toBeVisible()

  await customerTab.goto('/k/bilals-grill')
  await customerTab.getByRole('button', { name: 'More portion of Roghni naan' }).click()
  await customerTab.getByRole('button', { name: 'Order', exact: true }).click()
  const form = customerTab.getByRole('dialog')
  await form.getByLabel('Your name').fill('Live Customer')
  await form.getByLabel('Mobile number').fill('0301-123 4567')
  await pickPlace(form)
  await form.getByLabel('Address').fill('House 9, Street 1, Johar Town')
  await form.getByRole('button', { name: 'Place order' }).click()
  await expect(customerTab.getByText('Waiting for the kitchen to answer')).toBeVisible()

  const row = ownerTab.getByRole('row').filter({ hasText: 'Live Customer' })
  // The owner's page hears about it at once.
  await expect(row).toBeVisible()
  await row.getByRole('button', { name: /^Accept/ }).click()
  await expect(row).toHaveCount(0)

  // A guest has no account and no live connection. The tracking page asks again every 15 seconds.
  await customerTab.clock.fastForward(16_000)
  await expect(customerTab.getByText('Waiting for the kitchen to answer')).toHaveCount(0)
  await expect(customerTab.getByRole('button', { name: 'Cancel order' })).toHaveCount(0)
})

test('the last portion is gone while the customer fills in the form', async ({ page, request, baseURL }) => {
  await page.goto('/k/bilals-grill')
  await page.getByRole('button', { name: 'More portion of Chicken tikka' }).click()
  await page.getByRole('button', { name: 'Order', exact: true }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Your name').fill('Late Customer')
  await form.getByLabel('Mobile number').fill('03011234567')
  await pickPlace(form)
  await form.getByLabel('Address').fill('House 9, Street 1, Johar Town')

  // Someone else buys every portion that is left on this day.
  const { days } = await (await request.get('/api/public/kitchens/bilals-grill/menu')).json()
  const day = days.find((entry) => !entry.is_closed && entry.items.some((item) => item.dish_name === 'Chicken tikka' && item.portions_left > 0))
  const item = day.items.find((entry) => entry.dish_name === 'Chicken tikka')
  const bought = await request.post('/api/public/kitchens/bilals-grill/orders', {
    headers: { Origin: baseURL },
    data: { customer_name: 'Fast Customer', phone: '03011234567', place: 'shahkot/shahkot-city', address: 'House 1, Street 1', delivery_date: day.date, items: [{ menu_item_id: item.menu_item_id, quantity: item.portions_left }] },
  })
  expect(bought.status()).toBe(201)

  await form.getByRole('button', { name: 'Place order' }).click()
  await expect(form.getByText('This dish is sold out.').first()).toBeVisible()
  await expect(form.getByLabel('Your name')).toHaveValue('Late Customer')
})

test('a message from the contact form reaches the admin as plain text', async ({ page }) => {
  await page.goto('/contact')
  await page.getByLabel('Your name').fill('Rabia')
  await page.getByLabel('Email').fill('rabia@example.com')
  await page.getByLabel('Message').fill('<b>Bold?</b> Do you plan an Urdu version?')
  await page.getByRole('button', { name: 'Send message' }).click()
  const answer = page.getByRole('status').filter({ hasText: 'Your message was sent' })
  await expect(answer).toBeFocused()
  await logIn(page, 'admin')
  await expect(page.getByText('<b>Bold?</b> Do you plan an Urdu version?')).toBeVisible()
})

test('a login that ended sends the owner to the login page', async ({ page, context }) => {
  await logIn(page, 'owner')
  await page.goto('/app/dishes')
  await expect(page.getByRole('listitem').first()).toBeVisible()
  await context.clearCookies()
  await page.getByRole('link', { name: 'Edit Masala chai' }).click()
  await expect(page).toHaveURL(/\/login$/)
})

test('Pro owners download the report as a spreadsheet', async ({ page }) => {
  await logIn(page, 'proOwner')
  await page.goto('/app/reports')
  await page.getByRole('button', { name: 'Week before' }).click()
  await expect(page.getByRole('table', { name: 'Profit by dish' })).toBeVisible()
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download CSV' }).click()])
  expect(file.suggestedFilename()).toMatch(/^profit-\d{4}-\d{2}-\d{2}\.csv$/)
})
