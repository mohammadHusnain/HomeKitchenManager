// Stage 7: the four user journeys without a mouse. Nothing here clicks or fills; it only presses keys.
import { expect } from '@playwright/test'
import { addDays, todayInPakistan } from '../../shared/dates.js'
import { newKitchen, passwordOf, test } from './helpers.js'

const day = addDays(todayInPakistan(), 3)
const nav = (page, name) => page.getByRole('navigation', { name: 'App' }).filter({ visible: true }).getByRole('link', { name })

/** Presses Tab until the element has the focus, and checks that the focus can be seen. */
async function reach(page, target) {
  await expect(target).toBeVisible()
  for (let presses = 0; presses < 100; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) {
      expect(await target.evaluate((element) => [element, element.parentElement, element.nextElementSibling].some((part) => part && getComputedStyle(part).outlineStyle !== 'none')), 'the focus is visible').toBe(true)
      return
    }
    await page.keyboard.press('Tab')
  }
  throw new Error(`Tab never reaches ${target}`)
}
async function press(page, target, key = 'Enter') {
  await reach(page, target)
  await page.keyboard.press(key)
}
async function type(page, target, text) {
  await reach(page, target)
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type(text)
}
/** A closed list jumps to what is typed. */
async function pick(page, list, text) {
  await reach(page, list)
  await page.keyboard.type(text)
  await expect(list.locator('option:checked')).toHaveText(text)
}
async function logIn(page, email, password) {
  await page.goto('/login')
  await type(page, page.getByLabel('Email'), email)
  await type(page, page.getByLabel('Password', { exact: true }), password)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/(app|admin)$/, { timeout: 20_000 })
}

test.describe.configure({ timeout: 60_000 })

test('J1 by keyboard: sign up, add an ingredient and a dish', async ({ page }, info) => {
  await page.goto('/')
  await press(page, page.getByRole('main').getByRole('link', { name: 'Start free' }).first())
  await type(page, page.getByLabel('Your name'), 'Key Board')
  await type(page, page.getByLabel('Kitchen name'), 'Keyboard Kitchen')
  await pick(page, page.getByLabel('City'), 'Shahkot')
  await pick(page, page.getByLabel('Area or village'), 'Chak 82 RB')
  await type(page, page.getByLabel('Email'), `keys-${info.project.name}@example.com`)
  await type(page, page.getByLabel('Password', { exact: true }), 'a short sentence')
  await press(page, page.getByRole('button', { name: 'Create my kitchen' }))
  // The login page opens by itself, and the focus is on the message about the new kitchen.
  await expect(page.locator(':focus')).toContainText('Keyboard Kitchen is ready')
  await type(page, page.getByLabel('Password', { exact: true }), 'a short sentence')
  await page.keyboard.press('Enter')
  await press(page, page.getByRole('link', { name: 'Open: Add your ingredients' }))
  const main = page.getByRole('main')
  await type(page, main.getByLabel('Name'), 'Chicken')
  await type(page, main.getByLabel('Price for one unit'), '650')
  await press(page, main.getByRole('button', { name: 'Add', exact: true }))
  await expect(page.getByRole('status').getByText('Chicken was added.')).toBeVisible()

  await press(page, nav(page, 'Dishes'))
  await press(page, main.getByRole('link', { name: 'Add dish' }).first())
  await type(page, main.getByLabel('Name'), 'Karahi')
  await reach(page, main.getByLabel('Ingredient', { exact: true }))
  await page.keyboard.type('Chi')
  await type(page, main.getByLabel('Quantity'), '2')
  await type(page, main.getByLabel('Selling price'), '300')
  // 2 × 650 ÷ 10 = Rs 130 cost, so Rs 170 profit.
  await expect(main.getByText('Rs 170', { exact: true }).first()).toBeVisible()
  await press(page, main.getByRole('button', { name: 'Save dish' }))
  await expect(page).toHaveURL(/\/app\/dishes$/)
  await expect(main.getByRole('listitem').filter({ hasText: 'Karahi' })).toBeVisible()
})

