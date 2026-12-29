// The rider portal. app.js checks the login first, so request.user is always a rider.
import { Router } from 'express'
import { locationSchema, moveSchema, passwordSchema, riderListSchema, stateSchema } from '../../../shared/schemas.js'
import { findRider } from '../db/riders.js'
import { check } from '../lib/check.js'
import { startSession } from '../middleware/session.js'
import { changePassword } from '../services/customer-accounts.js'
import * as deliveries from '../services/deliveries.js'
import * as riders from '../services/riders.js'

export const riderRoutes = Router()
  .get('/me', (request, response) => response.json({ rider: riders.profile(request.user) }))
  .put('/state', (request, response) => response.json({ rider: riders.changeState(request.user, check(stateSchema, request.body).state) }))
  // The WebSocket does the same. This is the way while it is not connected.
  .post('/location', (request, response) => response.json(riders.shareLocation(request.user, check(locationSchema, request.body))))
  .get('/deliveries', (request, response) => response.json({ deliveries: deliveries.listForRider(findRider(request.user.id), check(riderListSchema, request.query).state) }))
  .get('/deliveries/:reference', (request, response) => response.json({ delivery: deliveries.getForRider(findRider(request.user.id), request.params.reference) }))
  .post('/deliveries/:reference/status', (request, response) => response.json({ delivery: deliveries.moveAsRider(request.user, request.params.reference, check(moveSchema, request.body)) }))
  .put('/password', async (request, response) => {
    await changePassword(request.user, check(passwordSchema, request.body))
    startSession(response, request.user)
    response.json({ result: 'changed' })
  })
