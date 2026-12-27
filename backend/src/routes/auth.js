import { Router } from 'express'
import { loginSchema, signupSchema } from '../../../shared/schemas.js'
import { check } from '../lib/check.js'
import { endSession, requireLogin, startSession } from '../middleware/session.js'
import { accountView, logIn, signUp } from '../services/accounts.js'

export const auth = Router()

auth.post('/signup', async (request, response) => {
  const user = await signUp(check(signupSchema, request.body))
  startSession(response, user)
  response.status(201).json(accountView(user))
})

auth.post('/login', async (request, response) => {
  const user = await logIn(check(loginSchema, request.body))
  startSession(response, user)
  response.json(accountView(user))
})

auth.post('/logout', requireLogin, (_request, response) => {
  endSession(response)
  response.json({ result: 'logged_out' })
})

auth.get('/me', requireLogin, (request, response) => response.json(accountView(request.user)))