test('J2 by keyboard: change a limit, answer an order and read the report', async ({ page, request }) => {
  const kitchen = await newKitchen(request, { kitchen_name: 'Key Owner', dish: 'Haleem', day })
  await kitchen.post(`/public/kitchens/${kitchen.slug}/orders`, { customer_name: 'Key Customer', phone: '03011234567', place: 'shahkot/shahkot-city', address: 'House 1, Street 1', delivery_date: day, items: [{ menu_item_id: kitchen.menu_item.id, quantity: 2 }] })
  await logIn(page, kitchen.email, kitchen.password)

  await press(page, nav(page, /menu/i))
  const dish = page.getByRole('button', { name: /^Haleem/ })
  await expect(page.getByRole('list', { name: 'Week' })).toBeVisible()
  if (await dish.count() === 0) await press(page, page.getByRole('button', { name: 'Week after' }))
  await press(page, dish)
  await type(page, page.getByLabel('Portions you can cook'), '25')
  await press(page, page.getByRole('button', { name: 'Save portions' }))
  await expect(page.getByRole('button', { name: /Haleem.*2 of 25 sold/ })).toBeVisible()

  await press(page, nav(page, 'Orders'))
  const row = page.getByRole('row').filter({ hasText: 'Key Customer' })
  await press(page, row.getByRole('button', { name: /^Accept/ }))
  await press(page, row.getByRole('button', { name: /^Start cooking/ }))
  await press(page, row.getByRole('button', { name: /^Details/ }))
  const drawer = page.getByRole('dialog', { name: 'Key Customer' })
  await press(page, drawer.getByRole('button', { name: 'Mark ready' }))
  await press(page, drawer.getByRole('button', { name: 'Mark delivered' }))
  await press(page, drawer.getByRole('switch', { name: 'Paid' }), 'Space')
  await expect(drawer.getByRole('switch', { name: 'Paid' })).toBeChecked()
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()

  await page.goto(`/app/reports?week=${day}`)
  await press(page, page.getByRole('button', { name: 'Week before' }))
  await press(page, page.getByRole('button', { name: 'Week after' }))
  // Cost of one portion: 2 × 380 ÷ 10 + 20 + 10 = Rs 106. Two portions earn 2 × (300 − 106).
  await expect(page.getByText('Rs 388', { exact: true }).first()).toBeVisible()
})

test('J3 by keyboard: order, follow and cancel', async ({ page, request }) => {
  const kitchen = await newKitchen(request, { kitchen_name: 'Key Menu', dish: 'Haleem', day })
  await page.goto(`/k/${kitchen.slug}`)
  await reach(page, page.getByRole('tab', { selected: true }))
  while (await page.getByRole('button', { name: 'More portion of Haleem' }).count() === 0) await page.keyboard.press('ArrowRight')
  await press(page, page.getByRole('button', { name: 'More portion of Haleem' }))
  await press(page, page.getByRole('button', { name: 'Order', exact: true }))
  const form = page.getByRole('dialog')
  await type(page, form.getByLabel('Your name'), 'Key Customer')
  await type(page, form.getByLabel('Mobile number'), '03011234567')
  await pick(page, form.getByLabel('City'), 'Shahkot')
  await pick(page, form.getByLabel('Area or village'), 'Shahkot city')
  await type(page, form.getByLabel('Address'), 'House 1, Street 1')
  await press(page, form.getByRole('button', { name: 'Place order' }))
  await expect(page).toHaveURL(/\/track\//)
  await press(page, page.getByRole('button', { name: 'Cancel order' }))
  await press(page, page.getByRole('dialog').getByRole('button', { name: 'Cancel order' }))
  await expect(page.getByText('This order was cancelled.')).toBeVisible()
})

test('J4 by keyboard: the admin switches a kitchen off and on', async ({ page, request }) => {
  await newKitchen(request, { kitchen_name: 'Key Switch', dish: 'Haleem', day })
  await logIn(page, 'admin@homekitchen.test', passwordOf('admin@homekitchen.test'))
  // On a phone it is behind "More".
  const more = page.getByRole('button', { name: 'More' })
  if (await more.isVisible()) {
    await press(page, more)
    await press(page, page.getByRole('dialog').getByRole('link', { name: 'Kitchens' }))
  } else await press(page, nav(page, 'Kitchens'))
  await type(page, page.getByLabel('Search'), 'key switch')
  const power = page.getByRole('switch', { name: 'Key Switch is on' })
  await expect(page.getByRole('switch')).toHaveCount(1)
  await press(page, power, 'Space')
  await press(page, page.getByRole('dialog').getByRole('button', { name: 'Switch off' }))
  await expect(power).not.toBeChecked()
  await press(page, power, 'Space')
  await press(page, page.getByRole('dialog').getByRole('button', { name: 'Switch on' }))
  await expect(power).toBeChecked()
})
