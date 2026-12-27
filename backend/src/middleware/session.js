import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { findKitchenOfOwner } from '../db/kitchens.js'
import { findUser } from '../db/users.js'
import { AppError } from '../lib/errors.js'
import { loginSecret } from '../lib/secrets.js'

const WEEK = 7 * 24 * 60 * 60
// Scripts cannot read the cookie, and other websites cannot use it to send a form.
const cookie = { httpOnly: true, sameSite: 'lax', secure: config.isHttps, path: '/' }

export function startSession(response, user) {
  const token = jwt.sign({}, loginSecret, { subject: String(user.id), expiresIn: WEEK, algorithm: 'HS256' })
  response.cookie('session', token, { ...cookie, maxAge: WEEK * 1000 })
}
export const endSession = (response) => response.clearCookie('session', cookie)

function readUser(token) {
  try {
    return findUser(Number(jwt.verify(token, loginSecret, { algorithms: ['HS256'] }).sub))
  } catch {
    return undefined
  }
}

/** The token holds only the user's id. Role and kitchen come from the database on every request. */
export function requireLogin(request, _response, next) {
  request.user = readUser(request.cookies.session)
  if (!request.user) throw new AppError(401, 'NOT_LOGGED_IN', 'Please log in to continue.')
  next()
}

const requireRole = (role) => [requireLogin, (request, _response, next) => {
  if (request.user.role !== role) throw new AppError(403, 'NOT_ALLOWED', 'Your account cannot open this page.')
  if (role === 'owner') request.kitchen = findKitchenOfOwner(request.user.id)
  next()
}]

export const requireOwner = requireRole('owner')
export const requireAdmin = requireRole('admin')
