import compression from 'compression'
import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { config } from './config.js'
import { serveFrontend } from './frontend.js'
import { AppError } from './lib/errors.js'
import { passGate } from './lib/gate.js'
import { handleErrors } from './middleware/errors.js'
import { addLimits } from './middleware/limits.js'
import { sameOrigin } from './middleware/same-origin.js'
import { requireAdmin, requireCustomer, requireLogin, requireOwner, requireRider } from './middleware/session.js'
import { adminRoutes } from './routes/admin.js'
import { auth } from './routes/auth.js'
import { conversationRoutes } from './routes/conversations.js'
import { customerRoutes } from './routes/customer.js'
import { notificationRoutes } from './routes/notifications.js'
import { dishRoutes, ingredientRoutes, kitchenRoutes, menuRoutes, orderRoutes, reportRoutes } from './routes/owner.js'
import { open } from './routes/public.js'
import { riderRoutes } from './routes/rider.js'
import { uploads } from './services/photos.js'

/** Which files, scripts and pages the browser may use: only our own. */
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      // React writes positions, such as the price bar, into style attributes.
      styleSrcAttr: ["'unsafe-inline'"],
      // Profile pictures of customers who log in with Google, and the pictures of the map.
      imgSrc: ["'self'", 'data:', 'https://*.googleusercontent.com', 'https://tile.openstreetmap.org'],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'none'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: config.isHttps ? [] : null,
    },
  },
  strictTransportSecurity: config.isHttps,
  xFrameOptions: { action: 'deny' },
})

/** Builds the backend. server.js starts it. The tests use it without a port, most of them without limits. */
export function createApp({ hasLimits = true, gateKey = config.gateKey } = {}) {
  const app = express()
  app.use((request, response, next) => { if (passGate(request, gateKey)) next(); else response.status(403).end() })
  // Behind HTTPS there is one proxy in front of us. It tells us the visitor's real address.
  if (config.isHttps) app.set('trust proxy', 1)
  app.use(securityHeaders)
  // Text becomes about a third of its size. Photographs, fonts and the film are already small.
  app.use(compression())

  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))
  // Private answers must not stay in a cache.
  app.use('/api', (_request, response, next) => { response.set('Cache-Control', 'no-store'); next() }, sameOrigin)
  if (hasLimits) addLimits(app)
  app.use('/api', express.json(), cookieParser())

  app.use('/api/auth', auth)
  app.use('/api/public', open)
  app.use('/api/ingredients', requireOwner, ingredientRoutes)
  app.use('/api/dishes', requireOwner, dishRoutes)
  app.use('/api/menu', requireOwner, menuRoutes)
  app.use('/api/orders', requireOwner, orderRoutes)
  app.use('/api/reports', requireOwner, reportRoutes)
  app.use('/api/kitchen', requireOwner, kitchenRoutes)
  app.use('/api/admin', requireAdmin, adminRoutes)
  app.use('/api/customer', requireCustomer, customerRoutes)
  app.use('/api/rider', requireRider, riderRoutes)
  app.use('/api/conversations', requireLogin, conversationRoutes)
  app.use('/api/notifications', requireLogin, notificationRoutes)
  app.use('/api', () => { throw new AppError(404, 'NOT_FOUND', 'This address does not exist.') })

  // A photo never changes, because every upload gets a new name.
  app.use('/uploads', express.static(uploads, { index: false, immutable: true, maxAge: '1y' }))
  serveFrontend(app)
  app.use(handleErrors)
  return app
}
