// Loading, error and empty states.
import { expect } from '@playwright/test'
import { breakApi, firstLogin, expectGoodPage, logIn, pickPlace, repairApi, test } from './helpers.js'

const pages = {
  owner: ['/app', '/app/orders', '/app/menu', '/app/dishes', '/app/dishes/1', '/app/ingredients', '/app/reports', '/app/settings'],
  admin: ['/admin', '/admin/kitchens'],
}

for (const [who, addresses] of Object.entries(pages)) {
  test(`every ${who} page explains a failure and recovers`, async ({ page }) => {
    test.setTimeout(60_000)
    await logIn(page, who)
    for (const address of addresses) {
      await breakApi(page, 'error')
      await page.goto(address)
      const again = page.getByRole('button', { name: 'Try again' }).first()
      await expect(again, address).toBeVisible()
      await expect(page.getByText('Something went wrong on our side.').first()).toBeVisible()
      await repairApi(page)
      // A page with two separate requests has a button for each. One press can repair both.
      await expect(async () => {
        if (await again.isVisible()) await again.click({ timeout: 1_000 })
        await expect(page.getByText('Something went wrong on our side.'), address).toHaveCount(0, { timeout: 1_000 })
      }).toPass()
    }
  })
}

test('a page shows its shape while it loads', async ({ page }) => {
  await logIn(page, 'owner')
  await breakApi(page, 'loading')
  await page.goto('/k/ayeshas-kitchen')
  await expect(page.getByText('Loading…').first()).toBeAttached()
})

test('a new kitchen tells its owner what to do on every page', async ({ page }, info) => {
  test.setTimeout(60_000)
  await page.goto('/signup')
  await page.getByLabel('Your name').fill('Sara Iqbal')
  await page.getByLabel('Kitchen name').fill('Empty Kitchen')
  await pickPlace(page)
  await page.getByLabel('Email').fill(`sara-${info.project.name}@example.com`)
  await page.getByLabel('Password', { exact: true }).fill('a short sentence')
  await page.getByRole('button', { name: 'Create my kitchen' }).click()
  await firstLogin(page, 'a short sentence')
  await expect(page.getByText('No order is waiting for you.')).toBeVisible()
  await expect(page.getByText('Nothing is delivered yet this week.')).toBeVisible()
  for (const [address, heading] of [
    ['/app/orders', 'No orders yet'], ['/app/dishes', 'Add your first dish'], ['/app/dishes/new', 'Ingredients come first'],
    ['/app/ingredients', 'Add your first ingredient'], ['/app/reports', 'No delivered orders in this week'], ['/k/empty-kitchen', /^Nothing on /],
  ]) {
    await page.goto(address)
    await expect(page.getByRole('heading', { name: heading }), address).toBeVisible()
    await expectGoodPage(page)
  }
  await page.goto('/app/menu')
  await page.getByRole('button', { name: /^Add a dish on Sunday/ }).click()
  await expect(page.getByRole('heading', { name: 'You have no dishes yet' })).toBeVisible()
})

test('a wrong date in the address is ignored', async ({ page }) => {
  await logIn(page, 'owner')
  await page.goto('/app/reports?week=hello')
  await expect(page.getByRole('heading', { name: 'Profit report' })).toBeVisible()
  await page.goto('/app/menu?week=2026-02-30')
  await expect(page.getByRole('button', { name: /^Add a dish on Sunday/ })).toBeVisible()
  await page.goto('/app/orders?date=soon&status=lost')
  await expect(page.getByRole('table', { name: 'Orders' })).toBeVisible()
})

test('a page that cannot be downloaded explains it and offers to load again', async ({ page }) => {
  const isPage = '**/assets/Dishes-*.js'
  await logIn(page, 'owner')
  await page.route(isPage, (route) => route.abort())
  await page.goto('/app/dishes')
  await expect(page.getByRole('heading', { name: 'This page stopped working' })).toBeVisible()
  await expectGoodPage(page)
  await page.unroute(isPage)
  await page.getByRole('button', { name: 'Load again' }).click()
  await expect(page.getByRole('heading', { name: 'Dishes' })).toBeVisible()
})
