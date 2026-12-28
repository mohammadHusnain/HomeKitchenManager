import { rateLimit } from 'express-rate-limit'
import { AppError } from '../lib/errors.js'

const MINUTE = 60 * 1000

/** Counts only the answers that `counts` picks, for each internet address. */
const limit = (max, minutes, counts) => rateLimit({
  windowMs: minutes * MINUTE,
  limit: max,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_request, response) => !counts(response.statusCode),
  handler: (_request, _response, next) => next(new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Please wait and try again.')),
})

/** Slows down guessing and flooding (D65). Honest mistakes in a form are not counted. */
export function addLimits(app) {
  app.post('/api/auth/login', limit(10, 15, (status) => status === 401))
  app.post('/api/auth/signup', limit(10, 60, (status) => status !== 400))
  app.post('/api/auth/register', limit(10, 60, (status) => status !== 400))
  // Sending emails, and guessing the links in them.
  app.post(['/api/auth/resend-verification', '/api/auth/forgot-password'], limit(10, 60, (status) => status === 200))
  app.post(['/api/auth/verify-email', '/api/auth/reset-password'], limit(20, 15, (status) => status === 400))
  app.get('/api/auth/google/callback', limit(30, 15, () => true))
  app.put('/api/customer/password', limit(10, 15, (status) => status === 400))
  app.post('/api/customer/orders', limit(20, 15, (status) => status === 201))
  app.post('/api/public/kitchens/:slug/orders', limit(20, 15, (status) => status === 201))
  app.post('/api/dishes/photo', limit(60, 15, (status) => status === 201))
  app.use('/api/public/orders/:code', limit(20, 15, (status) => status === 404))
  app.post('/api/public/contact', limit(5, 60, (status) => status === 201))
}
