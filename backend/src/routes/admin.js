import { Router } from 'express'
import { activeSchema, assignSchema, deliveryFilterSchema, moveSchema, riderSchema, searchSchema } from '../../../shared/schemas.js'
import { check } from '../lib/check.js'
import * as admin from '../services/admin.js'
import * as deliveries from '../services/deliveries.js'
import * as riders from '../services/riders.js'

export const adminRoutes = Router()
  .get('/overview', (_request, response) => response.json(admin.overview()))
  .get('/messages', (_request, response) => response.json({ messages: admin.messages() }))
  .get('/kitchens', (request, response) => response.json({ kitchens: admin.kitchens(check(searchSchema, request.query).search) }))
  .patch('/kitchens/:id/active', (request, response) => response.json({ kitchen: admin.switchKitchen(Number(request.params.id), check(activeSchema, request.body).is_active) }))
  // There is no address for a new rider: every city has exactly one, made by the server.
  .get('/riders', (_request, response) => response.json({ riders: riders.listForAdmin() }))
  .put('/riders/:id', (request, response) => response.json({ rider: riders.change(request.user, Number(request.params.id), check(riderSchema, request.body)) }))
  .get('/deliveries', (request, response) => response.json({ deliveries: deliveries.listForAdmin(check(deliveryFilterSchema, request.query)) }))
  .get('/deliveries/:reference', (request, response) => response.json({ delivery: deliveries.getForAdmin(request.params.reference) }))
  .post('/deliveries/:reference/assign', (request, response) => response.json({ delivery: deliveries.assign(request.user, request.params.reference, check(assignSchema, request.body)) }))
  .post('/deliveries/:reference/status', (request, response) => response.json({ delivery: deliveries.moveAsAdmin(request.user, request.params.reference, check(moveSchema, request.body)) }))
