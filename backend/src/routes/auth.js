import { Router } from 'express'
import { emailSchema, linkSchema, loginSchema, registerSchema, resetSchema, signupSchema } from '../../../shared/schemas.js'
import { config } from '../config.js'
import { check } from '../lib/check.js'
import { AppError } from '../lib/errors.js'
import { closeLoggedOut } from '../live/connections.js'
import { endSession, renewSession, requireLogin, startSession } from '../middleware/session.js'
import { accountView, logIn, signUp } from '../services/accounts.js'
import * as customers from '../services/customer-accounts.js'
import { finishGoogleLogin, hasGoogle, startGoogleLogin } from '../services/google.js'

export const auth = Router()

// Everyone
auth.post('/login', async (request, response) => {
  const user = await logIn(check(loginSchema, request.body))
  startSession(response, user)
  response.json(accountView(user))
})

auth.post('/logout', requireLogin, (request, response) => {
  endSession(request, response)
  closeLoggedOut(request.user.id)
  response.json({ result: 'logged_out' })
})

auth.get('/me', requireLogin, (request, response) => {
  renewSession(request, response)
  response.json(accountView(request.user))
})

/** What the login pages need to know before anyone is logged in. */
auth.get('/options', (_request, response) => response.json({ google: hasGoogle(), emails: config.mail.host ? 'sent' : 'saved_as_files' }))

// Owners. Making a kitchen does not log in: the page leads to the login, as it does for customers.
auth.post('/signup', async (request, response) => response.status(201).json(accountView(await signUp(check(signupSchema, request.body)))))

// Customers
auth.post('/register', async (request, response) => response.status(201).json({ result: await customers.register(check(registerSchema, request.body)) }))

auth.post('/resend-verification', (request, response) => {
  customers.requestLink(check(emailSchema, request.body).email, 'verify')
  response.json({ result: 'check_email' })
})

auth.post('/verify-email', (request, response) => {
  customers.verifyEmail(check(linkSchema, request.body).token)
  response.json({ result: 'verified' })
})

auth.post('/forgot-password', (request, response) => {
  customers.requestLink(check(emailSchema, request.body).email, 'reset')
  response.json({ result: 'check_email' })
})

auth.post('/reset-password', async (request, response) => {
  await customers.resetPassword(check(resetSchema, request.body))
  response.json({ result: 'changed' })
})

// Google. The browser opens these two addresses itself, so they answer with a page and not with JSON.
const noteCookie = { httpOnly: true, sameSite: 'lax', secure: config.isHttps, path: '/api/auth/google' }
/** Only pages of the portal and menus. Anything else could send people to another website. */
const safePage = (to) => (typeof to === 'string' && /^\/(portal|k)(\/[\w-]+)*(\?[\w=&%.+-]*)?$/.test(to) ? to : '/portal')

auth.get('/google', (request, response) => {
  if (!hasGoogle()) throw new AppError(404, 'GOOGLE_OFF', 'The login with Google is not set up on this website.')
  const { url, note } = startGoogleLogin(safePage(request.query.to))
  response.cookie('google_login', note, { ...noteCookie, maxAge: 10 * 60 * 1000 })
  response.redirect(url)
})

auth.get('/google/callback', async (request, response) => {
  response.clearCookie('google_login', noteCookie)
  try {
    const { person, to } = await finishGoogleLogin(request.cookies.google_login, request.query)
    startSession(response, customers.logInWithGoogle(person))
    response.redirect(to)
  } catch (error) {
    if (!(error instanceof AppError)) throw error
    response.redirect(`/login?google=${error.code === 'EMAIL_TAKEN' ? 'taken' : 'failed'}`)
  }
})
