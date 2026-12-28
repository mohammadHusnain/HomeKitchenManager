import { Router } from 'express'
import { contactSchema, orderSchema, placeSchema } from '../../../shared/schemas.js'
import { check } from '../lib/check.js'
import { customerOf } from '../middleware/session.js'
import { receiveMessage } from '../services/admin.js'
import { getDishesForSale } from '../services/catalog.js'
import * as ordering from '../services/ordering.js'

/** Open to everyone. */
export const open = Router()

open.get('/dishes', (request, response) => response.json(getDishesForSale(check(placeSchema, request.query).place)))
open.get('/kitchens/:slug/menu', (request, response) => response.json(ordering.getMenu(request.params.slug)))
// A customer who is logged in finds this order in the portal too.
open.post('/kitchens/:slug/orders', (request, response) => response.status(201).json({ order: ordering.placeOrder(request.params.slug, check(orderSchema, request.body), customerOf(request)?.id) }))
open.get('/orders/:code', (request, response) => response.json({ order: ordering.track(request.params.code) }))
open.post('/orders/:code/cancel', (request, response) => response.json({ order: ordering.cancel(request.params.code) }))

open.post('/contact', (request, response) => {
  receiveMessage(check(contactSchema, request.body))
  response.status(201).json({ result: 'sent' })
})
