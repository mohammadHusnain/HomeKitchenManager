// The numbers in the menu and the list behind the bell, for customers, owners and the admin.
import { Router } from 'express'
import { beforeSchema } from '../../../shared/schemas.js'
import { check } from '../lib/check.js'
import * as notifications from '../services/notifications.js'

export const notificationRoutes = Router()
  .get('/', (request, response) => response.json(notifications.list(request.user, check(beforeSchema, request.query).before)))
  .get('/counts', (request, response) => response.json(notifications.counts(request.user)))
  .post('/read', (request, response) => {
    notifications.readAll(request.user)
    response.json({ result: 'read' })
  })
