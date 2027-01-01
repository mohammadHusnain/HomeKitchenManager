// Stage 7: attacks that need a real browser.
import { expect } from '@playwright/test'
import { addDays, mondayOf, todayInPakistan } from '../../shared/dates.js'
import { expectGoodPage, logIn, logOut, newKitchen, test, watchErrors } from './helpers.js'

const day = addDays(todayInPakistan(), 3)

test('script and image tags in names, notes and messages are shown as text and never run', async ({ page, request }) => {
  test.setTimeout(60_000)
  const image = '<img src=x onerror="window.hacked=1">'
  const script = '<script>window.hacked=1</script>'
  const errors = watchErrors(page)
  const kitchen = await newKitchen(request, { kitchen_name: `Attack ${image}`.slice(0, 80), dish: script, description: image, ingredient: image, day })
  const { order } = await kitchen.post(`/public/kitchens/${kitchen.slug}/orders`, {
    customer_name: script, phone: '03011234567', place: 'shahkot/shahkot-city', address: `${image} Street 1`, delivery_date: day, items: [{ menu_item_id: kitchen.menu_item.id, quantity: 1 }],
  })
  await kitchen.post('/public/contact', { name: image, email: 'x@example.com', message: `${script} ${image}` })

  const isSafe = async (address, text) => {
    await page.goto(address)
    await expect(page.getByText(text).filter({ visible: true }).first(), address).toBeVisible()
    expect(await page.evaluate(() => [window.hacked, document.querySelectorAll('main img[src="x"], main script').length]), address).toEqual([undefined, 0])
    await expectGoodPage(page)
  }
  await isSafe(`/k/${kitchen.slug}`, script)
  await isSafe(`/track/${order.tracking_code}`, script)
  await kitchen.logIn(page)
  for (const [address, text] of [['/app', script], ['/app/orders', script], [`/app/menu?week=${mondayOf(day)}`, script], ['/app/dishes', script], ['/app/ingredients', image]]) await isSafe(address, text)
  await page.goto('/app/orders')
  await page.getByRole('button', { name: /^Details/ }).click()
  await expect(page.getByRole('dialog').getByText(`${image} Street 1`)).toBeVisible()
  expect(await page.evaluate(() => window.hacked)).toBeUndefined()
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()
  await logOut(page)
  await logIn(page, 'admin')
  await isSafe('/admin', image)
  await isSafe('/admin/kitchens', 'Attack <img')
  expect(errors).toEqual([])
})

test('a page on another address cannot change anything with my login', async ({ page, baseURL }) => {
  await logIn(page, 'owner')
  await page.route('http://evil.test/**', (route) => route.fulfill({
    contentType: 'text/html',
    body: `<form method="post" action="${baseURL}/api/kitchen/demo-upgrade" enctype="text/plain"><input name='{"plan":"pro","x":"' value='"}'><button>Win a prize</button></form>`,
  }))
  await page.goto('http://evil.test/')
  const [answer] = await Promise.all([page.waitForResponse('**/api/kitchen/demo-upgrade'), page.getByRole('button').click()])
  expect(answer.status()).toBe(403)
  await page.goto('/app/settings')
  await expect(page.getByRole('button', { name: 'Try Pro (demo)' })).toBeVisible()
})

test('the back button shows nothing private after logging out', async ({ page }) => {
  await logIn(page, 'owner')
  await page.goto('/app/orders')
  await expect(page.getByRole('table', { name: 'Orders' })).toBeVisible()
  await logOut(page)
  await page.goBack()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('table')).toHaveCount(0)
})
