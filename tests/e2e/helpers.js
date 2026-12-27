import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'

export const accounts = {
  owner: { email: 'ayesha@example.com', password: 'sample-kitchen', home: '/app' },
  proOwner: { email: 'bilal@example.com', password: 'sample-kitchen', home: '/app' },
  admin: { email: 'admin@homekitchen.test', password: 'sample-admin', home: '/admin' },
}

export async function logIn(page, who) {
  const { email, password, home } = accounts[who]
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('main').getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(new RegExp(`${home}$`))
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

/** The checks that every page must pass. */
export async function expectGoodPage(page) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.getByText('Loading…')).toHaveCount(0)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(0)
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

/** Makes every request for data fail or wait, but not the login check. */
export const breakApi = (page, how) => page.evaluate((mode) => sessionStorage.setItem('sample-mode', mode), how)
export const repairApi = (page) => page.evaluate(() => sessionStorage.removeItem('sample-mode'))
