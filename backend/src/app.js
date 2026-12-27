import express from 'express'
import { serveFrontend } from './frontend.js'

/** Builds the backend. server.js starts it, and the tests use it without a port. */
export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))
  app.use('/api', (_request, response) => response.status(404).json({ error: { code: 'NOT_FOUND', message: 'This address does not exist.' } }))
  serveFrontend(app)
  return app
}
