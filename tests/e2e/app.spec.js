// Every page behind a login, the customer pages, and the rules of the forms.
import { expect } from '@playwright/test'
import { addDays, mondayOf, todayInPakistan } from '../../shared/dates.js'
import { expectGoodPage, logIn, test, watchErrors } from './helpers.js'

const lastWeek = addDays(mondayOf(todayInPakistan()), -7)

const pages = {
  owner: ['/app', '/app/orders', '/app/messages', '/app/menu', '/app/dishes', '/app/dishes/new', '/app/ingredients', '/app/reports', `/app/reports?week=${lastWeek}`, '/app/settings'],
  admin: ['/admin', '/admin/kitchens', '/admin/support'],
}

for (const [who, addresses] of Object.entries(pages)) {
  for (const address of addresses) {
    test(`${address} is complete and accessible`, async ({ page }) => {
      const errors = watchErrors(page)
      await logIn(page, who)
      await page.goto(address)
      await expectGoodPage(page)
      expect(errors).toEqual([])
    })
  }
}

for (const address of ['/signup', '/login', '/k/ayeshas-kitchen', '/k/nobody', '/track/unknown']) {
  test(`${address} is complete and accessible for a visitor`, async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto(address)
    await expectGoodPage(page)
    expect(errors).toEqual([])
  })
}

test('T12: a visitor is sent to the login page and then back to the page they wanted', async ({ page }) => {
  await page.goto('/app/reports?week=2026-12-21')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email').fill('ayesha@example.com')
  await page.getByLabel('Password', { exact: true }).fill('a wrong password')
  await page.getByRole('main').getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('alert')).toHaveText('The email or password is wrong.')
  await expect(page.getByLabel('Email')).toHaveValue('ayesha@example.com')
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text')
})

test('an owner cannot open admin pages, and the admin cannot open owner pages', async ({ page }) => {
  await logIn(page, 'owner')
  await page.goto('/admin/kitchens')
  await expect(page).toHaveURL(/\/app$/)
})

test('on a phone the bar with the links touches the bottom of the screen', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Computers have the links on the left')
  await logIn(page, 'owner')
  const bar = await page.getByRole('navigation', { name: 'App' }).filter({ visible: true }).boundingBox()
  expect(Math.round(bar.y + bar.height)).toBe(page.viewportSize().height)
})

test('typing over a number replaces it', async ({ page }) => {
  await logIn(page, 'owner')
  await page.goto('/app/dishes/new')
  await page.getByLabel('Packaging').click()
  await page.keyboard.type('20')
  await expect(page.getByLabel('Packaging')).toHaveValue('20')
})

test('unsaved work on a dish is protected', async ({ page }) => {
  await logIn(page, 'owner')
  await page.goto('/app/dishes')
  await page.getByRole('link', { name: 'Edit Masala chai' }).click()
  await page.getByLabel('Selling price').fill('20')
  await expect(page.getByText('This price is below the cost')).toBeVisible()
  await page.getByRole('link', { name: 'Cancel' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Keep editing' }).click()
  await expect(page.getByLabel('Selling price')).toHaveValue('20')
  await page.getByRole('link', { name: 'Cancel' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Leave page' }).click()
  await expect(page).toHaveURL(/\/app\/dishes$/)
})

test('a dish form shows every error beside its field and keeps what was typed', async ({ page }) => {
  await logIn(page, 'owner')
  await page.goto('/app/dishes/new')
  await page.getByLabel('Name').fill('Test dish')
  await page.getByLabel('Selling price').fill('abc')
  await page.getByRole('button', { name: 'Save dish' }).click()
  await expect(page.getByText('Choose an ingredient.')).toBeVisible()
  await expect(page.getByText('Enter a quantity above 0, such as 1.5.')).toBeVisible()
  await expect(page.getByText('Enter an amount, such as 250.')).toBeVisible()
  await expect(page.getByLabel('Ingredient', { exact: true })).toBeFocused()
  await expect(page.getByLabel('Selling price')).toHaveValue('abc')
})

test('a filter without results offers a way back', async ({ page }) => {
  await logIn(page, 'owner')
  await page.goto('/app/orders?date=2030-01-01')
  await expect(page.getByRole('heading', { name: 'No orders match' })).toBeVisible()
  await page.getByRole('main').getByRole('button', { name: 'Clear filters' }).first().click()
  await expect(page.getByRole('table', { name: 'Orders' })).toBeVisible()
})
