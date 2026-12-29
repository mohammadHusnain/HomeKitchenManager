// A login is a row in the table "sessions". The cookie holds a random token that belongs to it.
import { config } from '../config.js'
import { findKitchenOfOwner } from '../db/kitchens.js'
import { deleteOldSessions, deleteSession, endSessionAt, findSession, insertSession } from '../db/sessions.js'
import { findUser } from '../db/users.js'
import { clock } from '../lib/clock.js'
import { AppError } from '../lib/errors.js'
import { hashToken, newToken } from '../lib/tokens.js'

const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE
const WEEK = 7 * DAY
// Scripts cannot read the cookie, and other websites cannot use it to send a form.
const cookie = { httpOnly: true, sameSite: 'lax', secure: config.isHttps, path: '/' }
const later = (milliseconds) => new Date(clock.now().getTime() + milliseconds).toISOString()

export function startSession(response, user) {
  const token = newToken()
  deleteOldSessions(later(0))
  insertSession(user.id, hashToken(token), later(0), later(WEEK))
  response.cookie('session', token, { ...cookie, maxAge: WEEK })
}

/** The row is deleted, so a copy of the cookie is worthless too. */
export function endSession(request, response) {
  deleteSession(request.session.id)
  response.clearCookie('session', cookie)
}

/** Once a day a session gets a new token. The old one works for another minute, for requests that are already on their way. */
export function renewSession(request, response) {
  const { created_at, expires_at } = request.session
  // A session that ends within a minute was already renewed by another request.
  if (created_at > later(-DAY) || expires_at <= later(MINUTE)) return
  startSession(response, request.user)
  endSessionAt(request.session.id, later(MINUTE))
}

/** The session and user that belong to a cookie, or null. Role and kitchen come from the database on every request. */
export function readSession(token) {
  const session = token ? findSession(hashToken(token), later(0)) : undefined
  return session ? { session, user: findUser(session.user_id) } : null
}

export function requireLogin(request, _response, next) {
  const login = readSession(request.cookies.session)
  if (!login) throw new AppError(401, 'NOT_LOGGED_IN', 'Please log in to continue.')
  Object.assign(request, login)
  next()
}

const requireRole = (role) => [requireLogin, (request, _response, next) => {
  if (request.user.role !== role) throw new AppError(403, 'NOT_ALLOWED', 'Your account cannot open this page.')
  if (role === 'owner') request.kitchen = findKitchenOfOwner(request.user.id)
  next()
}]

export const requireOwner = requireRole('owner')
export const requireAdmin = requireRole('admin')
export const requireCustomer = requireRole('customer')
export const requireRider = requireRole('rider')

/** For pages that are open to everyone: the customer who is logged in, or null. */
export function customerOf(request) {
  const user = readSession(request.cookies.session)?.user
  return user?.role === 'customer' ? user : null
}
