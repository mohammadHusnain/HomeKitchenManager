// Every page asks the backend only for what it shows, and for nothing twice.
import { expect, test } from '@playwright/test'
import { logIn } from './helpers.js'

const frame = ['GET /api/auth/me', 'GET /api/notifications/counts']
const pages = {
  customer: {
    '/portal': ['GET /api/customer/home'],
    '/portal/menu': ['GET /api/customer/dishes'],
    '/portal/menu/kitchens': ['GET /api/customer/kitchens'],
    '/portal/menu/kitchens/ayeshas-kitchen': ['GET /api/customer/dishes'],
    '/portal/orders': ['GET /api/customer/orders'],
    '/portal/orders/cart': ['GET /api/customer/cart'],
    '/portal/messages': ['GET /api/conversations'],
    '/portal/profile': ['GET /api/customer/profile'],
  },
  owner: {
    '/app': ['GET /api/reports/dashboard'],
    '/app/orders': ['GET /api/orders'],
    '/app/messages': ['GET /api/conversations'],
    '/app/menu': ['GET /api/menu'],
    '/app/dishes': ['GET /api/dishes'],
    '/app/dishes/new': ['GET /api/ingredients'],
    '/app/ingredients': ['GET /api/ingredients'],
    '/app/reports': ['GET /api/reports/weekly'],
    '/app/settings': ['GET /api/kitchen'],
  },
  admin: {
    '/admin': ['GET /api/admin/messages', 'GET /api/admin/overview'],
    '/admin/kitchens': ['GET /api/admin/kitchens'],
    '/admin/support': ['GET /api/conversations'],
  },
}

for (const [who, addresses] of Object.entries(pages)) {
  test(`the pages of the ${who} ask for nothing twice and nothing unused`, async ({ page }) => {
    test.setTimeout(60_000)
    await logIn(page, who)
    const asked = []
    page.on('request', (request) => { if (request.url().includes('/api/') && request.resourceType() === 'fetch') asked.push(`${request.method()} ${new URL(request.url()).pathname}`) })
    for (const [address, own] of Object.entries(addresses)) {
      asked.length = 0
      await page.goto(address)
      await page.waitForLoadState('networkidle')
      // Late requests would come from a timer or a live event.
      await page.waitForTimeout(300)
      expect.soft(asked.toSorted(), address).toEqual([...frame, ...own].toSorted())
    }
  })
}

test('one click on an order loads the list once, although the answer and a live event both arrive', async ({ page }) => {
  await logIn(page, 'owner')
  await page.goto('/app/orders')
  await page.waitForLoadState('networkidle')
  const asked = []
  page.on('request', (request) => { if (request.url().includes('/api/')) asked.push(`${request.method()} ${new URL(request.url()).pathname.replace(/\d+/, ':id')}`) })
  await page.getByRole('main').getByRole('button', { name: /^(Accept|Start cooking|Mark ready|Send out)/ }).filter({ visible: true }).first().click()
  await expect.poll(() => asked.length).toBeGreaterThan(1)
  await page.waitForTimeout(500)
  expect(asked).toEqual(['PATCH /api/orders/:id/status', 'GET /api/orders'])
})
