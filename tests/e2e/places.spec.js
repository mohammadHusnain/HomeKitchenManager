// The place filter: chosen once, and followed by the front page, the portal and the order form.
import { expect } from '@playwright/test'
import { expectGoodPage, logIn, pickPlace, test, watchErrors } from './helpers.js'

test('the front page shows the kitchens for a place, on the map and in the dishes', async ({ page }) => {
  test.setTimeout(45_000)
  const errors = watchErrors(page)
  await page.goto('/')
  const places = page.locator('#places')
  await places.scrollIntoViewIfNeeded()
  await pickPlace(places, 'Shahkot', 'Chak 83 RB')
  await expect(places.getByText(/deliver to Chak 83 RB/)).toBeVisible()
  await expect(places.getByText(/The nearest is/)).toBeVisible()
  await expect(page.locator('#dishes').getByRole('heading', { name: 'Chicken biryani' })).toBeVisible()
  // These two are cooked in Faisalabad and in Lahore.
  await expect(page.locator('#dishes').getByRole('heading', { name: 'Chicken handi' })).toHaveCount(0)

  await pickPlace(places, 'Faisalabad', null)
  await expect(page.locator('#dishes li')).toHaveCount(4)
  await expect(page.locator('#dishes').getByRole('heading', { name: 'Chicken handi' })).toBeVisible()
  await expectGoodPage(page)

  // The choice stays, also after a reload, and the register page knows it.
  await page.reload()
  await expect(places.getByLabel('City')).toHaveValue('faisalabad')
  await page.goto('/signup')
  await expect(page.getByLabel('City')).toHaveValue('faisalabad')
  await page.goto('/')
  await page.getByRole('button', { name: 'Faisalabad: show all places' }).click()
  await expect(page.locator('#dishes').getByRole('heading', { name: 'Chicken biryani' })).toBeVisible()
  expect(errors).toEqual([])
})

test('a click on the map chooses the place', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  const places = page.locator('#places')
  await pickPlace(places, 'Lahore', null)
  // The map itself is a separate file, loaded when it comes near.
  await places.locator('.street-map').scrollIntoViewIfNeeded()
  await expect(places.getByText('contributors')).toBeVisible()
  const dots = places.locator('.map-dot')
  await expect(dots).toHaveCount(15)
  // The security rules of the website let the map pictures in.
  await expect(places.locator('.leaflet-tile-loaded').first()).toBeAttached()
  // The second area of Lahore is Model Town.
  await dots.nth(1).click()
  await expect(places.getByLabel('Area or village')).toHaveValue('lahore/model-town')
  // The label from the mouse fades out, and the one of the chosen place stays.
  await expect(places.locator('.map-label')).toHaveCount(1)
  await expect(places.locator('.map-label')).toContainText('Model Town, Lahore')
  await expect(places.getByText(/kitchens? delivers? to Model Town/)).toBeVisible()
  // A line leads there from the nearest kitchen.
  await expect(places.locator('.map-way')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('without the map pictures the page says so, and the lists still work', async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort())
  await page.goto('/')
  const places = page.locator('#places')
  await places.locator('.street-map').scrollIntoViewIfNeeded()
  await expect(places.getByText('The map cannot load right now.')).toBeVisible()
  await pickPlace(places, 'Shahkot', 'Chak 83 RB')
  await expect(places.getByText(/deliver to Chak 83 RB/)).toBeVisible()
})

test('a place without a kitchen says so, and leads back', async ({ page }) => {
  await page.goto('/')
  await pickPlace(page.locator('#places'), 'Faisalabad', 'Jaranwala')
  await expect(page.getByRole('heading', { name: 'No open menu for Jaranwala, Faisalabad yet' })).toBeVisible()
  await page.getByRole('button', { name: 'Show all places', exact: true }).click()
  await expect(page.locator('#dishes').getByRole('heading', { name: 'Chicken biryani' })).toBeVisible()
})

test('the portal follows the place on its first page, in the menu and in the kitchens', async ({ page }) => {
  test.setTimeout(45_000)
  await logIn(page, 'customer')
  await pickPlace(page, 'Lahore', 'Gulberg')
  await expect(page.getByText('You see the kitchens that deliver here.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Cooking next' }).getByText('Lahori chanay')).toBeVisible()
  await expectGoodPage(page)
  await page.goto('/portal/menu')
  await expect(page.getByText('4 dishes', { exact: false })).toBeVisible()
  await expectGoodPage(page)
  await page.goto('/portal/menu/kitchens')
  await expect(page.getByRole('heading', { name: "Rabia's Table" })).toBeVisible()
  await expect(page.getByRole('heading', { name: "Ayesha's Kitchen" })).toHaveCount(0)
  await expectGoodPage(page)
  // From another village the distance is shown.
  await pickPlace(page, 'Shahkot', 'Chak 83 RB')
  await expect(page.getByText(/about \d+ km away/).first()).toBeVisible()
})

test('made-up emails are refused while registering', async ({ page }) => {
  await page.goto('/join')
  await page.getByLabel('Your name').fill('Hina')
  await page.getByLabel('Password', { exact: true }).fill('a long sentence')
  await page.getByLabel('Password again').fill('a long sentence')
  for (const [email, answer] of [['asdfgh', 'Enter a valid email, such as name@example.com.'], ['hina@gmial.com', 'Did you mean hina@gmail.com?'], ['abc@gmail.com', 'This Gmail address does not exist.']]) {
    await page.getByLabel('Email').fill(email)
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText(answer)).toBeVisible()
  }
})
