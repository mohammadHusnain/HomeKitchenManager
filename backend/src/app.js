import express from 'express'

/** Builds the backend. server.js starts it, and the tests use it without a port. */
export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))
  return app
}
