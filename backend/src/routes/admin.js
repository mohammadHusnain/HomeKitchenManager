import { Router } from 'express'
import { activeSchema, searchSchema } from '../../../shared/schemas.js'
import { check } from '../lib/check.js'
import * as admin from '../services/admin.js'

export const adminRoutes = Router()
  .get('/overview', (_request, response) => response.json(admin.overview()))
  .get('/messages', (_request, response) => response.json({ messages: admin.messages() }))
  .get('/kitchens', (request, response) => response.json({ kitchens: admin.kitchens(check(searchSchema, request.query).search) }))
  .patch('/kitchens/:id/active', (request, response) => response.json({ kitchen: admin.switchKitchen(Number(request.params.id), check(activeSchema, request.body).is_active) }))
