// The customer portal. app.js checks the login first, so request.user is always a customer.
import { Router } from 'express'
import * as rules from '../../../shared/schemas.js'
import { check } from '../lib/check.js'
import { startSession } from '../middleware/session.js'
import * as cart from '../services/cart.js'
import { browse } from '../services/catalog.js'
import { changePassword } from '../services/customer-accounts.js'
import * as orders from '../services/customer-orders.js'
import * as notifications from '../services/notifications.js'
import * as profile from '../services/profile.js'

const idOf = (request) => Number(request.params.id)

export const customerRoutes = Router()
  .get('/home', (request, response) => response.json(orders.home(request.user)))
  .get('/dishes', (request, response) => response.json(browse(check(rules.browseSchema, request.query))))

  .get('/cart', (request, response) => response.json({ cart: cart.getCart(request.user) }))
  .post('/cart', (request, response) => response.json({ cart: cart.add(request.user, check(rules.cartItemSchema, request.body)) }))
  .delete('/cart', (request, response) => response.json({ cart: cart.clear(request.user) }))
  .put('/cart/:id', (request, response) => response.json({ cart: cart.setQuantity(request.user, idOf(request), check(rules.cartSchema, request.body).quantity) }))
  .delete('/cart/:id', (request, response) => response.json({ cart: cart.remove(request.user, idOf(request)) }))

  .get('/orders', (request, response) => response.json(orders.list(request.user, check(rules.customerOrdersSchema, request.query))))
  .post('/orders', (request, response) => response.status(201).json({ orders: orders.checkOut(request.user, check(rules.checkoutSchema, request.body)) }))
  .get('/orders/:reference', (request, response) => response.json({ order: orders.get(request.user, request.params.reference) }))
  .post('/orders/:reference/cancel', (request, response) => response.json({ order: orders.cancel(request.user, request.params.reference) }))

  .get('/profile', (request, response) => response.json(profile.getProfile(request.user)))
  .put('/profile', (request, response) => response.json(profile.changeProfile(request.user, check(rules.profileSchema, request.body))))
  .post('/addresses', (request, response) => response.status(201).json(profile.addAddress(request.user, check(rules.addressSchema, request.body))))
  .put('/addresses/:id', (request, response) => response.json(profile.changeAddress(request.user, idOf(request), check(rules.addressSchema, request.body))))
  .delete('/addresses/:id', (request, response) => response.json(profile.removeAddress(request.user, idOf(request))))
  .put('/password', async (request, response) => {
    await changePassword(request.user, check(rules.passwordSchema, request.body))
    startSession(response, request.user)
    response.json({ result: 'changed' })
  })

  .get('/notifications', (request, response) => response.json(notifications.list(request.user, check(rules.beforeSchema, request.query).before)))
  .post('/notifications/read', (request, response) => {
    notifications.readAll(request.user)
    response.json({ result: 'read' })
  })
